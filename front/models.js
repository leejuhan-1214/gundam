import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {ROSTER} from '../musou/roster.js';
import {waitForArchiveRig} from '../musou/archive-rig.js';
import {createUnits, preloadZaku} from '../units.js';
import {createAirframes} from '../support-airframes.js';
import {getStoryCarrier} from '../ambient-craft.js';
import {createWhiteBase} from '../white-base.js';
import {createPilot} from '../motion.js';
import {poseGuard, showGuard} from '../musou/shield-guard.js';
import {RIFLE_MUZZLE} from '../weapon-aim.js';
import {casts} from './casts.js';
import {height, flying, roster, closeKits} from './roster.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),
  cache = new Map();
const models = createUnits(T),
  planes = createAirframes(T);
const url = (file) => new URL(file + (file.startsWith('./models/') ? '?v=8e4f4a9e056e' : ''), import.meta.url).href;
const nativeById = new Map(ROSTER.map((s) => [s.id, s]));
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
export async function supportModel(id) {
  let body, size;
  if (id === 'white-base') {
    body = await createWhiteBase(T).ready;
    size = 30;
  } else if (id === 'musai') {
    body = (await asset('./models/musai.glb')).clone();
    body.rotation.y = Math.PI / 2;
    size = 30;
  } else if (id === 'archangel') {
    body = (await asset('./models/archangel.glb')).clone();
    body.rotation.y = Math.PI;
    size = 27;
  } else if (id === 'haro') {
    body = (await asset('./models/haro.glb')).clone();
    size = 0.85;
  } else if (id === 'gaw') {
    body = getStoryCarrier(T, {}).clone(true);
    size = 26;
  } else {
    body = planes[id].clone(true);
    size = id === 'medea' ? 17 : 8;
  }
  return fit(body, size, true);
}
function activeModel(game, entry) {
  const h = new entry.cls(game);
  h.deployOnGround(0, 0);
  game.scene.remove(h.rig.root);
  const root = fit(h.rig.root, height(entry.id)),
    sample = h.pose.slice();
  const tank = entry.id === 'guntank';
  function pose(dt, a) {
    const speed = Math.hypot(a.vx, a.vz);
    h.heading = 0;
    h.stateT += dt;
    h.footDt = dt;
    h.vel.set(0, 0, speed);
    h.aimYaw = 0;
    if (a.guard) {
      h.state = 'braced';
      poseGuard(h, dt);
      h.rig.applyPose(h.pose);
      showGuard(h);
      return;
    }
    if (h.shieldGuard?.shield) h.shieldGuard.shield.visible = false;
    if (tank) {
      h.state = 'move';
      h.recoil = a.shot * 4;
      h.pitchKick = a.shot * 4;
      h.applyVisuals(dt);
      return;
    }
    const melee = a.swing > 0,
      name = melee ? 'N' + (1 + ((a.combo || 0) % 3)) : 'C1';
    const move = h.moves[name] || h.moves.N1;
    const t = melee
      ? (1 - a.swing / 0.56) * move.dur
      : Math.min(move.dur * 0.72, 0.12 + Math.max(0, 0.18 - a.shot) * 0.24);
    h.move = move;
    h.moveName = name;
    h.moveT = t;
    h.state = 'attack';
    h.wpn = move.wpn?.[0]?.[1] ?? (move.saber ? 'saber' : null);
    for (const [time, weapon] of move.wpn || []) if (time <= t) h.wpn = weapon;
    if (h.profile && !melee) h.wpn = h.profile.rangedWeapon;
    if (h.gaitSpec) {
      h.state = 'move';
      h.locomotion(dt, speed, 0);
    } else h.pose.set(h.stance);
    move.clip?.sample(t, sample);
    // Keep stance-foot anchors during fire. Layer only the upper body's firing pose.
    if (melee) h.pose.set(sample);
    else
      for (const key of ['head', 'torso', 'uArmR', 'uArmL', 'fArmR', 'fArmL', 'hand']) {
        const k = channels[key] * 3;
        for (let j = 0; j < 3; j++) h.pose[k + j] = sample[k + j];
      }
    if (a.volley && ['hi-nu', 'sazabi'].includes(entry.id)) {
      h.wpn = 'remote';
      h.state = 'musou';
    } else h.state = 'attack';
    h.flameK = speed > 10 ? 0.85 : 0;
    if (speed > 10) h.thrustAt = game.time;
    h.applyVisuals(dt);
  }
  return {
    root,
    pose,
    muzzle(out) {
      return tank ? h.muzzle('shell', 0, out) : h.muzzle(out);
    },
  };
}
import {P as channels} from 'dwg-original/src/core/rig.js';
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
    root.add(pod);
    pods.push(pod);
  }
  let phase = 0,
    spread = 0;
  return {
    root,
    remoteMuzzle: (out, n) => pods[n % pods.length].localToWorld(out.set(0, 0.16, 0)),
    muzzle: (out) => joint('HandR').localToWorld(out.set(0, -0.36, 0.03)),
    pose(dt, a) {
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
        const s = i ? 1 : -1,
          cycle = Math.sin(phase + i * Math.PI) * motion;
        joint('Wing' + side).rotation.z = soft(
          joint('Wing' + side).rotation.z,
          s * (motion * 0.1 + a.shot * 0.9 + a.swing * 0.25),
          dt
        );
        joint('Thigh' + side).rotation.x = cycle * 0.28;
        joint('Shin' + side).rotation.x = Math.max(0, -cycle) * 0.38;
        joint('Foot' + side).rotation.x = -cycle * 0.16;
        joint('UpperArm' + side).rotation.x = soft(
          joint('UpperArm' + side).rotation.x,
          -0.65 + (i ? 0.18 : -0.18) * cycle - a.shot * 1.7 - a.swing * 0.8,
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
  const hipY = bone.hips.position.y;
  const soles = ['footR', 'footL'].map((name) => {
    const foot = bone[name],
      local = bounds(foot).getCenter(new T.Vector3());
    local.y = bounds(foot).min.y;
    return [foot, foot.worldToLocal(local), new T.Vector3()];
  });
  const startFloor = Math.min(...soles.map(([foot, pt, tmp]) => root.worldToLocal(foot.localToWorld(tmp.copy(pt))).y));
  const kit = roster.get(id).kit,
    heavy = kit === 'mace',
    fist = kit === 'impact',
    blade = kit === 'blade';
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
  const clipRest = new Map();
  for (const clip of swings)
    for (const curve of clip.curves) if (!clipRest.has(curve.target)) clipRest.set(curve.target, curve.target.clone());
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
    heldAim = 0;
  const rings = [];
  if (fist) {
    const geometry = new T.TorusGeometry(1, 0.065, 8, 32),
      glow = new T.MeshBasicMaterial({color: 0xff80e9, transparent: true, opacity: 0.91, depthWrite: false});
    for (const arm of [bone.fArmR, bone.fArmL]) {
      const ring = new T.Mesh(geometry, glow);
      arm.add(ring);
      ring.rotation.x = Math.PI / 2;
      ring.scale.setScalar(0.34 / body.parent.scale.y);
      ring.visible = false;
      rings.push(ring);
    }
  }
  let phase = 0;
  return {
    root,
    muzzle(out) {
      if (emitters.length) return emitters[barrel++ % emitters.length].getWorldPosition(out);
      return (bone.frontImpact || bone.hand).getWorldPosition(out);
    },
    pose(dt, a) {
      const speed = Math.hypot(a.vx, a.vz),
        weight = Math.min(1, speed / 7),
        swing = Math.sin((Math.PI * a.swing) / 0.56);
      for (const [target, rest] of clipRest) target.copy(rest);
      phase += speed * dt * 1.34;
      bone.hips.position.y = hipY;
      const combo = a.combo || 0,
        wind = a.swing > 0 ? Math.cos(Math.PI * (1 - a.swing / 0.56)) * swing : 0;
      const attack = a.swing > 0 || a.volley > 0,
        lead = combo === 2 ? -1 : 1;
      for (const ring of rings) ring.visible = attack;
      for (const [i, s] of ['R', 'L'].entries()) {
        const t = phase + Math.PI * i,
          k = Math.sin(t) * weight;
        bone['thigh' + s].rotation.x = -k * 0.38;
        bone['shin' + s].rotation.x = Math.max(0, k) * 0.58;
        bone['foot' + s].rotation.x = -bone['thigh' + s].rotation.x - bone['shin' + s].rotation.x;
        const right = i === 0,
          active = right || heavy || (fist && combo === 2);
        const extension = active ? (heavy ? 1.65 : fist ? 1.38 : blade ? 1.14 : 0.92) * swing : 0;
        const rest = right && !closeKits.has(kit) ? -0.44 : k * 0.18;
        const upper = bone['uArm' + s],
          fore = bone['fArm' + s];
        upper.rotation.x = soft(upper.rotation.x, a.guard ? -0.98 : rest - (right ? a.shot * 2.6 : 0) - extension, dt);
        upper.rotation.y = soft(
          upper.rotation.y,
          a.guard ? (right ? -0.4 : 0.4) : active ? wind * lead * (blade ? 1.5 : heavy ? 0.75 : 0.52) : 0,
          dt
        );
        upper.rotation.z = soft(
          upper.rotation.z,
          a.guard ? 0 : active ? lead * (combo === 1 ? 0.6 : -0.35) * swing : 0,
          dt
        );
        fore.rotation.x = soft(
          fore.rotation.x,
          a.guard ? -0.92 : right ? -0.24 - (heavy ? 0.65 : 0.36) * swing : -0.16,
          dt
        );
      }
      heldAim = a.shot > 0.03 ? 0.46 : Math.max(0, heldAim - dt);
      if (handPort && heldAim && !a.guard && !a.swing) {
        const upper = bone.uArmR;
        bone.hand.getWorldPosition(origin);
        handPort.getWorldPosition(from).sub(origin).normalize();
        aim.set(0, Math.sin(a.pitch || 0), Math.cos(a.pitch || 0)).applyQuaternion(root.getWorldQuaternion(q));
        upper.parent.getWorldQuaternion(localQ).invert();
        from.applyQuaternion(localQ);
        aim.applyQuaternion(localQ);
        q.setFromUnitVectors(from, aim);
        baseQ.copy(upper.quaternion);
        upper.quaternion.rotateTowards(q.multiply(baseQ), Math.min(1.1, dt * 12));
      }
      bone.torso.rotation.y = wind * lead * (heavy ? 0.92 : 0.72);
      bone.torso.rotation.x = heavy ? swing * 0.2 : 0;
      bone.head.rotation.y = -bone.torso.rotation.y * 0.45;
      if (bone.frontCannonR) {
        for (const cannon of [bone.frontCannonR, bone.frontCannonL])
          cannon.rotation.x = soft(cannon.rotation.x, heldAim || a.volley ? 0.57 : 0, dt);
      }
      if (swings.length && a.swing > 0) {
        const clip = swings[combo % swings.length],
          t = Math.max(0, Math.min(1, 1 - a.swing / 0.56));
        const weight = Math.min(1, t * 10, (1 - t) * 8);
        for (const curve of clip.curves) {
          const values = curve.sample.evaluate(t * clip.duration);
          if (curve.rotation) curve.target.slerp(rotSample.fromArray(values).normalize(), weight);
          else curve.target.lerp(posSample.fromArray(values), weight);
        }
      }
      const floor = Math.min(...soles.map(([foot, pt, tmp]) => root.worldToLocal(foot.localToWorld(tmp.copy(pt))).y));
      bone.hips.position.y += (startFloor - floor) / body.parent.scale.y;
    },
  };
}
export async function pilotModel(game, id) {
  if (castIds.has(id)) return fieldCast(id);
  if (id === 'qubeley') return qubeley();
  const entry = nativeById.get(id);
  if (entry) {
    if (entry.archive) await waitForArchiveRig(id);
    return activeModel(game, entry);
  }
  if (id === 'core-fighter') {
    const body = planes.fighter.clone(true),
      root = fit(body, 6.5, true);
    return {
      root,
      muzzle: (out) => root.localToWorld(out.set(0, 0.7, 3)),
      pose(dt, a) {
        body.rotation.z = soft(body.rotation.z, -(a.vx * Math.cos(a.yaw) - a.vz * Math.sin(a.yaw)) * 0.024, dt);
      },
    };
  }
  if (id === 'g3') {
    const body = (await asset('../assets/gundam.glb')).clone(true);
    const paint = await new T.TextureLoader().loadAsync(url('../assets/g3-paint.webp'));
    body.traverse((o) => {
      if (o.isMesh && o.material.map) {
        paint.flipY = o.material.map.flipY;
        paint.colorSpace = o.material.map.colorSpace;
        o.material = o.material.clone();
        o.material.map = paint;
      }
    });
    const pilot = createPilot(T, body),
      root = fit(body, height(id)),
      muzzle = body.getObjectByName('BeamRifle');
    return {
      root,
      muzzle: (out) => muzzle.localToWorld(out.fromArray(RIFLE_MUZZLE)),
      pose(dt, a) {
        pilot.update(dt, {speed: Math.min(1, Math.hypot(a.vx, a.vz) / 10), boost: a.y > 1, fire: a.shot > 0});
      },
    };
  }
  if (!(await preloadZaku(T, loader, [id]))) throw Error(id + ' 모델을 불러오지 못했습니다.');
  const unit = models.createEnemy(id),
    root = fit(unit.group, height(id));
  return {
    root,
    muzzle: (out) => unit.muzzle.getWorldPosition(out),
    pose(dt, a) {
      unit.update(dt, {
        speed: Math.hypot(a.vx, a.vz),
        aim: {pitch: a.pitch || 0, yaw: 0},
        shot: a.shot / 0.18,
        melee: Math.sin((Math.PI * a.swing) / 0.56),
        boost: Math.hypot(a.vx, a.vz) > 10,
        airborne: a.y > 0.2 || flying.has(id),
      });
    },
  };
}
