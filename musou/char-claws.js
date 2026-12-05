// The commander uses the same articulated iron nails and hit windows as the
// playable Z'Gok. The host decides hits; guests receive the resulting pose.
import {MOVES} from './zgok-moves.js';
import {angleDamp} from 'dwg-original/src/core/util.js';

export function updateCharClaws(boss, hero, dt) {
  const move = MOVES[boss.combo[boss.comboIdx]], hit = move.hits[0];
  const before = boss.moveT;
  boss.t += dt;
  boss.moveT = Math.min(move.dur, before + dt);
  boss.invuln = Math.max(0, boss.invuln - dt);
  boss.flash = Math.max(0, boss.flash - dt * 5);
  const t = boss.moveT;
  let dx = hero.pos.x - boss.pos.x, dz = hero.pos.z - boss.pos.z;
  if (before < hit.t && hero.alive) boss.heading = angleDamp(boss.heading, Math.atan2(dx, dz), 9, dt);
  const sx = Math.sin(boss.heading), sz = Math.cos(boss.heading);
  // Stop just outside the target's torso. A sidestep after the wind-up leaves
  // the committed thrust pointing at the old position.
  const travel = boss.airCurve(move.lunge, t) - boss.airCurve(move.lunge, before);
  const step = Math.min(travel, Math.max(0, Math.hypot(dx, dz) - 1.65));
  const p = boss.game.world.resolve(boss.pos.x + sx * step, boss.pos.z + sz * step, boss.radius, boss._r);
  boss.pos.set(p[0], 0, p[1]);
  boss.vel.set(0, 0, 0);
  boss.x = p[0]; boss.y = 0; boss.z = p[1];
  dx = hero.pos.x - boss.x; dz = hero.pos.z - boss.z;
  const along = dx * sx + dz * sz, distance = Math.hypot(dx, dz);
  const inReach = hit.shape === 'line'
    ? along >= 0 && along <= hit.len + .45 && Math.abs(dx * sz - dz * sx) < hit.width * .5 + .4
    : distance < hit.range + .45 && along >= distance * Math.cos(hit.arc * Math.PI / 360);
  const striking = t >= hit.t && before <= hit.t1;
  if (striking && !boss.hitDone && hero.alive && hero.pos.y < 3 && inReach) {
    boss.hitDone = true;
    hero.takeHit(boss.cfg.dmg * hit.dmg / 26, boss.x, boss.z, !!hit.big);
  }

  const rig = boss.rig;
  move.clip.sample(t, boss.pose);
  const last = boss.comboIdx + 1 === boss.combo.length;
  if (t >= (last ? move.dur : move.chain + .04)) boss.nextComboStep();
  rig.root.position.copy(boss.pos);
  rig.root.rotation.y = boss.heading;
  rig.applyPose(boss.pose);
  rig.setFlash(boss.flash);
  boss.bladeReach = striking ? 1 : 0;
  boss.clawSide = hit.side === 'L' ? 'L' : 'R';
  boss.animateGear(boss.bladeReach);
  rig.root.updateMatrixWorld(true);
  boss.trailOn = striking;
  boss.trail.push(boss._a, boss._b, striking);
}
