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

export function bindMotion(root, joints, hover, bounds, restStagger = 0) {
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
    settle = 0,
    restTime = 0,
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
    if (intro) {
      settle = 0;
      return;
    }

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
    if (restStagger) {
      settle = damp(settle, walking && !active && speed < 0.2 ? 1 : 0, walking ? 9 : 22, dt);
      if (settle > 0.005 && !active && weight < 0.02 && actor.pos.y < 0.08) {
        // Shift the pelvis over the supporting leg while the soles stay on
        // their staggered marks. Use the same leg lengths as the walking IK.
        restTime += dt;
        const sway = Math.sin(restTime * 1.1),
          lean = 0.045 * sway + (restStagger > 0 ? 0.05 : -0.04);
        hips.position.x += (lean * settle) / mountScale;
        hips.position.y -= ((0.11 + 0.012 * Math.cos(restTime * 2.1)) * settle) / mountScale;
        worldYaw.setFromAxisAngle(up, yaw);
        for (const [i, leg] of feet.entries()) {
          const side = i ? 1 : -1;
          leg.target.set(leg.rest.x + side * 0.07, 0, leg.rest.z + side * restStagger).applyQuaternion(worldYaw);
          leg.target.x += x;
          leg.target.z += z;
          leg.target.y = actor.rig.root.position.y + leg.clearance;
          solve(leg, settle);
          leg.planted = false;
        }
        return;
      }
    }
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
