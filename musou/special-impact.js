import {Vector3} from 'three';
import {sceneryLimit} from './zeon-tracers.js';

const end=new Vector3(),center=new Vector3();

// Place a beam's area damage and its visible shock at the same first impact.
export function beamImpact(hero,from,dir,range,width,radius,damage,color){
  const g=hero.game,limit=sceneryLimit(g.world,from,dir,range);
  let distance=limit<range?limit:Infinity;
  end.copy(from).addScaledVector(dir,limit);
  g.combat.beamSweep(from.x,from.y,from.z,end.x,end.y,end.z,width,enemy=>{
    const p=enemy.pos||enemy;
    const along=center.set(p.x,p.y+1.65,p.z).sub(from).dot(dir);
    if(along>=0&&along<=limit)distance=Math.min(distance,along);
  });
  if(!Number.isFinite(distance))return;
  end.copy(from).addScaledVector(dir,distance);
  g.fx.shock(end,radius,color,.34);
  g.combat.aoe(hero,end.x,end.y,end.z,radius,damage,3,1,++g.projectiles.serial,false,true);
}
