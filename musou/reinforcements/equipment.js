import * as T from 'three';
import {makeArchiveBlade} from '../archive-blades.js';

const steel = new T.MeshStandardMaterial({color: 0x565e64, metalness: 0.65, roughness: 0.4});
const casing = new T.MeshStandardMaterial({color: 0x343c44, metalness: 0.5, roughness: 0.42});
const rim = new T.MeshStandardMaterial({color: 0xa6adb2, metalness: 0.7, roughness: 0.36});
const bore = new T.MeshBasicMaterial({color: 0x0c1015});
const scratch = new T.Vector3(),
  other = new T.Vector3(),
  inverse = new T.Matrix4();
const rotation = new T.Quaternion(),
  basis = new T.Quaternion(),
  undo = new T.Quaternion();
const grips = {
  'zz-gundam': [-0.1, -0.16, 0.15],
  strike: [0, -0.05, 0.07],
  jesta: [-0.03, -0.08, 0.08],
  'gerbera-tetra': [-0.05, -0.1, 0.24],
  bawoo: [0, -0.04, 0.63],
  raiser: [0.01, -0.04, 0.88],
  vigna: [0.08, -0.09, 0.03],
  phenex: [0.07, -0.12, 0.25],
  arios: [-0.03, -0.1, 0.05],
  'arch-destiny': [0.05, -0.12, -0.06],
  qubeley: [0, -0.24, 0.04],
  banshee: [0, -0.12, 0.05],
};
const rifleTypes = {vigna: 'launcher', raiser: 'gn', phenex: 'magnum', 'arch-destiny': 'rifle'};
const names = {
  'barbatos-1': '메이스 투척',
  'barbatos-4': '300mm 활강포',
  vigna: '빔 런처',
  raiser: 'GN 소드 II 라이플',
  phenex: '빔 매그넘',
  'arch-destiny': '빔 라이플',
  arios: 'GN 서브머신건',
  bawoo: '완부 그레네이드 런처',
  titus: '두부 발칸',
  qubeley: '손목 빔 건',
  flauros: '등부 레일건',
  'zz-gundam': '더블 빔 라이플',
  banshee: '암드 아머 BS',
  jesta: '빔 라이플',
  'gerbera-tetra': '빔 머신건',
  strike: '빔 라이플',
  'char-zaku': '자쿠 머신건',
  dom: '자이언트 바주카',
  'rick-dom': '자이언트 바주카',
};
export const gunName = (id, fallback) => names[id] ?? fallback;
function mesh(parent, geometry, material, x, y, z) {
  const o = new T.Mesh(geometry, material);
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}
function socket(parent, x, y, z) {
  const o = new T.Object3D();
  o.name = 'shot-exit';
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}
function barrel(parent, x, y, z, r, length) {
  mesh(parent, new T.CylinderGeometry(r, r * 1.12, length, 12).rotateX(Math.PI / 2), steel, x, y, z + length * 0.5);
  mesh(parent, new T.CylinderGeometry(r * 1.16, r * 1.16, r * 0.65, 14).rotateX(Math.PI / 2), rim, x, y, z + length);
  mesh(parent, new T.CircleGeometry(r * 0.72, 14), bore, x, y, z + length + r * 0.33);
  return socket(parent, x, y, z + length + r * 0.34);
}
function handMount(hand, position) {
  const mount = new T.Group();
  mount.position.fromArray(position);
  mount.scale.setScalar(1 / hand.getWorldScale(scratch).y);
  hand.add(mount);
  return mount;
}
// Fit a physical port into the actual shell surface, including angled temples
// and forearms. The same terminal node is used by the muzzle flash and the shot.
function insetPort(joint, sideY, upY, radius) {
  const boxes = new T.Box3(),
    meshes = [];
  joint.updateWorldMatrix(true, true);
  inverse.copy(joint.matrixWorld).invert();
  joint.traverse((n) => {
    if (!n.isMesh || n.userData.combatFx) return;
    for (let p = n.parent; p !== joint; p = p.parent)
      if (['hand', 'handL', 'HandR', 'HandL', 'head', 'torso'].includes(p.name)) return;
    if (!n.geometry.boundingBox) n.geometry.computeBoundingBox();
    boxes.union(n.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, n.matrixWorld)));
    meshes.push(n);
  });
  const point = new T.Vector3(
    T.MathUtils.lerp(boxes.min.x, boxes.max.x, sideY),
    T.MathUtils.lerp(boxes.min.y, boxes.max.y, upY),
    boxes.max.z + 0.4
  );
  const ray = new T.Raycaster(
    joint.localToWorld(point.clone()),
    new T.Vector3(0, 0, -1).applyQuaternion(joint.getWorldQuaternion(rotation))
  );
  const hit = ray.intersectObjects(meshes, false)[0];
  if (hit) joint.worldToLocal(point.copy(hit.point));
  else point.z = boxes.max.z;
  const mount = handMount(joint, point.toArray());
  return barrel(mount, 0, 0, -radius * 1.4, radius, radius * 2.15);
}
function rifle(mount, kind) {
  const body = new T.Group();
  body.name = 'carriedRifle';
  mount.add(body);
  const wide = kind === 'magnum' ? 0.19 : 0.15,
    long = kind === 'launcher' ? 1.16 : 0.78;
  mesh(body, new T.BoxGeometry(wide, 0.22, 0.58), casing, 0, 0.13, 0.12);
  mesh(body, new T.BoxGeometry(wide * 0.72, 0.17, 0.31), steel, 0, 0.12, -0.29);
  mesh(body, new T.BoxGeometry(0.075, 0.26, 0.105), casing, 0, -0.03, 0.025).rotation.x = -0.18;
  mesh(body, new T.BoxGeometry(wide * 0.8, 0.15, long * 0.62), steel, 0, 0.13, 0.48);
  if (kind === 'gn') {
    const shape = new T.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(0.98, 0.08);
    shape.lineTo(0.25, -0.09);
    shape.lineTo(0, -0.11);
    shape.closePath();
    const blade = mesh(body, new T.ExtrudeGeometry(shape, {depth: 0.036, bevelEnabled: false}), rim, 0, 0.05, 0.12);
    blade.rotation.y = -Math.PI / 2;
  } else mesh(body, new T.BoxGeometry(0.085, 0.085, 0.24), steel, 0, 0.275, 0.13);
  const exit = barrel(body, 0, 0.13, 0.4, 0.055, long);
  return {body, exit};
}
// The smoothbore is supported by a backpack arm; the right hand keeps its mace.
function smoothbore(torso) {
  const base = handMount(torso, [0.36, 0.65, -0.56]);
  mesh(base, new T.BoxGeometry(0.38, 0.15, 0.18), steel, 0.14, 0, 0);
  const pivot = new T.Group();
  pivot.name = 'smoothbore-trunnion';
  pivot.position.set(0.38, 0.09, -0.13);
  base.add(pivot);
  mesh(pivot, new T.CylinderGeometry(0.11, 0.11, 0.29, 12).rotateZ(Math.PI / 2), rim, 0, 0, 0);
  const slide = new T.Group();
  pivot.add(slide);
  mesh(slide, new T.BoxGeometry(0.22, 0.26, 0.76), casing, 0, 0, -0.02);
  mesh(slide, new T.BoxGeometry(0.14, 0.3, 0.36), steel, 0, -0.06, -0.34);
  mesh(slide, new T.BoxGeometry(0.26, 0.14, 0.52), steel, 0, 0.02, 0.47);
  const port = barrel(slide, 0, 0.025, 0.65, 0.067, 1.17);
  const rest = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), 1.68);
  const desired = new T.Quaternion(),
    parentQ = new T.Quaternion(),
    localDir = new T.Vector3(),
    z = new T.Vector3(0, 0, 1);
  pivot.quaternion.copy(rest);
  let open = 0;
  function aim(dir, weight) {
    pivot.parent.getWorldQuaternion(parentQ).invert();
    localDir.copy(dir).applyQuaternion(parentQ).normalize();
    desired.setFromUnitVectors(z, localDir);
    pivot.quaternion.slerp(desired, weight);
    pivot.updateWorldMatrix(false, true);
  }
  return {
    port,
    aim,
    pose(dt, state) {
      const active = state.barrelRaised && !state.intro && !state.guard;
      open = T.MathUtils.damp(open, active ? 1 : 0, active ? 20 : 12, dt);
      pivot.quaternion.slerpQuaternions(rest, desired, open);
      slide.position.z = -0.15 * (state.shot / 0.18);
    },
  };
}
export function fitEquipment(id, model) {
  const j = model.joints,
    hand = j.hand,
    existing = model.root.getObjectByName('carriedRifle');
  const bladeHand = id === 'banshee' ? j.handL : hand;
  const grip = grips[id] && bladeHand ? handMount(bladeHand, grips[id]) : null;
  const cannon = id === 'barbatos-4' ? smoothbore(j.torso) : null;
  let gun = existing,
    ports = model.ports || [];
  const blade = grip && makeArchiveBlade(id === 'raiser' || id === 'arios' ? 'virtue' : 'gundam-mk-ii', 'saber');
  if (blade) {
    blade.name = 'drawn-saber';
    grip.add(blade);
    blade.visible = false;
  }
  if (cannon) ports = [cannon.port];
  else if (rifleTypes[id]) {
    const fitted = rifle(grip, rifleTypes[id]);
    gun = fitted.body;
    ports = [fitted.exit];
  } else if (id === 'titus') {
    ports = [0.22, 0.78].map((x) => insetPort(j.head, x, 0.7, 0.043));
  } else if (id === 'bawoo' || id === 'arios') {
    ports = [j.fArmR, j.fArmL].map((arm, i) => insetPort(arm, i ? 0.68 : 0.32, 0.28, id === 'arios' ? 0.047 : 0.063));
  } else if (id === 'qubeley') {
    ports = [j.hand, j.handL].map((p, i) => insetPort(p, i ? 0.51 : 0.49, 0.31, 0.052));
  }
  const leftMelee = ['char-zaku', 'dom', 'rick-dom', 'banshee'].includes(id);
  const heldLeft = j.handL;
  const arms = leftMelee
    ? ['uArm', 'fArm', 'hand'].map((k) => {
        const right = k === 'hand' ? hand : j[k + 'R'],
          left = k === 'hand' ? heldLeft : j[k + 'L'];
        return {right, left, r: right.quaternion.clone(), l: left.quaternion.clone()};
      })
    : [];
  const stowed = id === 'rick-dom' ? model.root.getObjectByName('Stowed heat saber') : null;
  let heat;
  if (stowed) {
    const mount = handMount(heldLeft, [0, -0.45, 0.24]);
    heat = stowed.clone();
    heat.position.set(0, 0, 0);
    heat.scale.setScalar(0.23);
    // Geometry in the rack is authored in chest space; bring the grip to the palm.
    const rack = new T.Group();
    rack.add(heat);
    heat.position.set(-0.25, -0.94, 0.55);
    mount.add(rack);
    rack.rotation.x = Math.PI * 0.42;
    heat = rack;
    heat.visible = false;
  }
  function equip(state, dt) {
    cannon?.pose(dt, state);
    const cutting = !!state.melee && !state.guard && !state.intro;
    if (blade) blade.visible = cutting;
    if (gun) gun.visible = !cutting;
    if (heat) {
      heat.visible = cutting;
      stowed.visible = !cutting;
    }
    if (leftMelee && cutting) {
      for (const limb of arms) {
        rotation.copy(limb.r).invert().premultiply(limb.right.quaternion);
        rotation.y = -rotation.y;
        rotation.z = -rotation.z;
        limb.left.quaternion.copy(rotation).multiply(limb.l);
        limb.right.quaternion.copy(limb.r);
      }
    }
  }
  const mounts = ports.map((port) => {
    for (let p = port; p; p = p.parent) {
      if (p === j.uArmR) return {upper: p, hand: j.hand};
      if (p === j.uArmL) return {upper: p, hand: j.handL};
    }
    return null;
  });
  function aim(dir, weight, side = 0) {
    if (cannon) return cannon.aim(dir, weight);
    const index = side % ports.length,
      arm = mounts[index];
    if (!arm || weight <= 0 || blade?.visible) return;
    const {upper, hand} = arm,
      port = ports[index];
    if (port.name === 'shot-exit') port.getWorldDirection(scratch);
    else scratch.copy(port.getWorldPosition(other)).sub(hand.getWorldPosition(other)).normalize();
    rotation.setFromUnitVectors(scratch, other.copy(dir).normalize());
    upper.parent.getWorldQuaternion(basis);
    rotation.premultiply(undo.copy(basis).invert()).multiply(basis).multiply(upper.quaternion);
    upper.quaternion.slerp(rotation, weight);
    upper.updateWorldMatrix(false, true);
  }
  return {ports, gun, blade, equip, aim};
}
