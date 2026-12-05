// Use the original footfall planner and its world-space stance anchors. Once
// the next step is known, raise the hips and solve the fitted rig to its ankles.
import {Euler, MathUtils, Matrix4, Quaternion, Vector3} from 'three';
import {gait as planStep, gaitSpec as nativeSpec} from 'dwg-original/src/core/gait.js?native';
import {P, RY} from 'dwg-original/src/core/rig.js?native';
import {crowdWalkPoses} from './footing.js';
export {GAIT, gaitState} from 'dwg-original/src/core/gait.js?native';

const down = new Vector3(0, -1, 0), forward = new Vector3(0, 0, 1);
const upInHips = new Vector3(), along = new Vector3(), pole = new Vector3();
const x = new Vector3(), y = new Vector3(), z = new Vector3();
const axes = new Matrix4(), angles = new Euler();
const hipRotation = new Quaternion(), kneeRotation = new Quaternion();
const bend = new Quaternion(), original = new Quaternion(), kneeAxis = new Vector3(1, 0, 0);
const targets = [new Vector3(), new Vector3()];

export function gaitSpec(def, speed, style) {
  const spec = nativeSpec(def, speed, style);
  const shoe = def._geoms?.footR?.solid;
  if (!shoe) return spec;

  const legs = ['R', 'L'].map(side => {
    const upper = new Vector3(...def.parts['shin' + side].pivot).multiplyScalar(def.scale);
    const lower = new Vector3(...def.parts['foot' + side].pivot).multiplyScalar(def.scale);
    return {
      hip: P['thigh' + side] * 3, knee: P['shin' + side] * 3,
      lt: upper.length(), ls: lower.length(),
      thighBind: new Quaternion().setFromUnitVectors(upper.normalize(), down),
      shinBind: new Quaternion().setFromUnitVectors(lower.normalize(), down),
    };
  });
  if (!shoe.boundingBox) shoe.computeBoundingBox();
  const {lt, ls} = legs[0];
  const broad = def.armorId === 'zgok' || def.armorId === 'char-zgok' || def.armorId === 'guncannon';
  return {
    ...spec, legs, lt, ls, len: lt + ls, hy: spec.hy + shoe.boundingBox.min.y,
    stride: broad ? 1.06 : 1.18, duty: [.59, .36], reach: .991, crouch: 0, back: .02,
    bob: .005, impact: .003, lift: [.042, broad ? .115 : .14], heel: 0, paw: .018,
    width: broad ? .115 : .065, roll: .023, sway: .022, lat: .012, turn: .085,
    lean: .085, pitch: .018, inertia: .0015, arm: [.26, .16], carry: [.045, -.08, .04, .025, -.06],
  };
}

function readJoint(pose, index, out) {
  return out.setFromEuler(angles.set(pose[index], pose[index + 1], pose[index + 2], 'XYZ'));
}

function writeJoint(pose, index, q) {
  angles.setFromQuaternion(q, 'XYZ');
  pose[index] = angles.x;
  pose[index + 1] = angles.y;
  pose[index + 2] = angles.z;
}

function solveLeg(pose, leg, target, weight) {
  const {lt, ls} = leg;
  const d = MathUtils.clamp(target.length(), Math.abs(lt - ls) + .001, lt + ls - .0001);
  along.copy(target).normalize();
  pole.copy(forward).addScaledVector(along, -along.z).normalize();

  // The knee bends toward the front of the pelvis. Convert that plane into
  // the sculpt's own joint axes (especially the wide-set amphibious suits).
  const c = MathUtils.clamp((lt * lt + d * d - ls * ls) / (2 * lt * d), -1, 1);
  const s = Math.sqrt(1 - c * c);
  y.copy(along).multiplyScalar(-c).addScaledVector(pole, -s);
  z.copy(pole).multiplyScalar(c).addScaledVector(along, -s);
  x.crossVectors(y, z);
  hipRotation.setFromRotationMatrix(axes.makeBasis(x, y, z)).multiply(leg.thighBind);

  const kneeAngle = Math.acos(MathUtils.clamp((d * d - lt * lt - ls * ls) / (2 * lt * ls), -1, 1));
  bend.setFromAxisAngle(kneeAxis, kneeAngle);
  kneeRotation.copy(leg.thighBind).invert().multiply(bend).multiply(leg.shinBind);
  if (weight < 1) {
    hipRotation.slerp(readJoint(pose, leg.hip, original), 1 - weight);
    kneeRotation.slerp(readJoint(pose, leg.knee, original), 1 - weight);
  }
  writeJoint(pose, leg.hip, hipRotation);
  writeJoint(pose, leg.knee, kneeRotation);
}

export function gait(pose, spec, state, speed, direction, dt, px, pz, heading) {
  const footfall = planStep(pose, spec, state, speed, direction, dt, px, pz, heading);
  if (!spec.legs) return footfall;
  crowdWalkPoses.add(pose);
  const weight = state.amp;
  if (weight < .01) return footfall;

  upInHips.copy(down).negate().applyQuaternion(readJoint(pose, P.hips * 3, hipRotation).invert());
  let rise = Math.max(0, .983 * spec.len - (spec.hy + spec.py + pose[RY]));
  const extension = .987 - .006 * Math.cos(2 * state.ph);
  for (let i = 0; i < spec.legs.length; i++) {
    const leg = spec.legs[i];
    // Recover the ankle target from the planner's canonical (-Y) leg.
    const target = targets[i].copy(down).multiplyScalar(leg.ls);
    target.applyQuaternion(readJoint(pose, leg.knee, kneeRotation));
    target.y -= leg.lt;
    target.applyQuaternion(readJoint(pose, leg.hip, hipRotation));

    // The maximum rise is where this ankle would reach its extension
    // limit. Both planted and swinging legs must still reach their target.
    const vertical = target.dot(upInHips);
    const reach = extension * (leg.lt + leg.ls);
    const maxRise = vertical + Math.sqrt(Math.max(0, reach * reach - target.lengthSq() + vertical * vertical));
    rise = Math.min(rise, maxRise);
  }
  rise = Math.max(0, rise) * weight;
  pose[RY] += rise;
  for (let i = 0; i < spec.legs.length; i++) {
    solveLeg(pose, spec.legs[i], targets[i].addScaledVector(upInHips, -rise), weight);
  }
  return footfall;
}
