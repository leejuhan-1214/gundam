import * as T from 'three';
import {Clip} from 'dwg-original/src/core/rig.js';
import {archiveSpecials} from './archive-special-patterns.js';
import {specialShape,installArchiveSpecialFX} from './archive-special-fx.js';
export {archiveSpecials,installArchiveSpecialFX};

const poses = {
  ready:{torso:[.06,-.12,0],uArmR:[-.48,0,-.20],fArmR:[-.71,0,0],uArmL:[-.35,0,.23],fArmL:[-.61,0,0],thighR:[-.22,0,-.10],shinR:[.31,0,0],thighL:[-.14,0,.11],shinL:[.25,0,0]},
  aim:{torso:[.05,.18,0],uArmR:[-1.15,.12,-.07],fArmR:[-.37,0,0],uArmL:[-.80,-.47,.13],fArmL:[-.80,0,0]},
  command:{torso:[-.05,-.14,0],uArmR:[-1.10,.30,-.68],fArmR:[-.20,0,.18],uArmL:[-.41,-.15,.69],fArmL:[-.75,0,0]},
  brace:{y:-.14,torso:[.20,.15,0],uArmR:[-1.11,.15,-.10],fArmR:[-.43,0,0],uArmL:[-.97,-.26,.15],fArmL:[-.50,0,0],thighL:[-.48,0,.21],shinL:[.72,0,0],thighR:[-.10,0,-.22],shinR:[.32,0,0]},
  kneel:{y:-.31,torso:[.17,.08,0],uArmR:[-.98,.19,-.09],fArmR:[-.56,0,0],uArmL:[-1.18,-.30,.18],fArmL:[-.34,0,0],thighL:[-.89,0,.16],shinL:[1.05,0,0],thighR:[.35,0,-.20],shinR:[1.24,0,0]},
  wing:{pitch:-.07,torso:[-.08,0,0],uArmR:[-1.04,.15,-.62],uArmL:[-1.04,-.15,.62],fArmR:[-.14,0,0],fArmL:[-.14,0,0],thighR:[-.27,0,-.20],shinR:[.62,0,0],thighL:[-.22,0,.20],shinL:[.58,0,0]},
  dash:{pitch:.24,torso:[.24,-.30,0],uArmR:[.17,0,-.30],fArmR:[-1.00,0,0],uArmL:[-.93,0,.28],thighR:[-.66,0,-.10],shinR:[1,0,0],thighL:[.41,0,.11]},
  flight:{pitch:.89,torso:[.10,0,0],uArmR:[.20,0,-.26],uArmL:[.20,0,.26],fArmR:[-.11,0,0],fArmL:[-.11,0,0],thighR:[.3,0,-.1],thighL:[.3,0,.1]},
  guns:{torso:[.13,0,0],uArmR:[-1.08,.18,-.34],fArmR:[-.30,0,0],uArmL:[-1.08,-.18,.34],fArmL:[-.30,0,0],thighR:[-.24,0,-.22],thighL:[-.23,0,.22]},
};
const mergePose=(key,extra={})=>({...poses.ready,...poses[key],...extra});
const frame=(t,p,e='smooth')=>({t,p,e});
function cuePose(action,profile,index) {
  const base=profile.choreography;
  switch(action.kind){
    case 'slash': {
      const side=action.left?-1:1, hand=action.left?'uArmL':'uArmR';
      return mergePose(base,{torso:[.14,.82*side,-.13*side],[hand]:[-1.26,-.65*side,.33*side],yaw:.32*side});
    }
    case 'slam':return mergePose('flight',{pitch:1.12,torso:[0,0,0],head:[-.15,0,0]});
    case 'beam': case 'burst': case 'shell': case 'reflect':{
      if (profile.weapon==='vsbr') return mergePose('brace',{torso:[.03,0,0],uArmR:[-.67,.08,-.27],uArmL:[-.67,-.08,.27],
        fArmR:[-.74,0,0],fArmL:[-.74,0,0],head:[-.08,0,0]});
      if (action.source==='belly') return mergePose('brace',{torso:[-.09,0,0],uArmR:[-.35,.14,-.64],uArmL:[-.35,-.14,.64]});
      if (action.source==='forearm' && action.side) {
        const hand=action.side===-1?'uArmR':'uArmL';
        return mergePose('guns',{[hand]:[-1.42,0,action.side*.17],torso:[.07,action.side*.20,0]});
      }
      return mergePose(base==='kneel'?'kneel':base==='guns'?'guns':base==='wing'?'wing':'aim',
        {torso:[action.kind==='shell'?-.13:.02,base==='wing'?0:index%2?.19:-.12,0]});
    }
    case 'deploy': case 'volley': case 'recall':return mergePose('command',{torso:[.01,index%2?.23:-.23,0],head:[-.12,index%2?-.30:.20,0]});
    case 'rush':return mergePose(base==='flight'?'flight':'dash',{roll:action.side?Math.sign(action.side)*.17:0});
    default:return mergePose(base);
  }
}
export function createArchiveSpecialMoves(id,stance) {
  const technique=archiveSpecials[id], base=mergePose(technique.choreography);
  const closesFromAir=technique.cues.some(c=>['slash','slam'].includes(c.kind)||c.ram);
  const windup=(air)=>({sp:true,isAir:air,armor:true,dur:.42,wpn:[[0,technique.weapon]],spNext:air?'SPA_ATTACK':'SP_ATTACK',
    ...(!air&&{spHold:'SPC_CH'}),clip:new Clip([frame(0,poses.ready),frame(.32,base),frame(.42,base)],stance),ev:air&&closesFromAir?[[.01,'archive-dive'],[.02,'burst']]:[[.01,'burst']]});
  const strike=(air)=>{
    const keys=[frame(0,base)], wpn=[[0,technique.weapon]];
    const events=technique.cues.map((action,i)=>{
      keys.push(frame(action.at,cuePose(action,technique,i),'snap'));
      if(action.weapon)wpn.push([action.at,action.weapon]);
      return [action.at,'archive-special',i];
    });
    const last=technique.cues.at(-1);
    const dur=last.at+(technique.weapon==='vsbr'?.56:last.kind==='recall'?.51:.35);
    keys.push(frame(dur,poses.ready));
    return {sp:true,isAir:air,armor:true,wpn,dur,clip:new Clip(keys,stance),ev:events};
  };
  return {SP_IN:windup(false),SPA_IN:windup(true),SP_ATTACK:strike(false),SPA_ATTACK:strike(true),
    SPC_CH:{sp:true,armor:true,chargeAura:true,dur:.78,spcStep:.55,spNext:'SP_ATTACK',wpn:[[0,technique.weapon]],
      clip:new Clip([frame(0,base),frame(.78,base)],stance),ev:[[.03,'charge']]}};
}

const vec=(x,y,z)=>new T.Vector3(x,y,z);
const point=(hero,forward,side=0,height=1.8)=>{
  const sn=Math.sin(hero.heading), cs=Math.cos(hero.heading);
  return vec(hero.pos.x+sn*forward+cs*side,hero.pos.y+height,hero.pos.z+cs*forward-sn*side);
};
const aimPoint=e=>e.pos?vec(e.pos.x,e.pos.y+1.75,e.pos.z):vec(e.x,e.y+1.65,e.z);
function targets(hero,reach=48,entities=false) {
  const g=hero.game, lock=g.lockTarget?.(hero);
  const list=[];
  const sn=Math.sin(hero.heading),cs=Math.cos(hero.heading);
  function consider(enemy,officer){
    if(!enemy.alive||enemy.hp<=0||['dying','drop','held','dead'].includes(enemy.state))return;
    const at=enemy.pos||enemy;
    const dx=at.x-hero.pos.x,dz=at.z-hero.pos.z,d=Math.hypot(dx,dz);
    if(d>reach)return;
    const isLock=officer&&lock&&at.x===lock.x&&at.z===lock.z;
    const cos=(dx*sn+dz*cs)/Math.max(.01,d);
    const score=isLock?-1:d*(1.55-.55*cos)*(officer ? .82 : 1);
    list.push({enemy,score});
  }
  for(const enemy of g.commanders.list)consider(enemy,true);
  for(const enemy of g.crowd.list)consider(enemy,false);
  return list.sort((a,b)=>a.score-b.score).map(item=>entities?item.enemy:aimPoint(item.enemy));
}

// Acquire five firing lanes once per burst, then follow the exact same live
// contacts until the guns fold. A defeated target leaves its last aim point.
export function getArchiveSalvoTargets(hero) {
  if(hero.suit.id!=='freedom'||hero.state!=='musou'||!hero.moveName?.endsWith('_ATTACK')||hero.moveT<.30)return null;
  const cast=hero.archiveCast??={};
  if(!cast.salvo){
    const sn=Math.sin(hero.heading),cs=Math.cos(hero.heading);
    const relative=e=>{const p=e.pos||e;return {x:p.x-hero.pos.x,z:p.z-hero.pos.z};};
    const lateral=e=>{const p=relative(e);return p.x*cs-p.z*sn;};
    const visible=targets(hero,52,true).filter(enemy=>{
      const p=relative(enemy);
      return p.x*sn+p.z*cs>Math.hypot(p.x,p.z)*.4;
    }).slice(0,5).sort((a,b)=>lateral(a)-lateral(b));
    cast.locks=Array.from({length:5},(_,i)=>visible[Math.round(i*(visible.length-1)/4)]??null);
    cast.salvo=cast.locks.map((enemy,i)=>enemy?aimPoint(enemy):point(hero,28,(i-2)*3,2.2));
  }
  cast.locks.forEach((enemy,i)=>{
    if(!enemy?.alive||enemy.hp<=0||enemy.state==='dying')return;
    const p=enemy.pos||enemy;
    cast.salvo[i].set(p.x,(p.y??0)+(enemy.pos?1.75:1.65),p.z);
  });
  return cast.salvo;
}

function line(hero,a,b,color,width=.12,life=.22) {specialShape(hero,'beam',a,b,color,life,width);}
function ray(hero,action,from,target) {
  const dir=target.clone().sub(from);
  if(dir.lengthSq()<.001)dir.set(Math.sin(hero.heading),0,Math.cos(hero.heading));
  dir.normalize();
  const range=action.range??48;
  const through=from.clone().addScaledVector(dir,range);
  const width=action.width??.48;
  line(hero,from,through,action.color,width*.26,action.bullet ? .07 : .21);
  const g=hero.game;
  g.fx.muzzle(from,dir,action.color,action.bullet ? .60 : width*1.6);
  if(action.bullet) {
    // The kinetic guns use their own tracers. A physical round strikes the
    // first body on this ray and never acquires a target behind that body.
    let nearest=null,nearestBoss=false,best=Infinity;
    g.combat.beamSweep(from.x,from.y,from.z,through.x,through.y,through.z,width,(enemy,boss)=>{
      const distance=from.distanceToSquared(aimPoint(enemy));
      if(distance<best){nearest=enemy;nearestBoss=boss;best=distance;}
    });
    if(!nearest)return;
    const damage=action.damage*g.combat.dmgMul(hero), serial=++g.projectiles.serial;
    const hit=nearestBoss ? nearest.damage(damage,2,.6,from.x,from.z,serial,{sp:true}) :
      g.crowd.damage(nearest,damage,2,.6,from.x,from.z,serial);
    if(hit){g.fx.sparks(aimPoint(nearest),4,action.color,6);g.combat.registerHits(1,{sp:true},hero);}
    return;
  }
  g.projectiles.heroBeam(hero,from,dir,{dmg:action.damage,w:width,r:width,kb:action.kb??3,up:action.lift??1,
    speed:160,max:range/160,sp:true,pierce:12});
}
// Each emitting part supplies its current world-space position, including parts
// that have left their mounts. A missing remote cannot fire from its old rack.
function muzzle(hero, source='hand', side=-1, slot=0) {
  const out=new T.Vector3();
  return hero.loadout.mount?.(out,source,side,slot) || (source==='hand'?hero.muzzle(out):null);
}
const freedomBattery=[
  {source:'shoulders',side:-1,color:0xff5e97,width:.64},
  {source:'waist',side:-1,color:0xffc674,width:.42,bullet:true},
  {source:'hand',side:-1,color:0x77ff9f,width:.52},
  {source:'waist',side:1,color:0xffc674,width:.42,bullet:true},
  {source:'shoulders',side:1,color:0xff5e97,width:.64}
];
function emitBeam(hero,action,aims,stored) {
  const cnt=action.count??1;
  for(let i=0;i<cnt;i++){
    const lane=cnt>1?i/(cnt-1)*2-1:0;
    const emitter=action.battery?{...action,...freedomBattery[i]}:action;
    const side=emitter.side??(i%2?1:-1);
    const from=muzzle(hero,emitter.source,side);
    if(!from)continue;
    const saved=action.fixed?stored.sight?.clone():null;
    const locked=action.battery?getArchiveSalvoTargets(hero)?.[i]:null;
    const p=locked?.clone()||saved||aims[action.targets?i%Math.max(1,aims.length):0]?.clone()||point(hero,26);
    p.y+=action.lift??0;
    if(!locked && (!action.targets || !aims.length || i>=aims.length)) {
      const sn=Math.sin(hero.heading),cs=Math.cos(hero.heading);
      const angle=(action.spread??0)*lane+(action.sweep??0);
      const lat=Math.tan(angle)*Math.max(4,Math.hypot(p.x-from.x,p.z-from.z));
      p.x+=cs*lat;p.z-=sn*lat;
    }
    // A limited-traverse weapon fires along its actual barrel even when a
    // target crosses underneath it at point-blank range.
    if(emitter.source==='waist'||emitter.source==='shoulders'){
      const axis=hero.rig.archiveArmor?.hardpointDirection?.(new T.Vector3(),emitter.source,side,0);
      if(axis)p.copy(from).addScaledVector(axis,48);
    }
    ray(hero,emitter,from,p);
    if(action.shock)hero.game.projectiles.heroBlast(hero,p,3.4,action.shock,4,3,{lite:true,sp:true,big:false});
  }
  hero.game.audio.play(action.bullet?'spray':'rifle',{at:hero.pos,vol:action.bullet ? .4 : .68});
}
function launchShell(hero,action,from,to){
  const dir=to.clone().sub(from);
  const range=Math.max(1,dir.length());
  if(range<1.01)dir.set(Math.sin(hero.heading),0,Math.cos(hero.heading));
  dir.normalize();
  const speed=action.speed||44;
  hero.game.projectiles.shell(hero,from,dir,{speed,fuse:range/speed+.02,r:action.radius||3.8,dmg:action.damage,
    kb:7,up:4,lite:true,sp:true,big:false});
  hero.game.fx.muzzle(from,dir,action.color,.9);
}
function blast(hero,where,r,dmg,heavy=false) {
  hero.game.projectiles.heroBlast(hero,where,r,dmg,heavy?12:6,heavy?9:3,{sp:true,big:heavy,lite:!heavy});
}
function sweep(hero,a,color){
  const center=point(hero,1.0,0,1.75);
  specialShape(hero,'arc',center,vec(hero.heading+(a.left?Math.PI:0),a.lift?-.75:-.17,a.left ? .3 : -.33),color,.36,a.reach*.77);
  hero.game.combat.heroStrike(hero,{shape:'cone',arc:a.arc,range:a.reach,hy:8,dmg:a.damage,kb:7,up:a.lift??3,sp:true},++hero.game.projectiles.serial);
}
function dash(hero,a,color,target) {
  const origin=hero.pos.clone();
  const range=Math.hypot(target.x-origin.x,target.z-origin.z);
  const advance=a.ram?a.dist:Math.min(a.dist,Math.max(0,range-1.9));
  const candidate=point(hero,advance,a.side||0,0);
  if(hero.suit.id==='gundam-f91'){
    specialShape(hero,'echo',origin,origin,color,.42);
    hero.archiveStep={origin,end:candidate,start:hero.moveT,move:hero.moveName,duration:.16,color,afterimage:false};
    return;
  }
  const gap=origin.distanceTo(candidate), n=Math.max(1,Math.ceil(gap/.70));
  for(let i=1;i<=n;i++){
    const p=new T.Vector3().lerpVectors(origin,candidate,i/n);
    if(Math.abs(p.x)>hero.game.world.bounds-2||Math.abs(p.z)>hero.game.world.bounds-2||
       hero.game.world.blocked(p.x,p.z,hero.radius))break;
    hero.pos.x=p.x;hero.pos.z=p.z;
  }
  if(a.echo)specialShape(hero,'echo',origin,origin,color,.48);
  line(hero,origin.clone().add(vec(0,1.5,0)),hero.pos.clone().add(vec(0,1.5,0)),color,.12,.37);
  if(a.ram) {
    const dir=hero.pos.clone().sub(origin);
    if(dir.lengthSq()>.01){
      const g=hero.game,id=++g.projectiles.serial,mul=g.combat.dmgMul(hero),end=hero.pos.clone().addScaledVector(dir.normalize(),1.6);
      let hits=0;
      g.combat.beamSweep(origin.x,origin.y+1.5,origin.z,end.x,end.y+1.5,end.z,1.65,(enemy,boss)=>{
        const ok=boss?enemy.damage(a.ram*mul,9,3,origin.x,origin.z,id,{sp:true}):
          g.crowd.damage(enemy,a.ram*mul,9,3,origin.x,origin.z,id);
        if(ok){hits++;g.fx.hit(aimPoint(enemy),color);}
      });
      if(hits)g.combat.registerHits(hits,{sp:true},hero);
    }
  }
}
// Fade images are snapshots of the equipped model. The F91 itself crosses the
// same collision-checked route continuously between firing poses.
export function advanceArchiveSpecialMotion(hero,time) {
  if(hero.suit.id==='gundam-f91' && hero.state==='musou' && hero.moveName?.endsWith('_ATTACK') && time>=.43){
    const tracked=hero.game.lockTarget?.(hero)||hero.equipmentTarget;
    if(tracked && tracked.alive!==false){
      const p=tracked.pos||tracked, want=Math.atan2(p.x-hero.pos.x,p.z-hero.pos.z);
      const delta=Math.atan2(Math.sin(want-hero.heading),Math.cos(want-hero.heading));
      const limit=12*Math.max(0,time-(hero.frame.elapsed||0));
      hero.heading+=Math.max(-limit,Math.min(limit,delta));
    }
  }
  const step=hero.archiveStep;
  if (!step)return;
  if (hero.state!=='musou'||hero.moveName!==step.move||time<step.start){
    hero.archiveStep=null;return;
  }
  const phase=Math.min(1,(time-step.start)/step.duration);
  const u=phase*phase*(3-2*phase);
  const next=step.origin.clone().lerp(step.end,u);
  const g=hero.game;
  const n=Math.max(1,Math.ceil(next.distanceTo(hero.pos)/.50));
  const from=hero.pos.clone();
  for (let i=1;i<=n;i++) {
    const p=new T.Vector3().lerpVectors(from,next,i/n);
    if(Math.abs(p.x)>g.world.bounds-2||Math.abs(p.z)>g.world.bounds-2||
      g.world.blocked(p.x,p.z,hero.radius)){hero.archiveStep=null;return;}
    hero.pos.x=p.x;hero.pos.z=p.z;
  }
  if(phase>=.45 && !step.afterimage) {
    specialShape(hero,'echo',hero.pos,hero.pos,step.color,.34);
    step.afterimage=true;
  }
  if(phase===1)hero.archiveStep=null;
}

export function performArchiveSpecial(hero,event,index){
  if(event==='archive-dive'){
    const locked=hero.game.lockTarget?.(hero);
    hero.spAirY=Math.min(hero.spAirY??hero.pos.y,(locked?.y??0)+.72);
    return true;
  }
  if(event!=='archive-special')return false;
  const profile=archiveSpecials[hero.suit.id], base=profile?.cues[index];
  if(!base || hero.game.net?.role==='guest')return true;
  const a={color:profile.color,...base};
  const cache=index===0 ? (hero.archiveCast={}) : (hero.archiveCast??={});
  const g=hero.game, aims=targets(hero,a.range||52);
  const tracked=hero.frame?.target;
  const target=tracked?.isVector3?tracked:aims[0]||point(hero,18);
  // The F91's articulated cannons and its selected target must agree after a
  // lateral step. The remote emitter axes use this same replicated aim point.
  if(profile.weapon==='vsbr' && tracked?.isVector3)aims[0]=tracked;
  switch(a.kind){
    case 'beam':case 'burst':emitBeam(hero,a,aims,cache);break;
    case 'shell':
      for(let i=0;i<a.count;i++){
        const dest=(aims[a.targets?i%Math.max(aims.length,1):0]||target).clone();
        dest.add(vec(Math.sin(hero.heading)*(a.depth||0),-.75,Math.cos(hero.heading)*(a.depth||0)));
        const from=muzzle(hero,'hand');
        if(from)launchShell(hero,a,from,dest);
      }
      g.audio.play('bazooka',{at:hero.pos,vol:.66});break;
    case 'slash':sweep(hero,a,a.color);break;
    case 'slam':{
      const at=point(hero,3.1,0,.18);
      g.fx.shock(at,a.reach,a.color,.55);blast(hero,at,a.reach,a.damage,true);break;
    }
    case 'rush':dash(hero,a,a.color,target);break;
    case 'charge':{
      const from=muzzle(hero,a.source);
      if(from)g.fx.star(from,a.color,1.6);
      g.fx.ring(hero.pos,.1,2.6,a.color,.35,hero.pos.y+2,[.6,.3]);break;
    }
    case 'sight':{
      cache.sight=target.clone();
      const from=muzzle(hero,'hand');
      if(from)g.fx.aimLine(from,cache.sight,.78);
      break;
    }
    case 'lock-fan':{
      const locks=getArchiveSalvoTargets(hero)||[];
      const shown=[];
      for(const p of locks)if(!shown.some(at=>at.distanceToSquared(p)<.01)){
        shown.push(p);
        g.fx.ring(p,2.4,.55,a.color,.38,p.y,[.65,.1]);
      }
      break;
    }
    case 'deploy':cache.remotes=a.count;break;
    case 'volley':
      for(let i=0;i<(cache.remotes||0);i++){
        const port=(i+(a.rotate||0))%cache.remotes;
        const from=muzzle(hero,'orbit',port%2?1:-1,Math.floor(port/2));
        if(!from)continue;
        ray(hero,{...a,width:.36,range:Math.max(6,from.distanceTo(target)+3)},from,target);
      }
      break;
    case 'recall':cache.remotes=0;break;
    case 'shield':g.fx.dome(hero.pos,.65,4.0,a.color,.83);break;
    case 'reflect':{
      const p=muzzle(hero,'orbit',a.lane?1:-1);
      const gun=muzzle(hero,'hand');
      if(!p||!gun)break;
      g.fx.muzzle(gun,p.clone().sub(gun).normalize(),a.color,1.2);
      line(hero,gun,p,a.color,.20,.35);
      ray(hero,{...a,width:.81},p,target);break;
    }
  }
  return true;
}
