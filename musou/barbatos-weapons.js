import * as T from 'three';
import {sceneryLimit} from './zeon-tracers.js';

const axle = new T.Vector3(1, 0, 0);
const handPoint = new T.Vector3(),
  handTurn = new T.Quaternion(),
  spin = new T.Quaternion();
const center = new T.Vector3(0, -0.34, 0.78);

// The throwing copy uses the two original mesh islands (shaft and head).
// Its pivot is inside the weapon so the handle never circles the pilot's wrist in flight.
export class MaceThrow {
  constructor(hero, held) {
    this.hero = hero;
    this.held = held;
    this.flight = hero.own(new T.Group());
    this.flight.name = 'thrown-mace';
    const copy = held.clone(true);
    copy.position.copy(center).negate();
    this.flight.add(copy);
    held.getWorldScale(this.flight.scale);
    this.flight.visible = false;
    if (hero.attached) hero.scene.add(this.flight);
    this.dir = new T.Vector3();
    this.end = new T.Vector3();
    this.startTurn = new T.Quaternion();
    this.returnStart = new T.Vector3();
    this.returnTurn = new T.Quaternion();
    this.reset();
  }
  reset() {
    this.state = 'held';
    this.flight.visible = false;
    this.held.visible = true;
  }
  launch(dir, shot) {
    if (this.state !== 'held') return;
    this.held.localToWorld(this.flight.position.copy(center));
    this.held.getWorldQuaternion(this.startTurn);
    this.flight.quaternion.copy(this.startTurn);
    this.dir.copy(dir);
    this.speed = shot.heavy ? 61 : 54;
    this.remaining = shot.heavy ? 31 : 25;
    this.damage = shot.dmg;
    this.heavy = !!shot.heavy;
    this.travel = 0;
    this.held.visible = false;
    this.flight.visible = true;
    this.state = 'out';
  }
  recall() {
    if (this.state !== 'out') return;
    this.state = 'return';
    this.returnTime = 0;
    this.returnStart.copy(this.flight.position);
    this.returnTurn.copy(this.flight.quaternion);
  }
  update(dt) {
    if (this.state === 'held') return;
    const p = this.flight.position;
    if (this.state === 'return') {
      this.returnTime += dt;
      const t = Math.min(1, this.returnTime / 0.2),
        u = t * t * (3 - 2 * t);
      this.held.localToWorld(handPoint.copy(center));
      this.held.getWorldQuaternion(handTurn);
      p.lerpVectors(this.returnStart, handPoint, u);
      this.flight.quaternion.slerpQuaternions(this.returnTurn, handTurn, u);
      if (t === 1) this.reset();
      return;
    }
    const h = this.hero,
      g = h.game,
      step = Math.min(this.remaining, this.speed * dt);
    const limit = sceneryLimit(g.world, p, this.dir, step);
    this.end.copy(p).addScaledVector(this.dir, limit);
    let contact = null,
      nearest = limit;
    g.combat.beamSweep(p.x, p.y, p.z, this.end.x, this.end.y, this.end.z, 0.46, (enemy, boss) => {
      const at = enemy.pos || enemy;
      const d = this.dir,
        x = p.x - at.x,
        y = p.y - (at.y || 0) - (boss ? 1.8 : 1.7),
        z = p.z - at.z;
      const a = 1 - 0.5 * d.y * d.y,
        b = x * d.x + 0.5 * y * d.y + z * d.z;
      const c = x * x + 0.5 * y * y + z * z - (enemy.radius + 0.46) ** 2;
      const dist = Math.max(0, (-b - Math.sqrt(Math.max(0, b * b - a * c))) / a);
      if (dist <= nearest) {
        nearest = dist;
        contact = {enemy, boss};
      }
    });
    p.addScaledVector(this.dir, nearest);
    this.remaining -= nearest;
    this.travel += nearest;
    this.flight.quaternion.copy(this.startTurn).multiply(spin.setFromAxisAngle(axle, this.travel * 0.71));
    if (contact) {
      const {enemy, boss} = contact,
        id = ++g.projectiles.serial,
        damage = this.damage * g.combat.dmgMul(h);
      const fromX = p.x - this.dir.x,
        fromZ = p.z - this.dir.z;
      const hit = boss
        ? enemy.damage(damage, 4, 1, fromX, fromZ, id, {tap: true})
        : g.crowd.damage(enemy, damage, 4, 1, fromX, fromZ, id, {big: this.heavy});
      if (hit) g.combat.registerHits(1, {big: this.heavy, stop: 1}, h);
      g.fx.sparks(p, 9, 0xffb465, 9);
    }
    if (contact || limit < step || this.remaining < 0.001) this.recall();
  }
  snapshot() {
    return this.flight.visible ? [...this.flight.position.toArray(), ...this.flight.quaternion.toArray()] : null;
  }
  replay(row) {
    if (!row) {
      this.reset();
      return;
    }
    this.held.visible = false;
    this.flight.visible = true;
    this.flight.position.fromArray(row);
    this.flight.quaternion.fromArray(row, 3);
  }
}

export function fireBarbatos(hero, shot) {
  const g = hero.game,
    m = hero.externalModel,
    throwing = shot.kind === 'maceThrow';
  const origin = throwing
    ? m.joints.fieldMace.localToWorld(handPoint.copy(center))
    : m.gear.ports[0].getWorldPosition(handPoint);
  const target = hero.aimAt(hero.aimYaw, throwing ? (shot.heavy ? 31 : 25) : 43, 0.78);
  const at = target?.pos || target,
    dir = new T.Vector3(Math.sin(hero.aimYaw), 0, Math.cos(hero.aimYaw));
  if (at)
    dir
      .set(at.x, (at.y ?? 0) + 1.65, at.z)
      .sub(origin)
      .normalize();
  else if (hero.move?.isAir) dir.y = -0.32;
  dir.normalize();
  if (throwing) {
    hero.maceThrow.launch(dir, shot);
    return;
  }
  hero.gunAim ??= new T.Vector3();
  hero.gunAim.copy(dir);
  m.gear.aim(dir, 1, 0);
  m.gear.ports[0].getWorldPosition(handPoint);
  if (at)
    dir
      .set(at.x, (at.y ?? 0) + 1.65, at.z)
      .sub(handPoint)
      .normalize();
  g.projectiles.shell(hero, handPoint, dir, {
    dmg: shot.dmg,
    speed: 69,
    fuse: 0.68,
    r: shot.heavy ? 3.4 : 2.3,
    kb: shot.heavy ? 7 : 4,
    up: 2.2,
    big: !!shot.heavy,
    sound: 'cboom',
    smoke: 0.2,
  });
  g.fx.muzzle(handPoint, dir, 0xffc07d, shot.heavy ? 1.1 : 0.78);
  g.audio.play('cannon', {at: handPoint, vol: 0.72});
  if (g.local === hero) g.camera.kick(shot.heavy ? 2.4 : 1.2);
}
