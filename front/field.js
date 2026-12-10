import * as T from 'three';
import {InstancedRig, makePose, P} from '../musou/rig.js';
import {gaitState, gaitSpec, gait} from '../musou/ground-gait.js';
import {gmDef, zakuDef} from '../musou/definitions.js';
import {pilotModel, supportModel} from './models.js';
import {buildBattlefield} from '../musou/campaign-battlefields.js';
import {teamSize, sites, bases, coverRay} from './battle.js';
import {height, flying} from './roster.js';

const hues = [0x54d8ed, 0xff846e],
  steel = 0x455766,
  vector = new T.Vector3(),
  target = new T.Vector3();
const smooth = (dt, n) => 1 - Math.exp(-dt * n);
function mesh(scene, shape, color, x, y, z) {
  const o = new T.Mesh(shape, new T.MeshStandardMaterial({color, roughness: 0.77, metalness: 0.26}));
  o.position.set(x, y, z);
  scene.add(o);
  return o;
}
const cube = new T.BoxGeometry();
function box(scene, x, y, z, w, h, d, color) {
  const o = mesh(scene, cube, color, x, y, z);
  o.scale.set(w, h, d);
  return o;
}
function lamp(scene, x, y, z, r, color) {
  const l = new T.Mesh(new T.SphereGeometry(r, 8, 6), new T.MeshBasicMaterial({color}));
  l.position.set(x, y, z);
  scene.add(l);
  return l;
}
function beacon(scene, site, index) {
  const [x, z] = site;
  const hoop = new T.Mesh(
    new T.RingGeometry(8.75, 9, 64),
    new T.MeshBasicMaterial({color: 0xc8c3a7, side: T.DoubleSide})
  );
  hoop.rotation.x = -Math.PI / 2;
  hoop.position.set(x, 0.085, z);
  scene.add(hoop);
  box(scene, x, 0.35, z, 2, 0.7, 2, steel);
  box(scene, x, 2.1, z, 0.25, 3.8, 0.25, 0x91a5aa);
  const light = lamp(scene, x, 4.2, z, 0.55, 0xffffff);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const c = canvas.getContext('2d');
  c.fillStyle = '#15252d';
  c.fillRect(4, 4, 56, 56);
  c.strokeStyle = '#c5d9d9';
  c.strokeRect(4, 4, 56, 56);
  c.fillStyle = '#fff';
  c.textAlign = 'center';
  c.font = 'bold 44px sans-serif';
  c.fillText('ABC'[index], 32, 48);
  const sign = new T.Sprite(new T.SpriteMaterial({map: new T.CanvasTexture(canvas), transparent: true}));
  sign.position.set(x, 6.2, z);
  sign.scale.set(2.2, 2.2, 1);
  scene.add(sign);
  return (value) => {
    light.material.color.set(value < -0.02 ? hues[0] : value > 0.02 ? hues[1] : 0xe8d79d);
    hoop.material.color.copy(light.material.color);
  };
}
export class Field {
  constructor(game, onError) {
    this.game = game;
    this.onError = onError;
    this.scene = new T.Scene();
    const s = this.scene;
    s.background = new T.Color(0x9baeb6);
    s.fog = new T.FogExp2(0xa5b6ba, 0.0063);
    s.add(new T.HemisphereLight(0xe4f4ff, 0xa5967e, 2.1));
    const sun = new T.DirectionalLight(0xffe9ca, 2.35);
    sun.position.set(-40, 70, 25);
    s.add(sun);
    this.camera = new T.PerspectiveCamera(54, 1, 0.14, 530);
    const terrain = buildBattlefield(game, 'blockade');
    s.add(terrain.group);
    s.fog = terrain.fog;
    s.background = terrain.background;
    this.blocks = terrain.colliders
      .filter((c) => c.x0 < 63 && c.x1 > -63 && c.z0 < 112 && c.z1 > -112)
      .map((c) => [(c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2, c.x1 - c.x0, c.z1 - c.z0, c.h]);
    // Ground contact remains visible below both feet and separates hovering units from the deck.
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const ctx = cv.getContext('2d'),
      grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
    grad.addColorStop(0, '#061018cb');
    grad.addColorStop(0.45, '#0610188a');
    grad.addColorStop(1, '#06101800');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    this.shadow = new T.InstancedMesh(
      new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({map: new T.CanvasTexture(cv), transparent: true, depthWrite: false}),
      teamSize * 2
    );
    this.shadow.frustumCulled = false;
    s.add(this.shadow);
    this.shadowFrame = new T.Object3D();
    this.markers = sites.map((p, i) => beacon(s, p, i));
    this.ships = [];
    for (const [i, id] of ['white-base', 'musai', 'gaw', 'medea', 'shuttle', 'archangel', 'haro'].entries()) {
      supportModel(id)
        .then((m) => {
          const places = [
            [0, 2, bases[0]],
            [0, 2, bases[1]],
            [-50, 23, 47],
            [44, 19, -45],
            [-48, 4, -80],
            [43, 15, -80],
            [-11, 0, -87],
          ];
          m.position.fromArray(places[i]);
          m.rotation.y = i % 2 ? Math.PI : 0;
          s.add(m);
          this.ships.push([m, i, places[i][0]]);
        })
        .catch((e) => onError(id + ' 모델 로드 실패', e));
    }
    for (const z of bases) {
      box(s, 0, 0.24, z, 25, 0.5, 21, 0x405159);
      for (const x of [-10, 10]) box(s, x, 0.52, z, 0.36, 0.1, 19, 0xc9ab62);
    }
    this.banks = [gmDef(), zakuDef()].map((d) => ({
      rig: new InstancedRig(d, teamSize, s),
      spec: gaitSpec(d, 5.4),
      pose: makePose(),
    }));
    this.steps = Array.from({length: teamSize * 2}, () => gaitState());
    this.art = new Map();
    this.spares = new Map();
    this.shots = [];
    this.elapsed = 0;
    this.renderActors = [];
    this.camTo = new T.Vector3();
    this.camAt = new T.Vector3();
    this.resetCamera = true;
  }
  releaseArt(record) {
    if (!record?.model) return;
    const model = record.model;
    this.scene.remove(model.root);
    model.root.visible = false;
    const pool = this.spares.get(record.id) || [];
    pool.push(model);
    this.spares.set(record.id, pool);
  }
  async ensure(actor, retry = false) {
    const old = this.art.get(actor.i);
    if (old?.id === actor.id && !(retry && old.failed)) return old.ready;
    this.releaseArt(old);
    const record = {id: actor.id};
    this.art.set(actor.i, record);
    const spare = this.spares.get(actor.id)?.pop();
    record.ready = (spare ? Promise.resolve(spare) : pilotModel(this.game, actor.id))
      .then((model) => {
        record.model = model;
        if (this.art.get(actor.i) !== record) {
          this.releaseArt(record);
          return;
        }
        model.root.visible = true;
        this.scene.add(model.root);
        return model;
      })
      .catch((e) => {
        record.failed = true;
        throw e;
      });
    return record.ready;
  }
  trace(e, actor) {
    if (e.m) {
      const r = height(actor.id) * 0.82,
        wide = e.sp ? 1.48 : 1;
      const geom = new T.RingGeometry(r * 0.91 * wide, r * wide, 26, 1, -0.99, 1.98),
        mat = new T.MeshBasicMaterial({
          color: e.sp ? 0xff9be8 : 0xffedbc,
          transparent: true,
          opacity: 0.72,
          side: T.DoubleSide,
          depthWrite: false,
        });
      const arc = new T.Mesh(geom, mat);
      arc.rotation.order = 'YXZ';
      arc.rotation.set(-1.2, actor.yaw - Math.PI / 2, (actor.combo - 1) * 0.47, 'YXZ');
      arc.position.set(actor.x, actor.y + height(actor.id) * 0.58, actor.z);
      this.scene.add(arc);
      this.shots.push({beam: arc, t: 0.13});
      return;
    }
    const model = this.art.get(actor.i)?.model;
    const start = new T.Vector3(actor.x, actor.y + height(actor.id) * 0.65, actor.z);
    if (e.sp && model?.remoteMuzzle) model.remoteMuzzle(start, e.n);
    else if (model) model.muzzle(start);
    const end = new T.Vector3(e.x, e.y, e.z),
      delta = end.clone().sub(start);
    const geo = new T.CylinderGeometry(e.sp ? 0.1 : 0.045, e.sp ? 0.14 : 0.075, Math.max(0.08, delta.length()), 5);
    const beam = new T.Mesh(
      geo,
      new T.MeshBasicMaterial({
        color: e.sp ? 0xfc94e7 : actor.team ? 0xffa56c : 0x92edff,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      })
    );
    beam.position.copy(start).lerp(end, 0.5);
    beam.quaternion.setFromUnitVectors(vector.set(0, 1, 0), delta.normalize());
    this.scene.add(beam);
    this.shots.push({beam, t: 0.13});
  }
  render(dt, b, me, yaw, pitch, lobby) {
    const s = this.scene;
    this.elapsed += dt;
    this.game.time += dt;
    for (const [m, i, home] of this.ships)
      if (i === 6) {
        m.position.y = 0.3 + Math.abs(Math.sin(this.elapsed * 2.2)) * 0.42;
        m.rotation.y = this.elapsed * 0.5;
      } else if (i === 2 || i === 3 || i === 5) m.position.x = home + Math.sin(this.elapsed * 0.055 + i) * 13;
    this.markers.forEach((m, i) => m(b.points[i]));
    if (lobby) {
      this.banks.forEach(({rig}) => rig.commit(0));
    }
    const counts = [0, 0];
    let shadows = 0;
    for (const state of lobby ? [me] : b.actors) {
      let a = state;
      if (!lobby && b.lastSnapshot) {
        let vis = this.renderActors[state.i];
        if (!vis) this.renderActors[state.i] = vis = {};
        const snap = vis.id !== state.id || state.dead || vis.dead || Math.hypot(vis.x - state.x, vis.z - state.z) > 9;
        const blend = snap ? 1 : smooth(dt, 2.8 / b.frameGap);
        const x = snap ? state.x : vis.x + (state.x - vis.x) * blend,
          y = snap ? state.y : vis.y + (state.y - vis.y) * blend,
          z = snap ? state.z : vis.z + (state.z - vis.z) * blend;
        const yaw = snap
          ? state.yaw
          : vis.yaw + Math.atan2(Math.sin(state.yaw - vis.yaw), Math.cos(state.yaw - vis.yaw)) * blend;
        Object.assign(vis, state, {x, y, z, yaw});
        a = vis;
        if (a.i === me.i) me = vis;
      }
      if (!a.dead) {
        const f = this.shadowFrame;
        f.scale.set(3.4, 1, 2.25).multiplyScalar(height(a.id) / 4 / (1 + a.y * 0.085));
        f.position.set(a.x, 0.064, a.z);
        f.rotation.y = a.yaw;
        f.updateMatrix();
        this.shadow.setMatrixAt(shadows++, f.matrix);
      }
      if (a.human || a.ace || lobby) {
        const rec = this.art.get(a.i),
          model = rec?.model;
        if (!rec || rec.id !== a.id) {
          this.ensure(a).catch((e) => this.onError(a.id + ' 모델 로드 실패', e));
          continue;
        }
        if (!model) continue;
        const root = model.root;
        root.visible = !a.dead;
        if (a.dead) continue;
        target.set(a.x, a.y + (flying.has(a.id) ? 0.65 : 0), a.z);
        if (!rec.placed || root.position.distanceToSquared(target) > 100) {
          root.position.copy(target);
          root.rotation.y = a.yaw;
          rec.placed = true;
        } else {
          root.position.lerp(target, smooth(dt, 24));
          root.rotation.y +=
            Math.atan2(Math.sin(a.yaw - root.rotation.y), Math.cos(a.yaw - root.rotation.y)) * smooth(dt, 18);
        }
        model.pose(dt, a);
        continue;
      }
      const old = this.art.get(a.i);
      if (old) {
        this.releaseArt(old);
        this.art.delete(a.i);
      }
      if (a.dead) continue;
      const bank = this.banks[a.team],
        pose = bank.pose;
      pose.fill(0);
      gait(pose, bank.spec, this.steps[a.i], Math.hypot(a.vx, a.vz), 0, dt, a.x, a.z, a.yaw);
      pose[P.uArmR * 3] = -0.95 - a.shot;
      pose[P.fArmR * 3] = -0.46;
      bank.rig.set(counts[a.team]++, a.x, a.y, a.z, a.yaw, 1, pose, 1, 1, 1, 1);
    }
    this.shadow.count = shadows;
    this.shadow.instanceMatrix.needsUpdate = true;
    if (!lobby) this.banks.forEach(({rig}, i) => rig.commit(counts[i]));
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const f = this.shots[i];
      f.t -= dt;
      if (f.t <= 0) {
        s.remove(f.beam);
        f.beam.geometry.dispose();
        f.beam.material.dispose();
        this.shots.splice(i, 1);
      } else f.beam.material.opacity = f.t / 0.13;
    }
    const h = height(me.id),
      size = Math.max(1, h / 4),
      co = Math.cos(yaw),
      sn = Math.sin(yaw);
    if (lobby) {
      const t = this.elapsed * 0.12 + me.yaw;
      this.camTo.set(me.x + Math.sin(t + 0.65) * 8.8 * size, me.y + h * 0.82, me.z + Math.cos(t + 0.65) * 8.8 * size);
      this.camAt.set(me.x, me.y + h * 0.52, me.z);
    } else {
      const d = 6.2 * size,
        c = Math.cos(pitch),
        v = Math.sin(pitch);
      this.camTo.set(me.x - sn * c * d - co * 1.4, me.y + h * 0.74 + 1.25 - v * d, me.z - co * c * d + sn * 1.4);
      this.camTo.y = Math.max(0.8, this.camTo.y);
      target.set(me.x, me.y + h * 0.7, me.z);
      const offset = vector.copy(this.camTo).sub(target),
        length = offset.length();
      offset.normalize();
      const safe = coverRay(this.blocks, target.x, target.y, target.z, offset.x, offset.y, offset.z, length);
      if (safe < length) {
        this.camTo.copy(target).addScaledVector(offset, Math.max(0.22, safe - 0.28));
        this.resetCamera = true;
      }
      this.camAt.copy(this.camTo).add(vector.set(sn * c, v, co * c).multiplyScalar(70));
    }
    this.camera.position.lerp(this.camTo, this.resetCamera ? 1 : smooth(dt, lobby ? 14 : 23));
    this.resetCamera = false;
    if (lobby) this.camera.lookAt(this.camAt);
    else this.camera.lookAt(vector.copy(this.camera.position).add(this.camAt).sub(this.camTo));
    this.game.renderer.render(s, this.camera);
  }
  aim(actor, b, yaw, pitch) {
    const d = this.camera.getWorldDirection(vector),
      pos = this.camera.position;
    let near = 115;
    for (const a of b.actors) {
      if (a.team === actor.team || a.dead) continue;
      const pt = target.set(a.x, a.y + height(a.id) * 0.52, a.z).sub(pos),
        dist = pt.dot(d);
      if (dist > 0 && dist < near && pt.addScaledVector(d, -dist).length() < Math.max(1.25, height(a.id) * 0.35))
        near = dist;
    }
    const end = target
      .copy(pos)
      .addScaledVector(d, near)
      .sub(vector.set(actor.x, actor.y + height(actor.id) * 0.63, actor.z));
    return [Math.atan2(end.x, end.z), Math.atan2(end.y, Math.hypot(end.x, end.z))];
  }
}
