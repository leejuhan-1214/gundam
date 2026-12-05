// Timelines use the native Hero's world-space step, hit windows, buffer, and co-op pose stream.
import {Clip, PARTS, RYAW, RROLL, poseFrom} from 'dwg-original/src/core/rig.js';
export {fireArchiveShot} from './archive-fire.js';

function loadout(melee, gun, meleeLabel, rangedLabel, normal, charge, speed = 1) {
  return {melee, gun, meleeLabel, rangedLabel, normal:normal.split(' '), charge:charge.split(' '), speed};
}
const suits = {
  sazabi:loadout('axe','rifle','빔 토마호크','빔 샷 라이플','hook back shield cleave rake smash','cleave spread shield remote crossfire',.95),
  freedom:loadout('dual','rifle','라케르타 빔 사벨','루푸스 빔 라이플','cut twin back kick cross spin','cross shot rise rails battery',1.07),
  'gundam-f91':loadout('saber','rifle','빔 사벨','빔 라이플','snap cut kick back thrust spin','rise shot spin vsbr pierce',1.14),
  sinanju:loadout('axe','rifle','빔 액스','빔 라이플','hook thrust shield back rake spin','rise grenade shield rushcut spin',1.1),
  'hi-nu':loadout('saber','rifle','빔 사벨','빔 라이플','thrust cut back shield rise cleave','rise burst shield aperture crossfire',1.03),
  'gundam-mk-ii':loadout('saber','rifle','빔 사벨','빔 라이플','shield cut thrust back rise cleave','shield shell rise burst dashshot'),
  'zeta-gundam':loadout('saber','rifle','빔 사벨','빔 라이플','thrust cut shield back kick rise','thrust grenade shield rushcut pierce',1.05),
  'gundam-alex':loadout('saber','gatling','빔 사벨','팔뚝 개틀링','cut wrist jab back rise cleave','jab wrist shield wrist storm',1.03),
  'gundam-ez8':loadout('saber','rifle','빔 사벨','빔 라이플','shield cut jab back thrust cleave','shield burst kick groundshot cleave',.98),
  'gundam-ground-type':loadout('saber','sniper','빔 사벨','180mm 캐논','cut shield back kick thrust brace','shield groundshot rise shell groundshot',.96),
  'ex-s-gundam':loadout('saber','sniper','빔 사벨','빔 스마트건','brace back burst thrust remote cleave','rise scope remote aperture pierce',.94),
  virtue:loadout('saber','cannon','GN 빔 사벨','GN 바주카','brace cut burst cleave twinshot smash','cleave cannon rise battery pierce',.9),
  'dynames-repair-iii':loadout('saber','sniper','GN 빔 사벨','GN 바주카','brace shot back jab scope rise','shield scope thrust pierce groundshot',.96),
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
const strokes = {cut,back,thrust,rise,cleave,hook,shield,kick,jab,smash,twin,spin,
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
const fireModes = {
  shot:salvo(null,null,1,0), brace:salvo(null,null,1,0,{aim:'sniper',power:1.19}),
  burst:salvo(null,null,3,.095,{power:.58}), dashshot:salvo(null,null,2,.11,{step:2.1,power:.84}),
  spread:salvo(null,null,5,.045,{fan:.135,power:.59}),
  cannon:salvo('cannon','heavybeam',1,0,{lead:.36,power:1.55}),pierce:salvo(null,'heavybeam',1,0,{lead:.42,power:1.8}),
  scope:salvo('sniper','precision',1,0,{lead:.38,power:1.74}),
  groundshot:salvo('sniper','shell',1,0,{lead:.43,power:1.5}),shell:salvo('launcher','shell',1,0,{lead:.24,power:1.25}),
  grenade:salvo('launcher','shell',2,.18,{from:'forearm',power:.82}),
  wrist:salvo('gatling','round',5,.055,{from:'forearm',power:.6}),storm:salvo('gatling','round',9,.072,{from:'both',power:.55}),
  vsbr:salvo('vsbr','heavybeam',2,.15,{lead:.35,from:'waist',power:1.12}),rails:salvo('fullburst','rail',2,.09,{lead:.30,from:'waist',power:1.3}),
  twinshot:salvo('rifle','beam',2,.045,{from:'both',power:1.08}),battery:salvo('cannon','heavybeam',4,.095,{from:'battery',power:.96}),
  remote:salvo('remote','bit',3,.12,{lead:.37,from:'orbit',power:.85}),
  aperture:salvo('remote','bit',4,.13,{lead:.42,from:'orbit',power:.96}),crossfire:salvo('remote','bit',6,.105,{lead:.46,from:'orbit',power:.9}),
};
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
function meleeMove(key,suit,stance,heavy) {
  const s=strokes[key], scale=(heavy ? 1.12 : 1)/suit.speed;
  const wind={...footing,...s.wind}, end={...footing,...s.end};
  const last=s.follow || end;
  const keys=[[0,ready],[s.lead,wind],[s.impact,end,'snap']];
  const hit = {t:(s.lead+.015)*scale,t1:(s.impact+.038)*scale,...s.shape,
    dmg:Math.round(s.dmg * (heavy ? 1.44 : 1)),kb:(s.kb ?? 3) * (heavy ? 1.25 : 1),up:s.up??.3,hy:s.hy??3.4,
    big:heavy || s.dmg>=40,pull:s.pull??0};
  const hits=[hit];
  if (s.second) {
    const second=s.impact+(s.dur-s.impact)*.48;
    keys.push([s.impact+.055,end],[second,{...footing,...s.second},'snap']);
    hits.push({...hit,t:(second-.068)*scale,t1:(second+.042)*scale});
  } else {
    keys.push([s.impact+(s.dur-s.impact)*.43,last,s.follow?'linear':'smooth']);
  }
  keys.push([s.dur,{...ready,yaw:s.follow ? 2*Math.PI : 0}]);
  return {dur:s.dur*scale,chain:(s.dur-.13)*scale,rate:1,armor:heavy,
    wpn:[[0,s.weapon||suit.melee]],hits,clip:keyed(keys,stance,scale),
    lunge:[[0,0],[s.lead*scale,.04],[s.impact*scale,s.step],[s.dur*scale,s.step*1.1]]};
}
function rangedMove(key,id,suit,stance,heavy) {
  const mode=fireModes[key];
  let spec={...mode};
  if (!mode.kind) {
    const primary=shotOverride[id] || {};
    spec={...primary,...mode,kind:primary.kind || ammo[suit.gun],
      from:mode.from || primary.from,count:key==='shot' || key==='brace' ? primary.count||mode.count : mode.count,
      spacing:key==='shot' || key==='brace' ? primary.spacing??mode.spacing : mode.spacing,
      power:(primary.power || 1)*(mode.power || 1)};
  }
  if(id==='freedom' && key==='battery')Object.assign(spec,{weapon:'fullburst',aim:'fullburst',lead:.40});
  if(id==='virtue' && key==='battery')Object.assign(spec,{weapon:'cannon',aim:'cannon',from:'shoulders',lead:.38});
  if(id==='sinanju' && key==='grenade')spec.from='hand';
  if(id==='gundam-f91' && key==='pierce')Object.assign(spec,{weapon:'launcher',aim:'launcher'});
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
  cut:'횡베기',back:'되돌려 베기',snap:'속공',thrust:'찌르기',rise:'올려베기',cleave:'내려베기',hook:'걸어 베기',shield:'실드 타격',
  kick:'발차기',heel:'회전 뒤차기',jab:'근접 타격',smash:'강타',
  rake:'당겨 베기',cross:'교차 베기',twin:'양손 연격',spin:'회전 베기',rushcut:'돌진 베기',lunge:'돌진 찌르기',
  shot:'조준 사격',brace:'견착 사격',burst:'점사',dashshot:'돌격 사격',spread:'확산 사격',cannon:'집속 포격',pierce:'관통 사격',
  scope:'정밀 사격',groundshot:'무릎쏴',shell:'직사 포격',grenade:'그레네이드',
  wrist:'팔뚝 개틀링',storm:'개틀링 연사',vsbr:'베스바 교차 사격',rails:'레일포 연사',twinshot:'쌍포 사격',battery:'집중 사격',
  remote:'원격 교차 사격',aperture:'원격 포위 사격',crossfire:'다방향 포격',
};
// Dynames carries the integrated rifle in its right hand.
const leftSabers=new Set(['dynames-repair-iii']);
const oppositeParts=PARTS.map(name=>{
  if(name==='hand')return PARTS.indexOf('handL');
  if(name==='handL')return PARTS.indexOf('hand');
  const opposite=name.replace(/[LR]$/,side=>side==='L'?'R':'L');
  return PARTS.indexOf(opposite);
});
function mirrorSwordClip(move){
  // Reflection across the sagittal plane swaps limbs, preserving pitch and
  // reversing yaw and roll. Mirror the support leg and body turn as well.
  for(const key of move.clip.keys){
    const p=key.pose,source=p.slice();
    for(let i=0;i<oppositeParts.length;i++){
      const from=oppositeParts[i]*3,to=i*3;
      p[to]=source[from];p[to+1]=-source[from+1];p[to+2]=-source[from+2];
    }
    p[RYAW]=-source[RYAW];p[RROLL]=-source[RROLL];
  }
  for(const hit of move.hits)hit.side='L';
}
// Each row has a close counter, a launcher/pursuit, a fire-support finisher, a boost pass and an airborne follow-up.
const routes={
  sazabi:[['토마호크 역날 연격','hook rake'],['붙잡아 확산 사격','clutch spread'],['판넬 포위망','aperture spread'],['실드 돌파','shield rushcut'],['공중 토마호크 회전','back spin']],
  freedom:[['양손 교차 연격','twin cross'],['발차기 후 레일포','heel rails'],['발라에나·크시피어스 일제사','battery shot'],['고속 이단 돌파','rushcut twin'],['공중 교차 사격','cross rails']],
  'gundam-f91':[['사벨 대각선 연격','snap back thrust'],['선회 베스바','heel vsbr'],['베스바 재조준 연사','vsbr vsbr'],['고속 관통 찌르기','rushcut lunge'],['공중 베스바 추격','rise vsbr']],
  sinanju:[['방패·빔 액스 연무','shield hook rake'],['유탄 추격','kick grenade'],['포구 밀착 유탄','clutch grenade'],['가속 회전 베기','rushcut spin'],['공중 역날 유탄','rake grenade']],
  'hi-nu':[['사벨 찌르기·되베기','thrust back'],['바주카 대공 추격','rise shell'],['핀 판넬 교차 포화','crossfire shot'],['후퇴 사격·돌진 찌르기','dashshot lunge'],['공중 핀 판넬 협공','cut aperture']],
  'gundam-mk-ii':[['방패 밀치기·찌르기','shield thrust'],['붙잡아 라이플 점사','clutch burst'],['하이퍼 바주카 연속 포격','shell shell'],['발차기·전진 사격','kick dashshot'],['공중 방패치기·포격','shield shell']],
  'zeta-gundam':[['리버스 사벨 연격','thrust back rise'],['유탄 띄우기·사벨 쇄도','grenade lunge'],['롱 빔 사격·찌르기','pierce thrust'],['가속 사벨 돌파','lunge rushcut'],['공중 나선 추격','spin grenade']],
  'gundam-alex':[['빠른 주먹·사벨 연격','jab snap back'],['붙잡아 개틀링 연사','clutch wrist'],['양팔 개틀링 제압','storm wrist'],['근접 돌파·개틀링','shield wrist'],['공중 회전차기·연사','heel wrist']],
  'gundam-ez8':[['육탄 방패 돌격','shield jab kick'],['포박·기관총 점사','clutch burst'],['엄호 점사·견착 사격','burst brace'],['방패 밀기·돌격 사격','shield dashshot'],['공중 차기·기관총','kick burst']],
  'gundam-ground-type':[['실드 밀기·절단','shield cleave'],['지상 견착 추격포','rise groundshot'],['180mm 지지 사격','groundshot shell'],['전진 방패·직사포','shield shell'],['공중 차기·캐논','kick shell']],
  'ex-s-gundam':[['빔 사벨 호위 연격','back thrust'],['스마트건 영거리 사격','clutch scope'],['인컴 반사 교차 사격','remote scope'],['돌파·스마트건 조준','lunge scope'],['공중 인컴 추격','rise aperture']],
  virtue:[['중량 사벨 파쇄','cleave smash'],['붙잡아 GN 바주카 사격','clutch cannon'],['GN 캐논·바주카 일제사','battery cannon'],['중량 돌진·집속 사격','shield cannon'],['공중 GN 캐논 제압','cut battery']],
  'dynames-repair-iii':[['왼손 사벨 역베기','back thrust'],['발차기·정밀 조준','heel scope'],['GN 바주카 저격','scope pierce'],['근접 이탈·조준 사격','back dashshot'],['공중 사벨·정밀 사격','rise scope']],
};

function appendMotion(phases) {
  const keys=[],hits=[],shots=[],wpn=[],lunge=[];
  let t=0,distance=0,turn=0,chain=0,grip=null;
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
  const move={dur:t,chain,clip,wpn,rate:1,armor:false,lunge};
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
    if(leftSabers.has(id) && move.wpn[0][1]==='saber')mirrorSwordClip(move);
    return move;
  }
  const moves={};
  const patterns=routes[id];
  function sequence(index){
    return appendMotion(patterns[index][1].split(' ').map(key=>[key,make(key)]));
  }
  for(let i=0;i<patterns.length;i++)moves['X'+i]=sequence(i);
  suit.normal.forEach((key,i)=>{
    moves['N'+(i+1)]={...make(key),next:i<5?'N'+(i+2):'X0',charge:i<5?'C'+(i+2):'X2'};
  });
  suit.charge.forEach((key,i)=>{
    moves['C'+(i+2)]={...make(key,true),next:'X'+[0,3,0,3,4][i],charge:'X'+[1,2,1,2,2][i]};
  });
  moves.C1={...make('shot'),shot:true,next:'X0',charge:'C1R'};
  moves.C1R={...make('shot'),shot:true,next:'X3',charge:'C1R',maxRepeat:5};
  let charged=suit.charge[4];
  if(!fireModes[charged])charged=suit.gun==='gatling'?'storm':'brace';
  moves.CS={...make(charged,true),next:'X0'};
  moves.DA={...make(suit.normal[0]),rush:true,next:'DA',charge:'DC',slide:[.04,.23,7],jets:[.03,.24,false]};
  moves.DAF={...sequence(3),charge:'X2'};
  moves.DC={...make(suit.charge[1],true),next:'X3',charge:'X2',jets:[.02,.24,false],slide:[.02,.20,7]};
  moves.JA={...make(suit.normal[2]),isAir:true,hang:.29,charge:'AX'};
  moves.JA2={...make(suit.normal[4]),isAir:true,hang:.24,charge:'AX'};
  moves.JC={...make('shot',true),isAir:true,hang:.30,charge:'AX'};
  moves.AX={...sequence(4),isAir:true,hang:.42,jets:[.04,.32,false]};
  return moves;
}

const cached=new Map();
export function archiveAttacks(id) {
  if(cached.has(id)) return cached.get(id);
  const suit=suits[id];
  if(!suit) throw Error('Unknown archive pilot: '+id);
  const stance=poseFrom(ready);
  const patterns=routes[id];
  const attackGuide=[['J J J J J J',suit.normal.map(key=>attackNames[key]).join(' → '),'N'],
    ['K',suit.rangedLabel+' 사격 · 연타로 최대 5회','C1'],['K J',patterns[0][0],'X0']];
  suit.charge.forEach((key,i)=>{
    const prefix=Array(i+1).fill('J').join(' ')+' K';
    const j=[0,3,0,3,4][i],k=[1,2,1,2,2][i];
    attackGuide.push([prefix,attackNames[key]+' → J '+patterns[j][0]+' / K '+patterns[k][0],'C'+(i+2)]);
  });
  attackGuide.push(['J J J J J J K',patterns[2][0],'X2'],['K 길게',suit.rangedLabel+' 차지 사격','CS'],
    ['B J', '부스트 연격 · J 연타로 '+patterns[3][0],'DA'],['B K J',patterns[3][0],'X3'],
    ['U J J','공중 2단 연격','JA2'],['U J K / U K K',patterns[4][0],'AX']);
  let moves;
  const result={stance,saberHand:leftSabers.has(id)?'L':'R',meleeLabel:suit.meleeLabel,rangedLabel:suit.rangedLabel,meleeWeapon:suit.melee,
    rangedWeapon:suit.gun,attackGuide,get moves(){return moves??=compileMoves(id,suit,stance);}};
  cached.set(id,result);
  return result;
}
