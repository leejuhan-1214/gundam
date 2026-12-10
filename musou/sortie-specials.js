import {Vector3} from 'three';
import {beamImpact} from './special-impact.js';
import {beginFlight,flyPath} from './special-flight.js';

// Each cue is attached to an actual firing, sweeping or landing phase. Damage
// budgets below are before difficulty and officer defense, across one stock.
const phase=(passes,times,kind,radius,damage,every=1)=>({passes,times,kind,radius,damage,every});
const sequences={
  gundam:{SP_FL:phase(0,[.54,1.51,2.54],'strike',7.6,76),SP_JV:phase(0,[.91],'strike',10,122),
    SPA_FIRE:phase(0,[.17],'shell',7.3,106,2)},
  guncannon:{SP_FL:phase(0,[.75,2.1,3.55,4.90],'strike',7.8,73),SP_FIN:phase(0,[.39],'strike',9.4,127),
    SPA_FIRE:phase(0,[.15],'shell',7.2,89,3)},
  ball:{SP_FL:phase(2,[.72,1.34],'strike',8.2,67),SP_FIN:phase(0,[.40],'shell',11,154),SPA_RAM:phase(2,[.45],'strike',8,91),
    SPA_BLAST:phase(2,[.38],'shell',8.4,138)},
  gm:{SP_FIRE:phase(2,[.34,.83],'beam',6.3,81),SP_OUT:phase(0,[.32],'strike',9.1,114),
    SPA_RAM:phase(2,[.54,1.21],'strike',8.5,109),SPA_END:phase(0,[.35],'strike',10.1,155)},
  zaku:{SP_CLEAVE:phase(3,[.24,.66,1.10],'strike',7.1,52),SPA_STRAFE:phase(3,[.25,.63,1.03],'spray',6.2,70)},
  gouf:{SP_CAST:phase(2,[.33,.65],'strike',8.5,63),SP_CUT:phase(2,[.38],'strike',8.8,80),
    SPA_STRAFE:phase(3,[.24,.66,.96],'spray',6.5,64),SPA_END:phase(0,[.32],'spray',7.2,112)},
  zgok:{SP_RAKE:phase(3,[.24,.65,.92],'strike',7.7,55),SP_FIN:phase(0,[.30],'beam',8.7,109),
    SPA_FIRE:phase(3,[.21,.66,.98],'beam',7.8,92)},
};
const flightStyles={gundam:['strafe',5.3],guncannon:['recoil',5.3],zaku:['strafe',4.5],gouf:['strafe',4.5],zgok:['orbit',4.1]};
export const specialLabels={
  gundam:['재블린 연속 찌르기 · 지면 강타','활강 바주카 융단폭격'],
  guncannon:['연속 격투 · 지면 충격파','반동 도약 · 240mm 교차 포격'],
  ball:['매니퓰레이터 난타 · 180mm 포격','두 차례 강하 돌격 · 반동 포격'],
  gm:['실드 띄우기 · 빔 스프레이 난사','저공 실드 돌파 · 충격파'],
  zaku:['히트 호크 연속 휩쓸기','저공 횡이동 · 머신건 소사'],
  gouf:['히트 로드 포획 · 연속 회전참','활강 핑거 발칸 소사'],
  zgok:['아이언 네일 난무 · 메가 입자포','선회 미사일 · 양손 메가 입자포'],
  guntank:['전방위 미사일 · 포격','도약 후퇴 · 120mm 면 제압'],
};
export function nativeSpecialMove(id,name,move){
  if(!sequences[id])return move;
  const seq=sequences[id][name];
  const hits=move.hits?.map(hit=>({...hit,...(hit.range&&{range:hit.range*1.36}),
    ...(hit.width&&{width:hit.width*1.35}),...(hit.arc&&{arc:Math.min(360,hit.arc*1.18)})}));
  if(!seq)return hits?{...move,hits}:move;
  const ev=[...(move.ev||[]),...seq.times.map(t=>[t,'sortie-special',seq])].sort((a,b)=>a[0]-b[0]);
  return {...move,...(hits&&{hits}),...(seq.passes&&{spRepeat:seq.passes}),ev};
}
function nearby(hero){
  const g=hero.game,origin=hero.pos,result=[];
  for(const e of [...g.commanders.list,...g.crowd.list]){
    if(!e.alive||e.hp<=0||['drop','dying','held','dead'].includes(e.state))continue;
    const p=e.pos||e,x=p.x-origin.x,z=p.z-origin.z,d=x*x+z*z;
    if(d<45*45)result.push({x:p.x,y:(p.y||0)+1.4,z:p.z,d});
  }
  return result.sort((a,b)=>a.d-b.d);
}
function shell(hero,from,to,damage,radius){
  const dir=to.clone().sub(from),distance=dir.length();
  if(distance<.01)return;
  dir.multiplyScalar(1/distance);
  hero.game.fx.muzzle(from,dir,0xffc16d,1.1);
  hero.game.projectiles.shell(hero,from,dir,{speed:56,fuse:distance/56+.02,r:radius,dmg:damage,kb:4,up:2,sp:true,lite:true,big:false});
}
export function nativeSpecialCue(hero,s){
  if(hero.game.net?.role==='guest'||((hero.spCount||1)-1)%s.every)return;
  const g=hero.game,n=hero.specialBeat++,sn=Math.sin(hero.heading),cs=Math.cos(hero.heading);
  const damage=s.damage/((hero.suit.power||1)*(hero.spPower||1));
  if(s.kind==='strike'){
    const at=hero.pos.clone();at.x+=sn*1.35;at.z+=cs*1.35;
    g.fx.shock(at,s.radius,hero.suit.spColor??0xffa2d4,.34);
    g.combat.aoe(hero,at.x,at.y+.55,at.z,s.radius,damage,3,1.4,++g.projectiles.serial,false,true);
    return;
  }
  const targets=nearby(hero),slot=(hero.suit.combatId||hero.suit.id)==='ball'?Math.floor(targets.length/2):n;
  const p=targets[slot%Math.max(1,targets.length)];
  const to=p?new Vector3(p.x,p.y,p.z):new Vector3(hero.pos.x+sn*15,.6,hero.pos.z+cs*15);
  const from=hero.muzzle(new Vector3(),n%2);
  if(s.kind==='shell'){shell(hero,from,to,damage,s.radius);return;}
  const dir=to.clone().sub(from).normalize(),color=hero.suit.spColor??0x9ddcff;
  if(s.kind==='spray'){
    // Distribute individual machine-gun rounds across the formation.
    for(let i=0;i<4;i++){
      const q=targets[(n*2+i)%Math.max(1,targets.length)],end=q?new Vector3(q.x,q.y,q.z):to;
      const ray=end.clone().sub(from).normalize();
      hero.bullets.fire(from,ray,{kind:(hero.suit.combatId||hero.suit.id)==='zaku'?'mg':'finger',dmg:damage*.58,sp:true});
    }
    g.fx.muzzle(from,dir,0xffc779,.7);
  }else{
    g.projectiles.heroBeam(hero,from,dir,{sp:true,w:1.1,r:1.1,dmg:damage*.55,kb:2,up:1});
    beamImpact(hero,from,dir,45,1.1,s.radius,damage*.75,color);
    g.fx.muzzle(from,dir,color,1.2);
  }
}
export function moveNativeFlier(hero,dt){
  const style=flightStyles[hero.suit.combatId||hero.suit.id];
  if(!style||hero.spKind!=='air')return;
  hero.sortieFlight??=beginFlight(hero);hero.flightTime+=dt;
  flyPath(hero,hero.sortieFlight,style[0],hero.flightTime/style[1],dt);
}
export function fireAirTank(hero,dt){
  const t=hero.stateT,g=hero.game;
  hero.sortieFlight??=beginFlight(hero);
  flyPath(hero,hero.sortieFlight,'recoil',t/4.8,dt);
  hero.thrust(1.1);
  const beat=hero.specialBeat;
  if(beat<12&&t>=.20+beat*.36){
    const foes=nearby(hero);
    for(let side=0;side<2;side++){
      const p=foes[(beat+side*2)%Math.max(1,foes.length)],span=(side?1:-1)*4;
      const to=p?new Vector3(p.x,p.y,p.z):hero.pos.clone().add(new Vector3(Math.sin(hero.heading)*14+Math.cos(hero.heading)*span,-hero.pos.y,Math.cos(hero.heading)*14-Math.sin(hero.heading)*span));
      shell(hero,hero.muzzle('shell',side,new Vector3()),to,beat===11?135:93,beat===11?8.8:6.1);
    }
    g.audio.play('rifle',{at:hero.pos,vol:.6});hero.pitchKick=1;hero.specialBeat++;
  }
  if(t>=4.8){hero.state='air';hero.vel.y=-1;hero.invuln=.8;}
}
