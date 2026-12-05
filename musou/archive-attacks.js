// Timelines use the native Hero's world-space step, hit windows, buffer, and co-op pose stream.
import {Clip, PARTS, RYAW, RROLL, poseFrom} from 'dwg-original/src/core/rig.js';
export {fireArchiveShot} from './archive-fire.js';

function loadout(melee, gun, meleeLabel, rangedLabel, normal, charge, speed = 1) {
  return {melee, gun, meleeLabel, rangedLabel, normal:normal.split(' '), charge:charge.split(' '), speed};
}
const suits = {
  'nu-gundam':loadout('saber','rifle','대형 빔 사벨','빔 라이플','cut back shield rise thrust spin','rise shot shield remote crossfire'),
  sazabi:loadout('axe','rifle','빔 토마호크','빔 샷 라이플','hook back shield cleave rake smash','cleave spread shield remote crossfire',.95),
  'hyaku-shiki':loadout('saber','rifle','빔 사벨','빔 라이플','cut snap thrust back kick rise','rise shot kick shell burst',1.07),
  kampfer:loadout('saber','launcher','빔 사벨','샷건','shotgun snap kick back shotgun cleave','kick shotgun shell twinShell spread',1.1),
  freedom:loadout('dual','rifle','라케르타 빔 사벨','루푸스 빔 라이플','cut twin back kick cross spin','cross shot rise rails battery',1.07),
  'deathscythe-hell':loadout('scythe','gatling','빔 시저스','머리 발칸','hook rake pole thrust reap spin','rake reap plunge pole spin',.96),
  'astray-red-frame':loadout('katana','rifle','가베라 스트레이트','빔 라이플','draw back thrust draw rise cleave','draw thrust rushcut rise cleave',1.12),
  'gundam-f91':loadout('saber','rifle','빔 사벨','빔 라이플','snap cut kick back thrust spin','rise shot spin vsbr pierce',1.14),
  sinanju:loadout('axe','rifle','빔 액스','빔 라이플','hook thrust shield back rake spin','rise grenade shield rushcut spin',1.1),
  'hi-nu':loadout('saber','rifle','빔 사벨','빔 라이플','thrust cut back shield rise cleave','rise burst shield aperture crossfire',1.03),
  'rx-78-2':loadout('saber','rifle','빔 사벨','빔 라이플','cut back cleave shield thrust spin','rise shell shield thrust cleave'),
  'gundam-mk-ii':loadout('saber','rifle','빔 사벨','빔 라이플','shield cut thrust back rise cleave','shield shell rise burst dashshot'),
  'zeta-gundam':loadout('saber','rifle','빔 사벨','빔 라이플','thrust cut shield back kick rise','thrust grenade shield rushcut pierce',1.05),
  'unicorn-gundam':loadout('saber','rifle','빔 톤파','빔 매그넘','jab elbow back twin cross cleave','elbow magnum cross rise magnum',1.03),
  'xi-gundam':loadout('saber','rifle','빔 사벨','빔 라이플','cut shield back thrust volley cleave','shield volley rise missiles rushcut',.96),
  'gundam-gp01fb':loadout('saber','rifle','빔 사벨','빔 라이플','snap kick cut thrust back rise','rise dashshot shield rushcut spin',1.13),
  'gundam-alex':loadout('saber','gatling','빔 사벨','팔뚝 개틀링','cut wrist jab back rise cleave','jab wrist shield wrist storm',1.03),
  'gundam-ez8':loadout('saber','rifle','빔 사벨','빔 라이플','shield cut jab back thrust cleave','shield burst kick groundshot cleave',.98),
  'gundam-ground-type':loadout('saber','sniper','빔 사벨','180mm 캐논','cut shield back kick thrust brace','shield groundshot rise shell groundshot',.96),
  'ex-s-gundam':loadout('saber','sniper','빔 사벨','빔 스마트건','brace back burst thrust remote cleave','rise scope remote aperture pierce',.94),
  'barbatos-lupus-rex-frame':loadout('mace','cannon','초대형 메이스','팔뚝 기관포','jab claw pole hook cleave smash','claw rake smash plunge crush',.90),
  aerial:loadout('saber','rifle','빔 사벨','빔 라이플','cut back shield bits thrust rise','shield shot bits aperture crossfire',1.06),
  'exia-repair-iv':loadout('katana','rifle','GN 타치','GN 베요넷 라이플','draw thrust back twin snap cross','draw rushcut cross dashshot rise',1.14),
  'wing-zero-ew':loadout('saber','rifle','빔 사벨','트윈 버스터 라이플','cut back burst thrust rise spin','rise twinshot rushcut battery pierce',1.04),
  'aile-strike':loadout('saber','rifle','빔 사벨','빔 라이플','cut shield kick back snap thrust','rise shot kick dashshot rushcut',1.09),
  'heavyarms-kai-ew':loadout('gatling','gatling','더블 개틀링','더블 개틀링','burst brace burst kick volley storm','burst volley storm missiles battery',.96),
  virtue:loadout('saber','cannon','GN 빔 사벨','GN 바주카','brace cut burst cleave twinshot smash','cleave cannon rise battery pierce',.9),
  vidar:loadout('katana','rifle','버스트 사벨','라이플','thrust kick snap heel thrust lunge','heel burst thrust rushcut lunge',1.14),
  'infinite-justice':loadout('dual','rifle','빔 사벨 · 그리폰 빔 블레이드','빔 라이플','twin kick back heel cross spin','heel cross rise rushcut spin',1.12),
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
const drawn = stroke({torso:[.20,.76,0],uArmR:[-.68,.98,-.14],fArmR:[-1.36,0,0],hand:[1,.52,0],uArmL:[-.40,0,.16],fArmL:[-.61,0,0]},
  {...chamber,torso:[.06,-.92,0],uArmR:[-.28,-.31,-1.64]},arc(4.7,185),{lead:.17,impact:.22,dur:.47,step:1.76});
const spin = stroke({...crossed,torso:[.11,-.56,0]},{...spreadArms,yaw:Math.PI*1.15},arc(4.9,360),
  {lead:.17,impact:.37,dur:.68,follow:{...reach,yaw:2*Math.PI},kb:6,up:3});
const strokes = {cut,back,thrust,rise,cleave,hook,shield,kick,jab,smash,twin,spin,
  snap:{...cut,lead:.07,impact:.17,dur:.38,step:1.2,dmg:22}, draw:drawn,
  rake:reaping, reap:{...hook,second:reaping.end,dur:.87}, pole:{...thrust,wind:{...tuck,...secondHand},end:{...point,...secondHand},shape:line(5.3,1.75)},
  claw:{...jab,wind:chamber,end:reach,shape:arc(3.25,146),dmg:30},cross:{...twin,wind:spreadArms,end:crossed,second:spreadArms},
  elbow:{...jab,end:{...point,fArmR:[-1.86,0,0],torso:[.26,.78,0]},step:1.6,dmg:33},
  heel:{...kick,wind:{...kicking,yaw:-.50},end:{...kicked,yaw:1.8,roll:-.12},shape:arc(3.5,220),up:6},
  lunge:{...thrust,shape:line(5.5,1.3),step:2.8,kb:8},rushcut:{...cut,step:3.3,dur:.53},
  plunge:{...smash,shape:{shape:'circle',off:1.7,range:4.3}},crush:{...smash,shape:{shape:'circle',off:1.8,range:5.4},dmg:54}};

const grips = {
  rifle:{torso:[.05,-.48,0],uArmR:[-1.48,0,-.03],fArmR:[-.12,0,0],hand:[1.56,0,0]},
  sniper:{...kneel,...secondHand,y:-.42,torso:[.29,-.48,.05],uArmR:[-1.05,0,-.12],fArmR:[-.66,0,0],hand:[1.52,0,0],head:[.03,-.32,.08]},
  cannon:{...brace,...secondHand,y:-.18,torso:[.26,-.17,0],uArmR:[-.65,0,-.40],fArmR:[-1.16,0,0],hand:[1.71,0,0]},
  launcher:{...secondHand,torso:[.01,-.31,.09],uArmR:[-.69,.02,-.29],fArmR:[-1.26,0,0],hand:[1.84,0,0]},
  gatling:{...brace,y:-.12,torso:[.19,-.04,0],uArmR:[-.84,0,-.34],fArmR:[-.71,0,0],uArmL:[-.86,0,.34],fArmL:[-.72,0,0],hand:[1.48,0,0],handL:[1.48,0,0]},
  remote:{...brace,uArmR:[-.95,-.36,-.99],fArmR:[-.61,0,0],uArmL:[-.65,.28,.82],fArmL:[-.63,0,0],torso:[-.07,-.23,0],head:[.06,.21,0]},
};
function salvo(weapon,kind,count,spacing,options={}) {return {weapon,kind,count,spacing,...options};}
const fireModes = {
  shot:salvo(null,null,1,0), brace:salvo(null,null,1,0,{aim:'sniper',power:1.19}),
  burst:salvo(null,null,3,.095,{power:.58}), dashshot:salvo(null,null,2,.11,{step:2.1,power:.84}),
  shotgun:salvo('launcher','pellet',5,0,{fan:.12,power:.57}),spread:salvo(null,null,5,.045,{fan:.135,power:.59}),
  cannon:salvo('cannon','heavybeam',1,0,{lead:.36,power:1.55}),pierce:salvo(null,'heavybeam',1,0,{lead:.42,power:1.8}),
  magnum:salvo('rifle','heavybeam',1,0,{lead:.27,power:1.9}),scope:salvo('sniper','precision',1,0,{lead:.38,power:1.74}),
  groundshot:salvo('sniper','shell',1,0,{lead:.43,power:1.5}),shell:salvo('launcher','shell',1,0,{lead:.24,power:1.25}),
  grenade:salvo('launcher','shell',2,.18,{from:'forearm',power:.82}),twinShell:salvo('launcher','shell',2,.16,{from:'shoulders',power:1.06}),
  volley:salvo('launcher','missile',3,.095,{from:'shoulders'}),missiles:salvo('launcher','missile',5,.12,{from:'shoulders'}),
  wrist:salvo('gatling','round',5,.055,{from:'forearm',power:.6}),storm:salvo('gatling','round',9,.072,{from:'both',power:.55}),
  vsbr:salvo('cannon','heavybeam',2,.17,{from:'waist',power:1.12}),rails:salvo('cannon','rail',2,.09,{from:'waist',power:1.3}),
  twinshot:salvo('rifle','beam',2,.045,{from:'both',power:1.08}),battery:salvo('cannon','heavybeam',4,.095,{from:'battery',power:.96}),
  remote:salvo('remote','bit',3,.12,{from:'orbit',power:.85}),bits:salvo('remote','bit',4,.095,{from:'orbit',power:.71}),
  aperture:salvo('remote','bit',4,.13,{from:'orbit',power:.96}),crossfire:salvo('remote','bit',6,.105,{from:'orbit',power:.9}),
};
const ammo = {rifle:'beam',gatling:'round',sniper:'precision',launcher:'pellet',cannon:'heavybeam'};
const shotOverride = {
  kampfer:{kind:'pellet',count:4,spacing:0,fan:.088,power:.52},
  'deathscythe-hell':{kind:'round',count:4,spacing:.04,from:'head',power:.55},
  'barbatos-lupus-rex-frame':{kind:'round',count:3,spacing:.073,from:'forearm',power:.78},
  'gundam-ez8':{kind:'round',count:3,spacing:.065,power:.68},
  'gundam-ground-type':{kind:'shell',power:1.15},
  'gundam-alex':{kind:'round',count:5,spacing:.045,from:'forearm',power:.56},
  'heavyarms-kai-ew':{kind:'round',count:6,spacing:.046,from:'both',power:.57},
  'sazabi':{kind:'beam',count:3,spacing:0,fan:.085,power:.68},
  'unicorn-gundam':{kind:'heavybeam',power:1.25},
  'wing-zero-ew':{kind:'beam',count:2,spacing:.035,from:'both',power:.82},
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
  const weapon=spec.weapon || suit.gun;
  const aim=grips[spec.aim || weapon] || grips.rifle;
  const scale=1/suit.speed, lead=spec.lead ?? (heavy ? .26 : .16);
  const strength=(spec.power??1)*(heavy ? 1.26 : 1);
  const shots = Array.from({length:spec.count},(_,i)=>({t:(lead+i*spec.spacing)*scale,archive:spec.kind,
    from:spec.from || 'hand',side:i%2 ? 1 : -1,angle:(i-(spec.count-1)/2)*(spec.fan||0),slot:i,power:strength}));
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
  kick:'발차기',heel:'회전 뒤차기',jab:'근접 타격',elbow:'빔 톤파 타격',claw:'클로 타격',smash:'강타',crush:'지면 강타',plunge:'낙하 강타',
  draw:'발도',rake:'당겨 베기',reap:'왕복 베기',pole:'자루 찌르기',cross:'교차 베기',twin:'양손 연격',spin:'회전 베기',rushcut:'돌진 베기',lunge:'돌진 찌르기',
  shot:'조준 사격',brace:'견착 사격',burst:'점사',dashshot:'돌격 사격',shotgun:'산탄 사격',spread:'확산 사격',cannon:'집속 포격',pierce:'관통 사격',
  magnum:'빔 매그넘',scope:'정밀 사격',groundshot:'무릎쏴',shell:'직사 포격',grenade:'그레네이드',twinShell:'양측 포격',volley:'미사일 일제사',
  missiles:'유도탄 포화',wrist:'팔뚝 개틀링',storm:'개틀링 연사',vsbr:'베스바 교차 사격',rails:'레일포 연사',twinshot:'쌍포 사격',battery:'집중 사격',
  remote:'원격 교차 사격',bits:'비트 전개',aperture:'원격 포위 사격',crossfire:'다방향 포격',
};
// These exhibition casts have their right-hand rifle baked into the armor.
const leftSabers=new Set(['nu-gundam','dynames-repair-iii']);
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
function compileMoves(id,suit,stance) {
  function make(key,heavy=false){
    if(!strokes[key])return rangedMove(key,id,suit,stance,heavy);
    const move=meleeMove(key,suit,stance,heavy);
    if(leftSabers.has(id) && move.wpn[0][1]==='saber')mirrorSwordClip(move);
    return move;
  }
  const moves={};
  suit.normal.forEach((key,i)=>{
    moves['N'+(i+1)]={...make(key),next:i<5?'N'+(i+2):null,charge:i<5?'C'+(i+2):null};
  });
  suit.charge.forEach((key,i)=>{
    moves['C'+(i+2)]=make(key,true);
  });
  moves.C1={...make('shot'),shot:true,charge:'C1R'};
  moves.C1R={...make('shot'),shot:true,charge:'C1R',maxRepeat:5};
  let charged=suit.charge[4];
  if (!fireModes[charged]) charged=['gatling','launcher'].includes(suit.gun)?'spread':'brace';
  moves.CS=make(charged,true);
  moves.DA={...make(suit.normal[0]),rush:true,next:'DA',charge:'DC',slide:[.04,.23,7],jets:[.03,.24,false]};
  moves.DAF=make(suit.normal[5],true);
  moves.DC={...make(suit.charge[1],true),jets:[.02,.24,false],slide:[.02,.20,7]};
  moves.JA={...make(suit.normal[2]),isAir:true,hang:.20};
  moves.JC={...make('shot',true),isAir:true,hang:.25};
  return moves;
}

const cached=new Map();
export function archiveAttacks(id) {
  if(cached.has(id)) return cached.get(id);
  const suit=suits[id];
  if(!suit) throw Error('Unknown archive pilot: '+id);
  const stance=poseFrom(ready);
  const attackGuide=[['J J J J J J',suit.normal.map(key=>attackNames[key]).join(' · '),'N'],
    ['K',suit.rangedLabel+' 사격','C1']];
  suit.charge.forEach((key,i)=>attackGuide.push([Array(i+1).fill('J').join(' ')+' K',attackNames[key],'C'+(i+2)]));
  let moves;
  const result={stance,saberHand:leftSabers.has(id)?'L':'R',meleeLabel:suit.meleeLabel,rangedLabel:suit.rangedLabel,meleeWeapon:suit.melee,
    rangedWeapon:suit.gun,attackGuide,get moves(){return moves??=compileMoves(id,suit,stance);}};
  cached.set(id,result);
  return result;
}
