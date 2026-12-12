// MSM-07 Z'Gok. Its palm emitters and three-pronged claws point down the local
// -Y axis. The integral head stays on the hull as the torso rolls into each blow.
import {Euler} from 'three';
import {Clip, poseFrom} from 'dwg-original/src/core/rig.js';

const guard = {
  y:-.09, torso:[.10,0,0], head:[0,0,0],
  uArmR:[-.37,-.10,-.12], fArmR:[-.68,0,0], hand:[0,0,0],
  uArmL:[-.57,.10,.13], fArmL:[-.69,0,0],
  thighR:[-.22,0,-.06], shinR:[.32,0,0],
  thighL:[-.15,0,.07], shinL:[.25,0,0]
};
export const STANCE = poseFrom(guard);

// Specify where each palm points in torso space, independent of how much the
// segmented elbow folds. Convert once into the native rig's XYZ channels.
function arm(side, bearing, elevation, bend) {
  const angles = new Euler(-Math.PI/2 - elevation + bend, bearing, 0, 'YXZ');
  angles.reorder('XYZ');
  return {['uArm'+side]:[angles.x,angles.y,angles.z], ['fArm'+side]:[-bend,0,0]};
}
function plant(side, depth=.24) {
  const other = side === 'R' ? 'L' : 'R', s = side === 'R' ? -1 : 1;
  return {
    ['thigh'+side]:[-depth-.19,0,s*.08], ['shin'+side]:[depth+.37,0,0],
    ['thigh'+other]:[.08,0,-s*.09], ['shin'+other]:[.23,0,0]
  };
}
const airborne = {thighR:[-.73,0,-.11],shinR:[1.04,0,0],thighL:[.13,0,.18],shinL:[.78,0,0]};
function wind(side, high=false) {
  const s=side==='R'?-1:1, other=side==='R'?'L':'R';
  return {...guard,...plant(other),torso:[.12,s*.37,-s*.06],y:-.17,
    ...arm(side,s*.94,high?.67:-.35,.78),...arm(other,s*.23,-.14,1.18)};
}
function cut(side, high=false) {
  const s=side==='R'?-1:1, other=side==='R'?'L':'R';
  return {...guard,...plant(side),torso:[high?-.07:.25,-s*.36,s*.10],y:high?-.05:-.18,
    ...arm(side,-s*.78,high?.55:-.30,.16),...arm(other,-s*.62,-.28,1.26)};
}
function thrust(side, extended) {
  const s=side==='R'?-1:1, other=side==='R'?'L':'R';
  return {...guard,...plant(side,extended?.36:.15),y:extended?-.22:-.13,
    torso:[extended?.21:.04,s*(extended?-.27:.37),s*.06],
    ...arm(side,-s*(extended?.43:.05),extended?.22:-.29,extended?.06:1.92),
    ...arm(other,-s*.72,-.35,1.20)};
}
const open = {...guard,...plant('R'),torso:[.19,0,0],y:-.18,
  ...arm('R',-1.04,.30,.42),...arm('L',1.04,.20,.53)};
const cross = {...guard,...plant('L',.35),torso:[.19,.04,0],y:-.22,
  ...arm('R',.92,.43,.15),...arm('L',-.93,-.15,.21)};
const rise = {...guard,...plant('R'),torso:[-.12,0,0],y:-.03,
  ...arm('R',.32,.85,.11),...arm('L',-.30,.77,.14)};
const low = {...guard,...plant('L',.44),y:-.33,torso:[.35,.03,0],
  ...arm('R',-.53,-.63,.54),...arm('L',.57,-.56,.59)};
function aim(side='both', elevation=0, recoil=0) {
  const pose={...guard,torso:[.04-recoil*.10,0,0],y:-.13};
  if(side!=='L') Object.assign(pose,arm('R',.08,elevation+recoil*.21,.23+recoil*.60));
  if(side!=='R') Object.assign(pose,arm('L',-.08,elevation+recoil*.21,.23+recoil*.60));
  return pose;
}
const launch = {...guard,...plant('L',.28),torso:[.35,0,0],y:-.19,
  ...arm('R',-.38,-.57,1.04),...arm('L',.38,-.56,1.13)};
const land = {...low,torso:[.49,0,0],y:-.35};

function clip(...keys) {
  return new Clip(keys.map(([t,p,e])=>({t,p,e})),STANCE);
}
function arc(side,t,t1,dmg,range,angle,extra={}) {
  return {side,t,t1,shape:'arc',range,arc:angle,dmg,kb:2.2,up:.35,...extra};
}
function stab(side,t,t1,dmg,len,extra={}) {
  return {side,t,t1,shape:'line',len,width:1.52,dmg,kb:4,up:.4,...extra};
}
function palm(t,side,kind='palm',extra={}) {return {t,kind,side,...extra};}
function missiles(start,spacing,count,sp=false) {
  return Array.from({length:count},(_,port)=>({t:start+port*spacing,kind:'headMissile',port,sp}));
}
const claw = [[0,'claw']], cannon = [[0,'palm']], tubes = [[0,'missile']];
const special = {sp:true,armor:true,invuln:true,rate:1};
function normalCut(side,high,next,charge) {
  const end=cut(side,high);
  return {dur:.52,chain:.31,rate:1,next,charge,wpn:claw,trailSide:side,
    lunge:[[0,0],[.10,.08],[.24,1.03],[.39,1.19]],
    clip:clip([0,guard],[.095,wind(side,!high)],[.245,end,'snap'],[.32,end],[.52,guard]),
    hits:[arc(side,.114,.24,25,2.35,123,{pull:.52})],
    sfxs:[[.11,high?'slash_rise':'slash_a']]};
}
function normalThrust(side,next,charge) {
  return {dur:.55,chain:.32,rate:1,next,charge,wpn:claw,trailSide:side,
    lunge:[[0,0],[.13,.03],[.23,1.27],[.32,1.52]],
    clip:clip([0,guard],[.13,thrust(side,false)],[.23,thrust(side,true),'snap'],[.32,thrust(side,true)],[.55,guard]),
    hits:[stab(side,.149,.265,29,2.45)],sfxs:[[.145,'slash_dash']]};
}
function beamShot(side,repeat,charge) {
  const t=repeat?.125:.215, dur=repeat?.40:.57;
  return {dur,chain:dur-.14,rate:1,charge,shot:true,maxRepeat:5,wpn:cannon,
    clip:clip([0,repeat?aim('both'):guard],[t-.065,aim(side)],[t,aim(side)],
      [t+.065,aim(side,.03,1),'snap'],[dur,aim('both')]),shots:[palm(t,side)]};
}
const spinOpen = {...open,torso:[.16,0,0],...arm('R',-1.16,.10,.24),...arm('L',1.16,.03,.24)};
const sweepPair = {dur:.98,chain:.78,rate:1,armor:true,wpn:claw,trailSide:'both',
  lunge:[[0,0],[.13,.04],[.35,.94],[.60,1.26]],
  clip:clip([0,guard],[.13,cross],[.245,{...spinOpen,yaw:.28},'snap'],
    [.59,{...spinOpen,yaw:Math.PI*1.87},'linear'],[.74,{...cross,yaw:Math.PI*2}],[.98,{...guard,yaw:Math.PI*2}]),
  hits:[arc('both',.18,.35,21,2.56,155,{pull:.8}),arc('both',.37,.63,28,2.63,360,{kb:6,up:4,big:true})],
  sfxs:[[.14,'slash_a'],[.34,'slash_spin']]};

export const MOVES = {
  N1:normalCut('R',false,'N2','C2'),
  N2:normalCut('L',true,'N3','C3'),
  N3:normalThrust('R','N4','C4'),
  N4:{dur:.54,chain:.34,rate:1,next:'N5',charge:'C5',wpn:claw,trailSide:'both',
    lunge:[[0,0],[.13,0],[.27,1.05],[.40,1.17]],
    clip:clip([0,guard],[.12,open],[.26,cross,'snap'],[.34,cross],[.54,guard]),
    hits:[arc('both',.145,.27,31,2.48,150,{pull:.6})],sfxs:[[.14,'slash_b']]},
  N5:normalThrust('L','N6','C6'),
  N6:{dur:.81,chain:.61,rate:1,wpn:claw,trailSide:'both',
    lunge:[[0,0],[.18,.20],[.32,1.40],[.48,1.60]],
    clip:clip([0,guard],[.18,low],[.33,rise,'snap'],[.46,rise],[.81,guard]),
    hits:[arc('both',.195,.35,43,2.54,135,{kb:5,up:10,hy:4.5,big:true})],sfxs:[[.19,'slash_rise']]},

  C1:beamShot('R',false,'C1L'), C1L:beamShot('L',true,'C1R'), C1R:beamShot('R',true,'C1L'),
  CS:{dur:1.03,chain:.83,rate:1,armor:true,wpn:cannon,chargeFx:[.05,.39],
    clip:clip([0,aim('both',-.12)],[.28,{...aim('both'),...plant('R'),y:-.22}],
      [.46,aim('both')],[.54,aim('both',.04,1),'snap'],[.70,aim('both')],[1.03,guard]),
    shots:[palm(.445,'R','palmHeavy'),palm(.46,'L','palmHeavy')],ev:[[.025,'flash','gold']]},
  C2:{dur:.95,chain:.76,rate:1,wpn:claw,armor:true,trailSide:'R',
    lunge:[[0,0],[.18,0],[.30,1.58],[.39,1.75]],
    clip:clip([0,guard],[.165,{...low,...arm('R',-.15,-.62,.86)}],
      [.32,{...rise,...arm('R',.48,1.0,.10)},'snap'],[.53,rise],[.95,guard]),
    hits:[arc('R',.19,.34,39,2.53,94,{hy:5,kb:3,up:14,big:true})],sfxs:[[.18,'slash_rise']]},
  C3:{dur:1.07,chain:.89,rate:1,wpn:tubes,armor:true,
    clip:clip([0,guard],[.17,launch],[.41,{...launch,y:-.25,torso:[.25,.06,0]}],
      [.65,{...launch,y:-.19,torso:[.36,-.05,0]}],[1.07,guard]),shots:missiles(.23,.078,6)},
  C4:{dur:1.18,chain:.94,rate:1,wpn:[[0,'claw'],[.49,'palm']],armor:true,trailSide:'L',
    lunge:[[0,0],[.10,0],[.24,1.15],[.42,1.36]],
    clip:clip([0,guard],[.12,thrust('L',false)],[.24,thrust('L',true),'snap'],[.37,thrust('L',true)],
      [.54,aim('R')],[.66,aim('R',.03,1),'snap'],[.78,aim('L')],[.92,aim('L',.03,1),'snap'],[1.18,guard]),
    hits:[stab('L',.15,.27,28,2.5,{kb:1,pull:.55})],shots:[palm(.59,'R'),palm(.845,'L')],sfxs:[[.135,'slash_dash']]},
  C5:sweepPair,
  C6:{dur:1.32,chain:1.08,rate:1,wpn:claw,armor:true,trailSide:'both',
    lunge:[[0,0],[.17,.10],[.33,1.45],[.54,1.50],[.76,2.72],[.90,2.88]],
    clip:clip([0,guard],[.15,wind('R',true)],[.32,cut('R'),'snap'],[.49,open],[.64,{...low,...arm('R',.28,-.10,1.1)}],
      [.77,{...thrust('R',true),...arm('L',-.33,.16,.13)},'snap'],[.91,thrust('R',true)],[1.32,guard]),
    hits:[arc('R',.18,.34,26,2.48,135,{pull:1}),stab('both',.68,.82,53,2.68,{width:2.1,kb:12,up:6,big:true})],
    sfxs:[[.16,'slash_b'],[.66,'slash_dash']]},

  DA:{dur:.41,chain:.27,rate:1,rush:true,next:'DA',charge:'DC',wpn:claw,trailSide:'R',
    slide:[.02,.34,5.6],jets:[.02,.34,false],
    clip:clip([0,thrust('R',false)],[.09,thrust('R',false)],[.20,thrust('R',true),'snap'],[.41,thrust('R',false)]),
    hits:[stab('R',.11,.235,24,2.45,{kb:2,pull:.5})],sfxs:[[.10,'slash_dash']]},
  DAF:{dur:.70,chain:.55,rate:1,wpn:claw,trailSide:'both',armor:true,slide:[0,.23,5.3],
    clip:clip([0,cross],[.14,low],[.29,rise,'snap'],[.43,rise],[.70,guard]),
    hits:[arc('both',.16,.31,36,2.55,138,{up:11,kb:6,big:true})],sfxs:[[.15,'slash_rise']]},
  DC:{dur:.76,chain:.56,rate:1,wpn:cannon,jets:[0,.41,false],slide:[.00,.40,6],
    clip:clip([0,{...aim('L'),...plant('R')}],[.15,aim('L')],[.24,aim('L',.02,1),'snap'],
      [.32,aim('R')],[.43,aim('R',.02,1),'snap'],[.76,guard]),
    shots:[palm(.165,'L'),palm(.355,'R')]},
  JA:{dur:.59,chain:.37,rate:1,isAir:true,hang:.28,wpn:claw,trailSide:'L',
    clip:clip([0,{...wind('L',true),...airborne}],[.105,{...wind('L',true),...airborne}],
      [.265,{...cut('L'),...airborne},'snap'],[.41,{...cut('L'),...airborne}],[.59,{...guard,...airborne}]),
    hits:[arc('L',.13,.28,28,2.40,135,{hy:4.5,kb:4})],sfxs:[[.12,'slash_a']]},
  JA2:{dur:.62,chain:.47,rate:1,isAir:true,hang:.29,wpn:claw,trailSide:'R',
    lunge:[[0,0],[.12,.12],[.30,1.44]],
    clip:clip([0,{...cut('L'),...airborne}],[.12,{...thrust('R',false),...airborne,roll:-.42}],
      [.27,{...thrust('R',true),...airborne,roll:.36,pitch:.24},'snap'],
      [.39,{...cross,...airborne,roll:.19}],[.62,{...guard,...airborne,roll:0,pitch:0}]),
    hits:[stab('R',.19,.32,33,2.62,{hy:4.9,kb:5,up:1.8})],ev:[[.27,'combo-cue','pierce']]},
  JC:{dur:.87,chain:.72,rate:1,isAir:true,plunge:{hang:.27,land:.39},wpn:claw,trailSide:'both',
    clip:clip([0,{...open,...airborne}],[.25,{...low,...airborne,pitch:.20}],[.39,land,'snap'],
      [.57,{...land,y:-.27}],[.87,guard]),
    hits:[{side:'both',onLand:true,shape:'circle',range:3.7,hy:4.2,dmg:39,kb:9,up:6,big:true}],
    sfxs:[[.15,'slash_h']]},

  SP_IN:{...special,dur:.44,wpn:claw,spNext:'SP_RAKE',spHold:'SPC_CH',
    clip:clip([0,guard],[.21,open],[.44,low]),ev:[[.025,'burst']]},
  SP_RAKE:{...special,dur:1.13,wpn:claw,spNext:'SP_FIN',trailSide:'both',
    lunge:[[0,0],[.14,1.55],[.39,3.00],[.63,4.20],[.89,5.50]],
    clip:clip([0,wind('R',true)],[.15,cut('R')],[.245,wind('L')],[.39,cut('L',true)],
      [.51,open],[.64,cross],[.75,thrust('R',false)],[.89,thrust('R',true)],[1.13,open]),
    hits:[arc('R',.065,.165,23,2.53,140,{sp:true,pull:.8}),arc('L',.30,.41,23,2.53,145,{sp:true,pull:.8}),
      arc('both',.55,.65,26,2.58,162,{sp:true,pull:.9}),stab('R',.81,.93,31,2.62,{sp:true,kb:1.5,pull:.8})],
    sfxs:[[.055,'slash_a'],[.29,'slash_b'],[.535,'slash_fast'],[.80,'slash_dash']]},
  SP_FIN:{...special,dur:.89,wpn:cannon,
    clip:clip([0,open],[.19,aim('both')],[.30,aim('both',.05,1),'snap'],[.46,aim('both')],[.89,guard]),
    shots:[palm(.22,'R','palmHeavy',{sp:true}),palm(.23,'L','palmHeavy',{sp:true})]},
  SPC_CH:{...special,dur:.78,wpn:tubes,chargeAura:true,spcStep:.65,spNext:'SPC_FIRE',
    clip:clip([0,low],[.36,{...launch,y:-.27}],[.78,launch]),ev:[[.015,'charge'],[.73,'burst']]},
  SPC_FIRE:{...special,dur:1.08,wpn:[[0,'missile'],[.48,'palm']],stockDur:[1.08,2.16,3.24],spNext:'SPC_FIN',
    clip:clip([0,launch],[.34,{...launch,torso:[.24,0,0]}],[.53,aim('L')],[.65,aim('L',0,1),'snap'],
      [.76,aim('R')],[.88,aim('R',0,1),'snap'],[1.08,launch]),
    shots:[...missiles(.065,.064,6,true),palm(.565,'L','palm',{sp:true}),palm(.80,'R','palm',{sp:true})]},
  SPC_FIN:{...special,dur:.88,wpn:claw,trailSide:'both',lunge:[[0,0],[.13,.4],[.31,2.56],[.47,2.7]],
    clip:clip([0,launch],[.13,open],[.32,cross,'snap'],[.47,cross],[.88,guard]),
    hits:[arc('both',.15,.34,63,2.66,162,{sp:true,kb:12,up:7,big:true})],sfxs:[[.14,'slash_h']]},
  SPA_IN:{...special,dur:.39,isAir:true,wpn:tubes,spNext:'SPA_FIRE',jets:[0,.39,true],
    clip:clip([0,{...guard,...airborne}],[.28,{...launch,...airborne}],[.39,{...launch,...airborne}]),ev:[[.025,'burst']]},
  SPA_FIRE:{...special,dur:1.21,isAir:true,wpn:[[0,'missile'],[.49,'palm']],jets:[0,1.18,true],
    clip:clip([0,{...launch,...airborne}],[.4,{...launch,...airborne}],[.56,{...aim('both',-.50),...airborne}],
      [.67,{...aim('both',-.47,1),...airborne},'snap'],[.82,{...aim('both',-.50),...airborne}],
      [.94,{...aim('both',-.47,1),...airborne},'snap'],[1.21,{...guard,...airborne}]),
    shots:[...missiles(.08,.068,6,true),palm(.605,'L','palmHeavy',{sp:true,down:true}),
      palm(.865,'R','palmHeavy',{sp:true,down:true})]}
};

export const PROFILE = {
  equipment:['아이언 네일 ×2','팔 메가 입자포 ×2','두부 6연장 미사일 발사기'],
  role:'세 갈래 집게로 파고드는 수륙양용 강습기. 양팔의 메가 입자포로 정면을 노리고, 머리 미사일로 적진 너머를 공격한다.',
  moves:[
    ['J ×6','양손 할퀴기와 찌르기. 마지막에 양팔로 걷어 올린다.','new'],
    ['K','좌우 팔포를 번갈아 발사. 길게 누르면 양팔로 충전 사격.','new'],
    ['J J K','상체를 숙이고 머리의 미사일 여섯 발을 차례로 쏜다.','new'],
    ['J×4 K','양손을 펼치고 한 바퀴 돌며 주변을 휩쓴다.','new'],
    ['대시 J','부스터 돌진과 동시에 오른손의 네일로 깊이 찌른다.','new'],
    ['SP','집게 연격과 양팔포. 길게 누르면 미사일과 팔포로 연속 포격.','new']
  ],
  guide:[
    ['J J J J J J','오른손 할퀴기 → 왼손 올려베기 → 찌르기 → 교차 할퀴기 → 찌르기 → 띄우기','N','new'],
    ['K','팔 메가 입자포 · 연타로 오른팔부터 교대로 최대 5발','C1','new'],
    ['K 길게','양팔 메가 입자포를 충전해 동시에 발사한다','CS','new'],
    ['J K','낮게 파고들어 오른손 네일로 적을 높이 띄운다','C2','new'],
    ['J J K','두부 미사일 6연사','C3','new'],
    ['J J J K','왼손 찌르기 후 좌우 팔포로 추격','C4','new'],
    ['J J J J K','양손 회전베기','C5','new'],
    ['J J J J J K','오른손으로 긁어 모은 뒤 양손으로 돌진 찌르기','C6','new'],
    ['B J','오른손 네일로 돌진 찌르기','DA','new'],
    ['B J J J J J J J','연속으로 찌른 뒤 두 손으로 적을 높이 띄운다','DAF','new'],
    ['B K / B J K','돌진하며 왼팔과 오른팔 순서로 입자포를 쏜다','DC','new'],
    ['U J','공중에서 왼손 네일로 내리긋는다','JA','new'],
    ['U J J','오른손 네일로 돌진하며 찌른다','JA2','new'],
    ['U K','양손을 세우고 급강하해 착지 타격','JC','new'],
    ['S 길게','SP 한 칸당 두부 미사일 6발과 양팔포를 쏜 뒤 양손으로 교차 베기','SPC','new'],
    ['U S','공중에 떠서 머리 미사일과 양팔 메가 입자포로 지상 제압','SPA','new']
  ]
};
