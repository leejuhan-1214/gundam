const TAU = Math.PI * 2;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function approach(current, target, rate, dt) {
  return target + (current - target) * Math.exp(-rate * dt);
}

function legDimensions(THREE, model, joints) {
  const positions = joints.map(joint => model.worldToLocal(joint.getWorldPosition(new THREE.Vector3())));
  const thigh = positions[1].clone().sub(positions[0]);
  const shin = positions[2].clone().sub(positions[1]);
  const upper = Math.hypot(thigh.y, thigh.z);
  const lower = Math.hypot(shin.y, shin.z);
  return {
    upper, lower, length: upper + lower,
    ankleZ: thigh.z + shin.z,
    ankleDepth: -(thigh.y + shin.y),
    thighPitch: Math.atan2(thigh.z, -thigh.y),
    shinPitch: Math.atan2(shin.z, -shin.y)
  };
}

export function createPilot(THREE, model) {
  model.updateWorldMatrix(true, true);
  const joint = name => {
    const node = model.getObjectByName(name);
    if (!node) throw new Error('Missing Gundam joint ' + name);
    return node;
  };

  const hip = joint('Hip');
  const chest = joint('Chest');
  const head = joint('Head');
  const hipStart = hip.position.clone();
  const limbs = ['Left', 'Right'].map((side, index) => {
    const thigh = joint(side + 'UpperLeg');
    const shin = joint(side + 'LowerLeg');
    const boot = joint(side + 'Foot');
    return {
      sign: index === 0 ? 1 : -1,
      offset: index * 0.5,
      thigh, shin, boot,
      shoulder: joint(side + 'UpperArm'),
      elbow: joint(side + 'LowerArm'),
      hand: joint(side + 'Hand'),
      dimensions: legDimensions(THREE, model, [thigh, shin, boot])
    };
  });
  const legLength = (limbs[0].dimensions.length + limbs[1].dimensions.length) / 2;

  let elapsed = 0;
  let phase = 0.13;
  let speed = 0;
  let boost = 0;
  let squat = 0;
  let steering = 0;
  let flight = 0;
  let aim = 0;
  let acceleration = 0;
  let bank = 0;
  let lastSpeed = 0;

  function update(dt, state = {}) {
    dt = clamp(dt, 0, 0.1);
    elapsed += dt;
    const targetSpeed = clamp(state.speed || 0, 0, 1);
    flight = approach(flight, state.airborne ? 1 : 0, 6, dt);
    const aimTarget = clamp(Math.max(Number(state.aim) || 0, Number(state.firing) || 0), 0, 1);
    aim = approach(aim, aimTarget, aimTarget > aim ? 24 : 7, dt);
    speed = approach(speed, targetSpeed, targetSpeed > speed ? 5 : 6.5, dt);
    boost = approach(boost, state.boosting ? 1 : 0, 4.5, dt);
    squat = approach(squat, state.crouch ? 1 : 0, 4.5, dt);
    steering = approach(steering, clamp(state.turn || 0, -1, 1), 6, dt);
    acceleration = approach(acceleration, clamp((speed-lastSpeed)/Math.max(dt,.001),-1,1),6,dt);
    lastSpeed = speed;
    bank = approach(bank,clamp(state.lateral || 0,-1,1),4,dt);
    if (speed < 0.001) speed = 0;
    phase = (phase + 1 + (state.reverse ? -dt : dt) * Math.min(1, speed * 4) * (0.55 + speed * 0.53 + boost * 0.49) * (1 - 0.26 * squat)) % 1;

    const gait = speed * (1 - squat * 0.28) * (1 - flight);
    const cycle = Math.cos(phase * TAU);
    const contact = Math.cos(phase * TAU * 2);
    const settle = (1 - gait) * Math.sin(elapsed * 1.72);
    // The pelvis lowers before the stance leg reaches forward, leaving extension
    // for a planted boot. A small side shift carries weight onto that leg.
    const hipDrop = legLength * (
      -0.002 - 0.087 * gait - 0.035 * gait * boost - 0.255 * squat
      - 0.016 * contact * gait + 0.00085 * settle
    );
    hip.position.set(
      hipStart.x + legLength * (0.032 - 0.010 * boost) * Math.sin(phase * TAU) * gait,
      hipStart.y + hipDrop,
      hipStart.z - legLength * 0.055 * squat
    );

    // The chest turns against the stride, with a slight forward lean at speed.
    chest.rotation.set(0.018 + 0.09 * gait + 0.16 * boost * gait + 0.16 * squat + 0.006 * settle,
      cycle * gait * 0.07 + 0.035 * steering,
      -0.014 * gait * Math.sin(phase * TAU) - 0.045 * steering * gait, 'YXZ');
    head.rotation.set(-0.012 - 0.055 * gait - 0.09 * boost * gait - 0.11 * squat,
      -chest.rotation.y * 0.64 + 0.11 * steering,
      -chest.rotation.z * 0.52, 'YXZ');

    const cruise = flight * speed;
    chest.rotation.x += 0.32 * cruise * (state.forward ?? 1) + 0.05 * flight + acceleration*.09;
    chest.rotation.z += bank * flight * .21 - steering * .04 * gait;
    chest.rotation.y += 0.075 * aim;
    head.rotation.x -= 0.13 * cruise + 0.035 * flight;
    head.rotation.y += -0.065 * aim;
    const blend = (a,b,t) => a + (b-a)*t;

    for (const limb of limbs) {
      // Return to the walking articulation after a weapon IK layer releases.
      for (const joint of [limb.thigh,limb.shin,limb.boot,limb.elbow,limb.hand]) joint.quaternion.identity();
      const { upper, lower, length, ankleZ, ankleDepth, thighPitch, shinPitch } = limb.dimensions;
      const t = (phase + limb.offset) % 1;
      const support = 0.60 - boost * 0.10;
      // On the ground the boot travels straight back relative to the chassis.
      // In flight it returns on a raised arc and levels before heel strike.
      const inSwing = t >= support;
      const u = inSwing ? (t - support) / (1 - support) : t / support;
      const travel = inSwing ? -Math.cos(Math.PI * u) : 1 - 2 * u;
      const lift = inSwing ? Math.sin(Math.PI * u) ** 1.35 : 0;
      const step = length * (0.185 + 0.095 * boost) * gait * (1 - squat * 0.32);
      const z = ankleZ + travel * step + length * 0.055 * squat;
      const depth = ankleDepth + hipDrop - length * (0.075 + 0.085 * boost) * lift * gait;
      const distance = clamp(Math.hypot(z, depth), Math.abs(upper - lower) + 0.001, upper + lower - 0.001);
      // Planar two-link IK keeps each ankle on its ground / swing trajectory.
      const thighAngle = Math.atan2(z, depth) + Math.acos(clamp(
        (upper * upper + distance * distance - lower * lower) / (2 * upper * distance), -1, 1));
      const kneeAngle = Math.acos(clamp(
        (distance * distance - upper * upper - lower * lower) / (2 * upper * lower), -1, 1));
      limb.thigh.rotation.x = thighPitch - thighAngle;
      limb.shin.rotation.x = kneeAngle - (thighPitch - shinPitch);
      // As the heel lifts for takeoff the sole follows the swing briefly.
      const toeOff = inSwing ? 0.22 * Math.sin(TAU * u) : 0;
      limb.boot.rotation.x = -limb.thigh.rotation.x - limb.shin.rotation.x + toeOff * gait;

      const armSwing = Math.cos(t * TAU) * gait;
      limb.shoulder.rotation.set(
        armSwing * (0.24 + 0.13 * boost) - 0.042 * squat,
        0.005 * limb.sign * gait,
        limb.sign * (0.022 + 0.028 * gait + 0.045 * squat), 'YXZ');
      limb.elbow.rotation.x = -0.061 - 0.10 * gait - 0.14 * boost * gait - 0.19 * squat
        + armSwing * 0.065;
      limb.hand.rotation.x = 0.025 * gait * Math.sin(t * TAU);
      if (flight > .001) {
        // In a hover the legs hang with unlocked knees; under forward thrust
        // they trail the torso, with slightly uneven toe and knee angles.
        const trail = clamp(state.forward ?? speed, -1, 1);
        const climb = clamp(state.vertical || 0,-1,1);
        limb.thigh.rotation.x = blend(limb.thigh.rotation.x,
          -0.16 + 0.56 * speed * trail - 0.08 * climb + limb.sign * .065, flight);
        limb.shin.rotation.x = blend(limb.shin.rotation.x,
          .28 + .54 * speed + limb.sign * .07 + .07 * Math.sin(elapsed*1.7 + limb.offset*TAU), flight);
        limb.boot.rotation.x = blend(limb.boot.rotation.x,.03 + .16*speed + .04*climb,flight);
        limb.shoulder.rotation.z += limb.sign*(.075 + .07*speed)*flight;
      }
      if (limb.sign === -1) {
        // The rifle barrel is inclined downward about 50° in its bind pose.
        // The firing stance raises the upper arm, hinges the elbow and levels the wrist.
        limb.shoulder.rotation.x = blend(limb.shoulder.rotation.x,-.48 - chest.rotation.x,aim);
        limb.elbow.rotation.x = blend(limb.elbow.rotation.x,-.35,aim);
        limb.hand.rotation.x = blend(limb.hand.rotation.x,-.075,aim);
        limb.shoulder.rotation.y += .10*aim;
      } else {
        // Bring the shield up as the weapon arm extends.
        limb.elbow.rotation.x -= .22*aim;
        limb.shoulder.rotation.z += .12*aim;
      }
    }
  }
  update(0);
  return { update };
}
