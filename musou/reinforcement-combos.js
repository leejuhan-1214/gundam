import {attackPhase, attackNames, appendMotion} from './archive-attacks.js';
import {styles} from './reinforcement-routes.js';

// Drive the rig, impacts and guide from the same list. A phase ends after its
// last hit, so a buffered follow-up cannot cancel the shot it describes.
const guard = {uArmR:[-.48,0,-.37],fArmR:[-1.08,0,0],uArmL:[-.52,.1,.36],fArmL:[-1.22,0,0]};
const plant = {thighR:[-.61,0,-.24],shinR:[.84,0,0],thighL:[.14,0,.24],shinL:[.29,0,0]};
const tuck = {thighR:[-1.04,0,-.18],shinR:[1.31,0,0],thighL:[-.55,0,.18],shinL:[.96,0,0]};
const arc = (range,arc)=>({shape:'arc',range,arc});
const line = (len,width)=>({shape:'line',len,width});
function strike(label,wind,end,shape,properties) {
  return {label,wind,end,shape,lead:.15,impact:.27,dur:.57,step:1.2,dmg:28,...properties};
}
const strokes = {
  tackle:strike('어깨 돌진',
    {...guard,y:-.23,torso:[.25,.54,.1]}, {...plant,...guard,pitch:.25,torso:[.25,-.86,-.17],uArmL:[-.62,-.33,.62]},
    line(3.9,3.1),{weapon:'claw',step:2.7,kb:6,fx:'rush'}),
  upper:strike('오른손 올려치기',
    {...guard,y:-.26,torso:[.35,-.73,0],uArmR:[.25,0,-.42]},
    {...plant,...guard,y:.09,torso:[-.19,.49,-.14],uArmR:[-1.9,.17,-.18],fArmR:[-.44,0,0]},
    arc(3.33,113),{weapon:'claw',up:7,fx:'rise'}),
  knee:strike('왼무릎 차기',
    {...guard,...plant,y:-.19,torso:[.21,.46,0]}, {...guard,torso:[-.24,-.49,.21],thighL:[-1.83,.1,.15],shinL:[1.65,0,0]},
    arc(3.32,118),{weapon:'kick',up:5.8,lead:.105,impact:.21,dur:.47,fx:'rise'}),
  flying:strike('날아차기',
    {...guard,...tuck,roll:.14,torso:[.13,.44,0]},
    {...tuck,roll:-.34,torso:[-.46,-.67,.16],thighR:[-1.91,0,-.22],shinR:[.12,0,0],uArmL:[.36,0,1.02]},
    line(4.3,2.6),{weapon:'kick',step:3.65,kb:9,up:3.5,impact:.32,dur:.62,fx:'rush'}),
  brake:strike('뒤로 빠지며 차기',
    {...guard,...tuck,torso:[.19,-.58,.08]}, {...guard,torso:[-.46,.25,.03],thighL:[-1.91,0,.22],shinL:[.12,0,0]},
    arc(4.28,134),{weapon:'kick',step:-1.55,side:1.13,kb:5,fx:'guard'}),
  skate:strike('측면 활주 베기',
    {...plant,y:-.14,roll:.16,torso:[.13,-.72,-.11],uArmR:[-.46,-.21,-1.26],fArmR:[-.41,0,0],hand:[.91,0,0]},
    {...plant,y:-.18,roll:-.25,torso:[.23,.87,.21],uArmR:[-1.17,.84,-.46],fArmR:[-.15,0,0],hand:[.89,0,.14]},
    arc(4.95,184),{side:1.62,step:2.1,fx:'echo'}),
  flyby:strike('사선 돌파 베기',
    {...tuck,roll:-.38,torso:[.22,.54,.04],uArmR:[-1.76,.38,-.53],fArmR:[-.51,0,0],hand:[.71,0,0]},
    {...plant,roll:.35,torso:[.25,-.74,-.12],uArmR:[-.52,0,-1.44],fArmR:[-.13,0,0],hand:[.94,0,0]},
    arc(4.35,151),{step:3.04,side:-1.08,lead:.12,impact:.24,dur:.5,fx:'echo'}),
  crush:strike('수직 내려찍기',
    {...guard,y:.03,torso:[-.21,-.32,.03],uArmR:[-2.41,0,-.31],fArmR:[-.47,0,0],hand:[.79,0,0]},
    {...plant,...guard,y:-.23,torso:[.56,.47,0],uArmR:[-.72,.26,-.15],fArmR:[-.18,0,0],hand:[.68,0,0]},
    arc(4.9,119),{step:1.8,kb:7,up:4,lead:.25,impact:.42,dur:.75,dmg:42,fx:'slam'}),
  sweep:strike('메이스 다리걸기',
    {...plant,y:-.23,torso:[.34,-.86,.11],uArmR:[.1,0,-.96],fArmR:[-.74,0,0],hand:[.65,0,0]},
    {...plant,y:-.26,torso:[.45,.94,-.15],uArmR:[-.64,.68,-.21],fArmR:[-.28,0,0],hand:[.74,0,0]},
    arc(4.65,201),{lead:.18,impact:.37,dur:.66,up:4.6,pull:1.1,fx:'spin'}),
  clothesline:strike('빔 래리어트 회전 돌파',
    {...guard,torso:[.17,-.68,0],uArmR:[-.85,0,-.91]},
    {...plant,torso:[.15,.42,-.11],yaw:3.7,uArmR:[-1.51,-.15,-1.48],fArmR:[-.13,0,0]},
    {shape:'circle',range:4.72},{weapon:'claw',step:3.37,lead:.19,impact:.45,dur:.81,up:5,kb:7,
      follow:{...guard,yaw:2*Math.PI,torso:[.26,.73,0]},fx:'spin'}),
};

function volley(label, count, spacing, spec={}) {
  return {label,count,spacing,weapon:'gun',kind:'beam',aim:'rifle',...spec};
}
const volleys = {
  bolt:volley('단발 사격',1,0),
  pair:volley('좌우 2연사',2,.065,{from:'both'}),
  dashpair:volley('돌진 2연사',2,.11,{step:2.3}),
  rapid:volley('3점사',3,.053,{from:'both'}),
  triple:volley('무릎쏴 3점사',3,.12,{aim:'sniper',lead:.33}),
  rushshot:volley('전진 4연사',4,.068,{step:2.45}),
  crossfire:volley('양팔 교차 6연사',6,.072,{from:'both',aim:'gatling',fan:.055}),
  fan:volley('부채꼴 5연사',5,.049,{fan:.14}),
  spray:volley('좌우 연속 소사',8,.054,{fan:.064,lead:.2}),
  vulcan:volley('두부 발칸 점사',5,.033,{from:'both',kind:'round',aim:'head',lead:.11}),
  pierce:volley('관통 사격',1,0,{pierce:5,lead:.32,heavy:true}),
  recoil:volley('반동 후퇴 사격',1,0,{pierce:4,step:-2.2,lead:.32,heavy:true}),
  braceShot:volley('견착 강사격',1,0,{aim:'launcher',lead:.39,heavy:true,pierce:3}),
  pairedHeavy:volley('쌍열 관통 사격',2,.08,{from:'both',lead:.27,heavy:true,pierce:4}),
  shell:volley('폭발탄',1,0,{kind:'shell',aim:'launcher',lead:.22}),
  twinShot:volley('폭발탄 2연사',2,.23,{kind:'shell',aim:'launcher',lead:.24,from:'both'}),
  cluster:volley('유탄 분산 사격',4,.095,{kind:'shell',aim:'gatling',from:'both',fan:.18}),
  rail:volley('레일건 직사',1,0,{kind:'rail',aim:'back',lead:.23,pierce:3}),
  railPair:volley('양쪽 레일건 관통 사격',2,.13,{kind:'rail',aim:'back',from:'both',lead:.4,heavy:true,pierce:6}),
  pods:volley('판넬 3기 협공',3,.103,{kind:'remote',aim:'remote',lead:.34}),
  swarm:volley('판넬 6기 포위 사격',6,.094,{kind:'remote',aim:'remote',lead:.44}),
};

function phase(token,suit,stance) {
  let spec=volleys[token];
  if (spec && suit.shell && spec.kind!=='shell') spec={...spec,kind:'shell'};
  const move=attackPhase(token,suit,stance,spec);
  if(!spec)return [token,move];
  move.shots=move.shots.map((s,i)=>({
    t:s.t,kind:suit.id==='char-zaku'?'round':spec.kind,ang:s.angle,
    side:spec.from==='both'?i%2:0,port:i,pierce:spec.pierce??1,heavy:!!spec.heavy,
  }));
  return [token,move];
}

export function reinforcementCombos(unit,donor,gun) {
  const {id,kit}=unit, layout=styles[id], {stance,power=1}=donor;
  const mace=kit==='mace', char=id==='char-zaku';
  const suit={id,strokes,shell:kit==='bazooka',speed:layout.speed,melee:mace?'mace':char?'hawk':kit==='impact'||id==='flauros'?'claw':'saber'};
  const labels={stomp:'발 구르기',snap:'빠른 베기',sidestep:'측면 잔상 베기',foil:'낮은 찌르기'};
  if(char)labels.sidestep='잔상을 남기며 히트 호크 베기';
  if(mace)Object.assign(labels,{thrust:'메이스 찌르기',back:'되돌려 후리기',hook:'걸어 당기기',skate:'옆으로 파고들기'});
  const label=code=>code.split(' ').map(k=>labels[k]??strokes[k]?.label??volleys[k]?.label??attackNames[k]).join(' → ');
  const moves={},guide=[];
  function add(name,keys,code,settings={},description=label(code)) {
    const move=appendMotion(code.split(' ').map(key=>phase(key,suit,stance)));
    // Budget damage by attack duration across the different rigs. Multi-hit
    // moves divide one budget, with stronger stagger on the last contact.
    const normal=name.startsWith('N'), tap=settings.shot;
    if(tap){
      move.chain=Math.max(.37,move.chain)+(name==='C1R' ? .15 : .07);
      move.dur=Math.max(move.dur,move.chain+.13);
    }
    const seconds=normal||tap?move.chain:move.dur;
    const budget=seconds*(tap?28:normal?65:62)/power;
    const hits=move.hits??[],shots=move.shots??[];
    const portion=budget/(hits.length+Number(shots.length>0));
    hits.forEach((h,i)=>{
      h.dmg=portion;
      if(i<hits.length-1 || (shots.length && h.t<shots.at(-1).t)){
        h.kb=Math.min(h.kb,2.1);h.big=false;h.stop=1;
      }
    });
    for(const shot of shots)shot.dmg=portion/shots.length;
    move.remote=shots.some(shot=>shot.kind==='remote');
    moves[name]=Object.assign(move,settings);
    if(keys)guide.push([keys,description,name]);
  }
  layout.normal.forEach((key,i)=>{
    const name='N'+(i+1);
    const link={next:i<5?'N'+(i+2):'XJ',charge:i<5?'C'+(i+2):'XK'};
    // Retain the restored Char Zaku's original six swings and firing poses.
    if(char)moves[name]={...donor.moves[name],...link};
    else add(name,null,key,link);
  });
  guide.push(['J J J J J J',char?'가로베기 → 되베기 → 내려찍기 → 어깨치기 → 올려베기 → 강타':label(layout.normal.join(' ')),'N']);
  const shots=char?4:mace?2:kit==='bazooka'||kit==='cannon'?3:5;
  const repeat={shot:true,charge:'C1R',maxRepeat:shots,next:'XJ'};
  if(char) {
    for(const name of ['C1','C1R'])moves[name]={...donor.moves[name],...repeat};
  } else {
    add('C1',null,layout.tap,repeat);
    add('C1R',null,layout.tap,repeat);
  }
  guide.push(['K',(mace||id==='titus'||id==='flauros'?'':gun+' ')+label(layout.tap)+' · 최대 '+shots+'회','C1']);
  add('CS','K 길게',layout.hold,{armor:true,next:'XJ'});
  const [j,k]=layout.replies;
  add('XJ','K J / J J J J J J J',j,{},label(j)+' · K 연타 또는 차지 후에도 J');
  layout.branches.forEach(([code,followJ,followK],i)=>{
    const keys='J '.repeat(i+1)+'K';
    const next='X'+(i+2)+'J', charge='X'+(i+2)+'K';
    add('C'+(i+2),keys,code,{armor:i>=2,next,charge});
    add(next,keys+' J',followJ,{},'후속 타격 · '+label(followJ));
    add(charge,keys+' K',followK,{armor:true},'후속 강공격 · '+label(followK));
  });
  add('XK','J J J J J J K',k,{armor:true});
  const [rush,finish,drive]=layout.dash;
  add('DA','B J',rush,{next:'DAF',charge:'DC',slide:[.03,.22,7],jets:[.02,.24,false]});
  add('DAF','B J J',finish,{armor:true});
  add('DC','B K / B J K',drive,{jets:[.02,.3,false]});
  const [first,second,fire,extra]=layout.air;
  const air={isAir:true,hang:.31,charge:'AX'};
  add('JA','U J',first,air);
  add('JA2','U J J / U K J',second,air,label(second)+' · 체공 중에 연결');
  add('JC','U K',fire,air);
  add('AX','U J K / U K K / U J J K',extra,{isAir:true,hang:.37});
  return {moves,guide,melee:layout.melee};
}
