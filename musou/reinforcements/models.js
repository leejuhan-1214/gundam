import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '../../vendor/meshopt_decoder.mjs';
import {createUnits, preloadZaku} from '../../units.js';
import {floorHeight} from '../footing.js';
import {bindMotion} from './animation.js';
import {casts} from './casts.js';
import {height, hoverSuits, roster} from './roster.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),
  cache = new Map();
let models;
const url = (file) => new URL(file + (file.startsWith('./models/') ? '?v=341141503d96' : ''), import.meta.url).href;
const v = new T.Vector3(),
  box = new T.Box3(),
  part = new T.Box3();
function asset(path) {
  if (!cache.has(path))
    cache.set(
      path,
      loader
        .loadAsync(url(path))
        .then((g) => {
          g.scene.animations = g.animations;
          return g.scene;
        })
        .catch((e) => {
          cache.delete(path);
          throw e;
        })
    );
  return cache.get(path);
}
export function bounds(root) {
  root.updateWorldMatrix(true, true);
  box.makeEmpty();
  root.traverseVisible((o) => {
    if (o.isMesh && !o.userData.combatFx) {
      const g = o.geometry;
      if (!g.boundingBox) g.computeBoundingBox();
      box.union(part.copy(g.boundingBox).applyMatrix4(o.matrixWorld));
    }
  });
  return box.clone();
}
function fit(body, size, longAxis = false) {
  const mesh = new T.Group(),
    mount = new T.Group();
  mount.add(body);
  mesh.add(mount);
  const b = bounds(mount),
    dim = b.getSize(v),
    k = size / (longAxis ? Math.max(dim.x, dim.z) : dim.y);
  mount.scale.setScalar(k);
  mount.position.set((-(b.min.x + b.max.x) * k) / 2, -b.min.y * k, (-(b.min.z + b.max.z) * k) / 2);
  return mesh;
}
const supportSizes = {musai: 30, archangel: 27, haro: 0.85};
export async function supportModel(id) {
  const body = (await asset('./models/' + id + '.glb')).clone(true);
  if (id === 'musai') body.rotation.y = Math.PI / 2;
  if (id === 'archangel') body.rotation.y = Math.PI;
  return fit(body, supportSizes[id], true);
}
const soft = (n, to, dt) => n + (to - n) * (1 - Math.exp(-9 * dt));
async function qubeley() {
  const body = (await asset('./models/qubeley.glb')).clone(true),
    root = fit(body, height('qubeley')),
    joint = (n) => body.getObjectByName(n);
  const tail = joint('Tail'),
    pods = [],
    socket = new T.Vector3(),
    pink = new T.MeshStandardMaterial({color: 0xa33158, metalness: 0.46, roughness: 0.33});
  const shell = new T.CylinderGeometry(0.06, 0.11, 0.2, 10),
    nozzle = new T.CylinderGeometry(0.043, 0.048, 0.055, 9);
  const light = new T.MeshBasicMaterial({color: 0xffccf4});
  for (let i = 0; i < 6; i++) {
    const pod = new T.Group(),
      cone = new T.Mesh(shell, pink),
      port = new T.Mesh(nozzle, light);
    port.position.y = 0.12;
    pod.add(cone, port);
    pod.visible = false;
    pod.userData.combatFx = true;
    root.add(pod);
    pods.push(pod);
  }
  let phase = 0,
    spread = 0;
  return {
    root,
    remoteMuzzle: (out, n) => pods[n % pods.length].localToWorld(out.set(0, 0.16, 0)),
    muzzle: (out) => joint('HandR').localToWorld(out.set(0, -0.36, 0.03)),
    joints: namedJoints(body, 'qubeley'),
    equipment(dt, a) {
      const speed = Math.hypot(a.vx, a.vz),
        motion = Math.min(1, speed / 8);
      phase += dt * (3.3 + speed * 0.48);
      spread = soft(spread, a.volley ? 1 : 0, dt);
      root.worldToLocal(tail.getWorldPosition(socket));
      for (const [i, pod] of pods.entries()) {
        const side = i % 2 ? 1 : -1,
          slot = Math.floor(i / 2),
          angle = phase * 0.43 + i;
        pod.position.copy(socket);
        pod.position.x += side * (0.11 + slot * 0.095 + spread * (1.5 + slot * 0.47));
        pod.position.y += spread * (1 + 0.45 * Math.sin(angle));
        pod.position.z += -0.23 - slot * 0.12 + spread * (0.75 + 1.15 * Math.cos(angle));
        pod.rotation.x = spread * 1.5;
        pod.visible = spread > 0.035;
      }
      for (const [i, side] of ['R', 'L'].entries()) {
        const s = i ? 1 : -1;
        joint('Wing' + side).rotation.z = soft(
          joint('Wing' + side).rotation.z,
          s * (motion * 0.12 + a.shot * 0.9 + a.swing * 0.25 + spread * 0.38),
          dt
        );
      }
    },
  };
}
// The adapted casts retain the artist's geometry and texture coordinates. Each
// shell is parented to its own fitted shoulder, wrist, hip, knee or ankle.
const castPorts = {
  'zz-gundam': ['hand', [-1.286, -1.472, 1.135], [-0.845, -1.685, 1.258]],
  banshee: ['fArmR', [-0.304, -2.021, 0.594]],
  jesta: ['hand', [-0.028, -0.829, 0.553]],
  'gerbera-tetra': ['hand', [-0.614, -1.534, 1.349]],
};
const castIds = new Set(['bawoo', 'vigna', 'phenex', 'arios', 'raiser', ...casts.map((row) => row[0])]);
async function fieldCast(id) {
  const body = (await asset('./models/' + id + '.glb')).clone(true),
    root = fit(body, height(id));
  const bone = {};
  body.traverse((node) => {
    bone[node.name] = node;
  });
  const fist = roster.get(id).kit === 'impact';
  const swings = body.animations
    .filter((clip) => clip.name.startsWith('frontAttack'))
    .map((clip) => ({
      duration: clip.duration,
      curves: clip.tracks.flatMap((track) => {
        const binding = T.PropertyBinding.parseTrackName(track.name),
          node = bone[binding.nodeName];
        return node && ['quaternion', 'position'].includes(binding.propertyName)
          ? [
              {
                target: node[binding.propertyName],
                sample: track.createInterpolant(),
                rotation: binding.propertyName === 'quaternion',
              },
            ]
          : [];
      }),
    }));
  const translations = new Map();
  for (const clip of swings)
    for (const curve of clip.curves) if (!curve.rotation) translations.set(curve.target, curve.target.clone());
  const rotSample = new T.Quaternion(),
    posSample = new T.Vector3();
  const ports = castPorts[id],
    emitters = [bone.frontMuzzle, bone.frontMuzzle2].filter(Boolean);
  if (ports) {
    for (const pt of ports.slice(1)) {
      const port = new T.Object3D();
      port.position.fromArray(pt);
      bone[ports[0]].add(port);
      emitters.push(port);
    }
  }
  const handPort = emitters.find((port) => {
    for (let n = port; n; n = n.parent) if (n === bone.uArmR) return true;
    return false;
  });
  const from = new T.Vector3(),
    aim = new T.Vector3(),
    origin = new T.Vector3(),
    q = new T.Quaternion(),
    baseQ = new T.Quaternion(),
    localQ = new T.Quaternion();
  let barrel = 0,
    heldAim = 0,
    aimWeight = 0;
  const rings = [];
  if (fist) {
    const geometry = new T.TorusGeometry(1, 0.065, 8, 32),
      glow = new T.MeshBasicMaterial({color: 0xff80e9, transparent: true, opacity: 0.91, depthWrite: false});
    for (const arm of [bone.fArmR, bone.fArmL]) {
      const ring = new T.Mesh(geometry, glow);
      arm.add(ring);
      ring.rotation.x = Math.PI / 2;
      ring.scale.setScalar(0.34 / body.parent.scale.y);
      ring.userData.combatFx = true;
      ring.visible = false;
      rings.push(ring);
    }
  }
  return {
    root,
    joints: bone,
    muzzle(out) {
      if (emitters.length) return emitters[barrel++ % emitters.length].getWorldPosition(out);
      return (bone.frontImpact || bone.hand).getWorldPosition(out);
    },
    mechanisms() {
      for (const [position, rest] of translations) position.copy(rest);
    },
    equipment(dt, a) {
      const attack = a.swing > 0 || a.volley > 0;
      for (const ring of rings) ring.visible = attack;
      heldAim = a.shot > 0.03 ? 0.46 : Math.max(0, heldAim - dt);
      aimWeight = T.MathUtils.damp(aimWeight, a.aiming || heldAim ? 1 : 0, 16, dt);
      if (handPort && aimWeight > 0.005 && !a.guard && !a.swing && !a.intro) {
        const upper = bone.uArmR;
        bone.hand.getWorldPosition(origin);
        handPort.getWorldPosition(from).sub(origin).normalize();
        aim.set(Math.sin(a.aimYaw) * Math.cos(a.pitch), Math.sin(a.pitch), Math.cos(a.aimYaw) * Math.cos(a.pitch));
        upper.parent.getWorldQuaternion(localQ).invert();
        from.applyQuaternion(localQ);
        aim.applyQuaternion(localQ);
        q.setFromUnitVectors(from, aim);
        baseQ.copy(upper.quaternion);
        upper.quaternion.rotateTowards(q.multiply(baseQ), 1.15 * aimWeight);
      }
      if (bone.frontCannonR) {
        for (const cannon of [bone.frontCannonR, bone.frontCannonL])
          cannon.rotation.x = soft(cannon.rotation.x, heldAim || a.volley ? 0.57 : 0, dt);
      }
      if (swings.length && a.swing > 0) {
        const clip = swings[a.combo % swings.length],
          t = Math.max(0, Math.min(1, a.progress));
        const weight = Math.min(1, t * 10, (1 - t) * 8);
        for (const curve of clip.curves) {
          const values = curve.sample.evaluate(t * clip.duration);
          if (curve.rotation) curve.target.slerp(rotSample.fromArray(values).normalize(), weight);
          else curve.target.lerp(posSample.fromArray(values), weight);
        }
      }
    },
  };
}
// Match the source skeleton's own pivot names. Legacy rigs use a side prefix,
// while the imported Blender models use a suffix on each limb.
function namedJoints(body, id) {
  const qubeley = id === 'qubeley',
    zeong = id === 'zeong';
  const get = (n) => body.getObjectByName(n);
  const joints = {hips: get(qubeley ? 'Pelvis' : 'Hip'), torso: get('Chest'), head: get('Head')};
  for (const s of ['R', 'L']) {
    for (const [key, name] of Object.entries({
      uArm: qubeley ? 'UpperArm' : 'Arm',
      fArm: 'Forearm',
      hand: 'Hand',
      thigh: 'Thigh',
      shin: 'Shin',
      foot: 'Foot',
    })) {
      const k = key === 'hand' && s === 'R' ? 'hand' : key + s;
      joints[k] = get(qubeley || zeong ? name + s : s + name);
    }
  }
  return joints;
}

const classic = new Set(['char-zaku', 'char-zgok', 'dom', 'rick-dom', 'zeong']);
async function fieldClassic(id) {
  if (!(await preloadZaku(T, loader, [id]))) throw Error(id + ' 모델을 불러오지 못했습니다.');
  models ??= createUnits(T);
  const unit = models.createEnemy(id),
    root = fit(unit.group, height(id));
  const joints = namedJoints(unit.group, id);
  return {
    root,
    joints,
    muzzle: (out) => unit.muzzle.getWorldPosition(out),
    mechanisms(dt, a) {
      const speed = Math.hypot(a.vx, a.vz);
      unit.update(dt, {
        speed,
        aim: a.volley || a.shot > 0 ? {pitch: a.pitch, yaw: 0} : 0,
        shot: a.shot / 0.18,
        melee: a.swing ? Math.sin(Math.PI * a.progress) : 0,
        boost: a.boost,
        airborne: a.air || id === 'zeong',
        strafe: speed ? (a.vx * Math.cos(a.yaw) - a.vz * Math.sin(a.yaw)) / speed : 0,
      });
    },
  };
}

export async function pilotModel(id) {
  let model;
  if (castIds.has(id)) model = await fieldCast(id);
  else if (id === 'qubeley') model = await qubeley();
  else if (classic.has(id)) model = await fieldClassic(id);
  else throw Error('출격 목록에 없는 기체입니다.');
  const shells = [],
    soles = [];
  const shoes = new Set([model.joints.footR, model.joints.footL].filter(Boolean));
  model.root.traverseVisible((node) => {
    if (!node.isMesh) return;
    let shoe = false;
    for (let p = node; p; p = p.parent) {
      if (p.userData.combatFx) return;
      if (shoes.has(p)) shoe = true;
    }
    if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
    shells.push(node);
    if (shoe) soles.push(node);
  });
  model.floorY = (wholeSuit = false) => {
    model.root.updateWorldMatrix(true, true);
    return floorHeight(wholeSuit || !soles.length ? shells : soles);
  };
  const animate = bindMotion(model.root, model.joints, hoverSuits.has(id), bounds);
  model.pose = (dt, actor, state) => {
    model.mechanisms?.(dt, state);
    animate(dt, actor);
    model.equipment?.(dt, state);
  };
  return model;
}
