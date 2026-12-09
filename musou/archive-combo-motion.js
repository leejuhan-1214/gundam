// Original combat choreography for the playable archive rigs. All angles are in
// rig space. The hit windows and weapon changes are compiled with the poses.
const arc=(range,angle)=>({shape:'arc',range,arc:angle});
const line=(len,width)=>({shape:'line',len,width});
const circle=range=>({shape:'circle',range});
const forwardStep={thighR:[-.53,0,-.16],shinR:[.73,0,0],thighL:[.21,0,.13],shinL:[.31,0,0]};
const leftStep={thighL:[-.54,0,.19],shinL:[.72,0,0],thighR:[.20,0,-.15],shinR:[.33,0,0]};
const wide={thighR:[-.47,0,-.35],shinR:[.69,0,0],thighL:[-.46,0,.37],shinL:[.67,0,0],y:-.19};
const tuck={thighR:[-.94,0,-.11],shinR:[1.29,0,0],thighL:[-.36,0,.17],shinL:[.81,0,0]};
const hammerReady={...wide,y:-.21,torso:[.21,-.45,.10],uArmR:[-2.38,-.16,-.46],fArmR:[-.76,0,0],
  hand:[.84,0,0],uArmL:[-1.64,-.21,.37],fArmL:[-.88,.26,0]};
const hammerDown={...forwardStep,y:-.24,pitch:.17,torso:[.55,.24,-.05],uArmR:[-.59,.30,-.20],fArmR:[-.27,0,0],
  hand:[.85,-.09,.12],uArmL:[-.64,-.28,.32],fArmL:[-.65,.21,0]};
const open={uArmR:[-.87,-.49,-1.18],fArmR:[-.20,0,0],hand:[.89,0,0],
  uArmL:[-.77,.27,1.18],fArmL:[-.32,0,0],handL:[.89,0,0]};
const crossed={uArmR:[-1.39,.87,-.23],fArmR:[-.48,.15,0],hand:[.83,.19,0],
  uArmL:[-1.32,-.89,.24],fArmL:[-.53,-.15,0],handL:[.92,-.14,0]};
const rightGuard={uArmR:[-.36,-.43,-.54],fArmR:[-1.22,.19,0],hand:[.92,-.08,0]};
const leftGuard={uArmL:[-.58,.31,.40],fArmL:[-1.35,-.23,0],handL:[.69,.15,0]};
const shieldForward={...leftStep,...rightGuard,y:-.17,pitch:.15,torso:[.25,-.58,.08],uArmL:[-1.47,-.24,.27],fArmL:[-.30,0,0]};
const outside={...wide,...leftGuard,y:-.23,torso:[.23,-.77,.04],uArmR:[-.36,-.70,-1.14],fArmR:[-.43,0,0],hand:[.86,-.23,.16]};
const inside={...forwardStep,...leftGuard,y:-.15,torso:[.22,.89,-.08],uArmR:[-1.12,1.15,-.36],fArmR:[-.28,0,0],hand:[.91,.10,-.18]};

function move(label,wind,end,shape,options={}){
  return {label,wind,end,shape,lead:.145,impact:.27,dur:.57,step:1.05,dmg:28,...options};
}

// Each signature has its own silhouette, weight transfer, trail and recovery.
export const signatures={
  drag:move('토마호크 날 끌어올리기',
    {...outside,y:-.27,uArmR:[.63,-.36,-.91],hand:[.99,.32,.15]},
    {...inside,torso:[-.12,1.12,-.10],uArmR:[-1.84,.65,-.55],uArmL:[-.95,-.27,.34],fArmL:[-.69,0,0]},
    arc(4.65,154),{lead:.19,impact:.34,dur:.64,up:6,fx:'rise'}),
  crusher:move('양손 토마호크 파쇄',hammerReady,hammerDown,arc(4.7,125),
    {lead:.24,impact:.40,dur:.77,dmg:40,kb:8,up:4,fx:'slam'}),
  sidestep:move('측면 잔상 사벨',
    {...outside,...leftStep,roll:-.22,torso:[.08,-.65,.19],y:-.23},
    {...forwardStep,...inside,roll:.24,uArmR:[-1.37,1.33,-.47],hand:[1.05,.24,.14]},
    arc(4.12,139),{lead:.115,impact:.22,dur:.43,step:1.65,side:-1.42,dmg:23,fx:'echo'}),
  twinFlare:move('쌍사벨 교차 파열',
    {...tuck,...crossed,roll:-.22,torso:[-.04,-.30,.14]},
    {...tuck,...open,roll:.25,torso:[.08,.46,0]},arc(4.6,191),
    {weapon:'dual',dmg:18,impact:.24,second:{...tuck,...crossed,roll:-.20,torso:[.31,-.66,-.13]},
      dur:.63,step:1.46,side:1.48,fx:'rise'}),
  flyKick:move('부스터 발차기',
    {...tuck,...leftGuard,...rightGuard,torso:[-.19,.35,-.18],roll:.25,y:.02},
    {...tuck,...open,thighR:[-1.64,-.28,-.24],shinR:[.12,0,0],torso:[-.20,-.54,.11],roll:-.30,y:.02},
    line(4.05,2.10),{weapon:'kick',lead:.14,impact:.29,dur:.65,step:2.75,kb:7,up:3,side:.69,fx:'rush'}),
  axeReturn:move('빔 액스 역회전',
    {...inside,torso:[.28,1.00,-.13],roll:.17},
    {...open,...leftStep,yaw:-3.25,roll:-.13,torso:[.17,-.65,0]},
    circle(4.4),{lead:.17,impact:.40,dur:.69,dmg:34,kb:6,up:3,step:1.45,follow:{...inside,yaw:-2*Math.PI},fx:'spin'}),
  twinLance:move('교대 사벨 찌르기',
    {...wide,...crossed,torso:[.07,-.50,.13]},
    {...forwardStep,...leftGuard,torso:[.22,.32,0],uArmR:[-1.63,.06,-.09],fArmR:[-.11,0,0],hand:[.58,0,0]},
    line(4.9,1.85),{weapon:'dual',dmg:17,impact:.21,dur:.64,secondSide:'L',step:1.48,
      second:{...leftStep,...rightGuard,torso:[.25,-.39,-.05],uArmL:[-1.58,-.07,.13],fArmL:[-.12,0,0],handL:[.59,0,0]},fx:'pierce'}),
  counterShield:move('실드 받아치기',
    {...wide,...rightGuard,...leftGuard,torso:[-.12,.57,-.17],roll:-.13},
    shieldForward,arc(3.2,105),{weapon:'shield',lead:.18,impact:.29,dur:.57,kb:6.8,step:1.25,fx:'guard'}),
  heelLift:move('무릎 밀어 올리기',
    {...wide,...rightGuard,...leftGuard,torso:[.29,-.55,.12]},
    {...leftStep,...open,y:.04,torso:[-.26,.47,-.15],thighR:[-1.59,-.02,-.19],shinR:[1.46,0,0]},
    arc(3.15,114),{weapon:'kick',lead:.14,impact:.26,dur:.61,up:7,kb:4,step:1.45,fx:'rise'}),
  foil:move('긴 사벨 낮은 찌르기',
    {...wide,...leftGuard,uArmR:[-.44,-.33,-.28],fArmR:[-1.54,0,0],hand:[1.4,0,0],torso:[.22,-.56,.13]},
    {...forwardStep,...leftGuard,torso:[.38,.37,-.10],uArmR:[-1.66,.06,-.08],fArmR:[-.09,0,0],hand:[.47,0,0]},
    line(5.15,1.56),{impact:.22,dur:.52,step:2.08,kb:5,fx:'pierce'}),
  wingCut:move('기울여 올려베기',
    {...leftStep,...inside,y:-.16,roll:.49,torso:[.38,.88,.20],uArmR:[-.43,.55,-.22]},
    {...tuck,...open,roll:-.47,torso:[-.18,-.65,-.09],uArmR:[-2.28,-.38,-.58],fArmR:[-.34,0,0],hand:[.67,0,0]},
    arc(4.1,156),{lead:.15,impact:.29,dur:.59,dmg:30,up:5,side:.91,fx:'rise'}),
  elbow:move('왼팔 역팔꿈치',
    {...wide,...rightGuard,uArmL:[-.71,.28,.99],fArmL:[-1.63,0,0],torso:[.17,.74,.10],y:-.16},
    {...leftStep,...rightGuard,uArmL:[-1.05,-.87,.39],fArmL:[-1.69,0,0],torso:[.22,-.82,-.09],y:-.18},
    arc(2.8,121),{weapon:'claw',side:-.34,hitSide:'L',lead:.08,impact:.18,dur:.40,dmg:24,fx:'guard'}),
  haymaker:move('실드 뒤에서 오른손 강타',
    {...wide,...leftGuard,uArmR:[.48,-.28,-.91],fArmR:[-1.45,0,0],torso:[.09,-.96,.13]},
    {...forwardStep,...leftGuard,uArmR:[-1.43,.57,-.22],fArmR:[-.12,0,0],torso:[.26,.75,-.11],y:-.18},
    line(3.15,1.88),{weapon:'claw',lead:.17,impact:.31,dur:.57,dmg:30,step:1.48,kb:5,fx:'guard'}),
  stomp:move('실드 짚고 짓밟기',
    {...wide,...leftGuard,...rightGuard,thighR:[-1.48,-.17,-.32],shinR:[1.38,0,0],torso:[-.18,-.16,.04]},
    {...shieldForward,thighR:[-.45,0,-.28],shinR:[.74,0,0],torso:[.41,-.32,-.10],y:-.31},
    circle(3.52),{weapon:'kick',lead:.210,impact:.35,dur:.71,dmg:31,kb:6,up:4,step:.74,fx:'slam'}),
  gunStock:move('스마트건 개머리판 강타',
    {...wide,...leftGuard,torso:[-.04,.81,-.18],uArmR:[-.83,-.29,-.78],fArmR:[-1.27,0,0],hand:[1.63,0,0]},
    {...leftStep,...leftGuard,torso:[.24,-.51,.05],uArmR:[-1.17,.64,-.43],fArmR:[-1.03,0,0],hand:[1.25,-.21,.06]},
    arc(3.35,104),{weapon:'gun-bash',lead:.16,impact:.27,dur:.54,dmg:27,fx:'guard'}),
  crossBreak:move('GN 사벨 양손 분쇄',
    {...hammerReady,...crossed,y:-.30,torso:[.25,-.25,0]},
    {...wide,...open,torso:[.36,.21,0],uArmR:[-.91,.23,-1.29],uArmL:[-1.01,-.34,1.26]},
    arc(4.8,206),{weapon:'dual',lead:.24,impact:.43,dur:.75,step:.72,dmg:39,kb:7,fx:'spin'}),
};
