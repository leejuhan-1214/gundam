import {MathUtils, Vector3} from 'three';
import {Clip} from 'dwg-original/src/core/rig.js';
import {specialShape} from './archive-special-fx.js';
import {beamImpact} from './special-impact.js';
import {beginFlight, flyPath} from './special-flight.js';

// Each line is one stock attack. The three lines in a set are tap, hold and
// airborne. Keys, gear changes and damage events run on the same beat clock.
const art = (label, phrase, path) => ({label, beats:phrase.split(' '), path});
const set = (color, weapon, tap, hold, air) => ({color, weapon, tap, hold, air});
const styles = {
  phenex:set(0x83f8ff, 'saber',
    art('황금 궤적 · 좌우 돌파 후 빔 매그넘', 'pass reverse cross lift pass magnum'),
    art('불사조의 날개 · 확산 사격 후 회전 돌파', 'fan cross spin pass fan lift spin'),
    art('푸른 섬광 · 교차 베기 후 수직 강타', 'pass cut cross reverse lift smash', 'cross')),
  arios:set(0xafffa3, 'saber',
    art('GN 협격 · 연사로 파고들어 양옆 베기', 'burst pass cut burst reverse cross'),
    art('녹색 선회 · 회전참과 양팔 연사', 'spin pair cross pair spin burst pair'),
    art('급강하 소사 · 양팔 사격 후 돌진 베기', 'pair burst pair burst pair pass', 'flyby')),
  'char-zaku':set(0xff936e, 'hawk',
    art('붉은 삼연격 · 어깨 돌진과 히트 호크 후 발차기', 'ram cut kick pass reverse kick'),
    art('혜성 추격 · 머신건 소사 후 회전 찍기', 'burst burst pass kick lift spin smash'),
    art('유성 킥 · 급강하 발차기와 연속 도끼질', 'kick cut reverse lift cut smash', 'dive')),
  dom:set(0xffbc75, 'saber',
    art('호버 돌파 · 바주카 후 히트 사벨 회전참', 'shell ram pass reverse cross spin'),
    art('중포 압박 · 좌우 활주 포격 후 몸통 박치기', 'shell driftL driftR shell driftL driftR ram'),
    art('강하 제압 · 바주카와 착지 회전참', 'shell driftL shell driftR shell spin', 'strafe')),
  'rick-dom':set(0xe5a3ff, 'saber',
    art('반동 이탈 · 후퇴 포격 후 돌진 베기', 'recoil recoil shell cross pass lift'),
    art('포위 돌파 · 회전참과 근거리 폭격', 'ram spin recoil spin pass recoil shell'),
    art('역추진 포화 · 상승 후퇴하며 연속 폭격', 'recoil shell driftR driftL recoil shell', 'recoil')),
  bawoo:set(0xffac6e, 'saber',
    art('교차 폭격 · 양팔 유탄 후 엇갈려 베기', 'grenade cross grenade pass reverse spin'),
    art('쌍열 포위망 · 유탄과 사벨로 번갈아 돌파', 'pass grenade grenade cross lift grenade grenade'),
    art('회귀 폭격 · 선회하며 양팔 유탄 투하', 'grenade grenade driftL driftR grenade grenade', 'orbit')),
  vigna:set(0xffabdc, 'saber',
    art('창끝 돌파 · 연속 찌르기와 빔 런처', 'thrust cross thrust lift beam lance'),
    art('집속 산개 · 확산탄을 뿌린 뒤 관통 사격', 'driftBeam fan beam sidestep fan beam lance'),
    art('저공 관통 · 양옆으로 활강하며 빔 런처 연사', 'beam fan lance beam fan lance', 'strafe')),
  qubeley:set(0xff8ee7, 'saber',
    art('판넬 포위 · 여섯 방향에서 협공 후 손목 빔', 'bits pair converge bits converge pair'),
    art('사선 봉쇄 · 전방을 가르며 판넬 집중 사격', 'bits pass bits cross converge spin converge'),
    art('장미 궤도 · 선회하며 판넬 분산·집중 사격', 'bits converge bits pair bits converge', 'orbit')),
  'zz-gundam':set(0x9acbff, 'saber',
    art('더블 버스트 · 사벨 강타 후 더블 빔 라이플', 'lift smash pair pair spin pair'),
    art('쌍열 관통 · 양쪽 총구에서 고출력 연속 사격', 'pair twinLance pair pair twinLance pair twinLance'),
    art('중력 돌파 · 양쪽 빔을 쏘며 강하 후 내려찍기', 'pair twinLance pair twinLance pair smash', 'strafe')),
  banshee:set(0xffc558, 'saber',
    art('금빛 발톱 · 연속 올려베기와 암드 아머 BS', 'lift cut lift reverse cross lance'),
    art('검은 포효 · 관통 사격과 회전 베기 반복', 'lance pass spin lance cross spin lance'),
    art('나선 추격 · 회전참으로 몰아넣고 집중 사격', 'spin cross spin lift beam magnum', 'helix')),
  jesta:set(0xb6ddff, 'saber',
    art('돌입 엄호 · 옆걸음 점사 후 근거리 돌격', 'driftBeam burst sidestep burst ram thrust'),
    art('교대 사선 · 좌우 이동하며 부채꼴 사격', 'sidestep fan burst driftBeam fan burst magnum'),
    art('상공 제압 · 반동으로 거리 벌리며 라이플 점사', 'burst beam fan burst beam burst', 'recoil')),
  'gerbera-tetra':set(0xff7886, 'saber',
    art('가속 연사 · 돌진과 빔 머신건 교차 소사', 'pass burst cross burst pass burst'),
    art('추격 탄막 · 근접 회전 후 좌우로 연사', 'spin burst driftBeam burst sidestep burst fan'),
    art('급선회 소사 · 머리 위를 지나 측면까지 연사', 'burst fan burst burst fan burst', 'flyby')),
  strike:set(0x93e6ff, 'saber',
    art('근접 돌입 · 발차기와 사벨 후 라이플 추격', 'kick thrust reverse kick cut beam'),
    art('돌파 연계 · 어깨로 밀친 뒤 사벨로 강타', 'beam ram lift thrust kick spin smash'),
    art('공중 반격 · 라이플로 견제 후 발차기와 찌르기', 'beam kick pass beam kick thrust', 'cross')),
  'arch-destiny':set(0xff7293, 'saber',
    art('붉은 날개 · 좌우로 가르며 사벨 연속 회전', 'cross pass spin reverse cross spin'),
    art('섬광 돌파 · 확산 사격과 고속 관통 찌르기', 'fan pass thrust cross fan pass thrust'),
    art('나선 난무 · 회전하며 돌파 후 마지막 찌르기', 'pass spin cross spin lift thrust', 'helix')),
  titus:set(0xfa99ee, 'claw',
    art('빔 래리어트 · 어깨로 들이받고 두 팔로 휩쓸기', 'ram hook ram hook spin spin'),
    art('압쇄 격투 · 연속 무릎차기와 양손 내리찍기', 'ram knee hook knee ram lift smash'),
    art('낙하 프레스 · 무릎으로 강하 후 전신 강타', 'knee ram hook spin knee smash', 'dive')),
  'barbatos-1':set(0xffc387, 'mace',
    art('철퇴 난격 · 옆으로 휘두른 뒤 지면 강타', 'cut reverse ram cut lift smash'),
    art('쇄도 일격 · 어깨로 밀어붙이며 세 차례 내려찍기', 'ram smash lift smash ram lift smash'),
    art('수직 분쇄 · 메이스로 급강하 후 반복 강타', 'smash ram lift smash lift smash', 'dive')),
  'barbatos-4':set(0x89dbff, 'mace',
    art('회전 분쇄 · 메이스로 돌며 올려친 뒤 찌르기', 'spin lift thrust reverse spin thrust'),
    art('관통 돌진 · 연속 찌르기와 회전 후 내려찍기', 'thrust pass thrust cross spin thrust smash'),
    art('나선 철퇴 · 비스듬히 진입해 회전 후 지면 강타', 'pass reverse spin cross spin smash', 'helix')),
  flauros:set(0xff9184, 'claw',
    art('레일건 교차 사격 · 좌우 포신 교대 후 동시 포격', 'railL railR railL railR rails rails'),
    art('거점 분쇄 · 두 포신 일제 사격과 집중 관통', 'rails railL rails railR rails rails rails'),
    art('반동 폭격 · 공중에서 뒤로 물러나며 쌍포 사격', 'rails railR rails railL railR rails', 'recoil')),
};

// Ranged beats may originate from a barrel, a pair of ports or deployed bits.
// "weight" divides one damage budget between attacks and between pellets.
const melee = (pose, forward, side, radius, weight=1) => ({pose,forward,side,radius,weight});
const shot = (kind, count, radius, weight=1, extra={}) => ({kind,count,radius,weight,...extra});
const actions = {
  cut:melee('cut',3,0,6.8), reverse:melee('reverse',2.5,0,7.1),
  pass:melee('cut',7,2.8,7), cross:melee('reverse',7,-2.8,7),
  spin:melee('spin',2,0,8.5,1.2), thrust:melee('thrust',6,0,6.5),
  lift:melee('lift',2,0,7.1), smash:melee('smash',2.5,0,9.2,1.5),
  kick:melee('kick',5,0,6.6), ram:melee('ram',6,0,6.8),
  knee:melee('knee',4,0,6.5), hook:melee('hook',2,-1,7),
  beam:shot('beam',1,5.2), magnum:shot('beam',1,8,1.4,{heavy:true}),
  lance:shot('beam',1,6.8,1.3,{heavy:true}),
  pair:shot('beam',2,5.4), twinLance:shot('beam',2,7,1.4,{heavy:true}),
  fan:shot('fan',5,4.6,1.18), burst:shot('burst',4,4.3),
  driftBeam:shot('beam',1,5.6,1,{side:3}), sidestep:shot('beam',1,5.6,1,{side:-3}),
  shell:shot('shell',1,7,1.15), grenade:shot('shell',2,5.6),
  recoil:shot('shell',1,7.3,1.15,{forward:-2.5}),
  driftL:shot('shell',1,6,1,{side:3}), driftR:shot('shell',1,6,1,{side:-3}),
  railL:shot('rail',1,6,1,{port:1}), railR:shot('rail',1,6,1,{port:0}),
  rails:shot('rail',2,7.5,1.3,{heavy:true}),
  bits:shot('bits',6,4.8,1.1), converge:shot('bits',6,5.5,1.1,{focus:true}),
};

const ready = {
  y:-.10, pitch:0, roll:0, torso:[.10,-.15,0], head:[-.06,.12,0],
  uArmR:[-.37,.08,-.31], fArmR:[-.72,0,0], hand:[1.04,0,0],
  uArmL:[-.41,-.09,.35], fArmL:[-.85,0,0],
  thighR:[-.31,0,-.18], shinR:[.47,0,0], thighL:[-.12,0,.17], shinL:[.35,0,0],
};
const wind = {torso:[.02,-.65,.06],uArmR:[-.64,-.26,-1.06],fArmR:[-.67,0,0]};
const across = {torso:[.15,.62,-.08],uArmR:[-1.24,.42,-.12],fArmR:[-.28,0,0],uArmL:[.20,0,.54]};
const high = {torso:[-.17,-.24,.04],uArmR:[-2.27,.04,-.36],fArmR:[-.53,0,0],uArmL:[-1.28,0,.27]};
const low = {y:-.25,torso:[.44,.22,-.09],uArmR:[-.56,.18,-.25],fArmR:[-.33,0,0],thighR:[-.68,0,-.18],shinR:[.89,0,0]};
const coil = {torso:[.14,-.52,.06],uArmR:[.19,0,-.28],fArmR:[-1.09,0,0],uArmL:[-.94,0,.31]};
const reach = {torso:[.19,.25,-.06],uArmR:[-1.41,.03,-.09],fArmR:[-.19,0,0],uArmL:[.20,0,.47]};
const tuck = {torso:[-.09,.36,.13],thighR:[-1.25,0,-.21],shinR:[1.73,0,0],uArmL:[-.87,0,.58]};
const swings = {
  cut:[wind,across], reverse:[across,wind], lift:[low,high], smash:[high,low],
  thrust:[coil,reach], hook:[coil,across],
  kick:[tuck,{...tuck,torso:[-.31,-.32,.12],thighR:[-1.61,0,-.19],shinR:[.16,0,0]}],
  knee:[coil,{...tuck,thighR:[-1.65,0,-.21]}],
  ram:[wind,{pitch:.24,torso:[.24,-.64,-.14],uArmL:[-.26,0,.45],fArmL:[-1.31,0,0]}],
  spin:[coil,{torso:[.06,.37,.05],uArmR:[-.72,0,-1.22],uArmL:[-.82,0,1.15],fArmR:[-.23,0,0],fArmL:[-.22,0,0]}],
};
function firing(a) {
  if(a.kind==='bits'){
    const open = {torso:[-.05,.07,0],uArmR:[-.89,0,-.86],uArmL:[-.89,0,.86]};
    return [open,{...open,uArmR:[-1.19,0,-1.21],uArmL:[-1.19,0,1.21]}];
  }
  if(a.kind==='rail'){
    const brace = {...low,torso:[.33,0,0],head:[-.28,0,0]};
    return [brace,{...brace,torso:[.18,0,0],head:[-.13,0,0]}];
  }
  const aim = {torso:[.05,0,0],uArmR:[-1.24,.04,-.15],fArmR:[-.4,0,0],hand:[1.31,0,0]};
  if(a.count===2)Object.assign(aim,{uArmL:[-1.24,-.04,.15],fArmL:[-.4,0,0]});
  return [aim,{...aim,torso:[a.heavy || a.kind==='shell' ? -.11 : -.02,0,0],fArmR:[-.55,0,0]}];
}

function performance(stance, style, art, charged=false) {
  const air=!!art.path, beats=art.beats.map(key=>actions[key]);
  const step=air ? .59 : charged ? .61 : .57, dur=beats.length*step;
  const budget=(charged?630:560)/beats.reduce((sum,a)=>sum+a.weight,0);
  const keys=[], ev=[], wpn=[], cuts=[];
  let yaw=0;
  function key(t,pose,e='smooth'){
    keys.push({t,p:{...ready,yaw,...(air && {roll:.16*Math.sin(t*3),thighR:[-.57,0,-.2],shinR:[.82,0,0]}),...pose},e});
  }
  key(0,{});
  for(const [index,a] of beats.entries()){
    const start=index*step, hit=start+step*(a.kind==='burst' ? .43 : .62);
    const token=a.kind?'gun':style.weapon;
    if(wpn.at(-1)?.[1]!==token)wpn.push([start,token]);
    const [before,after]=a.kind?firing(a):swings[a.pose];
    key(start+.29*step,before);
    if(a.pose==='spin'){
      key(hit,{...after,yaw:yaw+Math.PI},'in');
      yaw+=Math.PI*2;
      key(start+.95*step,after,'out');
    }else{
      key(hit,after,a.kind?'smooth':'out');
      key(start+.82*step,a.kind?before:after);
    }
    if(!a.kind)cuts.push({t:hit-.15,t1:hit+.13});
    // A burst is four separate, time-staggered discharges. A paired volley
    // shares a firing frame but uses both socket positions.
    const rounds=a.kind==='burst'?a.count:1;
    for(let i=0;i<rounds;i++){
      ev.push([hit+i*.072,'unit-special',{
        action:a,index,round:i,color:style.color,damage:budget*a.weight/(a.count||1),
        finish:index===beats.length-1 && i===rounds-1,
      }]);
    }
  }
  key(dur,{});
  return {sp:true, isAir:air, armor:true, rate:1, dur, clip:new Clip(keys,stance), wpn, cuts, ev,
    performance:{beats,step,path:art.path}};
}

export function reinforcementSpecials(id,stance) {
  const style=styles[id], {tap,hold,air}=style;
  const moves={
    SP_ATTACK:performance(stance,style,tap),
    SPC_ATTACK:performance(stance,style,hold,true),
    SPA_ATTACK:performance(stance,style,air),
  };
  const start=(next,isAir=false,charge=false)=>{
    const dur=charge ? .78 : .45;
    const pose={...ready,...(isAir?wind:coil)};
    return {sp:true,armor:true,rate:1,dur,isAir,wpn:[[0,moves[next].wpn[0][1]]],
      spNext:next,ev:[[.04,charge?'charge':'burst']],
      clip:new Clip([{t:0,p:charge?pose:ready},{t:dur,p:pose}],stance)};
  };
  moves.SP_IN={...start('SP_ATTACK'),spHold:'SPC_CH'};
  moves.SPC_CH={...start('SPC_ATTACK',false,true),chargeAura:true,spcStep:.55};
  moves.SPA_IN=start('SPA_ATTACK',true);
  return {moves,guide:[
    ['S',tap.label,'SP'],['S 길게',hold.label+' · 보유 SP 최대 3칸','SPC'],['U S',air.label,'SPA'],
  ]};
}

const wrap = angle=>Math.atan2(Math.sin(angle),Math.cos(angle));
function groundStep(hero, a, progress, target, dt) {
  const p=hero.pos;
  let forward=a.forward||0;
  if(target){
    const dx=target.x-p.x,dz=target.z-p.z;
    const turn=wrap(Math.atan2(dx,dz)-hero.heading);
    hero.heading+=MathUtils.clamp(turn,-dt*5,dt*5);
    // Stop short of the target except on a negative (recoil) step.
    if(forward>0)forward=Math.min(forward,Math.max(0,(Math.hypot(dx,dz)-1.6)*1.8));
  }
  if(!forward && !a.side)return;
  const sn=Math.sin(hero.heading), cs=Math.cos(hero.heading);
  const dx=progress*(sn*forward+cs*(a.side||0)), dz=progress*(cs*forward-sn*(a.side||0));
  const count=Math.ceil(Math.hypot(dx,dz)/.34);
  for(let i=0;i<count;i++){
    const x=p.x+dx/count, z=p.z+dz/count;
    if(hero.game.world.blocked(x,z,hero.radius))break;
    p.x=x;p.z=z;
  }
  if(count)hero.thrust(1.15);
}

export function specialTick(hero, move, t, prev, dt) {
  const plan=move.performance;
  if(!plan)return;
  const {beats,step,path}=plan;
  const i=Math.min(beats.length-1,Math.floor(t/step));
  if(path){
    if(prev===0 || !hero.unitFlight)hero.unitFlight=beginFlight(hero);
    flyPath(hero,hero.unitFlight,path,t/move.dur,dt);
    hero.thrust(1.1);
  }
  const lock=hero.aimAt(hero.heading,42,1.85);
  const target=lock?.pos||lock;
  if(!path){
    const phase=time=>MathUtils.smoothstep(time/step-i,.04,.76);
    groundStep(hero,beats[i],phase(t)-phase(prev),target,dt);
  }
  hero.aimYaw=hero.heading;
  if(hero.wpn!=='gun' || !target){
    hero.gunAim=null;
    return;
  }
  // Aim with the hull. Keep the supporting arm facing forward if a low pass
  // has already carried us across a target when the next volley begins.
  const dx=target.x-hero.pos.x, dz=target.z-hero.pos.z;
  const offset=MathUtils.clamp(wrap(Math.atan2(dx,dz)-hero.heading),-.48,.48);
  const yaw=hero.aimYaw=hero.heading+offset;
  const slope=((target.y||0)-hero.pos.y-.7)/Math.max(5,Math.hypot(dx,dz));
  hero.gunAim??=new Vector3();
  hero.gunAim.set(Math.sin(yaw),MathUtils.clamp(slope,-1.15,.8),Math.cos(yaw)).normalize();
}

function impact(hero, a, color, damage, finish) {
  const g=hero.game;
  const smash=a.pose==='smash', spin=a.pose==='spin', lift=a.pose==='lift';
  const reach=spin?0:a.pose==='thrust'?4:2;
  const at=hero.pos.clone();
  at.x+=Math.sin(hero.heading)*reach;
  at.z+=Math.cos(hero.heading)*reach;
  at.y+=smash ? .15 : 1.45;
  if(smash || a.pose==='ram' || a.pose==='knee'){
    g.fx.shock(at,a.radius,color,.38);
    g.fx.sparks(at,18,color,12);
  }else{
    const rotation=new Vector3(hero.heading+(a.pose==='reverse'?Math.PI:0),lift?-.9:-.12,spin?0:.25);
    specialShape(hero,'arc',at,rotation,color,.29,a.radius*.86);
  }
  g.combat.aoe(hero,at.x,at.y,at.z,a.radius,damage,finish?9:2,lift?6:finish?4:1,
    ++g.projectiles.serial,finish,true);
}

// Fan and funnel volleys split between nearby targets. The first shot stays
// on the selected officer. A focused volley keeps every emitter on that target.
function discharge(hero, a, port, lane, target, color, damage, finish) {
  const g=hero.game;
  const from=a.kind==='bits' && hero.externalModel?.remoteMuzzle ?
    hero.externalModel.remoteMuzzle(new Vector3(),port) : hero.muzzle(new Vector3(),port%2);
  const dir=new Vector3();
  if(target)dir.set(target.x,(target.y||0)+1.55,target.z).sub(from);
  if(dir.lengthSq()<.01)dir.set(Math.sin(hero.heading)*18,-hero.pos.y,Math.cos(hero.heading)*18);
  const range=dir.length();
  dir.normalize();
  if(lane){
    const s=Math.sin(lane), c=Math.cos(lane);
    dir.set(dir.x*c+dir.z*s,dir.y,dir.z*c-dir.x*s);
  }
  g.fx.muzzle(from,dir,color,a.heavy?1.3:.78);
  const kb=finish?7:1.8,up=finish?3:.5;
  if(a.kind==='shell'){
    g.projectiles.shell(hero,from,dir,{sp:true,speed:55,fuse:range/55+.02,r:a.radius,dmg:damage,kb,up,big:false,lite:!finish});
    return;
  }
  // Most of the shot is spent at the first impact so aerial salvos can
  // clear a formation even when the narrow direct shot only hits one suit.
  const direct=damage*.28;
  if(hero.suit.id==='char-zaku' && hero.bullets){
    hero.bullets.fire(from,dir,{kind:'mg',sp:true,dmg:direct});
  }else{
    const width=a.heavy?1.3:a.kind==='bits' ? .44 : .76;
    g.projectiles.heroBeam(hero,from,dir,{sp:true,dmg:direct,kb,up,r:width,w:width*1.48,speed:132,max:.38});
  }
  beamImpact(hero,from,dir,48,a.heavy?1.3:.56,a.radius+1.8,damage-direct,color);
}

export function specialEvent(hero, {action:a, index, round, color, damage, finish}) {
  const g=hero.game;
  if(g.net?.role==='guest')return;
  // Account for donor drive tuning, while leaving stock scaling and the
  // universal special-damage multiplier to combat and projectiles.
  damage/=hero.suit.power||1;
  if(!a.kind)return impact(hero,a,color,damage,finish);
  hero.rig.root.position.copy(hero.pos);
  hero.rig.root.rotation.y=hero.heading;
  hero.firePulse=.16;
  hero.shotSide=a.port??(index+round)%2;
  const main=hero.aimAt(hero.aimYaw,45,a.kind==='bits'?Math.PI:1.35);
  const count=a.kind==='burst'?1:a.count;
  for(let i=0;i<count;i++){
    const port=(hero.shotSide+i)%6;
    const lane=i%2?(i+1)/2:-i/2;
    let target=main, spread=0;
    if(a.kind==='bits' && !a.focus && i){
      target=g.combat.acquire(hero.pos,hero.heading+lane*1.02,42,.78)||main;
    }else if(a.kind==='fan')spread=lane*.15;
    else if(a.kind==='shell' && count>1)spread=i ? .11 : -.11;
    else if(a.kind==='burst')spread=(round-1.5)*.027;
    discharge(hero,a,port,spread,target?.pos||target,color,damage,finish);
  }
  const sound=a.kind==='burst'?'mg':a.kind==='shell'?'bazooka':'rifle';
  g.audio.play(sound,{at:hero.pos,vol:a.kind==='burst' ? .36 : .65});
}
