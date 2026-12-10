import {fitEquipment} from './equipment.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '../../vendor/meshopt_decoder.mjs';
import {createUnits, preloadZaku} from '../../units.js';
import {floorHeight} from '../footing.js';
import {bindMotion} from './animation.js';
import {casts} from './casts.js';
import {fieldHeight, hoverSuits} from './roster.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),
  cache = new Map();
let models;
const url = (file) => {
  const revision = file === './models/barbatos-1.glb' ? '9ccc797c7fc4' : '66add977151d';
  return new URL(file + '?v=' + revision, import.meta.url).href;
};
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
    root = fit(body, fieldHeight),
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
    root = fit(body, fieldHeight);
  const bone = {};
  body.traverse((node) => {
    bone[node.name] = node;
  });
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
  const barbatos = id === 'barbatos-1' || id === 'barbatos-4';
  let idleTime = 0,
    idleWeight = 0;
  let heldAim = 0;
  return {
    root,
    joints: bone,
    ports: emitters,
    muzzle(out, side = 0) {
      if (emitters.length) return emitters[side % emitters.length].getWorldPosition(out);
      return (bone.frontImpact || bone.hand).getWorldPosition(out);
    },
    mechanisms() {
      for (const [position, rest] of translations) position.copy(rest);
    },
    equipment(dt, a) {
      heldAim = a.aiming || a.shot > 0.03 ? 0.46 : Math.max(0, heldAim - dt);
      if (bone.frontCannonR) {
        for (const cannon of [bone.frontCannonR, bone.frontCannonL])
          cannon.rotation.x = soft(cannon.rotation.x, heldAim || a.volley ? 0.57 : 0, dt);
      }
      if (barbatos) {
        const light = id === 'barbatos-1';
        idleTime += dt * (light ? 2.35 : 1.73);
        const resting = a.resting && !a.guard && !a.intro;
        idleWeight = soft(idleWeight, resting ? 1 : 0, dt);
        if (idleWeight > 0.001 && !a.intro) {
          const breath = Math.sin(idleTime),
            shift = Math.sin(idleTime * 0.46 + 0.3),
            w = idleWeight;
          bone.torso.rotateX(w * ((light ? 0.12 : 0.065) + breath * 0.035));
          bone.torso.rotateZ(w * ((light ? 0.06 : -0.04) + shift * 0.045));
          bone.head.rotateY(w * (shift * 0.12 + (light ? 0.08 : -0.07)));
          bone.head.rotateX(-w * breath * 0.032);
          bone.uArmR.rotateZ(-w * (0.15 + 0.035 * shift));
          bone.fArmR.rotateX(-w * ((light ? 0.32 : 0.5) + 0.055 * breath));
          bone.hand.rotateX(w * (light ? 0.34 : 0.53));
          bone.uArmL.rotateX(-w * ((light ? 0.32 : 0.13) + 0.05 * shift));
          bone.fArmL.rotateX(-w * ((light ? 0.62 : 0.35) + 0.045 * breath));
        }
      }
      if (swings.length && a.swing > 0 && a.sourceSwing) {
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
  const qubeley = id === 'qubeley';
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
      joints[k] = get(qubeley ? name + s : s + name);
    }
  }
  return joints;
}

const classic = new Set(['char-zaku', 'dom', 'rick-dom']);
async function fieldClassic(id) {
  if (!(await preloadZaku(T, loader, [id]))) throw Error(id + ' 모델을 불러오지 못했습니다.');
  models ??= createUnits(T);
  const unit = models.createEnemy(id),
    root = fit(unit.group, fieldHeight);
  const joints = namedJoints(unit.group, id);
  return {
    root,
    joints,
    ports: [unit.muzzle],
    muzzle: (out) => unit.muzzle.getWorldPosition(out),
    mechanisms(dt, a) {
      const speed = Math.hypot(a.vx, a.vz);
      unit.update(dt, {
        speed,
        aim: a.volley || a.shot > 0 ? {pitch: a.pitch, yaw: 0} : 0,
        shot: a.shot / 0.18,
        melee: a.swing ? Math.sin(Math.PI * a.progress) : 0,
        boost: a.boost,
        airborne: a.air,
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
  const gear = (model.gear = fitEquipment(id, model));
  if (gear.ports.length) model.muzzle = (out, side = 0) => gear.ports[side % gear.ports.length].getWorldPosition(out);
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
  const animate = bindMotion(
    model.root,
    model.joints,
    hoverSuits.has(id),
    bounds,
    id === 'barbatos-1' ? 0.24 : id === 'barbatos-4' ? -0.18 : 0
  );
  model.pose = (dt, actor, state) => {
    model.mechanisms?.(dt, state);
    animate(dt, actor);
    model.equipment?.(dt, state);
    gear.equip(state, dt);
    if (state.aiming && !state.melee && !state.intro && (id !== 'barbatos-4' || state.barrelRaised)) {
      const dir = v.set(
        Math.sin(state.aimYaw) * Math.cos(state.pitch),
        Math.sin(state.pitch),
        Math.cos(state.aimYaw) * Math.cos(state.pitch)
      );
      gear.aim(dir, Math.max(actor.gunW || 0, state.shot > 0 ? 1 : 0.65), actor.shotSide);
    }
  };
  return model;
}
