import {MathUtils, Quaternion, Vector3} from 'three';

export const crowdWalkPoses = new WeakSet();
const up = new Vector3(0, 1, 0), normal = new Vector3(), ankle = new Vector3();
const rotation = new Quaternion(), correction = new Quaternion(), identity = new Quaternion();

function levelRotation(orientation, clearance) {
  normal.copy(up).applyQuaternion(orientation.invert());
  correction.setFromUnitVectors(up, normal);
  // Hold the loaded sole flat. Let the lifted boot follow some shin pitch.
  return correction.slerp(identity, .38 * MathUtils.smoothstep(clearance, .025, .22));
}

export function soleDepth(def) {
  const shoe = def._geoms.footR?.solid;
  if (!shoe) return 0;
  if (!shoe.boundingBox) shoe.computeBoundingBox();
  return -shoe.boundingBox.min.y;
}

export function poseBoots(rig, walking, dt, deckLift = 0, reset = false) {
  let lowest = Infinity;
  for (const foot of rig.boots) {
    if (walking) {
      foot.getWorldPosition(ankle);
      const clearance = ankle.y - rig.root.position.y - rig.soleDepth;
      lowest = Math.min(lowest, clearance);
      foot.quaternion.copy(levelRotation(foot.parent.getWorldQuaternion(rotation), clearance));
    } else if (reset) {
      foot.quaternion.identity();
    } else {
      foot.quaternion.slerp(identity, 1 - Math.exp(-18 * dt));
    }
  }
  if (lowest + deckLift < 0) rig.nodes.hips.position.y -= lowest + deckLift;
}

const scale = new Vector3(), parentRotation = new Quaternion();
export function levelInstance(rig, slot, groundY, size) {
  for (const foot of rig.boots) {
    const matrix = rig.world[foot.name];
    matrix.decompose(ankle, rotation, scale);
    const clearance = (ankle.y - groundY) / size - rig.soleDepth;
    const flat = levelRotation(parentRotation.copy(rotation), clearance);
    matrix.compose(ankle, rotation.multiply(flat), scale);
    foot.solid.setMatrixAt(slot, matrix);
    foot.glow?.setMatrixAt(slot, matrix);
  }
}
