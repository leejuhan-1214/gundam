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

export function poseBoots(rig, walking, dt, deckLift = 0, reset = false, easeStep = false) {
  let lowest = Infinity;
  for (const foot of rig.boots) {
    if (walking) {
      foot.getWorldPosition(ankle);
      const clearance = ankle.y - rig.root.position.y - rig.soleDepth;
      lowest = Math.min(lowest, clearance);
      const level = levelRotation(foot.parent.getWorldQuaternion(rotation), clearance);
      if (easeStep && dt > 0) foot.quaternion.rotateTowards(level, 17 * dt);
      else foot.quaternion.copy(level);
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

const supportCache = new WeakMap();
// Use a bounding-box test to reject raised limbs, then the indexed source
// vertices to locate the exact lowest shell surface of the remaining parts.
export function floorHeight(parts) {
  let floor=Infinity;
  for (const mesh of parts) {
    const node=mesh.parent;
    if (!node.visible || !mesh.visible) continue;
    const g=mesh.geometry, a=g.attributes.position, {min,max}=g.boundingBox;
    const e=mesh.matrixWorld.elements,x=e[1],y=e[5],z=e[9],w=e[13];
    const lowerBound=w+x*(x<0?max.x:min.x)+y*(y<0?max.y:min.y)+z*(z<0?max.z:min.z);
    if (lowerBound>=floor) continue;
    const last=supportCache.get(g);
    if (last!==undefined) floor=Math.min(floor,w+x*a.getX(last)+y*a.getY(last)+z*a.getZ(last));
    if (floor-lowerBound<1e-6) continue;
    let low=floor-w;
    for (let i=0;i<a.count;i++) {
      const h=x*a.getX(i)+y*a.getY(i)+z*a.getZ(i);
      if (h<low) {low=h;supportCache.set(g,i);}
    }
    floor=Math.min(floor,w+low);
  }
  return Number.isFinite(floor) ? floor : 0;
}
