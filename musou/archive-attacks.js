// Timelines use the native Hero's world-space step, hit windows, buffer, and co-op pose stream.
import {Clip, PARTS, RYAW, poseFrom} from 'dwg-original/src/core/rig.js';
import {curve} from 'dwg-original/src/game/hero.js';
import {signatures} from './archive-combo-motion.js';
export {fireArchiveShot} from './archive-fire.js';

function loadout(melee, gun, meleeLabel, rangedLabel, normal, chargeShot, speed = 1) {
  return {melee, gun, meleeLabel, rangedLabel, normal:normal.split(' '), speed, chargeShot};
}
const suits = {
  sazabi:loadout('axe','rifle','빔 토마호크','빔 샷 라이플','drag counterShield back rake hook crusher','crossfire',.95),
  'gundam-f91':loadout('saber','rifle','빔 사벨','빔 라이플','sidestep snap foil heel twinFlare thrust','pierce',1.14),
  sinanju:loadout('axe','rifle','빔 액스','빔 라이플','hook flyKick shield back rake axeReturn','brace',1.1),
  'hi-nu':loadout('saber','rifle','빔 사벨','빔 라이플','twinLance cut back shield rise cleave','crossfire',1.03),
  'gundam-mk-ii':loadout('saber','rifle','빔 사벨','빔 라이플','counterShield cut heelLift back thrust cleave','dashshot'),
  'zeta-gundam':loadout('saber','rifle','빔 사벨','빔 라이플','foil cut back wingCut kick rise','pierce',1.05),
  'gundam-alex':loadout('saber','gatling','빔 사벨','팔뚝 개틀링','elbow wrist jab back heel cleave','storm',1.03),
  'gundam-ez8':loadout('saber','rifle','빔 사벨','빔 라이플','haymaker cut jab back counterShield cleave','brace',.98),
  'gundam-ground-type':loadout('saber','sniper','빔 사벨','180mm 캐논','stomp cut shield back thrust brace','groundshot',.96),
  'ex-s-gundam':loadout('saber','sniper','빔 사벨','빔 스마트건','gunStock back burst thrust remote cleave','pierce',.94),
  virtue:loadout('saber','cannon','GN 빔 사벨','GN 바주카','crossBreak cut burst cleave gnCross smash','pierce',.9),
};

// Entries are C2–C6, the first and second airborne strikes, the airborne
// charge, and the boost charge in the order they appear in the command guide.
const branches = {
  sazabi:['counterShield drag','rake spread','hook crusher','drag remote','crusher bellyBeam','back','axeReturn','rake spread','shield crusher'],
  'gundam-f91':['sidestep twinFlare','snap shot','sidestep back twinFlare','wingCut vsbr','sidestep beamLauncher','sidestep','twinFlare','twinFlare vsbr','sidestep foil'],
  sinanju:['flyKick hook','rake grenade','counterShield axeReturn','flyKick rushcut','axeReturn grenade','back','axeReturn','flyKick grenade','flyKick axeReturn'],
  'hi-nu':['twinLance rise','back shell','counterShield twinLance','rise aperture','crossfire twinLance','twinLance','back','back aperture','back dashshot'],
  'gundam-mk-ii':['counterShield heelLift','heelLift shell','thrust twinLance','heelLift burst','stomp shell','heelLift','back','stomp shell','counterShield dashshot'],
  'zeta-gundam':['foil wingCut','grenade foil','wingCut rushcut','wingCut grenade','foil pierce','foil','wingCut','wingCut grenade','rushcut foil'],
  'gundam-alex':['elbow jab wrist','heel wrist','counterShield elbow','elbow wrist','heel storm','elbow','heel','heel storm','shield wrist'],
  'gundam-ez8':['haymaker shield','shield burst','kick haymaker','haymaker dashshot','counterShield cleave','kick','haymaker','kick dashshot','counterShield burst'],
  'gundam-ground-type':['counterShield stomp','stomp groundshot','shield cleave','stomp shell','shield groundshot','kick','stomp','kick groundshot','counterShield shell'],
  'ex-s-gundam':['gunStock rise','gunStock scope','gunStock remote','thrust aperture','remote scope','back','thrust','thrust aperture','gunStock scope'],
  virtue:['crossBreak cleave','crossBreak cannon','smash rise','crossBreak battery','smash pierce','crossBreak','cleave','cleave battery','shield cannon'],
};

const ready = {y:-.035,torso:[.04,-.12,0],head:[-.02,.09,0],
  uArmR:[-.26,0,-.25],fArmR:[-.56,0,0],hand:[.43,0,0],
  uArmL:[-.32,0,.25],fArmL:[-.78,0,0],handL:[.30,0,0],
  thighR:[-.14,0,-.09],shinR:[.20,0,0],thighL:[-.06,0,.09],shinL:[.12,0,0]};
const footing = {thighR:[-.55,0,-.19],shinR:[.70,0,0],thighL:[.22,0,.18],shinL:[.22,0,0]};
const brace = {thighR:[-.48,0,-.34],shinR:[.65,0,0],thighL:[-.32,0,.37],shinL:[.46,0,0]};
const kneel = {thighR:[-1.32,0,-.18],shinR:[1.57,0,0],thighL:[.36,0,.2],shinL:[1.48,0,0]};
const reach = {torso:[.18,.72,-.05],uArmR:[-1.06,1.32,-.76],fArmR:[-.17,0,0],hand:[1.02,.1,0]};
const chamber = {torso:[.08,-.78,.06],uArmR:[-.43,-.33,-1.2],fArmR:[-.65,.18,0],hand:[1,-.18,0]};
const overhead = {torso:[-.18,-.26,0],uArmR:[-2.53,0,-.30],fArmR:[-.42,0,0],hand:[.57,0,0]};
const low = {torso:[.46,.42,.08],uArmR:[-.56,.56,-.45],fArmR:[-.18,0,0],hand:[.68,.1,.25],y:-.18};
const tuck = {torso:[.14,-.53,0],uArmR:[-.28,-.28,-.33],fArmR:[-1.39,0,0],hand:[1.19,-.34,0]};
const point = {torso:[.14,.2,0],uArmR:[-1.55,0,-.06],fArmR:[-.08,0,0],hand:[.53,0,0]};
const secondHand = {uArmL:[-1.08,-.11,.13],fArmL:[-1.08,.24,.14],handL:[.63,.2,0]};
const spreadArms = {uArmR:[-.65,-.42,-1.28],fArmR:[-.2,0,0],uArmL:[-.65,.42,1.28],fArmL:[-.20,0,0],hand:[.87,0,0],handL:[.87,0,0]};
const crossed = {uArmR:[-1.14,.82,-.38],fArmR:[-.80,.2,0],uArmL:[-1.14,-.82,.38],fArmL:[-.80,-.2,0],hand:[1.04,0,0],handL:[1.04,0,0]};

// A stroke's extension key is also its impact time. Line thrusts, broad cuts and short limb strikes
// have different footprints. A second timed impact must be authored explicitly for a two-hit attack.
function arc(range, angle) {return {shape:'arc',range,arc:angle};}
function line(len,width) {return {shape:'line',len,width};}
function stroke(wind,end,shape,style={}) {return {wind,end,shape,lead:.145,impact:.24,dur:.54,step:.98,dmg:27,...style};}
const cut = stroke(chamber,reach,arc(4.2,154));
const back = stroke(reach,chamber,arc(4.25,162),{lead:.125,impact:.22});
const thrust = stroke(tuck,point,line(5.0,1.75),{impact:.21,step:1.55});
const rise = stroke(low,overhead,arc(4.0,122),{up:7,hy:5.5});
const cleave = stroke(overhead,low,arc(4.35,102),{lead:.22,impact:.34,dur:.68,kb:6,dmg:34});
const hook = stroke({...chamber,...secondHand,torso:[-.09,-.96,0]},{...reach,...secondHand,torso:[.27,.92,-.10]},arc(5.15,191),{impact:.33,lead:.21,dur:.65,pull:1});
const shield = stroke({uArmL:[-.52,0,.44],fArmL:[-1.30,0,0],torso:[.08,.44,0]},
  {uArmL:[-1.51,-.32,.29],fArmL:[-.34,0,0],torso:[.32,-.45,0]},arc(2.85,101),{weapon:'shield',kb:7,step:1.46});
const kicking = {thighL:[-1.31,-.05,.36],shinL:[1.65,0,0],torso:[-.12,-.41,-.17],...spreadArms};
const kicked = {thighL:[-1.60,-.34,.32],shinL:[.12,0,0],torso:[-.24,.42,-.20],...spreadArms};
const kick = stroke(kicking,kicked,line(3.35,2.25),{weapon:'kick',impact:.27,step:.86,kb:6});
const jab = stroke(tuck,{...point,hand:[.1,0,0]},line(2.75,1.7),{weapon:'claw',lead:.08,impact:.16,dur:.38});
const smash = stroke({...overhead,...secondHand,y:.03},{...low,...secondHand,y:-.34,torso:[.65,.32,0]},arc(4.8,134),{lead:.3,impact:.43,dur:.76,step:1.5,dmg:43,kb:9,up:5});
const twin = stroke({...crossed,torso:[.1,-.48,0]},{...spreadArms,torso:[.05,.46,0]},arc(4.1,178),{weapon:'dual',second:crossed,kb:2,dmg:17,dur:.64});
const reaping = {...hook,end:{...chamber,...secondHand,torso:[.24,-1.12,.14]},wind:{...reach,...secondHand},pull:1.6};
const spin = stroke({...crossed,torso:[.11,-.56,0]},{...spreadArms,yaw:Math.PI*1.15},arc(4.9,360),
  {lead:.17,impact:.37,dur:.68,follow:{...reach,yaw:2*Math.PI},kb:6,up:3});
const strokes = {...signatures,cut,back,thrust,rise,cleave,hook,shield,kick,jab,smash,twin,spin,
  snap:{...cut,lead:.07,impact:.17,dur:.38,step:1.2,dmg:22},
  rake:reaping,
  cross:{...twin,wind:spreadArms,end:crossed,second:spreadArms},
  heel:{...kick,wind:{...kicking,yaw:-.50},end:{...kicked,yaw:1.8,roll:-.12},shape:arc(3.5,220),up:6},
  lunge:{...thrust,shape:line(5.5,1.3),step:2.8,kb:8},rushcut:{...cut,step:3.3,dur:.53},
};

// The left arm restrains a soldier while the firing arm stays clear of the target.
const clutch=stroke({torso:[-.10,.46,0],uArmL:[-.89,.2,.46],fArmL:[-1.4,0,0]},
  {torso:[.16,-.30,-.09],uArmL:[-1.38,-.27,.62],fArmL:[-.43,0,0],handL:[1.1,0,.28]},
  arc(3.3,105),{weapon:'claw',lead:.11,impact:.24,dur:.51,step:.65,kb:.3,dmg:12});
strokes.clutch=clutch;
const grips = {
  head:{...brace,head:[.06,0,0],torso:[.06,0,0],uArmR:[-.34,0,-.5],uArmL:[-.34,0,.5]},
  back:{...brace,y:-.22,torso:[.34,0,0],head:[-.26,0,0],uArmR:[-.48,0,-.52],uArmL:[-.48,0,.52]},
  rifle:{torso:[.05,-.48,0],uArmR:[-1.48,0,-.03],fArmR:[-.12,0,0],hand:[1.56,0,0]},
  sniper:{...kneel,...secondHand,y:-.42,torso:[.29,-.48,.05],uArmR:[-1.05,0,-.12],fArmR:[-.66,0,0],hand:[1.52,0,0],head:[.03,-.32,.08]},
  cannon:{...brace,...secondHand,y:-.18,torso:[.26,-.17,0],uArmR:[-.65,0,-.40],fArmR:[-1.16,0,0],hand:[1.71,0,0]},
  launcher:{...secondHand,torso:[.01,-.31,.09],uArmR:[-.69,.02,-.29],fArmR:[-1.26,0,0],hand:[1.84,0,0]},
  gatling:{...brace,y:-.12,torso:[.19,-.04,0],uArmR:[-.84,0,-.34],fArmR:[-.71,0,0],uArmL:[-.86,0,.34],fArmL:[-.72,0,0],hand:[1.48,0,0],handL:[1.48,0,0]},
  vsbr:{...brace,y:-.15,torso:[.17,0,0],head:[-.08,0,0],uArmR:[-.29,-.22,-.28],uArmL:[-.29,.22,.28],fArmR:[-1.25,0,0],fArmL:[-1.25,0,0]},
  fullburst:{...brace,...spreadArms,y:-.09,torso:[-.05,0,0]},
  remote:{...brace,uArmR:[-.95,-.36,-.99],fArmR:[-.61,0,0],uArmL:[-.65,.28,.82],fArmL:[-.63,0,0],torso:[-.07,-.23,0],head:[.06,.21,0]},
};
function salvo(weapon,kind,count,spacing,options={}) {return {weapon,kind,count,spacing,...options};}
const piercingBeam=salvo(null,'heavybeam',1,0,{lead:.42,power:1.8});
const fireModes = {
  bellyBeam:salvo('belly','heavybeam',1,0,{aim:'fullburst',lead:.34,from:'belly',power:1.22}),
  shot:salvo(null,null,1,0), brace:salvo(null,null,1,0,{aim:'sniper',power:1.19}),
  burst:salvo(null,null,3,.095,{power:.58}), dashshot:salvo(null,null,2,.11,{step:2.1,power:.84}),
  spread:salvo(null,null,5,.045,{fan:.135,power:.59}),
  cannon:salvo('cannon','heavybeam',1,0,{lead:.36,power:1.55}),pierce:piercingBeam,
  beamLauncher:{...piercingBeam,weapon:'launcher'},
  scope:salvo('sniper','precision',1,0,{lead:.38,power:1.74}),
  groundshot:salvo('sniper','shell',1,0,{lead:.43,power:1.5}),shell:salvo('launcher','shell',1,0,{lead:.24,power:1.25}),
  grenade:salvo('launcher','shell',2,.18,{from:'forearm',power:.82}),
  wrist:salvo('gatling','round',5,.055,{from:'forearm',power:.6}),storm:salvo('gatling','round',9,.072,{from:'both',power:.55}),
  vsbr:salvo('vsbr','heavybeam',2,.15,{lead:.35,from:'waist',power:1.12}),rails:salvo('fullburst','rail',2,.09,{lead:.30,from:'waist',power:1.3}),
  gnCross:salvo('cannon','heavybeam',2,.13,{lead:.34,from:'shoulders',power:.81}),battery:salvo('cannon','heavybeam',4,.095,{from:'battery',power:.96}),
  remote:salvo('remote','bit',3,.12,{lead:.37,from:'orbit',power:.85}),
  aperture:salvo('remote','bit',4,.13,{lead:.42,from:'orbit',power:.96}),crossfire:salvo('remote','bit',6,.105,{lead:.46,from:'orbit',power:.9}),
};
// The emitters follow the stroke: inward sweep, return, broad cut, or charged split.
const sazabiBeamModes={drag:'right',hook:'double',back:'left',rake:'left',crusher:'spear',axeReturn:'double',spin:'double'};
const ammo = {rifle:'beam',gatling:'round',sniper:'precision',launcher:'pellet',cannon:'heavybeam'};
const shotOverride = {
  'gundam-ez8':{kind:'round',count:3,spacing:.065,power:.68},
  'gundam-ground-type':{kind:'shell',power:1.15},
  'gundam-alex':{kind:'round',count:5,spacing:.045,from:'forearm',power:.56},
  'sazabi':{kind:'beam',count:3,spacing:0,fan:.085,power:.68},
};

function keyed(keys,stance,scale) {
  return new Clip(keys.map(([t,p,e])=>({t:t*scale,p,e})),stance);
}
function meleeMove(key,suit,stance,heavy,s=strokes[key]) {
  const scale=(heavy ? 1.12 : 1)/suit.speed;
  const wind={...footing,...s.wind}, end={...footing,...s.end};
  const last=s.follow ? {...footing,...s.follow} : end;
  const keys=[[0,ready],[s.lead,wind],[s.impact,end,'snap']];
  const hit = {t:(s.lead+.015)*scale,t1:(s.impact+.038)*scale,...s.shape,
    dmg:Math.round(s.dmg * (heavy ? 1.44 : 1)),kb:(s.kb ?? 3) * (heavy ? 1.25 : 1),up:s.up??.3,hy:s.hy??3.4,side:s.hitSide,
    big:heavy || s.dmg>=40,pull:s.pull??0};
  const hits=[hit];
  if (s.second) {
    const second=s.impact+(s.dur-s.impact)*.48;
    keys.push([s.impact+.055,end],[second,{...footing,...s.second},'snap']);
    hits.push({...hit,side:s.secondSide??hit.side,t:(second-.068)*scale,t1:(second+.042)*scale});
  } else {
    keys.push([s.impact+(s.dur-s.impact)*.43,last,s.follow?'linear':'smooth']);
  }
  keys.push([s.dur,{...ready,yaw:last.yaw??0,roll:0,pitch:0}]);
  const cue=s.fx || (heavy && s.weapon==='shield'?'guard':null);
  const ev=cue ? [[(cue==='echo'?s.lead:s.impact)*scale,'combo-cue',cue]] : [];
  const strafe=s.side && [[0,0],[s.lead*scale,s.side*.30],[s.impact*scale,s.side],[s.dur*scale,s.side]];
  return {dur:s.dur*scale,chain:(s.dur-.13)*scale,rate:1,armor:heavy,
    wpn:[[0,s.weapon||suit.melee]],hits,ev,strafe,clip:keyed(keys,stance,scale),
    lunge:[[0,0],[s.lead*scale,.04],[s.impact*scale,s.step],[s.dur*scale,s.step*1.1]]};
}
function rangedMove(key,id,suit,stance,heavy,mode=fireModes[key]) {
  let spec={...mode};
  if (!mode.kind) {
    const primary=shotOverride[id] || {};
    spec={...primary,...mode,kind:primary.kind || ammo[suit.gun],
      from:mode.from || primary.from,count:key==='shot' || key==='brace' ? primary.count||mode.count : mode.count,
      spacing:key==='shot' || key==='brace' ? primary.spacing??mode.spacing : mode.spacing,
      power:(primary.power || 1)*(mode.power || 1)};
  }
  if(id==='virtue' && key==='battery')Object.assign(spec,{weapon:'cannon',aim:'cannon',from:'shoulders',lead:.38});
  if(id==='sinanju' && key==='grenade')spec.from='hand';
  if(id==='zeta-gundam' && key==='pierce')Object.assign(spec,{weapon:'hypermega',aim:'launcher'});
  if(id==='zeta-gundam' && key==='grenade')Object.assign(spec,{weapon:'grenade',aim:'gatling'});
  if(id==='gundam-ez8' && spec.kind==='round')Object.assign(spec,{weapon:'machinegun',aim:'rifle'});
  if(id==='gundam-ground-type' && ['groundshot','shell'].includes(key))spec.weapon='cannon';
  if(id==='gundam-alex' && key==='storm')spec.from='forearm';
  const weapon=spec.weapon || suit.gun;
  const aim=grips[spec.aim || weapon] || grips.rifle;
  const scale=1/suit.speed, lead=spec.lead ?? (heavy ? .26 : .16);
  const strength=(spec.power??1)*(heavy ? 1.26 : 1);
  const shots=Array.from({length:spec.count},(_,i)=>{
    const source=spec.from==='battery' ? (i<2?'shoulders':'waist') : spec.from || 'hand';
    const side=i%2 && source!=='hand' ? 1 : -1;
    return {t:(lead+i*spec.spacing)*scale,archive:spec.kind,from:source,side,
      angle:(i-(spec.count-1)/2)*(spec.fan||0),slot:Math.floor(i/2)%3,power:strength};
  });
  const impact=lead+(spec.count-1)*spec.spacing, dur=impact+(heavy ? .40 : .28);
  const recoil={...aim,torso:[(aim.torso?.[0] || 0)-(heavy ? .29 : .14),aim.torso?.[1] || 0,-.045],
    head:[.07,.04,.01],y:(aim.y||0)-.055};
  const keys=[[0,ready],[Math.max(.04,lead-.075),aim],[lead,aim]];
  // Short bursts kick the shoulder once per pair of rounds. The last key always
  // settles before a buffered successor takes over.
  let previous=-Infinity;
  for (const shot of shots) {
    const t=shot.t/scale;
    if (t-previous<.092) continue;
    keys.push([t+.035,recoil,'snap'],[t+.085,aim]);
    previous=t;
  }
  keys.push([dur,ready]);
  const move={dur:dur*scale,chain:(impact+.11)*scale,rate:1,armor:heavy,
    wpn:[[0,weapon]],shots,clip:keyed(keys,stance,scale)};
  if(spec.step) move.lunge=[[0,0],[lead*scale,spec.step],[dur*scale,spec.step+.2]];
  return move;
}
const attackNames = {
  ...Object.fromEntries(Object.entries(signatures).map(([key,move])=>[key,move.label])),
  clutch:'적 붙잡기',bellyBeam:'복부 입자포',
  cut:'횡베기',back:'되돌려 베기',snap:'속공',thrust:'찌르기',rise:'올려베기',cleave:'내려베기',hook:'걸어 베기',shield:'실드 타격',
  kick:'발차기',heel:'회전 뒤차기',jab:'근접 타격',smash:'강타',
  rake:'당겨 베기',cross:'교차 베기',twin:'양손 연격',spin:'회전 베기',rushcut:'돌진 베기',lunge:'돌진 찌르기',
  shot:'조준 사격',brace:'견착 사격',burst:'점사',dashshot:'돌격 사격',spread:'확산 사격',cannon:'집속 포격',pierce:'관통 사격',beamLauncher:'빔 런처 관통 사격',
  scope:'정밀 사격',groundshot:'무릎쏴',shell:'직사 포격',grenade:'그레네이드',
  wrist:'팔뚝 개틀링',storm:'개틀링 연사',vsbr:'베스바 교차 사격',rails:'레일포 연사',gnCross:'양쪽 GN 캐논 교차 사격',battery:'집중 사격',
  remote:'원격 교차 사격',aperture:'원격 포위 사격',crossfire:'다방향 포격',
};
// Each row has a close counter, a launcher/pursuit, a fire-support finisher, a boost pass and an airborne follow-up.
const routes={
  sazabi:[['토마호크 역날 연격','hook rake'],['붙잡아 확산 사격','clutch spread'],['판넬 포위망','aperture spread'],['실드 돌파','shield rushcut'],['공중 토마호크 회전','back spin']],
  'gundam-f91':[['사벨 대각선 연격','snap back thrust'],['선회 베스바','heel vsbr'],['베스바·빔 런처 전환 사격','vsbr beamLauncher'],['고속 관통 찌르기','rushcut lunge'],['공중 베스바 추격','rise vsbr']],
  sinanju:[['방패·빔 액스 연무','shield hook rake'],['유탄 추격','kick grenade'],['포구 밀착 유탄','clutch grenade'],['가속 회전 베기','rushcut spin'],['공중 역날 유탄','rake grenade']],
  'hi-nu':[['사벨 찌르기·되베기','thrust back'],['바주카 대공 추격','rise shell'],['핀 판넬 교차 포화','crossfire shot'],['전진 사격·돌진 찌르기','dashshot lunge'],['공중 핀 판넬 협공','cut aperture']],
  'gundam-mk-ii':[['방패 밀치기·찌르기','shield thrust'],['붙잡아 라이플 점사','clutch burst'],['무릎치기·하이퍼 바주카','heelLift shell'],['발차기·전진 사격','kick dashshot'],['공중 방패치기·포격','shield shell']],
  'zeta-gundam':[['리버스 사벨 연격','thrust back rise'],['유탄 띄우기·사벨 쇄도','grenade lunge'],['롱 빔 사격·찌르기','pierce thrust'],['가속 사벨 돌파','lunge rushcut'],['공중 나선 추격','spin grenade']],
  'gundam-alex':[['빠른 주먹·사벨 연격','jab snap back'],['붙잡아 개틀링 연사','clutch wrist'],['양팔 개틀링 제압','storm wrist'],['근접 돌파·개틀링','shield wrist'],['공중 회전차기·연사','heel wrist']],
  'gundam-ez8':[['육탄 방패 돌격','shield jab kick'],['포박·기관총 점사','clutch burst'],['엄호 점사·견착 사격','burst brace'],['방패 밀기·돌격 사격','shield dashshot'],['공중 차기·기관총','kick burst']],
  'gundam-ground-type':[['실드 밀기·절단','shield cleave'],['지상 견착 추격포','rise groundshot'],['180mm 지지 사격','groundshot shell'],['전진 방패·직사포','counterShield shell'],['공중 차기·캐논','kick shell']],
  'ex-s-gundam':[['빔 사벨 호위 연격','back thrust'],['스마트건 영거리 사격','clutch scope'],['인컴 반사 교차 사격','remote scope'],['돌파·스마트건 조준','lunge scope'],['공중 인컴 추격','rise aperture']],
  virtue:[['중량 사벨 파쇄','cleave smash'],['붙잡아 GN 바주카 사격','clutch cannon'],['GN 캐논·바주카 일제사','battery cannon'],['중량 돌진·집속 사격','shield cannon'],['공중 GN 캐논 제압','cut battery']],
};

// Other rigs use the same phase clock and contact windows, with their own
// steps, ranged patterns and equipment. Each call creates fresh hit/shot data.
export function attackPhase(key,suit,stance,mode) {
  return mode ? rangedMove(key,suit.id,suit,stance,false,mode)
    : meleeMove(key,suit,stance,false,suit.strokes?.[key]);
}
export {attackNames};

export function appendMotion(phases) {
  const keys=[],hits=[],shots=[],wpn=[],lunge=[],strafe=[[0,0]],ev=[],tomahawk=[];
  let t=0,distance=0,sideDistance=0,turn=0,chain=0,grip=null;
  for(let i=0;i<phases.length;i++){
    const [name,m]=phases[i],last=i===phases.length-1;
    // Cut only recovery frames. Preserve the final impact and let the next anticipation
    // interpolate directly from that pose instead of snapping both phases to idle.
    const end=last ? m.dur : Math.min(m.dur,Math.max(m.chain,...(m.hits||[]).map(h=>h.t1+.035),...(m.shots||[]).map(s=>s.t+.055)));
    const sampled=m.clip.keys[0].pose.slice();
    for(const k of m.clip.keys){
      if((i && k.t===0) || k.t>=end-.0001)continue;
      const pose=k.pose.slice();pose[RYAW]+=turn;
      keys.push({...k,t:t+k.t,pose});
    }
    m.clip.sample(end,sampled);sampled[RYAW]+=turn;
    keys.push({t:t+end,pose:sampled,ease:m.clip.keys.at(-1).ease});
    turn=Math.round(sampled[RYAW]/(2*Math.PI))*2*Math.PI;
    wpn.push(...m.wpn.map(([when,w])=>[t+when,w]));
    if(m.tomahawk)tomahawk.push(...m.tomahawk.map(([from,to,shape])=>[t+from,t+Math.min(to,end),shape]));
    ev.push(...(m.ev||[]).map(([when,event,arg])=>[t+when,event,arg]));
    if(m.strafe){
      for(const [when,offset] of m.strafe)if(when>0&&when<end)strafe.push([t+when,sideDistance+offset]);
      sideDistance+=curve(m.strafe,end);
    }
    strafe.push([t+end,sideDistance]);
    if(m.hits)hits.push(...m.hits.map(h=>({...h,t:t+h.t,t1:t+h.t1})));
    if(m.shots)shots.push(...m.shots.map(s=>({...s,t:t+s.t})));
    if(name==='clutch')grip={at:t+m.hits[0].t-.025};
    const motion=m.lunge || [[0,0],[m.dur,0]];
    if(!lunge.length)lunge.push([0,0]);
    for(let j=1;j<motion.length;j++){
      const [a,x]=motion[j-1],[b,y]=motion[j];
      if(a>=end)break;
      const until=Math.min(b,end);
      lunge.push([t+until,distance+x+(y-x)*(until-a)/(b-a)]);
    }
    distance=lunge.at(-1)[1];
    chain=t+m.chain;
    t+=end;
  }
  const clip=Object.assign(Object.create(Clip.prototype),{keys,dur:t});
  const move={dur:t,chain,clip,wpn,ev,rate:1,armor:false,lunge};
  if(strafe.some(([,offset])=>offset!==0))move.strafe=strafe;
  if(tomahawk.length)move.tomahawk=tomahawk;
  if(hits.length)move.hits=hits;
  if(shots.length)move.shots=shots;
  if(grip){
    grip.release=Math.min(t-.04,shots.at(-1).t+.10);
    move.grip=grip;
    // The free hand continues to restrain the target through each recoil.
    const contact=phases[0][1].clip.keys[2].pose;
    for(const k of keys.filter(k=>k.t>phases[0][1].chain && k.t<grip.release)){
      for(const part of ['uArmL','fArmL','handL']){
        const offset=PARTS.indexOf(part)*3;
        k.pose.set(contact.subarray(offset,offset+3),offset);
      }
    }
  }
  return move;
}

function compileMoves(id,suit,stance) {
  function make(key,heavy=false){
    if(!strokes[key])return rangedMove(key,id,suit,stance,heavy);
    const move=meleeMove(key,suit,stance,heavy);
    if(id==='sazabi' && move.wpn[0][1]==='axe')move.tomahawk=[[0,move.dur,sazabiBeamModes[key]??'double']];
    return move;
  }
  const moves={};
  const patterns=routes[id], branch=branches[id];
  function sequence(string,charged=false){
    const phases=string.split(' ').map((key,i,list)=>{
      const move=make(key);
      if(!charged)return [key,move];
      const last=i===list.length-1;
      const strength=last?.87:list.length===2?.68:.46;
      if(move.hits)move.hits=move.hits.map(hit=>({...hit,dmg:hit.dmg*strength,
        kb:last?hit.kb:Math.min(hit.kb,2.0),big:last,stop:last?undefined:1}));
      if(move.shots)move.shots=move.shots.map(shot=>({...shot,power:shot.power*strength}));
      return [key,move];
    });
    return appendMotion(phases);
  }
  for(let i=0;i<patterns.length;i++)moves['X'+i]=sequence(patterns[i][1]);
  suit.normal.forEach((key,i)=>{
    moves['N'+(i+1)]={...make(key),next:i<5?'N'+(i+2):'X0',charge:i<5?'C'+(i+2):'X2'};
  });
  branch.slice(0,5).forEach((combo,i)=>{
    moves['C'+(i+2)]={...sequence(combo,true),armor:i>=2,next:'X'+[0,3,0,3,4][i],charge:'X'+[1,2,1,2,2][i]};
  });
  moves.C1={...make('shot'),shot:true,next:'X0',charge:'C1R'};
  moves.C1R={...make('shot'),shot:true,next:'X3',charge:'C1R',maxRepeat:5};
  moves.CS={...make(suit.chargeShot,true),next:'X0'};
  moves.DA={...make(suit.normal[0]),rush:true,next:'DA',charge:'DC',slide:[.04,.23,7],jets:[.03,.24,false]};
  moves.DAF={...sequence(patterns[3][1]),charge:'X2'};
  moves.DC={...sequence(branch[8],true),next:'X3',charge:'X2',jets:[.02,.24,false],slide:[.02,.20,6]};
  moves.JA={...make(branch[5]),isAir:true,hang:.29,charge:'AX'};
  moves.JA2={...make(branch[6]),isAir:true,hang:.24,charge:'AX'};
  moves.JC={...sequence(branch[7],true),isAir:true,hang:.33,charge:'AX'};
  moves.AX={...sequence(patterns[4][1]),isAir:true,hang:.42,jets:[.04,.32,false]};
  return moves;
}

const cached=new Map();
export function archiveAttacks(id) {
  if(cached.has(id)) return cached.get(id);
  const suit=suits[id];
  if(!suit) throw Error('Unknown archive pilot: '+id);
  const stance=poseFrom(ready);
  const patterns=routes[id], branch=branches[id];
  const names=id==='sazabi'?{...attackNames,axeReturn:'토마호크 역회전'}:attackNames;
  const label=string=>string.split(' ').map(key=>names[key]).join(' → ');
  const normal=id==='sazabi'
    ? '오른날 올려베기 → 실드 치기 → 왼날 되베기 → 당겨 베기 → 양날 걸기 → 중앙 빔 내려찍기'
    : suit.normal.map(key=>attackNames[key]).join(' → ');
  const charge={
    sazabi:'판넬 6기로 여러 방향에서 포격한다',
    'gundam-f91':'빔 라이플을 충전해 관통 빔을 쏜다',
    sinanju:'자세를 낮추고 빔 라이플로 강한 한 발을 쏜다',
    'hi-nu':'핀 판넬 6기로 교차 사격한다',
    'gundam-mk-ii':'전진하며 빔 라이플을 두 번 쏜다',
    'zeta-gundam':'하이퍼 메가 런처로 관통 사격한다',
    'gundam-alex':'양팔 개틀링을 번갈아 9발 쏜다',
    'gundam-ez8':'한쪽 무릎을 꿇고 기관총으로 3점사한다',
    'gundam-ground-type':'무릎을 꿇고 180mm 캐논으로 포격한다',
    'ex-s-gundam':'빔 스마트건으로 관통 사격한다',
    virtue:'GN 바주카로 고출력 관통 빔을 쏜다',
  };
  const shotCount=shotOverride[id]?.count;
  const ranged=id==='gundam-ez8'?'기관총':suit.rangedLabel;
  const shot=shotCount?ranged+' '+shotCount+(id==='sazabi'?'발 확산 사격':'점사'):ranged+' 사격';
  const attackGuide=[
    ['J J J J J J',normal,'N'],
    ['K',shot+' · 연타로 최대 5회','C1'],
    ['K J',patterns[0][0]+' · 기본 6타나 충전 사격 뒤에도 J로 연결','X0'],
    ['K K J / B K J',patterns[3][0]+' · 2~5회 연속 사격 또는 돌진 차지 후 추격','X3'],
    ['K 길게',charge[id],'CS'],
  ];
  branch.slice(0,5).forEach((combo,i)=>{
    const prefix=Array(i+1).fill('J').join(' ')+' K';
    const j=[0,3,0,3,4][i],k=[1,2,1,2,2][i];
    const action=id==='sazabi' && i===4?'긴 중앙 빔으로 내려찍기 → 복부 입자포':label(combo);
    attackGuide.push([prefix,action+' · J '+patterns[j][0].replace(/^공중 /,'')+' / K '+patterns[k][0],'C'+(i+2)]);
  });
  attackGuide.push(
    ['J K K',patterns[1][0]+' · '+label(patterns[1][1]),'X1'],
    ['J J J J J J K',patterns[2][0]+' · '+label(patterns[2][1]),'X2'],
    ['J J J J J K J',label(patterns[4][1]),'X4'],
    ['B J','돌진하며 '+attackNames[suit.normal[0]]+' · 연타로 최대 6회 반복','DA'],
    ['B J J J J J J J',patterns[3][0]+' · K로 '+patterns[2][0],'DAF'],
    ['B K / B J K',label(branch[8])+' · J '+patterns[3][0]+' / K '+patterns[2][0],'DC'],
    ['U J',label(branch[5]),'JA'],
    ['U J J / U K J',label(branch[6])+' · 높이가 충분할 때 첫 공중 공격 뒤에 연결','JA2'],
    ['U K',label(branch[7]).replace('무릎쏴','캐논 사격'),'JC'],
    ['U J K / U K K',patterns[4][0]+' · '+label(patterns[4][1])+' · 공중 2타 뒤에도 K로 연결','AX']
  );
  let moves;
  const result={stance,meleeLabel:suit.meleeLabel,rangedLabel:ranged,meleeWeapon:suit.melee,
    rangedWeapon:suit.gun,attackGuide,get moves(){return moves??=compileMoves(id,suit,stance);}};
  cached.set(id,result);
  return result;
}
