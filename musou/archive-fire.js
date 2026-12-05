// The host uses the same replicated projectiles and target collision as the original pilots.
import {Vector3} from 'three';

const from=new Vector3(), target=new Vector3(), direction=new Vector3(), mount=new Vector3();
const up=new Vector3(0,1,0);
const beams = {
  beam:{dmg:24,kb:3.5,up:.7,w:.83,r:.54,speed:112,max:.54,pierce:2},
  heavybeam:{dmg:32,kb:6,up:2.5,w:1.65,r:.93,speed:120,max:.66,pierce:5,big:true},
  precision:{dmg:37,kb:4.3,up:1.2,w:.68,r:.57,speed:160,max:.72,pierce:4},
  rail:{dmg:27,kb:5,up:1.8,w:.75,r:.56,speed:158,max:.58,pierce:4},
  bit:{dmg:18,kb:1.2,up:.3,w:.58,r:.48,speed:110,max:.49,pierce:2},
};
function muzzlePosition(hero,shot) {
  const nodes=hero.rig.nodes, side=shot.side, left=side===1;
  switch (shot.from) {
    case 'orbit': {
      // Individual pods cross the pilot's shoulders and fire from distinct bearings.
      const a=.60+shot.slot*.97;
      nodes.torso.localToWorld(mount.set(side*.52,.55,-.43));
      nodes.torso.localToWorld(from.set(side*(2.35+.65*Math.sin(a)),1.55+.65*Math.cos(a),.65+Math.sin(a)*1.8));
      hero.game.fx.streak(mount,from,hero.suit.spColor??0x8fe7ff);
      hero.game.fx.star(from,0xb3f6ff,.58);
      return from;
    }
    case 'battery':
      if(shot.slot<2) return nodes.torso.localToWorld(from.set(side*.87,.98,.85));
      return nodes.hips.localToWorld(from.set(side*.68,.10,.99));
    case 'shoulders':return nodes.torso.localToWorld(from.set(side*.8,.74,.47));
    case 'waist':return nodes.hips.localToWorld(from.set(side*.72,.18,1.32));
    case 'head':return nodes.head.localToWorld(from.set(side*.19,.21,.29));
    case 'forearm':return (left?nodes.fArmL:nodes.fArmR).localToWorld(from.set(0,-.50,.25));
    case 'both':if(left)return (nodes.handL||nodes.fArmL).localToWorld(from.set(0,0,1.12));break;
  }
  return hero.muzzle(from);
}
export function fireArchiveShot(hero,shot) {
  if(!shot.archive) return false;
  const game=hero.game;
  const kind=shot.archive, power=shot.power??1;
  const reach=kind==='precision' || kind==='rail' ? 80 : kind==='pellet' ? 25 : 52;
  const enemy=hero.aimAt(hero.aimYaw,reach,1.28);
  const aim=enemy?.pos || enemy;
  if(aim) target.set(aim.x,(aim.y??0)+1.65,aim.z);
  else {
    target.copy(hero.pos).addScaledVector(direction.set(Math.sin(hero.aimYaw),0,Math.cos(hero.aimYaw)),reach);
    target.y+=1.75;
  }
  if(hero.move?.isAir && !aim) target.y=Math.max(0,target.y-5);
  hero.rig.root.position.copy(hero.pos);
  hero.rig.root.rotation.y=hero.heading;
  hero.rig.root.updateMatrixWorld(true);
  if(shot.from==='hand' && hero.gunOut()) {
    hero.aimShot(Math.atan2(target.x-hero.pos.x,target.z-hero.pos.z),enemy);
    hero.aimGunTo(target.x,target.y,target.z,from);
  } else muzzlePosition(hero,shot);
  direction.subVectors(target,from).normalize();
  if(shot.angle)direction.applyAxisAngle(up,shot.angle);
  if(kind==='missile') {
    const tracked=enemy?.alive ? enemy : game.commanders.list.find(c=>c.alive && c.pos.x===aim?.x && c.pos.z===aim?.z);
    direction.y+=.42;direction.normalize();
    game.projectiles.tankMissile(hero,from,direction,tracked);
  } else if(kind==='round' || kind==='pellet') {
    hero.rounds().fire(from,direction,{kind:kind==='round'?'mg':'pellet',dmg:16*power});
  } else if(kind==='shell') {
    game.projectiles.shell(hero,from,direction,{speed:65,fuse:.77,r:3.45,dmg:36*power,kb:8,up:5,big:true});
  } else {
    const spec=beams[kind];
    if(!spec) return false;
    game.projectiles.heroBeam(hero,from,direction,{...spec,dmg:spec.dmg*power});
  }
  const ballistic=['round','pellet','shell','missile'].includes(kind);
  const big=kind==='heavybeam' || kind==='shell' || kind==='precision';
  game.fx.muzzle(from,direction,ballistic ? 0xffb466 : hero.suit.hitColor??0xff83da,big?1.18:.46);
  if(!shot.angle || shot.slot===0) game.audio.play(ballistic ? (big?'bazooka':'mg') : (big?'spray_cs':'spray'),{at:from,vol:big ? .74 : .37});
  return true;
}
