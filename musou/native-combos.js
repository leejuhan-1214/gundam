import {Clip} from 'dwg-original/src/core/rig.js';

const airborne={thighR:[-.87,0,-.13],shinR:[1.24,0,0],thighL:[-.32,0,.12],shinL:[.80,0,0]};
const followUps={
  gm:{
    label:'공중 내려베기 · J 추가로 실드를 세우고 사벨 올려베기',
    frames:[
      {...airborne,uArmL:[-.78,.15,.35],fArmL:[-1.31,0,0],uArmR:[-.49,.21,-.33],fArmR:[-.41,0,0],torso:[.26,-.63,.12],roll:.18},
      {...airborne,uArmL:[-1.08,-.18,.24],fArmL:[-.85,0,0],uArmR:[-2.12,.14,-.72],fArmR:[-.22,0,0],hand:[.58,0,0],torso:[-.12,.48,-.05],roll:-.25},
    ],
    hit:{range:4.3,arc:128,up:5},cue:'rise',
  },
  guncannon:{
    label:'공중 왼손 펀치 · J 추가로 오른발 뻗어차기',
    frames:[
      {...airborne,thighR:[-1.44,-.20,-.18],shinR:[1.58,0,0],torso:[-.12,.48,.13],uArmL:[-.52,0,.50],fArmL:[-1.18,0,0]},
      {...airborne,thighR:[-1.55,-.22,-.29],shinR:[.10,0,0],torso:[-.31,-.49,-.13],roll:.20,uArmL:[-.36,0,.98],uArmR:[.10,0,-.68]},
    ],
    hit:{range:4.5,arc:117,up:2.4,kb:6},cue:'rush',tr:[],
  },
  ball:{
    label:'공중 앞구르기 · J 추가로 몸통 옆회전과 양쪽 작업 팔 쓸기',
    frames:[
      {torso:[-.28,.24,.66],uArmR:[-.94,.44,-.71],fArmR:[-.48,0,0],uArmL:[-.96,-.28,.74],fArmL:[-.46,0,0]},
      {torso:[.27,-.33,3.20],uArmR:[-1.62,.11,-.43],fArmR:[-.18,0,0],uArmL:[-1.62,-.11,.43],fArmL:[-.18,0,0]},
    ],
    exit:{torso:[0,0,2*Math.PI]},hit:{shape:'circle',range:4.65,arc:360,up:4.2},cue:'spin',
    tr:[[.14,.32,'R'],[.14,.32,'L']],
  },
};
const accents={
  gm:{C2:'guard',C4:'pierce',C6:'rush'},
  guncannon:{C2:'rise',C3:'slam',DAF:'slam'},
  ball:{C2:'rise',C4:'spin'},
  zaku:{C2:'rush',C4:'spin',C6:'slam'},
  gouf:{C2:'guard',DC:'pierce',DAF:'pierce'},
  zgok:{C2:'rise',C4:'spin',N6:'rise'},
};

export function nativeComboMove(id,name,move){
  const cue=accents[id]?.[name], impact=move.hits?.[0];
  if(!cue || !impact || impact.onLand)return move;
  const time=cue==='slam'?impact.t1:(impact.t+impact.t1)*.5;
  const ev=[...(move.ev||[]),[time,'combo-cue',cue]].sort(([a],[b])=>a-b);
  return {...move,ev};
}

export function nativeAirFollowUp(id,first,stance){
  const profile=followUps[id];
  if(!profile || !first)return null;
  const [wind,contact]=profile.frames;
  const clip=new Clip([
    {t:0,p:wind},{t:.10,p:wind},{t:.245,p:contact,e:'snap'},
    {t:.32,p:contact},{t:.55,p:profile.exit||airborne},
  ],stance);
  const hit={...first.hits[0],...profile.hit,t:.16,t1:.30};
  return {...first,clip,dur:.55,chain:.41,hang:.28,hits:[hit],tr:profile.tr||first.tr,
    lunge:[[0,0],[.12,0],[.27,1.1]],swing:.17,ev:[[.25,'combo-cue',profile.cue]]};
}

export function nativeAirLabel(id){
  return followUps[id]?.label;
}
