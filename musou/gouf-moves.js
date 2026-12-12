// MS-07B Gouf: the left forearm carries the five gun barrels and shield.
// The right forearm casts the segmented heat rod or drives the hand-held heat sword.
// Distances are in the native combat scene; angles on a rod track are relative to the suit.
import {Clip, poseFrom} from 'dwg-original/src/core/rig.js';

const guide = [
  ['J J J J J J','횡베기 → 되베기 → 실드 치기 → 찌르기 → 내려베기 → 올려베기','N'],
  ['K','핑거 발칸 5점사 · 연타로 최대 4회','C1'],
  ['K 길게','핑거 발칸으로 5발씩 두 번 집중 사격한다','CS'],
  ['J K','히트 로드를 곧게 뻗고 회수해 앞의 적을 당긴다','C2'],
  ['J J K','실드로 밀어낸 뒤 왼손 발칸으로 사격','C3'],
  ['J J J K','오른쪽에서 왼쪽으로 히트 로드를 크게 휘두른다','C4'],
  ['J J J J K','부스터로 뛰어들며 히트 소드로 올려벤다','C5'],
  ['J J J J J K','히트 로드를 왕복으로 휘두르고 끝을 낚아챈다','C6'],
  ['B J','히트 소드 돌진 베기','DA'],
  ['B J J J J J J J','연속으로 베며 돌진한 뒤 찔러 넘긴다','DAF'],
  ['B K / B J K','돌진하며 히트 로드를 뻗는다','DC'],
  ['U J','공중에서 히트 소드로 내려벤다','JA'],
  ['U J J / U K J','공중 베기나 사격 후 히트 로드로 적을 당긴다','JA2'],
  ['U K','체공하며 지상으로 핑거 발칸을 쏜다','JC'],
  ['S','히트 로드로 적을 모아 히트 소드로 베어낸다','SP'],
  ['S 길게','히트 로드로 좌우를 쓸고 적을 낚아 올린다 · SP 한 칸당 한 번 왕복','SPC'],
  ['U S','공중에서 발칸을 흩뿌리고 지상의 적을 집중 사격한다','SPA']
];

const title=id=>guide.find(row=>row[2]===id)[1];
export const PROFILE = {
  equipment:['히트 소드','히트 로드','5연장 핑거 발칸','실드'],
  role:'히트 로드로 앞줄의 거리를 무너뜨리고, 실드와 히트 소드로 파고드는 근접 기체.',
  moves: [
    ['J ×6',title('N'),'new'], ['K',title('C1'),'new'], ['J K',title('C2'),'new'],
    ['J J J K',title('C4'),'new'], ['대시 K',title('DC'),'new'], ['SP',title('SP'),'new']
  ],
  guide:guide.map(([keys,title,id])=>[keys,title,id,'new'])
};

const guard = {
  torso:[.09,-.16,.025],head:[-.04,.16,-.016],uArmR:[-.27,.04,-.32],fArmR:[-.70,0,0],hand:[.39,.07,-.05],
  uArmL:[-.40,-.10,.27],fArmL:[-.73,.09,-.06],
  thighR:[-.14,.04,-.13],shinR:[.23,0,0],thighL:[-.35,-.05,.18],shinL:[.46,0,0],y:-.105
};
export const STANCE = poseFrom(guard);

const planted = {thighR:[-.42,0,-.27],shinR:[.57,0,0],thighL:[-.37,0,.30],shinL:[.53,0,0]};
const leftStep = {thighR:[.29,.04,-.19],shinR:[.36,0,0],thighL:[-.70,-.10,.16],shinL:[.82,0,0]};
const rightStep = {thighR:[-.79,.08,-.19],shinR:[.91,0,0],thighL:[.30,-.08,.20],shinL:[.35,0,0]};
const tucked = {thighR:[-.76,.04,-.23],shinR:[1.02,0,0],thighL:[-.35,-.09,.16],shinL:[.86,0,0]};
const trailing = {thighR:[.45,.02,-.12],shinR:[.46,0,0],thighL:[-.63,-.04,.14],shinL:[.76,0,0]};
const shield = {uArmL:[-.62,-.24,.22],fArmL:[-1.12,.14,-.10]};
const shieldLead = {torso:[.26,.41,-.04],head:[-.19,-.31,.03],uArmL:[-1.13,-.31,.06],fArmL:[-.78,.18,-.05]};
const cock = {torso:[.13,-.52,.08],head:[-.04,.31,-.08],uArmR:[.29,-.38,-.61],fArmR:[-1.58,.18,0],hand:[.55,-.13,-.25]};
const high = {torso:[-.13,-.52,.04],head:[.03,.35,-.05],uArmR:[-2.37,-.15,-.56],fArmR:[-.41,.13,0],hand:[.22,.14,.18]};
const low = {torso:[.24,.58,-.10],head:[-.13,-.36,.04],uArmR:[-.96,.67,-.20],fArmR:[-.26,.10,0],hand:[.66,.43,-.34]};
const open = {torso:[.10,-.73,.095],head:[-.06,.45,-.03],uArmR:[-.08,-.18,-1.31],fArmR:[-.40,-.07,0],hand:[.73,-.31,.10]};
const across = {torso:[.09,.66,-.055],head:[-.04,-.45,.04],uArmR:[-.71,1.27,-.83],fArmR:[-.29,.15,-.04],hand:[.70,.27,-.15]};
const point = {torso:[.29,-.24,.04],head:[-.17,.19,-.03],uArmR:[-1.46,-.06,-.13],fArmR:[-.12,.12,0],hand:[1.38,.03,.03]};
const snap = {torso:[.16,-.18,.02],head:[-.11,.16,0],uArmR:[-1.25,.06,-.36],fArmR:[-.25,.05,0],hand:[.78,.11,-.08]};
const haul = {torso:[-.13,-.72,.10],head:[.08,.44,-.06],uArmR:[-.09,-.16,-.72],fArmR:[-1.52,.28,0],hand:[.42,-.21,.17]};
const finger = {torso:[.06,.21,-.035],head:[-.04,-.19,.02],uArmL:[-1.40,-.05,.10],fArmL:[-.095,.018,0],
  uArmR:[-.16,-.06,-.38],fArmR:[-.89,.14,0],hand:[.34,0,-.10]};
const kickback = {uArmL:[-1.47,-.055,.13],fArmL:[-.18,.021,0],torso:[-.025,.24,-.03]};
const fingerDown = {...finger,torso:[.28,.18,0],head:[.19,-.15,0],uArmL:[-.91,-.06,.11],fArmL:[-.11,0,0]};

const key=(t,p,e='smooth')=>({t,p,e});
function clip(...keys){return new Clip(keys,STANCE);}
const rest=t=>key(t,guard);
const blade=[[0,'saber']], coil=[[0,'rod']], barrels=[[0,'finger']];
const arc=(t,t1,range,arc,dmg,kb,up,extras={})=>({t,t1,shape:'arc',range,arc,dmg,kb,up,...extras});
const line=(t,t1,len,width,dmg,kb,up,extras={})=>({t,t1,shape:'line',len,width,dmg,kb,up,...extras});
function burst(start,interval,options={}) {
  return [0,1,2,3,4].map(i=>({t:start+i*interval,kind:'finger',barrel:i,...options,
    ang:(options.ang||0)+(i-2)*(options.spread||0)}));
}

// Read by the local and replicated player rigs. With the coil stowed the original
// curled rig is preserved. Positive yaw points left in suit space, positive pitch up.
export function sampleGoufRod(move,time,out=[0,0,0]) {
  const track=move?.rod;
  if(!track?.length){out[0]=out[1]=out[2]=0;return out;}
  const t=move.loop?time%move.loop:time;
  let n=0;
  while(n<track.length-1 && t>track[n+1][0])n++;
  const a=track[n],b=track[Math.min(n+1,track.length-1)];
  const v=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0]||1))), w=v*v*(3-2*v);
  for(let i=0;i<3;i++)out[i]=a[i+1]+(b[i+1]-a[i+1])*w;
  return out;
}

export const MOVES = {
  N1:{dur:.49,chain:.33,next:'N2',charge:'C2',wpn:blade,lunge:[[0,0],[.10,0],[.25,.96],[.39,1.07]],
    clip:clip(key(0,{...guard,...shield}),key(.09,{...high,...leftStep,y:-.16}),
      key(.22,{...low,...rightStep,y:-.26},'snap'),key(.31,{...low,y:-.22}),rest(.49)),
    hits:[arc(.145,.244,3.05,111,20,2.0,.60,{stop:1})],sfx:'slash_a',swing:.124},
  N2:{dur:.49,chain:.34,next:'N3',charge:'C3',wpn:blade,lunge:[[0,0],[.12,.05],[.27,.84]],
    clip:clip(key(0,{...low,...rightStep,y:-.22}),key(.10,{...across,uArmR:[-.56,1.23,-.67]}),
      key(.24,{...open,...leftStep,y:-.19},'snap'),key(.34,{...open,torso:[.04,-.55,.07]}),rest(.49)),
    hits:[arc(.143,.256,3.18,146,22,2.4,.8,{stop:1})],sfx:'slash_b',swing:.122},
  N3:{dur:.53,chain:.37,next:'N4',charge:'C4',wpn:blade,trailSide:'shield',armor:true,lunge:[[0,0],[.13,0],[.26,1.28],[.35,1.32]],
    clip:clip(key(0,{...open,...leftStep}),key(.105,{...cock,...planted,...shield,y:-.36}),
      key(.225,{...shieldLead,uArmR:[.21,-.17,-.63],fArmR:[-1.27,.09,0],...leftStep,y:-.25},'snap'),
      key(.31,{...shieldLead,fArmL:[-.58,.09,0],y:-.21}),rest(.53)),
    hits:[arc(.183,.266,2.48,82,19,3.7,1.55,{stop:2})],sfx:'bhit',swing:.185},
  N4:{dur:.53,chain:.36,next:'N5',charge:'C5',wpn:blade,lunge:[[0,0],[.115,0],[.245,1.48],[.35,1.52]],
    clip:clip(key(0,{...shieldLead,...leftStep}),key(.115,{...cock,...planted,y:-.26}),
      key(.231,{...point,...rightStep,...shield,y:-.29},'snap'),key(.30,{...point,y:-.23}),rest(.53)),
    hits:[line(.188,.277,3.60,1.13,26,4,.75,{stop:1})],sfx:'javelin',swing:.152},
  N5:{dur:.55,chain:.372,next:'N6',charge:'C6',wpn:blade,lunge:[[0,0],[.12,.03],[.28,1.03]],
    clip:clip(key(0,{...point,...rightStep}),key(.107,{...high,uArmR:[-2.53,.04,-.69],...shield,y:-.15}),
      key(.245,{...low,torso:[.42,.34,-.13],uArmR:[-.64,.31,-.15],...leftStep,y:-.38},'snap'),
      key(.335,{...low,uArmR:[-.52,.49,-.27]}),rest(.55)),
    hits:[arc(.178,.272,3.26,101,29,4.0,.50,{big:true,stop:2})],sfx:'slash_down',swing:.146},
  N6:{dur:.76,chain:.66,wpn:blade,armor:true,lunge:[[0,0],[.19,.08],[.36,1.62],[.48,1.78]],
    clip:clip(key(0,{...low,...leftStep}),key(.164,{...low,uArmR:[.09,.86,-.49],fArmR:[-.44,.04,0],...planted,y:-.48}),
      key(.315,{...high,uArmR:[-2.38,-.19,-.97],fArmR:[-.24,0,0],...rightStep,y:-.04},'snap'),
      key(.43,{...high,uArmR:[-2.71,-.08,-.61],torso:[-.22,-.40,.09],y:.02}),rest(.76)),
    hits:[arc(.223,.359,3.42,143,38,4.4,10.6,{big:true,stop:2,hy:4.9})],sfx:'slash_rise',swing:.203},

  C1:{dur:.64,chain:.505,charge:'C1R',shot:true,rate:1,wpn:barrels,
    clip:clip(key(0,{...guard,...leftStep}),key(.122,{...finger,...leftStep,y:-.155}),
      key(.18,kickback,'snap'),key(.237,finger),key(.31,kickback,'snap'),key(.39,finger),rest(.64)),
    shots:burst(.152,.046)},
  C1R:{dur:.49,chain:.325,charge:'C1R',shot:true,maxRepeat:4,rate:1,wpn:barrels,
    clip:clip(key(0,{...finger,...leftStep,y:-.17}),key(.07,kickback,'snap'),key(.123,finger),
      key(.204,kickback,'snap'),key(.26,finger),rest(.49)),shots:burst(.052,.044)},
  CS:{dur:1.03,chain:.92,wpn:barrels,armor:true,lunge:[[0,0],[.27,0],[.61,-.57]],
    clip:clip(key(0,{...finger,...planted,y:-.18}),key(.19,{...finger,...planted,y:-.36}),
      key(.335,kickback,'snap'),key(.44,finger),key(.57,kickback,'snap'),key(.70,finger),rest(1.03)),
    ev:[[.075,'flash','gold']],shots:[...burst(.285,.041,{power:1.18}),...burst(.535,.041,{power:1.27})]},

  // Straight cast, brief catch, then the wrist and cable come back together. The
  // second hit is light; its purpose is to pull surviving grunts towards the next cut.
  C2:{dur:.99,chain:.88,wpn:coil,lunge:[[0,0],[.17,0],[.34,.67],[.49,.70],[.79,.39]],
    clip:clip(key(0,{...guard,...shield}),key(.157,{...cock,...planted,...shield,y:-.31}),
      key(.296,{...snap,...rightStep,...shield,y:-.19},'snap'),key(.419,{...snap,torso:[.22,-.12,.07]}),
      key(.579,{...haul,...leftStep,y:-.24},'snap'),key(.744,{...haul,torso:[-.025,-.48,.05]}),rest(.99)),
    rod:[[0,0,-.25,.04],[.15,.025,-.27,.07],[.235,.25,-.13,.055],[.314,.96,-.025,.022],
      [.373,1,.01,.018],[.44,.98,.058,.03],[.536,.74,.145,.105],[.645,.32,-.05,.18],[.794,.015,-.28,.12],[.89,0,0,0]],
    hits:[line(.29,.395,5.50,1.15,23,.72,.9,{stop:1}),line(.455,.564,5.18,1.23,7,.4,.55,{pull:3.4,stop:1})],
    sfxs:[[.205,'slash_fast'],[.338,'lightning'],[.518,'slash_b']]},
  C3:{dur:1.00,chain:.88,armor:true,trailSide:'shield',wpn:[[0,'saber'],[.36,'finger']],lunge:[[0,0],[.09,0],[.24,.98],[.39,1.05]],
    clip:clip(key(0,{...cock,...shield,...planted}),key(.104,{...shield,...planted,y:-.36}),
      key(.211,{...shieldLead,...leftStep,y:-.22},'snap'),key(.365,{...finger,...leftStep}),
      key(.482,kickback,'snap'),key(.58,finger),key(.72,kickback,'snap'),rest(1.00)),
    hits:[arc(.163,.245,2.64,100,24,4.6,2.6,{stop:2})],shots:burst(.461,.052),
    sfxs:[[.14,'qb'],[.19,'bhit']]},
  C4:{dur:1.03,chain:.89,wpn:coil,lunge:[[0,0],[.23,.08],[.48,.58],[.65,.64]],
    clip:clip(key(0,{...guard,...shield}),key(.17,{...cock,torso:[.12,-.89,.13],...planted,y:-.31}),
      key(.292,{...open,uArmR:[-.18,-.19,-1.33],...rightStep,y:-.23}),key(.466,{...across,...leftStep,y:-.16},'snap'),
      key(.60,{...across,torso:[.045,.75,-.08]}),key(.76,{...cock,...shield,y:-.23}),rest(1.03)),
    rod:[[0,0,-.65,.09],[.17,.10,-1.16,.12],[.283,.74,-1.05,.12],[.372,1,-.54,.07],[.455,1,.31,.02],
      [.538,.88,1.07,-.04],[.65,.48,1.20,-.065],[.82,.024,.42,.09],[.92,0,0,0]],
    hits:[arc(.358,.491,5.12,142,31,6.0,3.5,{big:true,stop:2})],sfxs:[[.260,'slash_h'],[.397,'lightning']]},
  C5:{dur:.96,chain:.83,wpn:blade,armor:true,air:[[0,0],[.16,0],[.38,.80],[.50,.89],[.75,0]],
    jets:[.165,.42,true],lunge:[[0,0],[.165,0],[.425,1.84],[.62,2.02]],
    clip:clip(key(0,{...low,...planted,y:-.29}),key(.159,{...low,uArmR:[.16,.71,-.49],y:-.44}),
      key(.326,{...high,...tucked,torso:[-.18,-.50,.09]},'snap'),key(.477,{...high,uArmR:[-2.83,-.21,-.41]}),
      key(.71,{...shield,...rightStep,torso:[.10,-.20,0],y:-.23}),rest(.96)),
    hits:[arc(.232,.358,3.48,130,39,3.4,11.5,{hy:5.2,big:true,stop:2})],sfxs:[[.166,'qb'],[.208,'slash_rise']]},
  C6:{dur:1.42,chain:1.25,wpn:coil,armor:true,
    clip:clip(key(0,{...guard,...shield}),key(.146,{...cock,...planted,y:-.33}),
      key(.260,{...open,...rightStep}),key(.418,{...across,...leftStep,y:-.22},'snap'),
      key(.595,{...across,torso:[.24,.78,-.09]}),key(.754,{...open,...rightStep,y:-.25},'snap'),
      key(.899,{...snap,...rightStep}),key(1.047,{...haul,...leftStep,y:-.19},'snap'),rest(1.42)),
    rod:[[0,0,-.3,.08],[.146,.07,-1.17,.1],[.24,.70,-1.16,.1],[.35,1,-.41,.045],[.445,1,.72,0],
      [.55,.89,1.05,-.06],[.626,.92,.84,-.05],[.721,1,.12,.06],[.801,.94,-.86,.14],
      [.858,.74,-.67,.13],[.948,.97,-.04,.12],[1.055,.91,.10,.27],[1.17,.31,.075,.36],[1.29,0,0,0]],
    hits:[arc(.302,.435,5.22,136,19,1,1,{pull:.9,stop:1}),arc(.668,.780,5.16,132,17,1.5,2,{stop:1}),
      line(.942,1.065,5.55,1.45,30,4.6,8,{big:true,stop:2,hy:4.6})],
    sfxs:[[.207,'slash_a'],[.597,'slash_b'],[.920,'lightning']]}
};

Object.assign(MOVES,{
  DA:{dur:.445,chain:.304,next:'DA',charge:'DC',rush:true,rate:1,wpn:blade,
    slide:[.038,.258,8.2],jets:[.025,.226,false],
    clip:clip(key(0,{...cock,...trailing,y:-.21}),key(.085,{...open,torso:[.31,-.37,.07]}),
      key(.218,{...across,...rightStep,torso:[.40,.34,-.08]},'snap'),key(.304,{...across,y:-.22}),rest(.445)),
    hits:[arc(.135,.238,3.17,108,18,2.3,1.1,{stop:1})],sfx:'slash_dash',swing:.104},
  DAF:{dur:.63,chain:.54,wpn:blade,armor:true,lunge:[[0,0],[.086,.02],[.229,1.83],[.36,1.94]],
    clip:clip(key(0,{...across,...rightStep}),key(.085,{...cock,...planted,y:-.27}),
      key(.204,{...point,...rightStep,...shield,y:-.20},'snap'),key(.31,{...point,torso:[.33,-.10,.04]}),rest(.63)),
    hits:[line(.159,.255,3.68,1.43,32,8.1,4.8,{big:true,stop:2})],sfx:'javelin',swing:.122},
  DC:{dur:.86,chain:.73,wpn:coil,armor:true,slide:[.03,.264,7.4],jets:[.02,.26,false],
    clip:clip(key(0,{...cock,...trailing,y:-.21}),key(.106,{...cock,torso:[.37,-.48,.10]}),
      key(.231,{...snap,...rightStep,y:-.18},'snap'),key(.334,{...snap,uArmR:[-1.46,-.05,-.21]}),
      key(.505,{...haul,...planted,y:-.32},'snap'),rest(.86)),
    rod:[[0,0,-.22,.08],[.13,.06,-.29,.07],[.207,.45,-.17,.06],[.277,.99,-.03,.025],
      [.34,1,.025,.055],[.425,.85,.14,.15],[.552,.38,.08,.21],[.685,0,0,0]],
    hits:[line(.251,.369,5.53,1.27,30,5.1,3.4,{big:true,stop:1})],sfxs:[[.025,'qb'],[.175,'slash_fast'],[.28,'lightning']]},
  JA:{dur:.61,chain:.42,isAir:true,hang:.28,wpn:blade,
    clip:clip(key(0,{...high,...tucked,y:0}),key(.114,{...high,torso:[-.21,-.38,.09]}),
      key(.261,{...low,...tucked,torso:[.40,.38,-.07],uArmR:[-.90,.47,-.24]},'snap'),
      key(.365,{...low,torso:[.31,.30,-.08]}),key(.61,{...guard,...tucked,y:0})),
    hits:[arc(.173,.302,3.42,128,25,4.7,1.7,{hy:4.8,stop:1})],sfx:'slash_down',swing:.151},
  JA2:{dur:.65,chain:.49,isAir:true,hang:.32,wpn:coil,
    clip:clip(key(0,{...low,...tucked}),key(.13,{...cock,...tucked,roll:-.23}),
      key(.28,{...snap,...tucked,roll:.12},'snap'),key(.46,{...haul,...tucked,roll:.26}),rest(.65)),
    rod:[[0,0,-.48,.05],[.13,.12,-.48,.02],[.28,.98,.14,-.04],[.34,.83,.33,.06],[.49,.10,.41,.09],[.58,0,0,0]],
    hits:[line(.24,.36,5.26,1.42,26,3.2,3.4,{hy:4.8,pull:1,stop:1})],ev:[[.28,'combo-cue','pierce']]},
  JC:{dur:.81,chain:.68,isAir:true,hang:.51,wpn:barrels,
    clip:clip(key(0,{...guard,...tucked,y:0}),key(.159,{...fingerDown,...tucked}),
      key(.224,{uArmL:[-1.035,-.03,.12],torso:[.23,.21,-.02]},'snap'),
      key(.314,fingerDown),key(.41,{uArmL:[-1.01,-.04,.10]},'snap'),
      key(.505,fingerDown),key(.81,{...guard,...tucked,y:0})),
    shots:burst(.204,.061,{down:true,power:1.10})},

  SP_IN:{dur:.43,rate:1,sp:true,invuln:true,armor:true,spNext:'SP_CAST',spHold:'SPC_CH',wpn:coil,
    clip:clip(key(0,{...guard,...shield}),key(.156,{...cock,...shield,...leftStep,y:-.26}),
      key(.37,{...cock,...planted,y:-.39}),key(.43,{...cock,torso:[.14,-.62,.09]})),ev:[[.038,'burst']]},
  SP_CAST:{dur:.88,rate:1,sp:true,invuln:true,armor:true,spNext:'SP_CUT',wpn:coil,
    lunge:[[0,0],[.10,0],[.27,1.16],[.42,1.28],[.69,.95]],
    clip:clip(key(0,{...cock,...planted,y:-.38}),key(.126,{...open,torso:[.23,-.81,.11]}),
      key(.336,{...across,...rightStep,y:-.21},'snap'),key(.465,{...snap,...rightStep}),
      key(.595,{...haul,...leftStep,y:-.32},'snap'),key(.88,{...cock,...shield,...planted,y:-.30})),
    rod:[[0,.04,-1.09,.09],[.13,.40,-1.21,.12],[.233,.94,-.82,.09],[.318,1,-.21,.04],
      [.404,1,.63,.015],[.475,.96,.93,.04],[.573,.73,.45,.15],[.689,.32,.09,.25],[.812,0,0,0]],
    hits:[arc(.271,.421,5.48,160,32,.8,1.2,{pull:2.8,sp:true,stop:1}),
      arc(.485,.605,4.99,128,14,.6,1.8,{pull:3.5,sp:true,stop:1})],
    sfxs:[[.148,'slash_h'],[.317,'lightning']]},
  SP_CUT:{dur:.98,rate:1,sp:true,invuln:true,armor:true,wpn:blade,
    lunge:[[0,0],[.18,0],[.348,2.36],[.484,2.59]],
    clip:clip(key(0,{...cock,...planted,y:-.38}),key(.165,{...high,...planted,y:-.32}),
      key(.326,{...across,...rightStep,torso:[.22,.87,-.10],y:-.11},'snap'),
      key(.498,{...across,torso:[.09,.69,-.06],y:-.17}),rest(.98)),
    hits:[arc(.242,.392,3.96,173,65,11,8.5,{big:true,hy:5,sp:true,stop:3})],
    ev:[[.231,'flash','gold']],sfxs:[[.177,'qb'],[.219,'slash_h']]},

  SPC_CH:{dur:.87,rate:1,sp:true,invuln:true,armor:true,chargeAura:true,spcStep:.55,spcHold:.63,spNext:'SPC_WEAVE',wpn:coil,
    clip:clip(key(0,{...cock,...planted,y:-.36}),key(.24,{...shield,...haul,y:-.40}),
      key(.61,{...haul,torso:[-.16,-.76,.10],...planted,y:-.45}),key(.87,{...cock,...planted,y:-.38})),
    rod:[[0,0,-.5,.03],[.41,.11,-.88,.18],[.64,.17,-1.04,.20],[.87,.14,-1.1,.17]],
    ev:[[.042,'charge']]},
  SPC_WEAVE:{dur:1.26,rate:1,sp:true,invuln:true,armor:true,loop:1.26,stockDur:[1.26,2.52,3.78],
    steer:.88,spNext:'SPC_END',wpn:coil,
    clip:clip(key(0,{...cock,...planted,y:-.36}),key(.174,{...open,torso:[.13,-.90,.10],y:-.27}),
      key(.405,{...across,...leftStep,y:-.18},'snap'),key(.596,{...across,torso:[.25,.83,-.08]}),
      key(.828,{...open,...rightStep,y:-.23},'snap'),key(1.01,{...haul,...planted,y:-.30}),key(1.26,{...cock,...planted,y:-.36})),
    rod:[[0,.14,-1.10,.17],[.14,.63,-1.18,.18],[.25,1,-.94,.14],[.37,1,-.16,.07],
      [.502,1,1.01,.02],[.60,.86,1.18,.015],[.717,1,.70,.05],[.837,1,-.34,.14],
      [.945,.94,-1.11,.22],[1.07,.47,-1.18,.21],[1.26,.14,-1.10,.17]],
    hits:[arc(.276,.448,5.57,156,24,1.1,.8,{pull:1.2,sp:true,stop:1}),
      arc(.724,.895,5.57,151,26,1.4,1.6,{pull:1.0,sp:true,stop:1})],
    sfxs:[[.194,'slash_h'],[.392,'lightning'],[.654,'slash_b'],[.842,'lightning']]},
  SPC_END:{dur:.90,rate:1,sp:true,invuln:true,armor:true,wpn:coil,
    lunge:[[0,0],[.138,0],[.326,1.20],[.48,1.32]],
    clip:clip(key(0,{...cock,...planted,y:-.35}),key(.137,{...haul,torso:[-.21,-.59,.05]}),
      key(.298,{...snap,...rightStep,y:-.19},'snap'),key(.390,{...point,...rightStep}),
      key(.564,{...haul,...leftStep,y:-.14},'snap'),rest(.90)),
    rod:[[0,.14,-1.10,.17],[.14,.09,-.57,.10],[.236,.62,-.16,-.02],[.305,1,.018,-.06],
      [.412,1,.11,.06],[.530,.83,.17,.43],[.646,.31,.02,.47],[.77,0,0,0]],
    hits:[line(.288,.405,5.85,1.85,36,2.8,2.6,{sp:true,stop:1}),
      arc(.459,.563,5.35,112,48,10,10,{sp:true,big:true,hy:5,stop:2})],
    ev:[[.28,'flash','violet']],sfxs:[[.174,'slash_fast'],[.322,'lightning'],[.470,'slash_rise']]},

  SPA_IN:{dur:.38,rate:1,sp:true,isAir:true,invuln:true,armor:true,spNext:'SPA_STRAFE',wpn:barrels,
    jets:[0,.38,true],clip:clip(key(0,{...guard,...tucked,y:0}),key(.192,{...fingerDown,...tucked,torso:[.23,.32,-.12]}),
      key(.38,{...fingerDown,...tucked})),ev:[[.035,'burst']]},
  SPA_STRAFE:{dur:1.12,rate:1,sp:true,isAir:true,invuln:true,armor:true,spNext:'SPA_END',wpn:barrels,
    jets:[.03,1.08,true],
    clip:clip(key(0,{...fingerDown,...tucked}),key(.16,{...fingerDown,torso:[.30,-.20,.09]}),
      key(.44,{...fingerDown,torso:[.23,.31,-.12],uArmL:[-1.02,-.14,.11]}),
      key(.68,{...fingerDown,torso:[.30,.47,-.14]}),key(.92,{...fingerDown,torso:[.24,.04,.07]}),
      key(1.12,{...fingerDown,...tucked})),
    shots:[...burst(.104,.055,{down:true,ang:-.20,spread:.05}),...burst(.405,.055,{down:true,ang:.17,spread:-.05}),
      ...burst(.715,.052,{down:true,power:1.26})]},
  SPA_END:{dur:.78,rate:1,sp:true,isAir:true,invuln:true,armor:true,wpn:barrels,
    clip:clip(key(0,{...fingerDown,...tucked}),key(.14,{...fingerDown,torso:[.48,.14,-.035],y:-.12}),
      key(.29,{...fingerDown,torso:[.25,.16,.01],uArmL:[-1.14,-.05,.10]},'snap'),
      key(.42,{...fingerDown,...tucked}),key(.78,{...guard,...tucked,y:0})),
    shots:burst(.191,.043,{down:true,power:1.70}),ev:[[.126,'flash','gold']]}
});
