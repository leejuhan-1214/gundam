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
  cast:{roll:.12,torso:[.23,-.83,.12],uArmR:[-.62,.24,-1.18],fArmR:[-1.12,0,-.22],uArmL:[-.28,0,.52],thighL:[-.51,0,.12]},
  wing:{pitch:-.07,torso:[-.08,0,0],uArmR:[-1.04,.15,-.62],uArmL:[-1.04,-.15,.62],fArmR:[-.14,0,0],fArmL:[-.14,0,0],thighR:[-.27,0,-.20],shinR:[.62,0,0],thighL:[-.22,0,.20],shinL:[.58,0,0]},
  reap:{torso:[-.14,-1.05,-.17],uArmR:[-1.63,.41,-.67],fArmR:[-.60,.02,.21],uArmL:[-.66,-.53,.55],thighR:[-.41,0,-.20]},
  draw:{y:-.14,torso:[.19,.83,-.06],uArmR:[-.70,-.83,-.19],fArmR:[-1.02,0,-.09],uArmL:[-.40,.23,.40],head:[-.13,-.36,0],thighL:[-.54,0,.13]},
  dash:{pitch:.24,torso:[.24,-.30,0],uArmR:[.17,0,-.30],fArmR:[-1.00,0,0],uArmL:[-.93,0,.28],thighR:[-.66,0,-.10],shinR:[1,0,0],thighL:[.41,0,.11]},
  uppercut:{y:-.14,torso:[.26,-.50,.16],uArmR:[.21,-.64,-.62],fArmR:[-.69,0,0],thighR:[-.58,0,-.12],shinR:[.83,0,0]},
  flight:{pitch:.89,torso:[.10,0,0],uArmR:[.20,0,-.26],uArmL:[.20,0,.26],fArmR:[-.11,0,0],fArmL:[-.11,0,0],thighR:[.3,0,-.1],thighL:[.3,0,.1]},
  guns:{torso:[.13,0,0],uArmR:[-1.08,.18,-.34],fArmR:[-.30,0,0],uArmL:[-1.08,-.18,.34],fArmL:[-.30,0,0],thighR:[-.24,0,-.22],thighL:[-.23,0,.22]},
  hammer:{torso:[-.25,-.36,0],uArmR:[-2.32,.18,-.28],uArmL:[-2,-.24,.29],fArmR:[-.89,0,0],fArmL:[-.7,0,0],thighL:[-.48,0,.16]},
  left:{torso:[.08,.81,.10],uArmL:[-1.63,-.40,.69],fArmL:[-.41,0,0],uArmR:[-.33,.29,-.44],thighR:[-.48,0,-.15]},
  spin:{torso:[-.03,0,0],uArmR:[-.20,0,-1.58],fArmR:[-.12,0,0],uArmL:[-.20,0,1.58],fArmL:[-.12,0,0],thighR:[-.34,0,-.11],thighL:[-.35,0,.10]},
  kick:{torso:[-.18,.41,-.21],uArmR:[-.85,.35,-.61],uArmL:[-.67,-.25,.74],thighR:[-1.26,0,-.29],shinR:[.30,0,0],thighL:[.08,0,.16]},
};
const mergePose=(key,extra={})=>({...poses.ready,...poses[key],...extra});
const frame=(t,p,e='smooth')=>({t,p,e});
function cuePose(action,profile,index) {
  const base=profile.choreography;
  switch(action.kind){
    case 'slash': {
      if(action.weapon==='kick')return mergePose('kick',{yaw:action.left?1.6:-1.5,shinR:[.03,0,0]});
      const side=action.left?-1:1, hand=action.left?'uArmL':'uArmR';
      return mergePose(base,{torso:[.14,.82*side,-.13*side],[hand]:[-1.26,-.65*side,.33*side],yaw:.32*side});
    }
    case 'slam':return mergePose('hammer',{y:-.19,torso:[.66,.29,-.05],uArmL:[-1.04,-.26,.16],uArmR:[-1.12,.19,-.21]});
    case 'beam': case 'burst': case 'shell': case 'reflect':return mergePose(base==='kneel'?'kneel':base==='guns'?'guns':base==='wing'?'wing':'aim',
      {torso:[action.kind==='shell'?-.13:.02,index%2?.19:-.12,0]});
    case 'deploy': case 'volley': case 'recall':return mergePose('command',{torso:[.01,index%2?.23:-.23,0],head:[-.12,index%2?-.30:.20,0]});
    case 'rolling':return mergePose('spin',{yaw:action.angle});
    case 'rush':return mergePose(base==='flight'?'flight':'dash',{roll:action.side?Math.sign(action.side)*.17:0});
    case 'hook':return mergePose('cast');
    case 'detonate':return mergePose('brace');
    case 'sheath':return mergePose('draw');
    default:return mergePose(base);
  }
}
export function createArchiveSpecialMoves(id,stance) {
  const technique=archiveSpecials[id], base=mergePose(technique.choreography);
  const closesFromAir=technique.cues.some(c=>['slash','hook','slam'].includes(c.kind)||c.ram);
  const windup=(air)=>({sp:true,isAir:air,armor:true,dur:.42,wpn:[[0,technique.weapon]],spNext:air?'SPA_ATTACK':'SP_ATTACK',
    ...(!air&&{spHold:'SPC_CH'}),clip:new Clip([frame(0,poses.ready),frame(.32,base),frame(.42,base)],stance),ev:air&&closesFromAir?[[.01,'archive-dive'],[.02,'burst']]:[[.01,'burst']]});
  const strike=(air)=>{
    const keys=[frame(0,base)], wpn=[[0,technique.weapon]];
    const events=technique.cues.map((action,i)=>{
      keys.push(frame(action.at,cuePose(action,technique,i),'snap'));
      if(action.weapon)wpn.push([action.at,action.weapon]);
      return [action.at,'archive-special',i];
    });
    const dur=technique.cues.at(-1).at+.35;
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
function targets(hero,reach=48) {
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
    list.push({pos:aimPoint(enemy),score});
  }
  for(const enemy of g.commanders.list)consider(enemy,true);
  for(const enemy of g.crowd.list)consider(enemy,false);
  return list.sort((a,b)=>a.score-b.score).map(item=>item.pos);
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
function emitBeam(hero,action,aims,stored) {
  const cnt=action.count??1;
  for(let i=0;i<cnt;i++){
    const lane=cnt>1?i/(cnt-1)*2-1:0;
    const paired=cnt>1 || action.side!=null || action.head || action.belly;
    const from=paired ? point(hero,1.0,action.side??lane*.88,action.head?3:action.belly?1.63:2.15) :
      hero.muzzle(new T.Vector3());
    const saved=action.fixed?stored.sight?.clone():null;
    const p=saved||aims[action.targets?i%Math.max(1,aims.length):0]?.clone()||point(hero,26);
    p.y+=action.lift??0;
    if(!action.targets || !aims.length || i>=aims.length) {
      const sn=Math.sin(hero.heading),cs=Math.cos(hero.heading);
      const angle=(action.spread??0)*lane+(action.sweep??0);
      const lat=Math.tan(angle)*Math.max(4,Math.hypot(p.x-from.x,p.z-from.z));
      p.x+=cs*lat;p.z-=sn*lat;
    }
    ray(hero,action,from,p);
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
function deploy(hero,action,target,cache){
  cache.bits=[];
  const origin=point(hero,-.40,0,3.15);
  for(let i=0;i<action.count;i++){
    const turn=hero.heading+i*Math.PI*2/action.count;
    let p;
    switch(action.formation){
      case 'flanks':p=target.clone().add(vec(Math.cos(hero.heading)*(i%2?1:-1)*(5+i*.32),2+Math.floor(i/2),-Math.sin(hero.heading)*(i%2?1:-1)*(5+i*.32)));break;
      case 'reflect':p=point(hero,7+i*2,i?8:-8,4+i);break;
      case 'rain':p=target.clone().add(vec(Math.sin(turn)*5,8+Math.cos(turn),Math.cos(turn)*5));break;
      case 'field':p=point(hero,5+Math.sin(turn)*3,Math.cos(turn)*8,4+Math.sin(turn)*2);break;
      default:p=target.clone().add(vec(Math.sin(turn)*6,2+(i%3)*1.3,Math.cos(turn)*6));
    }
    cache.bits.push(p);
    specialShape(hero,'fin',origin,p,action.color,1.45,.85);
    if(action.formation==='reflect')line(hero,origin,p,action.color,.035,1.22);
  }
}
function layChainMines(hero,target,cache,color) {
  cache.mines=[];
  const start=point(hero,.6,1,1.8);
  for(let i=0;i<4;i++){
    const an=hero.heading+(i-1.5)*1.08;
    const p=target.clone().add(vec(Math.sin(an)*2.4,-1+i*.15,Math.cos(an)*2.4));
    specialShape(hero,'mine',start,p,color,.62+i*.2,.95);
    line(hero,i?cache.mines[i-1]:start,p,color,.055,.48+i*.1);
    cache.mines.push(p);
  }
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
  const a={...base,color:profile.color};
  const cache=index===0 ? (hero.archiveCast={}) : (hero.archiveCast??={});
  const g=hero.game, aims=targets(hero,a.range||52), target=aims[0]||point(hero,18);
  switch(a.kind){
    case 'beam':case 'burst':emitBeam(hero,a,aims,cache);break;
    case 'shell':
      for(let i=0;i<a.count;i++){
        const dest=(aims[a.targets?i%Math.max(aims.length,1):0]||target).clone();
        dest.add(vec(Math.sin(hero.heading)*(a.depth||0),-.75,Math.cos(hero.heading)*(a.depth||0)));
        launchShell(hero,a,point(hero,.9,(i%2?.64:-.64),2.1),dest);
      }
      g.audio.play('bazooka',{at:hero.pos,vol:.66});break;
    case 'slash':sweep(hero,a,a.color);break;
    case 'slam':{
      const at=point(hero,3.1,0,.18);
      g.fx.shock(at,a.reach,a.color,.55);blast(hero,at,a.reach,a.damage,true);break;
    }
    case 'rush':dash(hero,a,a.color,target);break;
    case 'charge':g.fx.star(point(hero,.8,.33,2),a.color,1.6);g.fx.ring(hero.pos,.1,2.6,a.color,.35,hero.pos.y+2,[.6,.3]);break;
    case 'sight':cache.sight=target.clone();g.fx.aimLine(point(hero,.8,.32,2.1),cache.sight,.78);break;
    case 'lock-fan':for(const p of aims.slice(0,a.count))g.fx.ring(p,2.4,.55,a.color,.38,p.y,[.65,.1]);break;
    case 'deploy':deploy(hero,a,target,cache);break;
    case 'volley':case 'missile-bits':
      for(const [i,source] of (cache.bits||[]).entries()){
        const p=aims[a.spreadTargets?i%Math.max(1,aims.length):0]||target;
        if(a.kind==='missile-bits')launchShell(hero,{...a,radius:2.7,speed:33},source,p);
        else ray(hero,{...a,width:.36,range:Math.max(6,source.distanceTo(p)+3)},cache.bits[(i+(a.rotate||0))%cache.bits.length],p);
      }
      break;
    case 'recall':for(const p of cache.bits||[])specialShape(hero,'fin',p,point(hero,-.33,0,3),a.color,.30,.6);cache.bits=[];break;
    case 'mark-mines':layChainMines(hero,target,cache,a.color);break;
    case 'detonate':if(cache.mines?.[a.site])blast(hero,cache.mines[a.site],4.7,72);break;
    case 'echo':specialShape(hero,'echo',hero.pos,hero.pos,a.color,.55);break;
    case 'sheath':g.fx.glint(point(hero,0,-.65,1.55),a.color);break;
    case 'psycho':g.fx.bolts(hero.pos,3.6,a.color,6);g.fx.dome(hero.pos,.8,4.4,a.color,.40);break;
    case 'shield':g.fx.dome(hero.pos,.65,4.0,a.color,.83);break;
    case 'reflect':{
      const p=cache.bits?.[a.lane];if(!p)break;
      line(hero,point(hero,.85,.45,2.1),p,a.color,.20,.35);
      ray(hero,{...a,width:.81},p,target);break;
    }
    case 'hook':{
      const origin=point(hero,-.4,0,1.85),end=target.clone();
      if(origin.distanceTo(end)>a.reach)end.sub(origin).setLength(a.reach).add(origin);
      line(hero,origin,end,a.color,.11,.46);
      g.combat.heroStrike(hero,{shape:'line',len:a.reach,width:3.5,hy:8,dmg:a.damage,kb:2,up:1,pull:12,sp:true},++g.projectiles.serial);
      break;
    }
    case 'rolling':
      for(const d of [a.angle,a.angle+Math.PI]){
        const origin=point(hero,.1,0,2.05), dest=origin.clone().add(vec(Math.sin(hero.heading+d)*35,0,Math.cos(hero.heading+d)*35));
        ray(hero,{...a,width:.98,range:36},origin,dest);
      }break;
    case 'pin':cache.pin=target.clone();g.fx.star(cache.pin,a.color,1.3);break;
    case 'burst-pin':if(cache.pin)blast(hero,cache.pin,5.2,a.damage);break;
    case 'fly-pack':cache.pack=target.clone();specialShape(hero,'pack',point(hero,-.6,0,2.8),cache.pack,a.color,1.2,1.24);break;
    case 'pack-hit':if(cache.pack)blast(hero,cache.pack,4.2,a.damage);break;
  }
  return true;
}
