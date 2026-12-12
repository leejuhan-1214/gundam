import {MathUtils} from 'three';
import {P, RPITCH, RROLL, RY} from 'dwg-original/src/core/rig.js';

const tracks = new WeakMap();
const {damp, clamp, smoothstep} = MathUtils;
const torso = P.torso * 3, head = P.head * 3;
const sides = [
  [-1, P.uArmR * 3, P.fArmR * 3, P.hand * 3],
  [1, P.uArmL * 3, P.fArmL * 3, P.handL * 3],
];
const limit = v => clamp(v, -1, 1);

// A short compression followed by a smaller, opposite settling motion.
function pulse(age) {
  return age < .65 ? 1.8 * Math.sin(age * 21) * Math.exp(-age * 10) : 0;
}

function tankMotion(a, dt, p, s, surge, turn, land, lift) {
  // Keep both tracks on the deck. Only the sprung upper body takes the
  // acceleration, cornering load and cannon kick while driving.
  const speed = Math.min(1, Math.abs(s.drive));
  const tread = Math.sin(a.treadPhase * 3) * speed * (1 - lift);
  s.shell = damp(s.shell, a.pitchKick || 0, 46, dt);
  const shell = 1.3 * s.shell;
  const tilt = -.19 * surge + .18 * land + .024 * tread - .105 * shell;
  p[torso] += tilt;
  p[torso + 2] += .14 * turn * speed + .055 * s.slide;
  p[head] -= tilt * .75;
  p[head + 1] += .18 * turn;
  p[RPITCH] -= .18 * s.climb * lift;
  p[RROLL] += .13 * turn * lift;

  // The native controller sets recoil to one on each missile launch.
  // Earlier missiles can still be settling when the opposite arm fires.
  s.right += dt;
  s.left += dt;
  if (a.recoil === 1) {
    const next = a.queue.find(q => q.kind === 'missile');
    s.arm = next ? 1 - next.arm : 1 - s.arm;
    if (s.arm) s.left = 0;
    else s.right = 0;
  }
  for (const [sign, upper, elbow] of sides) {
    const kick = pulse(1.4 * (sign < 0 ? s.right : s.left));
    const brace = .23 * kick + .14 * shell + .16 * land;
    p[upper] += brace - tilt * .5 + .15 * lift;
    p[elbow] -= brace + .12 * lift;
    p[upper + 2] += sign * (.14 * lift + .08 * land) - .12 * turn;
  }
}

function podMotion(a, dt, p, s, surge, turn, land, lift) {
  const attacking = a.state === 'attack' || a.state === 'musou';
  // Leave the authored tumbling strikes free to rotate. Time the claw
  // recoil to the shell that actually left the turret, including repeats.
  s.free = damp(s.free, attacking ? 0 : 1, attacking ? 28 : 12, dt);
  const shot = attacking && a.move?.shots?.[a.firedShots - 1];
  const kick = shot ? pulse(Math.max(0, a.moveT - shot.t)) * (shot.kind === 'heavy' ? 1.45 : 1) : 0;
  const bank = s.free * (.3 * turn + .14 * s.slide);
  const pitch = s.free * (.24 * surge - .16 * s.climb * lift);
  const stretch = s.free * (.23 * s.drive + .27 * s.climb * lift);
  p[torso] += pitch - .16 * kick + .09 * land;
  p[torso + 2] -= bank;
  p[head] -= .7 * pitch;
  p[RY] += .055 * kick - .14 * land + .05 * s.free * Math.abs(s.drive);
  for (const [sign, upper, elbow, wrist] of sides) {
    p[upper] += stretch + sign * bank * .8 - .23 * land;
    p[upper + 2] += sign * (.24 * kick - .33 * land - .22 * lift * s.free);
    p[elbow] -= .32 * kick + .22 * stretch - .24 * land;
    p[wrist] += .27 * kick - .18 * stretch + sign * bank;
  }
}

// Read actual travel, including sideways boosts and collisions. Only the
// supplied render pose changes. The controller keeps its unmodified pose.
export function vehicleMotion(actor, dt, pose) {
  const id = actor.suit.id;
  if ((id !== 'ball' && id !== 'guntank') || !(dt > 0)) return;
  const {x, y, z} = actor.pos, h = actor.heading, now = actor.game.time;
  let s = tracks.get(actor);
  if (!s || now < s.time || now - s.time > .4 || Math.hypot(x - s.x, z - s.z) > 4) {
    s = {x, y, z, h, drive:0, slide:0, climb:0, turn:0, cruise:0, age:1,
      free:1, right:1, left:1, arm:1, shell:0};
    tracks.set(actor, s);
  }
  const dx = x - s.x, dz = z - s.z, dh = h - s.h;
  const sn = Math.sin(h), cs = Math.cos(h), step = dt * actor.run;
  s.drive = damp(s.drive, limit((sn * dx + cs * dz) / step), 17, dt);
  s.slide = damp(s.slide, limit((cs * dx - sn * dz) / step), 14, dt);
  s.climb = damp(s.climb, limit((y - s.y) / (dt * 9)), 14, dt);
  s.turn = damp(s.turn, limit(Math.atan2(Math.sin(dh), Math.cos(dh)) / (dt * 5)), 12, dt);
  s.cruise = damp(s.cruise, s.drive, 4, dt);
  if (s.y > .025 && y <= .025) {
    s.age = 0;
    s.impact = clamp(-s.climb * 1.4, .25, 1);
  }
  s.age += dt;
  s.x = x; s.y = y; s.z = z; s.h = h; s.time = now;
  const motion = id === 'ball' ? podMotion : tankMotion;
  motion(actor, dt, pose, s, limit(2.1 * (s.drive - s.cruise)), s.turn,
    pulse(s.age) * (s.impact || 0), smoothstep(y, 0, .7));
}
