import {roster, guns, height, closeKits} from './roster.js';
export const teamSize = 51,
  bases = [-98, 98],
  baseMax = 16000;
const aceWings = [
  [
    ['guncannon', 'zz-gundam', 'gundam-f91', 'arios'],
    ['guntank', 'titus', 'jesta', 'raiser'],
    ['gundam', 'hi-nu', 'banshee', 'sd-godmaru'],
  ],
  [
    ['dom', 'gerbera-tetra', 'bawoo', 'sd-huanggai'],
    ['gelgoog', 'sazabi', 'barbatos-4', 'flauros'],
    ['char-zgok', 'qubeley', 'zeong', 'sinanju'],
  ],
];
export const sites = [
  [-26, -40],
  [18, 0],
  [-26, 40],
];
// The field supplies the same cover footprints used to draw its cargo and hangars.
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const distance = (a, x, z) => Math.hypot(a.x - x, a.z - z);
export function blocked(blocks, x, z, margin = 0, altitude = 0) {
  return blocks.some(
    ([cx, cz, w, d, h]) => altitude < h && Math.abs(x - cx) < w / 2 + margin && Math.abs(z - cz) < d / 2 + margin
  );
}
export function coverRay(blocks, x, y, z, dx, dy, dz, range) {
  for (const [cx, cz, w, d, h] of blocks) {
    let near = 0,
      far = range;
    for (const [p, v, a, b] of [
      [x, dx, cx - w / 2, cx + w / 2],
      [y, dy, 0, h],
      [z, dz, cz - d / 2, cz + d / 2],
    ]) {
      if (!v) {
        if (p < a || p > b) {
          far = -1;
          break;
        }
        continue;
      }
      const u = (a - p) / v,
        t = (b - p) / v;
      near = Math.max(near, Math.min(u, t));
      far = Math.min(far, Math.max(u, t));
    }
    if (near <= far) range = near;
  }
  return range;
}
function spawn(a) {
  const lane = a.i % teamSize,
    sign = a.team ? 1 : -1;
  a.x = ((lane % 9) - 4) * 3.4;
  a.z = bases[a.team] - sign * (9 + Math.floor(lane / 9) * 2.8);
  a.y = 0;
  a.vy = 0;
  a.yaw = a.team ? Math.PI : 0;
  a.hp = a.maxHp;
  a.energy = 100;
  a.dry = false;
  a.sp = 100;
  a.volley = 0;
  a.beat = 0;
  a.cool = 0.3;
  a.swing = 0;
  a.shot = 0;
  a.dead = 0;
  a.vx = a.vz = 0;
  a.guard = false;
}
function configure(a, id) {
  a.id = id;
  a.maxHp = roster.get(id).kit === 'giant' ? 1700 : 1050;
  spawn(a);
}
export class Battle {
  constructor() {
    this.blocks = [];
    this.bases = [baseMax, baseMax];
    this.points = [-1, 0, 1];
    this.left = 480;
    this.winner = null;
    this.clock = 0;
    this.events = [];
    this.seq = 0;
    this.actors = Array.from({length: 2 * teamSize}, (_, i) => {
      const team = Number(i >= teamSize),
        a = {i, team, human: false, kills: 0, think: 0, target: -1};
      a.wing = aceWings[team][(i % teamSize) - 7];
      a.sorties = 0;
      const ace = a.wing?.[0];
      a.ace = !!ace;
      a.defaultId = ace || (team ? 'zaku' : 'gm');
      configure(a, a.defaultId);
      return a;
    });
  }
  assign(team, id, slot) {
    if (!roster.has(id) || roster.get(id).team !== team) return null;
    const a = this.actors[team * teamSize + slot];
    if (!a) return null;
    a.human = true;
    a.kills = 0;
    configure(a, id);
    return a;
  }
  release(i) {
    const a = this.actors[i];
    if (a) {
      a.human = false;
      configure(a, a.defaultId);
    }
  }
  strike(a, yaw, pitch, melee, special = false) {
    const kit = roster.get(a.id).kit,
      inClose = closeKits.has(kit);
    const [, power, delay, reach] = guns[kit];
    const slash = melee || inClose;
    const dx = Math.sin(yaw) * Math.cos(pitch),
      dz = Math.cos(yaw) * Math.cos(pitch),
      dy = Math.sin(pitch);
    const y = a.y + height(a.id) * 0.63,
      range = slash ? (special ? reach * 1.5 : inClose ? reach : 6) : reach;
    let end = coverRay(this.blocks, a.x, y, a.z, dx, dy, dz, range),
      victim,
      base = false;
    for (const b of this.actors) {
      if (b.team === a.team || b.dead) continue;
      const x = b.x - a.x,
        z = b.z - a.z,
        v = b.y + height(b.id) * 0.52 - y,
        along = x * dx + v * dy + z * dz;
      if (along <= 0 || along > end) continue;
      const r = slash ? 3.5 : Math.max(1.2, height(b.id) * 0.35);
      if ((x - dx * along) ** 2 + (v - dy * along) ** 2 * 0.65 + (z - dz * along) ** 2 > r * r) continue;
      victim = b;
      end = along;
    }
    const enemy = 1 - a.team,
      along = (bases[enemy] - a.z) * dz + -a.x * dx + (5 - y) * dy;
    if (
      along > 0 &&
      along < end &&
      Math.hypot(a.x + dx * along, a.z + dz * along - bases[enemy]) < 8 &&
      Math.abs(y + dy * along - 5) < 6
    ) {
      victim = null;
      base = true;
      end = along;
    }
    const damage = special ? power * 0.6 : melee && !inClose ? 185 : power;
    if (victim) {
      const front = victim.guard && Math.cos(yaw - victim.yaw) < -0.5;
      victim.hp = Math.max(0, victim.hp - damage * (front ? 0.6 : 1));
      if (!victim.hp) {
        victim.dead = 6;
        a.kills++;
      }
    } else if (base) this.bases[enemy] = Math.max(0, this.bases[enemy] - damage);
    a.cool = melee ? 0.74 : delay;
    if (slash) {
      a.swing = 0.56;
      a.combo = ((a.combo || 0) + 1) % 3;
    } else a.shot = 0.18;
    if (a.human || victim?.human || a.i % 4 === 0)
      this.events.push({
        n: ++this.seq,
        i: a.i,
        x: a.x + dx * end,
        y: y + dy * end,
        z: a.z + dz * end,
        m: slash,
        sp: special,
        hit: !!victim || base,
      });
  }
  bot(a, dt) {
    a.think -= dt;
    if (a.think <= 0) {
      a.think = 0.35 + (a.i % 7) * 0.063;
      let best = 37,
        target = -1;
      for (const b of this.actors) {
        if (b.team === a.team || b.dead) continue;
        const d = distance(a, b.x, b.z);
        if (d < best) {
          best = d;
          target = b.i;
        }
      }
      a.target = target;
      // Squad members disperse around a contested objective instead of occupying one point.
      a.separateX = 0;
      a.separateZ = 0;
      for (const other of this.actors) {
        if (other === a || other.dead) continue;
        const dx = a.x - other.x,
          dz = a.z - other.z,
          d = Math.hypot(dx, dz);
        if (d > 0 && d < 2.6) {
          const f = (2.6 - d) / d;
          a.separateX += dx * f;
          a.separateZ += dz * f;
        }
      }
      let score = Infinity;
      a.objective = -1;
      for (const [j, [x, z]] of sites.entries()) {
        if (this.points[j] * (a.team ? 1 : -1) > 0.97) continue;
        const rating = distance(a, x, z) + (a.i % 5 === j ? 0 : 14);
        if (rating < score) {
          score = rating;
          a.objective = j;
        }
      }
    }
    const b = this.actors[a.target],
      objective = sites[a.objective] || [0, bases[1 - a.team]];
    const x = objective[0] + Math.sin(a.i * 7.1) * 7,
      z = objective[1] + Math.cos(a.i * 5.3) * 6;
    const goalX = b && !b.dead ? b.x : x,
      goalZ = b && !b.dead ? b.z : z;
    const shot = !!(b && !b.dead) || (a.objective < 0 && distance(a, 0, bases[1 - a.team]) < 53);
    const yaw = Math.atan2(goalX - a.x, goalZ - a.z),
      away = distance(a, x, z);
    let mx = away > 4 ? (x - a.x) / away : 0,
      mz = away > 4 ? (z - a.z) / away : 0;
    mx += a.separateX * 0.66;
    mz += a.separateZ * 0.66;
    // Choose a perimeter waypoint while advancing through an obstructed lane.
    for (const [cx, cz, w, d] of this.blocks) {
      if (Math.abs(a.x + mx * 3 - cx) > w * 0.5 + 1.5 || Math.abs(a.z + mz * 3 - cz) > d * 0.5 + 1.5) continue;
      if (Math.abs(a.z - cz) > d * 0.5) {
        mx = a.x > cx ? 1 : -1;
        mz = 0;
      } else {
        mz = a.z > cz ? 1 : -1;
        mx = 0;
      }
      break;
    }
    return {
      mx,
      mz,
      yaw: shot ? yaw : Math.atan2(mx, mz),
      pitch:
        b && !b.dead
          ? Math.atan2(b.y + height(b.id) * 0.52 - a.y - height(a.id) * 0.63, Math.max(1, distance(a, b.x, b.z)))
          : 0,
      fire: shot,
    };
  }
  step(dt, inputs) {
    if (this.winner !== null) return;
    this.clock += dt;
    this.left = Math.max(0, this.left - dt);
    this.events = [];
    const influence = sites.map(() => [0, 0]);
    for (const a of this.actors) {
      if (a.dead) {
        a.dead = Math.max(0, a.dead - dt);
        if (!a.dead) {
          const choice = inputs.get(a.i)?.pick;
          const id =
            a.human && roster.get(choice)?.team === a.team
              ? choice
              : !a.human && a.wing
                ? a.wing[++a.sorties % a.wing.length]
                : a.id;
          configure(a, id);
        }
        continue;
      }
      const p = a.human ? inputs.get(a.i) || {} : this.bot(a, dt);
      a.guard = !!p.guard && !a.volley;
      a.cool = Math.max(0, a.cool - dt);
      a.swing = Math.max(0, a.swing - dt);
      a.shot = Math.max(0, a.shot - dt);
      const dx = Number(p.mx) || 0,
        dz = Number(p.mz) || 0,
        len = Math.max(1, Math.hypot(dx, dz));
      const boosting = !a.guard && p.boost && a.energy > 0 && !a.dry;
      a.energy = clamp(a.energy + (boosting ? -32 : 14) * dt, 0, 100);
      if (!a.energy) a.dry = true;
      if (a.energy >= 25) a.dry = false;
      const speed = (boosting ? 17 : a.human ? 9 : 5.4) * (a.guard ? 0 : 1),
        blend = a.guard ? 1 : 1 - Math.exp(-10 * dt);
      a.vx += ((dx / len) * speed - a.vx) * blend;
      a.vz += ((dz / len) * speed - a.vz) * blend;
      const x = clamp(a.x + a.vx * dt, -62, 62),
        z = clamp(a.z + a.vz * dt, -110, 110);
      if (!blocked(this.blocks, x, a.z, 0.7, a.y)) a.x = x;
      if (!blocked(this.blocks, a.x, z, 0.7, a.y)) a.z = z;
      if (boosting && p.lift) a.vy = 6;
      else a.vy = Math.max(-13, a.vy - 17 * dt);
      const floor = this.blocks.reduce(
        (y, [cx, cz, w, d, h]) =>
          Math.abs(a.x - cx) < w / 2 + 0.69 && Math.abs(a.z - cz) < d / 2 + 0.69 && a.y >= h - 0.01
            ? Math.max(y, h)
            : y,
        0
      );
      a.y = clamp(a.y + a.vy * dt, floor, 14);
      if (a.y === floor && a.vy < 0) a.vy = 0;
      if (!a.guard && Number.isFinite(p.yaw))
        a.yaw += Math.atan2(Math.sin(p.yaw - a.yaw), Math.cos(p.yaw - a.yaw)) * (1 - Math.exp(-18 * dt));
      a.pitch = clamp(p.pitch || 0, -0.88, 0.88);
      a.sp = Math.min(100, a.sp + dt * 4.5);
      if (p.special && !a.guard && a.sp >= 100 && !a.volley) {
        a.sp = 0;
        a.volley = 8;
        a.beat = 0;
      }
      if (a.volley) {
        a.beat -= dt;
        if (a.beat <= 0) {
          const bearing = p.yaw ?? a.yaw;
          const candidates = this.actors.filter(
            (b) =>
              b.team !== a.team &&
              !b.dead &&
              distance(a, b.x, b.z) < 68 &&
              Math.cos(Math.atan2(b.x - a.x, b.z - a.z) - bearing) > 0.64
          );
          const b = candidates.length ? candidates[(8 - a.volley) % candidates.length] : null;
          const angle = b ? Math.atan2(b.x - a.x, b.z - a.z) : bearing;
          const pitch = b
            ? Math.atan2(b.y + height(b.id) * 0.52 - a.y - height(a.id) * 0.63, Math.max(1, distance(a, b.x, b.z)))
            : a.pitch;
          this.strike(a, angle, pitch, false, true);
          a.beat = 0.19;
          a.volley--;
        }
      } else if (!a.guard && !a.cool && (p.fire || p.melee)) this.strike(a, p.yaw ?? a.yaw, a.pitch, !!p.melee);
      for (const [i, [x, z]] of sites.entries()) if (a.y < 6 && distance(a, x, z) < 9) influence[i][a.team]++;
    }
    influence.forEach(([fed, zeon], i) => {
      this.points[i] = clamp(this.points[i] + clamp(zeon - fed, -4, 4) * dt * 0.09, -1, 1);
    });
    for (const team of [0, 1]) {
      const held = this.points.filter((v) => v * (team ? 1 : -1) > 0.98).length;
      this.bases[1 - team] = Math.max(0, this.bases[1 - team] - dt * (held >= 2 ? (held - 1) * 13 : 0));
    }
    if (!this.left || this.bases.some((v) => v === 0))
      this.winner = this.bases[0] === this.bases[1] ? 2 : Number(this.bases[1] > this.bases[0]);
  }
}
