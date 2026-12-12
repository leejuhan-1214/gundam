// Transfer the game's combat animation as changes from the donor stance. The
// imported shells keep their own bind pose, joint spacing and held equipment.
import {Euler, MathUtils, Quaternion, Vector3} from 'three';
import {P, RY} from 'dwg-original/src/core/rig.js';

const limbs = [
  'hips',
  'torso',
  'head',
  'uArmR',
  'fArmR',
  'hand',
  'uArmL',
  'fArmL',
  'handL',
  'thighR',
  'shinR',
  'footR',
  'thighL',
  'shinL',
  'footL',
];
const up = new Vector3(0, 1, 0);
const vec = () => new Vector3();
const quat = () => new Quaternion();
const damp = MathUtils.damp;
const clamp = MathUtils.clamp;

export function bindMotion(root, joints, hover, bounds) {
  const parts = limbs
    .filter((name) => joints[name])
    .map((name) => ({
      name,
      node: joints[name],
      rest: joints[name].quaternion.clone(),
      base: quat(),
      basis: quat(),
      inverse: quat(),
    }));
  const hips = joints.hips,
    hipRest = hips.position.clone();
  const feet = [];
  for (const side of ['R', 'L']) {
    const thigh = joints['thigh' + side],
      shin = joints['shin' + side],
      foot = joints['foot' + side];
    if (!foot) continue;
    const rest = root.worldToLocal(foot.getWorldPosition(vec()));
    const sole = bounds(foot).min.y;
    const upper = shin.position.clone(),
      lower = foot.position.clone();
    const scale = thigh.getWorldScale(vec()).y;
    feet.push({
      thigh,
      shin,
      foot,
      rest,
      clearance: foot.getWorldPosition(vec()).y - sole,
      upper,
      lower,
      lt: upper.length(),
      ls: lower.length(),
      length: (upper.length() + lower.length()) * scale,
      soleRotation: foot.getWorldQuaternion(quat()),
      anchor: vec(),
      start: vec(),
      target: vec(),
      planted: false,
    });
  }
  const length = feet.length ? (feet[0].length + feet[1].length) * 0.5 : 1;
  const mountScale = hips.parent.getWorldScale(vec()).y;
  const dir = vec(),
    forward = vec(),
    point = vec(),
    knee = vec(),
    local = vec(),
    wanted = vec();
  const q = quat(),
    parent = quat(),
    worldYaw = quat(),
    angles = new Euler(),
    upperDir = vec();
  let initialized = false,
    phase = 0,
    weight = 0,
    prevX,
    prevZ,
    prevYaw,
    turn = 0,
    speed = 0;
  let drift = 0,
    pitch = 0;

  function calibrate(actor) {
    const donorBind = new Map();
    for (const part of parts) {
      const {name, node} = part,
        source = actor.rig.nodes[name],
        i = P[name] * 3;
      if (!source || !Number.isFinite(i)) continue;
      const parentBind = donorBind.get(source.parent.name) || quat();
      const stance = quat().setFromEuler(angles.set(actor.stance[i], actor.stance[i + 1], actor.stance[i + 2]));
      donorBind.set(name, parentBind.clone().multiply(stance));
      part.base.copy(stance).invert();
      // Remove the actor's transform. The artist's parents may have their own bind axes.
      root.getWorldQuaternion(q).invert();
      node.parent.getWorldQuaternion(parent).premultiply(q);
      part.basis.copy(parent).invert().multiply(parentBind);
      part.inverse.copy(part.basis).invert();
    }
    initialized = true;
  }

  function solve(leg, blend) {
    const {thigh, shin, foot, upper, lower, lt, ls} = leg;
    local.copy(leg.target);
    thigh.parent.worldToLocal(local).sub(thigh.position);
    const d = clamp(local.length(), Math.abs(lt - ls) + 0.0001, (lt + ls) * 0.998);
    dir.copy(local).normalize();
    forward.set(0, 0, 1).addScaledVector(dir, -dir.z).normalize();
    const along = (lt * lt + d * d - ls * ls) / (2 * d);
    knee
      .copy(dir)
      .multiplyScalar(along)
      .addScaledVector(forward, Math.sqrt(Math.max(0, lt * lt - along * along)));
    q.setFromUnitVectors(wanted.copy(upper).normalize(), upperDir.copy(knee).normalize());
    thigh.quaternion.slerp(q, blend);
    wanted.copy(dir).multiplyScalar(d).sub(knee).applyQuaternion(q.copy(thigh.quaternion).invert()).normalize();
    q.setFromUnitVectors(local.copy(lower).normalize(), wanted);
    shin.quaternion.slerp(q, blend);
    foot.parent.getWorldQuaternion(parent).invert();
    q.copy(parent).multiply(worldYaw).multiply(leg.soleRotation);
    foot.quaternion.slerp(q, blend);
  }

  return function animate(dt, actor) {
    if (!initialized) calibrate(actor);
    const intro = actor.state === 'intro',
      walking = actor.state === 'move' && actor.pos.y < 0.08;
    const x = actor.pos.x,
      z = actor.pos.z,
      yaw = actor.heading;
    const dx = x - (prevX ?? x),
      dz = z - (prevZ ?? z);
    const twist = Math.atan2(Math.sin(yaw - (prevYaw ?? yaw)), Math.cos(yaw - (prevYaw ?? yaw)));
    const distance = Math.hypot(dx, dz);
    const teleport = distance > length * 2 || prevX === undefined;
    prevX = x;
    prevZ = z;
    prevYaw = yaw;
    if (teleport || intro) {
      phase = speed = weight = turn = 0;
      feet.forEach((f) => {
        f.planted = false;
        f.start.set(0, 0, 0);
      });
    }
    const travel = teleport || dt <= 0 ? 0 : distance / dt;
    turn = damp(turn, dt ? clamp(twist / dt, -3, 3) : 0, 10, dt);
    speed = damp(speed, travel, 14, dt);
    hips.position.copy(hipRest);
    for (const {name, node, rest, base, basis, inverse} of parts) {
      const source = actor.rig.nodes[name];
      if (!source || P[name] === undefined) {
        node.quaternion.copy(rest);
        continue;
      }
      // In the launch cradle the authored angles start from a neutral suit.
      q.copy(source.quaternion);
      if (!intro) q.multiply(base);
      node.quaternion.copy(basis).multiply(q).multiply(inverse).multiply(rest);
    }
    if (intro) return;

    if (hover) {
      const side = dt && !teleport ? (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / dt : 0;
      drift = damp(drift, clamp(-side * 0.024 - turn * 0.04, -0.24, 0.24), 8, dt);
      pitch = damp(pitch, clamp(speed * 0.009, 0, 0.12), 8, dt);
      if (walking) {
        hips.quaternion.copy(parts[0].rest);
        for (const {name, node, rest} of parts) if (/^(thigh|shin|foot)/.test(name)) node.quaternion.copy(rest);
      }
      hips.rotateZ(drift);
      hips.rotateX(pitch);
      return;
    }
    // A walking donor has already crouched for its own leg length. Set the
    // height from the imported legs during weight transfer instead.
    const hipOffset = actor.pose[RY] - actor.stance[RY];
    hips.position.y += (walking ? clamp(hipOffset, -0.035, 0.035) : hipOffset) / mountScale;
    if (!feet.length) return;
    const stride = length * clamp(0.8 + speed * 0.027, 0.8, 1.23);
    const active = walking && (speed > 0.16 || Math.abs(turn) > 0.3);
    weight = damp(weight, active ? 1 : 0, active ? 19 : 14, dt);
    if ((!walking && actor.pos.y > 0.1) || weight < 0.004) {
      weight = 0;
      for (const leg of feet) {
        leg.planted = false;
        leg.start.set(0, 0, 0);
      }
      return;
    }
    phase += (distance + Math.abs(twist) * length * 0.31) / (2 * stride);
    worldYaw.setFromAxisAngle(up, yaw);
    const duty = clamp(0.61 - speed * 0.009, 0.43, 0.61);
    const lead = active && travel > 0.08 ? stride * duty : 0;
    const vx = travel > 0.08 && distance ? dx / distance : 0,
      vz = travel > 0.08 && distance ? dz / distance : 0;
    let drop = 0;
    for (const [i, leg] of feet.entries()) {
      const f = (phase + i * 0.5) % 1,
        stance = f < duty;
      const floor = actor.rig.root.position.y;
      point.set(leg.rest.x, 0, leg.rest.z).applyQuaternion(worldYaw);
      point.x += x;
      point.z += z;
      point.y = floor + leg.clearance;
      leg.target.copy(point);
      if (active && stance) {
        if (!leg.planted) leg.anchor.copy(point).addScaledVector(wanted.set(vx, 0, vz), lead * (1 - (2 * f) / duty));
        leg.target.copy(leg.anchor);
        leg.target.y = point.y;
        leg.start.copy(leg.target);
      } else if (active) {
        if (leg.planted || !leg.start.lengthSq()) leg.start.copy(leg.planted ? leg.anchor : point);
        const u = (f - duty) / (1 - duty),
          t = u * u * (3 - 2 * u);
        leg.target.addScaledVector(wanted.set(vx, 0, vz), lead).lerp(leg.start, 1 - t);
        leg.target.y = point.y + Math.sin(Math.PI * u) ** 2 * leg.length * clamp(0.065 + speed * 0.006, 0.065, 0.15);
      } else leg.start.copy(point);
      leg.planted = active && stance;
      const hip = leg.thigh.getWorldPosition(point);
      const planar = Math.hypot(hip.x - leg.target.x, hip.z - leg.target.z);
      const reach = leg.length * 0.995;
      drop = Math.max(drop, hip.y - leg.target.y - Math.sqrt(Math.max(0, reach * reach - planar * planar)));
    }
    hips.position.y -= (Math.min(drop, length * 0.22) * weight) / mountScale;
    for (const leg of feet) solve(leg, weight);
  };
}

// Calibrate in the imported arm's rest frame. A finger gun, a rifle and a
// forearm port have different axes. Both barrels on one hand share a single
// sight line, and paired arms stay raised when alternating fire.
const front = new Vector3(0, 0, 1);
function fittedArm(joints, side, ports) {
  const upper = joints['uArm' + side],
    lower = joints['fArm' + side],
    hand = side === 'R' ? joints.hand : joints.handL;
  const bones = [upper, lower, hand];
  const rest = bones.map((n) => n.quaternion.clone());
  const down = lower.position.clone().normalize();
  const bend = front.clone().addScaledVector(down, -down.z).normalize();
  const across = vec().crossVectors(down, bend).normalize();
  const fore = hand.position.clone().normalize();
  const arm = {upper, lower, hand, bones, rest, down, bend, across, fore, previous: rest.map((q) => q.clone())};
  const bore = vec();
  let attached;
  for (const port of ports) {
    let mount = port;
    while (mount && mount !== hand && mount !== lower) mount = mount.parent;
    if (!mount) continue;
    attached = mount;
    if (port.name === 'shot-exit' || port.name === 'Muzzle') bore.add(port.getWorldDirection(vec()));
    else bore.add(port.getWorldPosition(vec()).sub(mount.getWorldPosition(vec())).normalize());
  }
  if (!attached) return arm;

  // Keep the elbow outside the chest, slightly below the line of sight.
  // Solve the elbow and wrist once, then turn the entire chain in torso space.
  const out = side === 'R' ? -1 : 1;
  const shoulder = quat().setFromUnitVectors(down, vec().set(out * 0.18, -0.54, 0.83).normalize());
  const elbow = quat().setFromUnitVectors(fore.clone().applyQuaternion(rest[1]), front);
  const align = quat().setFromUnitVectors(bore.normalize(), front);
  // A low-slung launcher can be at a steeper angle than the palm. Share
  // that offset with the elbow rather than folding the wrist backwards.
  const difference = elbow.angleTo(align);
  if (attached === lower) elbow.copy(align);
  else if (difference > 0.45) elbow.slerp(align, 1 - 0.45 / difference);
  elbow.multiply(rest[1]);
  const wrist = attached === hand
    ? elbow.clone().invert().multiply(align).multiply(rest[1]).multiply(rest[2])
    : rest[2];
  arm.aim = [shoulder, shoulder.clone().invert().multiply(elbow), wrist];
  return arm;
}

export function bindArmPoses(id, joints, ports) {
  const arms = ['R', 'L'].map((side) => fittedArm(joints, side, ports));
  const angles = new Euler(), turn = quat(), hinge = quat(), direction = vec(), target = vec();
  let ready = false;
  return (state, dt) => {
    const steady = state.moving || state.aiming;
    if (state.aiming) {
      const yaw = state.aimYaw, pitch = state.pitch;
      direction.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
      direction.applyQuaternion(joints.torso.getWorldQuaternion(turn).invert());
      turn.setFromEuler(angles.set(
        -Math.asin(clamp(direction.y, -0.94, 0.94)) - state.shot * 0.2,
        clamp(Math.atan2(direction.x, direction.z), -1.15, 1.15),
        0, 'YXZ'
      ));
    }
    for (const arm of arms) {
      const {bones, rest, previous, aim, down, fore, bend, across} = arm;
      if (state.aiming && aim && id !== 'char-zaku') {
        arm.upper.quaternion.copy(turn).multiply(aim[0]);
        arm.lower.quaternion.copy(aim[1]);
        arm.hand.quaternion.copy(aim[2]);
      } else if (!state.intro && !state.guard) {
        // Project the retargeted elbow onto its forward hinge. Some casts
        // stand with straight arms, others already have a pronounced bend.
        direction.copy(fore).applyQuaternion(arm.lower.quaternion);
        const flex = clamp(Math.atan2(direction.dot(bend), direction.dot(down)), 0.08, 2.1);
        target.copy(down).multiplyScalar(Math.cos(flex))
          .addScaledVector(bend, Math.sin(flex))
          .addScaledVector(across, clamp(direction.dot(across), -0.27, 0.27)).normalize();
        arm.lower.quaternion.premultiply(hinge.setFromUnitVectors(direction, target));
        const wrist = arm.hand.quaternion;
        const limit = steady ? 0.48 : 1.15;
        if (wrist.angleTo(rest[2]) > limit) wrist.slerp(rest[2], 1 - limit / wrist.angleTo(rest[2]));
      }
      // Keep all three joints on the same clock, including the handoff
      // from a firing stance to a faster melee stroke.
      let blend = 1;
      if (ready && !state.intro && dt > 0) {
        let largest = 0;
        for (let i = 0; i < bones.length; i++) largest = Math.max(largest, previous[i].angleTo(bones[i].quaternion));
        if (largest > 0) blend = steady ? Math.min(dt * 17 / largest, 1 - Math.exp(-49 * dt)) : Math.min(dt * 28 / largest, 1);
      }
      for (let i = 0; i < bones.length; i++) {
        const q = bones[i].quaternion;
        if (blend < 1) q.slerp(previous[i], 1 - blend);
        previous[i].copy(q);
      }
    }
    ready = !state.intro;
  };
}
