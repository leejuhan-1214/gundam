// Player machine-gun rounds use the same crowd/officer damage contracts as a
// native beam, but stop at the first solid and keep their short amber tracers.
import * as T from 'three';
import { attackDamageScale } from './special-damage.js';

const capacity = 48;
const forward = new T.Vector3(0, 0, 1);
const mark = new T.Object3D();
const ray = new T.Ray(), box = new T.Box3(), wall = new T.Vector3();

export function sceneryLimit(world, start, dir, length) {
  let limit = dir.y < 0 ? Math.min(length, -start.y / dir.y) : length;
  ray.set(start, dir);
  const half = length * .5;
  for (const c of world.near(start.x + dir.x * half, start.z + dir.z * half, half + .1)) {
    box.min.set(c.x0, -100, c.z0);
    box.max.set(c.x1, c.h, c.z1);
    if (box.containsPoint(start)) return 0;
    if (ray.intersectBox(box, wall)) limit = Math.min(limit, wall.distanceTo(start));
  }
  return Math.max(0, limit);
}

export class ZeonTracers {
  constructor(hero) {
    this.hero = hero;
    this.rounds = [];
    this.end = new T.Vector3();
    const geometry = new T.CylinderGeometry(.026, .055, 1.05, 6).rotateX(Math.PI / 2).translate(0, 0, -.48);
    const material = new T.MeshBasicMaterial({color:new T.Color(3.5, 1.75, .38), toneMapped:false});
    this.mesh = hero.own(new T.InstancedMesh(geometry, material, capacity));
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.mesh.count = 0;
  }

  fire(origin, dir, shot) {
    if (this.rounds.length >= capacity) return;
    const gun = shot.kind === 'mg';
    this.rounds.push({
      p:origin.clone(), dir:dir.clone(), left:gun ? 37 : 26,
      damage:(shot.dmg ?? (gun ? 10 : 7) * (shot.power ?? 1)) * attackDamageScale(this.hero),
      big:!!shot.heavy, sp:!!shot.sp || this.hero.state === 'musou',
      tap:!!this.hero.move?.shot, id:++this.hero.game.projectiles.serial
    });
  }

  update(dt) {
    const {game:g} = this.hero, list = this.rounds;
    for (let i = list.length - 1; i >= 0; i--) {
      const b = list[i], p = b.p, d = b.dir;
      const step = Math.min(dt * 68, b.left);
      const limit = sceneryLimit(g.world, p, d, step);
      this.end.copy(p).addScaledVector(d, limit);
      let who = null, officer = false, nearest = limit;
      g.combat.beamSweep(p.x, p.y, p.z, this.end.x, this.end.y, this.end.z, .18, (actor, isBoss) => {
        const pos = actor.pos || actor;
        // Native beamSweep uses a vertically elongated target. Find its entry
        // distance so a wall or closer target really does intercept the round.
        const x = p.x-pos.x, y = p.y-pos.y-(isBoss ? 1.8 : 1.7), z = p.z-pos.z;
        const a = 1-.5*d.y*d.y, h = x*d.x+.5*y*d.y+z*d.z;
        const c = x*x+.5*y*y+z*z-(actor.radius+.18)**2;
        const disc = h*h-a*c;
        if (disc < 0 || (-h+Math.sqrt(disc))/a < 0) return;
        const contact = Math.max(0, (-h-Math.sqrt(disc))/a);
        if (contact <= nearest) { who=actor; officer=isBoss; nearest=contact; }
      });
      const amount = who ? nearest : limit;
      p.addScaledVector(d, amount);
      b.left -= amount;
      if (who) {
        const damage=b.damage*g.combat.dmgMul(this.hero), kb=b.big ? 5 : 1, up=b.big ? 2 : 0;
        const ok = officer
          ? who.damage(damage, kb, up, p.x-d.x, p.z-d.z, b.id, {tap:b.tap, sp:b.sp})
          : g.crowd.damage(who, damage, kb, up, p.x-d.x, p.z-d.z, b.id, {big:b.big});
        if (ok) g.combat.registerHits(1, {sp:b.sp,big:b.big,stop:1}, this.hero);
      }
      if (who || limit < step) g.fx.sparks(p, b.big ? 9 : 4, 0xffba65, b.big ? 12 : 7);
      if (who || limit < step || b.left < .001) list.splice(i, 1);
    }
    this.render();
  }

  render() {
    this.mesh.count = this.rounds.length;
    for (let i=0; i<this.rounds.length; i++) {
      const b=this.rounds[i];
      mark.position.copy(b.p);
      mark.quaternion.setFromUnitVectors(forward,b.dir);
      mark.updateMatrix();
      this.mesh.setMatrixAt(i,mark.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate=true;
  }

  snapshot() {
    return this.rounds.flatMap(({p,dir})=>[
      Math.round(p.x*100),Math.round(p.y*100),Math.round(p.z*100),
      Math.round(dir.x*1000),Math.round(dir.y*1000),Math.round(dir.z*1000)
    ]);
  }

  replay(rows, age) {
    this.mesh.count = Math.min(capacity, Math.floor((rows?.length || 0)/6));
    for (let i=0; i<this.mesh.count; i++) {
      const o=i*6;
      const dir=this.end.set(rows[o+3],rows[o+4],rows[o+5]).normalize();
      mark.position.set(rows[o]/100,rows[o+1]/100,rows[o+2]/100).addScaledVector(dir,68*age);
      mark.quaternion.setFromUnitVectors(forward,dir);
      mark.updateMatrix();
      this.mesh.setMatrixAt(i,mark.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate=true;
  }

  reset() {
    this.rounds.length=0;
    this.mesh.count=0;
  }
}
