import {Net} from 'dwg-original/src/net/net.js?native';
import {roster} from './roster.js';
const finite = (n) => (Number.isFinite(n) ? n : 0);
export class FrontRoom extends Net {
  constructor(battle, onData, onLeave) {
    super({
      mode: 'front',
      onGuestJoined() {},
      onGuestLeft: (slot) => this.detach(slot),
      onHostLeft: onLeave,
      onNet: onData,
    });
    this.battle = battle;
    this.slots = new Map();
    this.controls = new Map();
  }
  hookRecorders() {} // This mode sends its own compact battlefield snapshot.
  detach(slot) {
    const i = this.slots.get(slot);
    if (i !== undefined) {
      this.battle.release(i);
      this.controls.delete(i);
      this.slots.delete(slot);
    }
  }
  onGuestData(conn, d) {
    const slot = this.guests.find((g) => g.conn === conn)?.slot;
    if (!slot || !d) return;
    if (d.y === 'front-pick' && !this.slots.has(slot)) {
      const u = roster.get(d.id);
      if (!u) return;
      const a = this.battle.assign(u.team, u.id, slot);
      this.slots.set(slot, a.i);
      conn.send({y: 'front-slot', i: a.i});
      if (this.battle.winner !== null) this.publish([]);
    } else if (d.y === 'front-input' && this.slots.has(slot)) {
      this.controls.set(this.slots.get(slot), {
        mx: finite(d.mx),
        mz: finite(d.mz),
        yaw: finite(d.yaw),
        pitch: finite(d.pitch),
        pick: roster.has(d.pick) ? d.pick : undefined,
        fire: !!d.fire,
        melee: !!d.melee,
        guard: !!d.guard,
        special: !!d.special,
        boost: !!d.boost,
        lift: !!d.lift,
      });
    }
  }
  publish(events) {
    if (!this.guests.length) return;
    const s = snapshot(this.battle, events);
    for (const {conn} of this.guests) if (conn.open && (s.winner !== null || Net.backlog(conn) < 65536)) conn.send(s);
  }
}
export function snapshot(b, events) {
  const rows = new Int16Array(b.actors.length * 12),
    humans = [];
  for (const a of b.actors) {
    rows.set(
      [
        a.x * 32,
        a.y * 32,
        a.z * 32,
        Math.atan2(Math.sin(a.yaw), Math.cos(a.yaw)) * 1000,
        a.hp,
        a.dead * 100,
        a.vx * 100,
        a.vz * 100,
        a.swing * 100,
        a.shot * 100,
        a.energy * 10,
        a.combo || 0,
      ],
      a.i * 12
    );
    if (a.human) humans.push([a.i, a.id, a.kills, Math.round(a.sp), a.volley, Number(a.guard)]);
  }
  const aces = b.actors.filter((a) => a.ace && !a.human).map((a) => [a.i, a.id]);
  return {
    y: 'front-world',
    rows,
    humans,
    aces,
    bases: b.bases,
    points: b.points,
    left: b.left,
    winner: b.winner,
    events,
  };
}
export function receive(b, s) {
  if (s.rows instanceof ArrayBuffer) s.rows = new Int16Array(s.rows);
  if (!s.rows || s.rows.length !== b.actors.length * 12) return;
  const now = performance.now() / 1000;
  b.frameGap = b.lastSnapshot ? Math.max(0.065, Math.min(0.45, now - b.lastSnapshot)) : 0.16;
  b.lastSnapshot = now;
  for (const a of b.actors) {
    const i = a.i * 12,
      r = s.rows;
    a.x = r[i] / 32;
    a.y = r[i + 1] / 32;
    a.z = r[i + 2] / 32;
    a.yaw = r[i + 3] / 1000;
    a.hp = r[i + 4];
    a.dead = r[i + 5] / 100;
    a.vx = r[i + 6] / 100;
    a.vz = r[i + 7] / 100;
    a.swing = r[i + 8] / 100;
    a.shot = r[i + 9] / 100;
    a.energy = r[i + 10] / 10;
    a.combo = r[i + 11];
    a.human = false;
    a.id = a.defaultId;
  }
  for (const [i, id] of s.aces || []) if (b.actors[i]?.ace && roster.has(id)) b.actors[i].id = id;
  for (const [i, id, k, sp, volley, guard] of s.humans) {
    const a = b.actors[i];
    if (!a || !roster.has(id)) continue;
    a.human = true;
    a.id = id;
    a.maxHp = roster.get(id).kit === 'giant' ? 1700 : 1050;
    a.kills = k;
    a.sp = sp;
    a.volley = volley;
    a.guard = !!guard;
  }
  Object.assign(b, {bases: s.bases, points: s.points, left: s.left, winner: s.winner});
}
