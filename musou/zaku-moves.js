// MS-06F: both tools use the right fist. The mounted machine gun fires along hand +Z.
// The heat hawk's shaft also runs along +Z, with its cutting edge on the -Y side.
// The glowing contact point on the casting is [-.008,-.402,.559] from the hand.
import {Clip, poseFrom} from 'dwg-original/src/core/rig.js';

const ready = {
  y:-.10, torso:[.09,-.18,.02], head:[-.04,.18,0],
  uArmR:[-.27,.11,-.28], fArmR:[-.81,0,0], hand:[.83,-.14,.06],
  uArmL:[-.30,-.13,.28], fArmL:[-.78,0,0],
  thighR:[-.23,0,-.13], shinR:[.39,0,0], thighL:[-.08,0,.14], shinL:[.30,0,0],
};
export const STANCE = poseFrom(ready);
const rightStep={thighR:[-.69,.04,-.13],shinR:[.73,0,0],thighL:[.19,0,.13],shinL:[.31,0,0]};
const leftStep={thighR:[.19,0,-.14],shinR:[.30,0,0],thighL:[-.75,-.03,.14],shinL:[.83,0,0]};
const planted={thighR:[-.40,.03,-.28],shinR:[.70,0,0],thighL:[-.36,-.04,.26],shinL:[.67,0,0]};
const tucked={thighR:[-.94,.06,-.20],shinR:[1.3,0,0],thighL:[-.39,-.04,.19],shinL:[.82,0,0]};

function cut(torso,upper,elbow,hand,other,otherElbow,y,legs){
  return {...legs,torso,uArmR:upper,fArmR:[elbow,0,0],hand,uArmL:other,
    fArmL:[otherElbow,0,0],head:[-.36*torso[0],-.62*torso[1],-.45*torso[2]],y};
}
// These poses take the blade head around the target in the XY and XZ planes.
// In the broadside passes the wrist rolls the blade to lead with the hot side.
// wind / across include the counterweight of the unarmed, spiked left shoulder.
const wind=cut([-.09,-.68,.08],[-.55,.31,-.94],-1.28,[2.50,-1.06,-1.02],[-.63,-.18,.24],-1.19,-.12,rightStep);
const sweep=cut([.12,-.06,-.05],[-1.13,.27,.05],-.88,[1.95,-.50,1.82],[-.27,-.24,.38],-.93,-.17,leftStep);
const across=cut([.14,.89,-.09],[-1.41,-.13,.42],-.09,[1.41,-.28,1.25],[.45,-.18,.49],-.51,-.19,leftStep);
const reverse=cut([.03,.17,.04],[-1.09,.31,.08],-.97,[1.78,-.33,-1.58],[-.38,-.08,.42],-.84,-.15,rightStep);
const open=cut([-.13,-.76,.07],[-1.38,.35,-.35],-.60,[1.73,-.83,-1.62],[-.38,-.16,.25],-1.16,-.08,rightStep);
const crown=cut([-.16,-.22,.03],[-2.42,.03,.35],-.12,[.42,-.31,0],[-.80,.04,.31],-1.01,-.04,rightStep);
const chop=cut([.30,.12,-.08],[-1.03,.29,.04],-1.44,[2.09,-.36,.19],[.20,-.07,.55],-.68,-.23,leftStep);
const buried=cut([.44,.24,-.08],[.05,.31,-.11],-1.70,[2.28,-.28,.47],[.42,-.16,.42],-.57,-.37,leftStep);
const coil=cut([.18,-.83,.17],[-.90,-.15,-.01],-.12,[2.22,-.76,1.17],[-.65,-.18,.27],-1.08,-.32,rightStep);
const lift=cut([-.14,.08,-.13],[-1.11,.33,.13],-.34,[1.57,-.59,-2.80],[.22,-.06,.56],-.59,-.05,leftStep);
const shoulder=cut([.34,-.94,-.14],[.20,-.16,-.31],-.91,[.68,-.18,-.28],[-.85,-.28,.39],-1.94,-.28,leftStep);
const brace=cut([.03,-.32,-.04],[-.73,.45,.68],-.97,[1.47,-.42,-.26],[-.93,-.47,-.43],-.67,-.17,planted);
const lowGun={...brace,torso:[.16,-.28,-.01],uArmR:[-.35,.45,.65],uArmL:[-.66,-.43,-.43],hand:[1.28,-.42,-.26]};
const kick={...brace,torso:[-.035,-.32,-.045],uArmR:[-.84,.43,.66],fArmR:[-1.05,0,0],
  uArmL:[-1.0,-.47,-.44],fArmL:[-.74,0,0],hand:[1.51,-.41,-.25],y:-.19};

const hawk=[[0,'hawk']],gun=[[0,'gun']];
const key=(t,p,e)=>({t,p,e});
const clip=keys=>new Clip(keys,STANCE);
const impact=(t,t1,arc,dmg,extra={})=>({t,t1,shape:'arc',range:2.72,arc,dmg,kb:2.4,up:.35,...extra});
const launch=(t,t1,arc,dmg)=>impact(t,t1,arc,dmg,{kb:4.2,up:10,big:true,hy:4.6});
const bullet=(t,dmg,ang=0,extra={})=>({t,kind:'mg',dmg,ang,...extra});
const triple=(t,dmg,ang=0,extra={})=>[0,.08,.16].map((d,i)=>bullet(t+d,dmg,ang+[0,-.018,.018][i],extra));
const firePose=(t,pose=brace,recoil=kick)=>[key(t,pose),key(t+.029,recoil,'out')];
function sequence(dur,chain,keys,properties={}){
  return {dur,chain,rate:1,wpn:hawk,clip:clip(keys),...properties};
}
function single({dur,chain,keys,t,t1,arc,dmg,distance,extra,next,charge,sfx}){
  return sequence(dur,chain,keys,{
    next,charge,lunge:[[0,0],[t, distance*.20],[t1+.045,distance]],
    hits:[impact(t,t1,arc,dmg,extra)],swing:t-.025,sfx,
  });
}

const normal={
  N1:single({dur:.48,chain:.34,next:'N2',charge:'C2',t:.145,t1:.252,arc:150,dmg:29,distance:1.45,sfx:'slash_a',
    keys:[key(0,ready),key(.10,wind,'out'),key(.21,sweep,'in'),key(.27,across,'out'),key(.48,{...across,torso:[.08,.68,-.05]})]}),
  N2:single({dur:.45,chain:.31,next:'N3',charge:'C3',t:.117,t1:.23,arc:155,dmg:30,distance:1.12,sfx:'slash_b',
    keys:[key(0,across),key(.096,{...across,hand:[1.5,-.21,-1.15]}),key(.18,reverse,'in'),key(.25,open,'out'),key(.45,open)]}),
  N3:single({dur:.59,chain:.42,next:'N4',charge:'C4',t:.22,t1:.325,arc:77,dmg:40,distance:1.45,sfx:'slash_h',extra:{kb:4,up:.4},
    keys:[key(0,open),key(.145,crown,'out'),key(.198,crown),key(.27,chop,'in'),key(.34,buried,'out'),key(.59,{...buried,y:-.24})]}),
  N4:single({dur:.52,chain:.36,next:'N5',charge:'C5',t:.16,t1:.25,arc:85,dmg:32,distance:1.97,sfx:'qb',extra:{kb:3.1,range:2.21},
    keys:[key(0,buried),key(.11,{...coil,torso:[.19,-.29,.12]}),key(.22,shoulder,'snap'),key(.32,shoulder),key(.52,coil)]}),
  N5:single({dur:.52,chain:.37,next:'N6',charge:'C6',t:.145,t1:.255,arc:115,dmg:33,distance:1.54,sfx:'slash_rise',extra:{up:4.2},
    keys:[key(0,coil),key(.11,{...coil,hand:[1.64,-.6,-2.35]}),key(.208,lift,'in'),key(.30,crown,'out'),key(.52,crown)]}),
  N6:single({dur:.74,chain:.59,t:.26,t1:.39,arc:115,dmg:54,distance:2.05,sfx:'slash_h',extra:{kb:9,up:5,big:true},
    keys:[key(0,crown),key(.19,{...crown,torso:[-.29,-.36,.04],y:.02}),key(.32,chop,'in'),key(.43,buried,'out'),key(.74,ready)]}),
};

function machineBurst(repeat){
  const start=repeat?.055:.16,shots=triple(start,10);
  return sequence(repeat?.38:.53,repeat?.28:.39,[
    key(0,repeat?brace:lowGun),...shots.flatMap(s=>firePose(s.t)),key(start+.29,brace)
  ],{wpn:gun,charge:'C1R',shot:true,maxRepeat:4,shots});
}

const fullTurn=Math.PI*2;
const sp={sp:true,armor:true};
const chargedRounds=[.22,.30,.38,.56,.64,.72,.90,.98,1.06];
const aerialRounds=[.15,.23,.31,.49,.57,.65,.83,.91,.99];
export const MOVES={
  ...normal,C1:machineBurst(false),C1R:machineBurst(true),
  CS:sequence(1.26,1.10,[
    key(0,lowGun),key(.15,{...brace,y:-.28}),
    ...chargedRounds.flatMap(t=>firePose(t)),key(1.25,lowGun)
  ],{wpn:gun,armor:true,shots:chargedRounds.map((t,i)=>bullet(t,i===8?19:10,[-.035,0,.035][i%3],i===8?{heavy:true}:{}))}),

  C2:sequence(1.03,.84,[
    key(0,{...coil,torso:[.20,-.31,.13]}),key(.11,shoulder,'in'),key(.39,shoulder),
    key(.48,{...across,y:-.29}),key(.59,reverse,'in'),key(.67,open,'out'),key(1.03,ready)
  ],{armor:true,lunge:[[0,0],[.09,.42],[.39,5.3],[.64,6.1]],jets:[.065,.38,false],
    hits:[impact(.09,.35,83,26,{range:2.16,kb:5.5,up:1}),launch(.525,.68,150,37)],sfxs:[[.07,'qb'],[.52,'slash_rise']]}),
  C3:sequence(1.12,.94,[
    key(0,lowGun),...[.21,.29,.37,.52,.60,.68,.83].flatMap(t=>firePose(t)),key(1.12,lowGun)
  ],{wpn:gun,shots:[...triple(.21,10,-.17),...triple(.52,10,.17),bullet(.83,18,0,{heavy:true})]}),
  C4:sequence(1.16,.98,[
    key(0,buried),key(.16,{...wind,y:-.31}),key(.28,sweep,'in'),key(.40,{...across,yaw:.64}),
    key(.60,{...wind,yaw:3.4},'linear'),key(.86,{...sweep,yaw:5.95},'linear'),key(1.02,{...across,yaw:fullTurn}),key(1.16,{...ready,yaw:fullTurn})
  ],{armor:true,lunge:[[0,0],[.31,.98],[.91,2.12]],hits:[impact(.21,.36,160,26,{pull:.6}),impact(.42,.89,360,43,{kb:7,up:4,big:true})],
    sfxs:[[.18,'slash_a'],[.38,'slash_spin']]}),
  C5:sequence(1.43,1.27,[
    key(0,coil),key(.12,lift,'in'),key(.24,{...crown,...tucked},'out'),
    key(.48,{...lowGun,...tucked}),...[.58,.66,.74,.90,.98,1.06].flatMap(t=>firePose(t,{...brace,...tucked},{...kick,...tucked})),
    key(1.27,{...brace,...planted,y:-.35}),key(1.43,lowGun)
  ],{wpn:[[0,'hawk'],[.43,'gun']],armor:true,hits:[launch(.07,.23,115,30)],air:[[0,0],[.10,0],[.42,3.10],[1.03,2.65],[1.27,0]],
    lunge:[[0,0],[.18,1.36]],jets:[.08,.54,true],shots:[...triple(.58,11,0,{down:true}),...triple(.90,11,0,{down:true})],
    ev:[[1.27,'land']],sfxs:[[.045,'slash_rise']]}),
  C6:sequence(1.32,1.14,[
    key(0,coil),key(.24,{...crown,...tucked}),key(.48,{...crown,...tucked,torso:[-.28,-.30,.02]}),
    key(.67,chop,'in'),key(.76,buried,'snap'),key(.97,buried),key(1.32,ready)
  ],{armor:true,air:[[0,0],[.32,1.92],[.50,2.06],[.74,0]],lunge:[[0,0],[.32,2.38],[.75,4.34]],jets:[.04,.36,true],
    hits:[impact(.67,.78,115,65,{range:3.3,kb:9,up:8,big:true,hy:4})],ev:[[.74,'land']],sfxs:[[.60,'slash_h'],[.74,'slam']]}),

  DA:sequence(.43,.27,[
    key(0,{...coil,...rightStep}),key(.10,wind),key(.19,sweep,'in'),key(.245,across,'out'),key(.43,{...across,torso:[.14,.38,0]})
  ],{rush:true,next:'DA',lunge:[[0,0],[.23,3.1],[.40,3.5]],jets:[0,.32,false],
    hits:[impact(.13,.253,123,23,{kb:3.3,pull:.4})],swing:.105,sfx:'slash_dash'}),
  DAF:sequence(.71,.57,[
    key(0,coil),key(.12,{...coil,...rightStep,y:-.39}),key(.21,lift,'in'),key(.31,crown,'out'),key(.71,ready)
  ],{lunge:[[0,0],[.27,3.6]],jets:[0,.26,false],hits:[launch(.14,.30,132,44)],swing:.12,sfx:'slash_rise'}),
  DC:sequence(.89,.73,[
    key(0,{...lowGun,...rightStep}),...[.13,.21,.29,.44,.52,.60].flatMap(t=>firePose(t)),key(.89,lowGun)
  ],{wpn:gun,lunge:[[0,0],[.35,3.7],[.65,4.45]],jets:[0,.35,false],shots:[...triple(.13,11),...triple(.44,12)]}),
  JA:sequence(.52,.34,[
    key(0,{...wind,...tucked}),key(.17,{...sweep,...tucked},'in'),key(.27,{...across,...tucked},'out'),key(.52,{...ready,...tucked})
  ],{isAir:true,hang:.24,hits:[impact(.11,.27,145,31,{hy:4.1,up:3})],swing:.09,sfx:'slash_a'}),
  JA2:sequence(.57,.42,[
    key(0,{...across,...tucked}),key(.13,{...reverse,...tucked,roll:.24}),
    key(.27,{...lift,...tucked,roll:-.22,pitch:-.22},'snap'),key(.38,{...crown,...tucked,roll:-.11}),
    key(.57,{...ready,...tucked,roll:0,pitch:0})
  ],{isAir:true,hang:.24,lunge:[[0,0],[.26,1.30]],hits:[launch(.17,.30,125,30)],
    ev:[[.26,'combo-cue','rise']]}),
  JC:sequence(.90,.76,[
    key(0,{...crown,...tucked}),key(.20,{...crown,...tucked,torso:[.01,-.10,.04]}),key(.31,{...chop,...tucked}),
    key(.43,buried,'snap'),key(.62,buried),key(.90,ready)
  ],{isAir:true,plunge:{hang:.30,land:.43},hits:[{onLand:true,shape:'circle',range:3.6,hy:4.2,dmg:47,kb:6,up:5,big:true}],sfxs:[[.22,'slash_h'],[.43,'slam']]}),

  SP_IN:sequence(.46,.46,[key(0,ready),key(.26,{...wind,...planted,y:-.31}),key(.46,wind)],
    {...sp,spNext:'SP_CLEAVE',spHold:'SPC_LOAD',ev:[[.13,'burst']]}),
  SP_CLEAVE:sequence(1.37,1.37,[
    key(0,wind),key(.19,sweep,'in'),key(.31,across,'out'),key(.47,{...across,hand:[1.51,-.27,-1.21]}),
    key(.61,reverse,'in'),key(.74,open,'out'),key(.94,crown),key(1.10,chop,'in'),key(1.18,buried,'out'),key(1.37,buried)
  ],{...sp,lunge:[[0,0],[.26,2.25],[.45,2.25],[.70,4.35],[.91,4.35],[1.15,6.26]],
    hits:[impact(.12,.32,184,36,{sp:true,pull:1,kb:1.8,range:3.56}),impact(.54,.74,184,38,{sp:true,pull:1,kb:2,range:3.56}),
      impact(1.03,1.20,135,64,{sp:true,big:true,kb:11,up:6,range:3.9})],
    jets:[0,.27,false],sfxs:[[.09,'slash_a'],[.51,'slash_b'],[.99,'slash_h']]}),
  SPC_LOAD:sequence(.81,.81,[key(0,wind),key(.29,{...lowGun,...planted,y:-.32}),key(.64,brace),key(.81,brace)],
    {...sp,wpn:gun,chargeAura:true,spcHold:.56,spcStep:.56,spNext:'SPC_WALK',ev:[[.08,'charge']]}),
  SPC_WALK:sequence(.84,.84,[
    key(0,brace),...[.08,.16,.24,.47,.55,.63].flatMap((t,i)=>firePose(t,{...brace,...(i<3?leftStep:rightStep)},{...kick,...(i<3?leftStep:rightStep)})),
    key(.84,brace)
  ],{...sp,wpn:gun,stockDur:[1.68,2.52,3.36],steer:2.1,spNext:'SPC_END',
    shots:[...triple(.08,15,-.16,{sp:true}),...triple(.47,15,.16,{sp:true})]}),
  SPC_END:sequence(.89,.89,[
    key(0,brace),key(.19,{...lowGun,...rightStep}),key(.33,wind),key(.47,sweep,'in'),key(.55,across,'out'),key(.89,ready)
  ],{...sp,wpn:[[0,'gun'],[.22,'hawk']],lunge:[[.2,0],[.53,4.75]],jets:[.22,.51,false],
    hits:[impact(.405,.58,175,58,{range:3.8,kb:10,up:7,big:true,sp:true})],swing:.39,sfx:'slash_dash'}),
  SPA_IN:sequence(.42,.42,[key(0,{...ready,...tucked}),key(.24,{...lowGun,...tucked}),key(.42,{...brace,...tucked})],
    {...sp,isAir:true,wpn:gun,spNext:'SPA_STRAFE',jets:[0,.42,true],ev:[[.12,'burst']]}),
  SPA_STRAFE:sequence(1.32,1.32,[
    key(0,{...brace,...tucked}),...aerialRounds.flatMap(t=>firePose(t,{...brace,...tucked},{...kick,...tucked})),key(1.32,{...lowGun,...tucked})
  ],{...sp,isAir:true,wpn:gun,jets:[0,1.28,true],steer:2.1,shots:aerialRounds.map((t,i)=>bullet(t,i===8?32:16,
    [-.13,-.09,-.045,0,.04,.09,.13,.06,0][i],{sp:true,down:true,heavy:i===8}))})
};

export const PROFILE={
  equipment:['120mm 자쿠 머신건','히트 호크','오른어깨 실드','왼어깨 스파이크 아머'],
  role:'머신건 점사로 적을 묶고 파고든다. 히트 호크는 짧지만 첫 세 번의 공격으로 좌우와 정면을 차례로 벤다.',
  moves:[
    ['J ×6','히트 호크 가로베기·되베기·내려찍기, 어깨치기와 마무리','new'],
    ['K','머신건 3점사 · 연타하면 최대 네 번, 길게 누르면 9발 집중사격','new'],
    ['J K','스파이크 아머로 돌진한 뒤 히트 호크로 걷어 올리기','new'],
    ['J J J K','발을 바꾸며 원을 그리는 히트 호크 회전베기','new'],
    ['B K','부스터로 거리를 좁히며 머신건 연속 점사','new'],
    ['SP','히트 호크 3연격 · 길게 누르면 드럼 탄창을 써서 제압사격','new'],
  ],
  guide:[
    ['J J J J J J','가로베기 → 되베기 → 내려찍기 → 어깨치기 → 올려베기 → 강타','N','new'],
    ['K','자쿠 머신건 3점사 · 연타로 최대 4회','C1','new'],
    ['K 길게','정면에 머신건 9발 집중 사격','CS','new'],
    ['J K','가시 어깨로 돌진한 뒤 되베기로 띄우기','C2','new'],
    ['J J K','좌우로 점사한 뒤 정면에 마무리탄','C3','new'],
    ['J J J K','가로베기 후 한 바퀴 회전베기','C4','new'],
    ['J J J J K','올려베기로 띄운 뒤 공중에서 두 번 점사','C5','new'],
    ['J J J J J K','부스터로 뛰어올라 히트 호크로 지면 강타','C6','new'],
    ['B J','히트 호크로 가로베며 돌진한다','DA','new'],
    ['B J J J J J J J','연속으로 베며 전진한 뒤 올려베기로 적을 띄운다','DAF','new'],
    ['B K','미끄러지며 머신건 두 차례 점사','DC','new'],
    ['U J','공중 히트 호크 가로베기','JA','new'],
    ['U J J','히트 호크로 올려베며 전진한다','JA2','new'],
    ['U K','히트 호크를 세워 급강하, 착지와 함께 강타','JC','new'],
    ['S 길게','머신건으로 좌우를 제압한 뒤 돌진 가로베기 · SP를 더 쓰면 점사 횟수 증가','SPC','new'],
    ['U S','공중에서 아래를 훑는 머신건 9발','SPA','new'],
  ],
};
