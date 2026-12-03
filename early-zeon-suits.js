// Original articulated exteriors following the TV model sheets for MS-05B, MSM-03 and MSM-04.
// https://gundam-official.com/series/mobile-suit-gundam
import {geometryTools} from './campaign-suits.js';
import {enemyMotion} from './enemy-motion.js';

const designs={
  'zaku-i':{name:'MS-05B Zaku I',height:17.5,hip:8.35,leg:1.10,shoulder:2.45,shoulderY:3.58,upper:2.22,lower:1.98},
  gogg:{name:'MSM-03 Gogg',height:18.3,hip:7.45,leg:1.72,shoulder:3.22,shoulderY:3.00,upper:2.46,lower:2.68},
  acguy:{name:'MSM-04 Acguy',height:19.2,hip:7.80,leg:1.74,shoulder:2.91,shoulderY:3.27,upper:2.16,lower:2.50}
};
const metal=0x667079,dark=0x353b40,black=0x22282e,rubber=0x41464a,pink=0xf286aa,hot=0xffb9d4;
const zBlue=0x435b91,zNavy=0x364b76,zOlive=0x788754,zLight=0x8a9967;
const gBrown=0x735449,gShadow=0x533f3c,gOchre=0xb6a066,gTrim=0xcbb67c;
const aMaroon=0x694449,aDark=0x53373f,aTan=0x9d8c7d,aTrim=0xb2a08b;
const front=[Math.PI/2,0,0],side=[0,0,Math.PI/2];
const eye=(v,at,r)=>{
  v.disk(black,[at[0],at[1],at[2]-.055],r*1.25,.095,front);
  v.disk(pink,at,r,.062,front,true);v.disk(hot,[at[0]-.036,at[1]+.032,at[2]+.037],r*.46,.024,front,true);
};
const sight=(p,x,y,z,r)=>{
  p.disk(dark,[x,y,z],r,.15,front);p.disk(black,[x,y,z+.087],r*.77,.055,front);
};
function zakuCore(parts){
  const {hip,chest,head,scanner}=parts;
  hip.hull(rubber,[0,.65,0],[[-.23,1.24,.77],[.36,1.31,.79]],2.73);
  hip.hull(zOlive,[0,0,0],[[-.70,1.67,1.00],[-.44,1.82,1.07],[.49,1.61,.96],[.66,1.39,.89]],2.55);
  for(const s of [-1,1]){
    hip.hull(zOlive,[s*.89,-.77,.66],[[-1.07,.76,.48,.21,s*.15],[-.88,.82,.50,.18,s*.10],[.48,.64,.35],[.68,.47,.31]],3.15);
    hip.hull(zOlive,[s*1.45,-.65,-.15],[[-1.00,.53,.83,0,s*.23],[-.82,.64,.86],[.55,.41,.63]],2.45);
  }
  hip.hull(zLight,[0,-.71,1.01],[[-1.0,.37,.24,.18],[-.89,.48,.29,.16],[.79,.38,.23]],3.15);
  chest.hull(zOlive,[0,.31,0],[[-.60,1.19,.88],[.03,1.52,1.13],[1.05,1.84,1.20],[1.40,1.68,1.04]],2.24);
  chest.hull(zOlive,[0,2.30,0],[[-.98,1.55,1.05],[-.20,2.04,1.24],[.61,2.18,1.19],[.93,1.76,.96]],2.55);
  for(const [yy,ww] of [[.83,1.48],[1.53,1.68],[2.23,1.91]]){
    chest.hull(zNavy,[0,yy,1.02],[[-.27,ww*.58,.34],[-.11,ww*.62,.43],[.24,ww*.60,.39],[.30,ww*.52,.29]],3.05,[.07,0,0]);
  }
  chest.hull(zBlue,[0,2.94,.86],[[-.34,1.70,.52],[-.12,1.89,.61],[.28,1.51,.44]],2.70);
  chest.disk(dark,[0,3.1,0],.78,.38);chest.box(dark,[0,1.93,-1.25],[2.48,2.41,.90]);
  for(const s of [-1,1]){
    chest.hull(zNavy,[s*.60,1.83,-1.58],[[-1.19,.46,.41],[-.78,.50,.49],[.96,.48,.45],[1.11,.31,.31]],2.6);
    chest.disk(metal,[s*.60,.65,-1.58],.39,.28);chest.disk(black,[s*.60,.49,-1.58],.29,.06);
  }
  head.hull(zOlive,[0,0,0],[[-.72,.61,.67,.16],[-.44,1.00,.88],[.09,1.14,1.04],[.65,1.07,1.01],[1.03,.82,.79],[1.24,.39,.43],[1.29,.07,.13]],2.15);
  head.hull(black,[0,.15,.08],[[-.14,1.13,1.046],[.02,1.17,1.075],[.44,1.11,1.041]],2.19);
  head.hull(zOlive,[0,-.15,.72],[[-.57,.50,.45,.18],[-.42,.71,.47,.16],[-.11,.76,.36],[.13,.53,.31]],2.5);
  for(const s of [-1,1]){
    head.hull(zOlive,[s*.84,-.12,.13],[[-.56,.21,.57],[-.35,.29,.67],[.09,.24,.75]],2.81);
    head.disk(dark,[s*1.07,.06,0],.31,.10,side);head.disk(zLight,[s*1.14,.06,0],.21,.055,side);
  }
  head.box(dark,[0,-.51,1.45],[.82,.29,.085]);for(const xx of [-.23,0,.23])head.box(metal,[xx,-.50,1.505],[.08,.20,.06]);
  eye(scanner,[0,0,1.192],.192);
}
function marineCore(parts,acguy){
  const {hip,chest,head,scanner}=parts;
  if(acguy){
    hip.hull(aDark,[0,.10,0],[[-1.02,1.73,1.06],[-.46,2.11,1.41],[.79,1.90,1.29]],2.34);
    chest.hull(aMaroon,[0,1.28,0],[[-1.86,1.49,1.02],[-1.26,1.89,1.34],[.15,2.16,1.51],[1.34,2.75,1.67],[2.02,2.46,1.48],[2.28,2.04,1.31]],2.38);
    for(const [yy,ww,dd] of [[-.55,1.17,1.24],[.08,1.33,1.41],[.77,1.46,1.56],[1.48,1.60,1.64],[2.27,1.78,1.69]]){
      chest.hull(aTan,[0,yy,dd-.18],[[-.30,ww*.68,.29],[-.22,ww*.77,.37],[.23,ww*.90,.40],[.31,ww*.86,.34]],2.58);
    }
    chest.hull(aTan,[0,2.95,0],[[-.56,2.18,1.56],[-.29,2.64,1.70],[.24,2.89,1.75],[.63,2.52,1.53]],2.25);
    head.hull(aDark,[0,.04,0],[[-.73,1.47,1.47],[-.47,2.10,1.95],[-.04,2.43,2.18],[.33,2.47,2.22],[.75,2.34,2.14]],2.20);
    head.hull(0x28262c,[0,.24,0],[[-.16,2.48,2.21],[.29,2.54,2.27],[.55,2.43,2.20]],2.15);
    head.hull(aMaroon,[0,.34,0],[[.43,2.55,2.30],[.64,2.59,2.34],[1.22,2.37,2.11],[1.79,1.92,1.72],[2.23,1.29,1.18],[2.48,.62,.55],[2.54,.11,.11]],2.10);
    const seamPath=[[0,.80,2.34],[0,.99,2.39],[0,1.55,2.18],[0,2.13,1.79],[0,2.58,1.24],[0,2.83,.58],[0,2.90,.11],[0,2.85,-.48]];
    head.curve(black,seamPath,.108);head.curve(aDark,seamPath.map(([x,y,z])=>[x+.095,y-.016,z]),.033);
    for(const s of [-1,1]){
      head.plate(aMaroon,[s*.79,-.03,1.94],[[s*-1.03,.05],[s*1.09,.49],[s*1.16,.36],[s*.43,-.03],[s*-.34,-.30]],.085,.035,[.09,s*.31,0]);
      head.hull(aMaroon,[s*1.35,-.08,.5],[[-.59,.45,.78],[-.29,.73,1.13],[.08,.76,1.49],[.21,.58,1.31]],2.20);
      for(const [xx,yy,zz] of [[1.12,2.12,1.35],[1.57,1.35,1.87],[1.94,1.67,.95]])sight(head,s*xx,yy,zz,.115);
    }
    head.plate(aMaroon,[0,-.36,1.976],[[-.63,-.34],[-.53,.08],[0,.40],[.53,.08],[.63,-.34],[0,-.15]],.105,.046);
    head.hull(aDark,[0,-.46,1.59],[[-.37,.46,.31],[-.21,.71,.43],[.22,.71,.34]],3.80);
    eye(scanner,[0,0,2.304],.239);
  }else{
    hip.hull(gOchre,[0,.02,0],[[-1.17,1.64,1.24],[-.60,2.26,1.53],[.37,2.32,1.57],[.89,1.92,1.30]],2.02);
    hip.plate(gBrown,[0,-.06,1.40],[[-.88,.42],[.89,.42],[.67,-.78],[.05,-2.36],[-.50,-1.84]],.17,.09);
    for(const s of [-1,1])hip.plate(gBrown,[s*1.38,-.10,1.07],[[-.57,.38],[.56,.38],[.47,-.69],[.15,-1.57],[-.44,-1.13]],.15,.07,[.09,s*.23,0]);
    chest.hull(gOchre,[0,.67,0],[[-.66,2.21,1.52],[-.42,2.55,1.66],[.49,2.64,1.73],[.78,2.34,1.57]],2.20);
    chest.hull(gBrown,[0,2.06,0],[[-1.06,2.54,1.69],[-.70,2.75,1.88],[.13,3.11,2.06],[.96,2.70,1.85],[1.40,2.05,1.50],[1.50,1.38,1.13]],2.26);
    chest.plate(gShadow,[0,2.42,1.83],[[-1.46,.28],[0,.04],[1.47,.32],[1.16,-.12],[0,-.76],[-1.19,-.17]],.10,.05);
    for(const s of [-1,1]){
      const x=s*.66;
      chest.disk(gTrim,[x,.72,1.68],.52,.22,front);chest.disk(dark,[x,.72,1.81],.43,.10,front);
      chest.disk(0x9f534a,[x,.72,1.875],.337,.065,front);chest.disk(ochreLight,[x,.72,1.924],.137,.035,front);
      for(let j=0;j<6;j++){const a=j*Math.PI/3;chest.bar(0xca705c,[x+Math.sin(a)*.13,.72+Math.cos(a)*.13,1.93],[x+Math.sin(a+.18)*.30,.72+Math.cos(a+.18)*.30,1.93],.055);}
      sight(chest,s*1.68,.70,1.53,.31);chest.disk(0xd2bd7b,[s*1.68,.70,1.613],.217,.039,front);
    }
    head.hull(gBrown,[0,0,0],[[-.72,1.22,1.17],[-.38,1.67,1.46],[.10,1.64,1.49],[.65,1.54,1.34],[1.07,1.17,1.03],[1.36,.64,.58],[1.47,.12,.14]],2.18);
    head.hull(0x26272b,[0,.14,.07],[[-.18,1.68,1.45],[.01,1.73,1.51],[.36,1.62,1.45]],2.23);
    head.plate(gShadow,[0,-.13,1.38],[[-1.06,.13],[0,-.03],[1.03,.15],[.66,-.19],[0,-.53],[-.63,-.21]],.10,.04);
    head.curve(black,[[0,.51,1.47],[0,.92,1.22],[0,1.21,.88],[0,1.42,.39]],.058);
    eye(scanner,[0,0,1.60],.207);
  }
}
const ochreLight=0xe5b77a;
function bootsAndLegs(parts,s,kind){
  const {thigh,shin,foot}=parts,ac=kind==='acguy',g=kind==='gogg',z=kind==='zaku-i';
  thigh.bar(dark,[0,-2.06,0],[0,z?-3.43:-3.08,.06],z?.46:.61);
  const main=z?zBlue:g?gOchre:aMaroon,low=z?zOlive:g?gOchre:aDark,boot=z?zNavy:g?dark:aTan;
  thigh.ell(rubber,[0,-.18,0],[.69,.65,.64]);thigh.hull(main,[0,-1.12,0],z?[[-1.58,.67,.71],[-1.29,.87,.89],[.42,.94,.94],[.90,.66,.71]]:[[-1.30,.88,.91],[-.73,1.10,1.13],[.50,1.23,1.14],[.84,.79,.85]],z?2.15:2.26);
  shin.ell(dark,[0,-.04,0],[z?.70:.89,.73,.81]);
  shin.hull(low,[0,-1.45,0],z?[[-1.55,1.00,.91],[-1.30,1.16,1.12],[-.02,.78,.89],[1.09,.73,.82],[1.30,.56,.64]]:[[-1.37,1.24,1.27],[-1.13,1.31,1.30],[.08,1.07,1.15],[.91,.88,.91],[1.18,.66,.69]],z?3.03:2.55);
  if(z){
    shin.plate(zOlive,[0,-.18,.80],[[-.66,.82],[-.29,1.26],[.44,.95],[.77,.28],[.44,-.65],[-.21,-.83],[-.68,-.26]],.21,.08);
    shin.hull(zNavy,[0,-2.47,-.17],[[-.69,1.13,.92],[-.54,1.23,1.03],[.36,.85,.87]],2.75);
  }else{
    const k=g?0x667883:aTan;shin.plate(k,[0,.09,.76],[[-.79,.31],[-.46,.84],[.49,.81],[.82,.32],[.58,-.70],[-.55,-.70]],.21,.11);
    shin.disk(metal,[s*.88,-.02,0],.43,.18,side);shin.disk(low,[s*.98,-.02,0],.31,.08,side);
  }
  foot.hull(boot,[0,.22,.40],[[-.49,1.18,1.88,.23],[-.34,1.26,1.91,.23],[.27,1.19,1.62,.19],[.69,.97,1.09,-.16]],z?3.40:2.75);
  foot.hull(z?zBlue:g?0x485159:aTrim,[0,.77,.27],[[-.53,1.08,1.56,.23],[-.26,1.12,1.51,.28],[.38,.82,.92,-.03],[.66,.58,.65,-.14]],2.72);
  if(ac)for(const dx of [-.67,0,.67]){foot.bar(dark,[dx,.32,2.27],[dx,.04,2.45],.095);}
}
function zakuArms(parts,s){
  const {arm,fore,hand}=parts;arm.ell(dark,[0,0,0],[.72,.77,.73]);
  if(s>0){arm.hull(zOlive,[s*.08,.02,0],[[-.60,.84,.88],[-.37,1.16,1.14],[.27,1.23,1.21],[.84,1.01,1.02],[1.15,.65,.63],[1.26,.15,.16]],2.06);}
  else{arm.hull(zBlue,[0,-.08,0],[[-.72,.73,.83],[-.43,.95,.95],[.63,.86,.86],[.84,.63,.67]],3.27);}
  arm.hull(zBlue,[0,-1.14,0],[[-.88,.54,.59],[-.58,.70,.70],[.51,.72,.73],[.68,.52,.54]],2.6);
  fore.ell(dark,[0,.03,0],[.65,.63,.66]);fore.hull(zNavy,[0,-.89,.04],[[-1.02,.70,.69],[-.74,.85,.85],[.46,.80,.76],[.71,.61,.58]],3.0);
  hand.hull(zNavy,[0,-.32,.04],[[-.54,.45,.39],[-.34,.60,.45],[.31,.57,.42],[.50,.41,.34]],3);
  for(let i=0;i<4;i++)hand.hull(dark,[(i-1.5)*.22,-.68,.15],[[-.32,.103,.15,.14],[.18,.117,.24],[.31,.10,.21]],3);
  hand.ell(zBlue,[-s*.45,-.51,.32],[.24,.36,.24]);
}
function seaArms(parts,s,ac){
  const {arm,fore,hand}=parts;
  if(ac){
    arm.ell(aDark,[0,.03,0],[1.20,1.09,1.12]);arm.hull(aTan,[0,-.23,-.03],[[-.88,.82,.80],[-.21,1.17,1.16],[.72,1.24,1.18],[.99,.90,.88]],2.16);
    arm.hull(aMaroon,[0,-1.48,0],[[-.78,.89,.91],[-.54,1.00,.98],[.57,1.02,1.05],[.75,.88,.89]],2.18);
    fore.hull(aDark,[0,-.27,0],[[-.64,.91,.94],[-.33,1.08,1.04],[.43,.88,.91]],2.12);
    for(let j=0;j<6;j++)fore.hull(j%2?aDark:aMaroon,[0,-.71-.275*j,0],[[-.17,.84-.018*j,.86-.018*j],[-.10,.94-.018*j,.94-.018*j],[.12,.94-.018*j,.94-.018*j],[.17,.81-.018*j,.82-.018*j]],2.02);
    hand.hull(0x9891a8,[0,-.08,0],[[-.54,.89,.90],[-.37,1.15,1.15],[.14,1.16,1.17],[.65,.87,.88],[.75,.61,.63]],2.04);
    hand.disk(0x817b92,[0,-.65,0],1.0,.30);hand.disk(0xa49bb1,[0,-.829,0],.89,.08);
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3,xx=Math.sin(a),zz=Math.cos(a);
      hand.disk(black,[xx*.65,-.889,zz*.65],.152,.052);hand.disk(metal,[xx*.65,-.927,zz*.65],.102,.039);
      if(s<0)hand.blade(0xafa8bb,[[xx*.73,-.79,zz*.73,.13,.105],[xx*.81,-1.12,zz*.81,.11,.094],[xx*.66,-1.57,zz*.73,.02,.021]]);
    }
    hand.disk(black,[0,-.864,0],.23,.10);hand.disk(0x617d8f,[0,-.927,0],.14,.044);
  }else{
    arm.ell(gShadow,[0,0,0],[1.18,1.11,1.19]);
    arm.hull(gBrown,[s*.16,.19,0],[[-.74,1.12,1.15],[-.45,1.43,1.47],[.23,1.68,1.54],[.68,1.61,1.41],[1.04,1.20,1.07],[1.38,.56,.61],[1.48,.14,.19]],2.13,[0,0,-s*.29]);
    arm.plate(gShadow,[s*.34,.32,1.40],[[s*-1.18,-.40],[s*1.03,.23],[s*1.35,.89],[s*.97,.84],[s*.39,.42]],.080,.034,[.05,s*.18,-s*.15]);
    for(let j=0;j<4;j++)arm.hull(gOchre,[0,-.69-.42*j,0],[[-.31,.77,.80],[-.19,.88,.89],[.24,.88,.91],[.34,.76,.77]],2.14);
    fore.ell(gShadow,[0,.01,0],[.82,.75,.76]);for(let j=0;j<4;j++)fore.hull(gOchre,[0,-.44-.53*j,0],[[-.29,.77+.035*j,.75+.05*j],[-.15,.87+.036*j,.85+.048*j],[.29,.84+.035*j,.84+.04*j]],2.15);
    hand.hull(gOchre,[0,-.21,.03],[[-.91,.92,.90],[-.54,1.09,1.04],[.21,1.04,.99],[.66,.78,.72]],2.2);
    // Long swept, articulated-looking amphibious claws form the Gogg's entire hand silhouette.
    for(const x of [-.81,-.32,.26,.77]){
      const scale=1-Math.abs(x)*.13,zz=.47-.28*Math.abs(x);
      hand.blade(gTrim,[[x,-.57,zz,.30,.29],[x*1.30,-1.34,zz+.12,.29,.28],[x*1.38,-2.17*scale,zz+.44,.218,.19],[x*1.18,-2.68*scale,zz+.75,.06,.057],[x*1.02,-2.86*scale,zz+.88,.009,.01]]);
    }
    hand.blade(gOchre,[[-s*.64,-.42,-.41,.29,.28],[-s*1.14,-.95,-.26,.28,.25],[-s*1.34,-1.49,.10,.19,.16],[-s*1.13,-1.96,.61,.018,.018]]);
  }
}
function build(T,lib,kind){
  const d=designs[kind],root=new T.Group(),rig={},parts=new Map();root.name=d.name;
  function joint(name,parent,position){
    const g=new T.Group();g.name=name;g.position.fromArray(position);(rig[parent]||root).add(g);rig[name]=g;
    const pieces=lib.components();parts.set(g,pieces);return pieces;
  }
  const z=kind==='zaku-i',ac=kind==='acguy';
  const hip=joint('Hip',null,[0,d.hip,0]),chest=joint('Chest','Hip',[0,1.40,0]);
  const head=joint('Head','Chest',[0,z?3.87:ac?4.02:4.01,ac?.10:0]),scanner=joint('MonoEyeScanner','Head',[0,z?.39:ac?.85:.43,0]);
  if(z)zakuCore({hip,chest,head,scanner});else marineCore({hip,chest,head,scanner},ac);
  for(const s of [-1,1]){
    const k=s>0?'L':'R';
    const thigh=joint(k+'Thigh','Hip',[s*d.leg,-.13,0]),shin=joint(k+'Shin',k+'Thigh',[s*.09,z?-3.53:-3.17,.07]),foot=joint(k+'Foot',k+'Shin',[s*.05,z?-3.68:-3.28,-.06]);
    bootsAndLegs({thigh,shin,foot},s,kind);
    const arm=joint(k+'Arm','Chest',[s*d.shoulder,d.shoulderY,0]),fore=joint(k+'Forearm',k+'Arm',[s*.16,-d.upper,.05]);
    if(ac){
      const telescope=joint(k+'Extension',k+'Forearm',[0,-d.lower,.04]);
      for(let j=0;j<4;j++)telescope.disk(j%2?metal:rubber,[0,.37+j*.33,0],.58-j*.038,.54);
    }
    const hand=joint(k+'Hand',ac?k+'Extension':k+'Forearm',[0,ac?0:-d.lower,.08]);
    if(z)zakuArms({arm,fore,hand},s);else seaArms({arm,fore,hand},s,ac);
  }
  if(z){
    // Gadem launches unarmed from the Papua and rams with his rounded shoulder shield.
    joint('Muzzle','RHand',[0,-.66,.26]);joint('MeleeSocket','LArm',[.76,.31,1.02]);
  }else if(ac){joint('Muzzle','RHand',[0,-.99,0]);rig.Muzzle.rotation.x=Math.PI/2;joint('MeleeSocket','RHand',[0,-1.57,.57]);}
  else{joint('Muzzle','Chest',[-.66,.72,1.95]);joint('MeleeSocket','RHand',[0,-2.61,.73]);}
  for(const [node,p] of parts)for(const [key,mat] of [['base',lib.coat],['light',lib.glass]]){
    if(!p[key].length)continue;const mesh=new T.Mesh(lib.merged(p[key]),mat);
    mesh.name=node.name+(key==='base'?' shell':' optics');mesh.castShadow=key==='base';mesh.receiveShadow=mesh.castShadow;node.add(mesh);
  }
  const bound=new T.Box3().setFromObject(root);const factor=d.height/(bound.max.y-bound.min.y);
  root.scale.setScalar(factor);root.position.y=-bound.min.y*factor;return root;
}
const caches=new WeakMap();
export function createEarlyZeon(T,kind){
  const design=designs[kind];if(!design)return null;
  if(!caches.has(T))caches.set(T,{lib:geometryTools(T),models:new Map()});
  const {lib,models}=caches.get(T);if(!models.has(kind))models.set(kind,build(T,lib,kind));
  const group=models.get(kind).clone(true),j={};group.traverse(o=>{if(o.isGroup)j[o.name]=o;});
  const drive=enemyMotion(j,kind);
  let extension=0;
  function update(dt,pose={}){
    drive(dt,pose);
    if(kind==='zaku-i'){
      const tackle=Math.min(1,Math.max(0,Number(pose.melee)||0));
      j.Chest.rotation.y-=tackle*.31;j.Chest.rotation.x+=tackle*.16;
      return;
    }
    const aim=typeof pose.aim==='object'?1:Number(pose.aim||0),attack=Math.max(Number(pose.melee||0),Number(pose.shot||pose.fire||0));
    j.RArm.rotation.x-=.61*aim+.24*attack;j.RForearm.rotation.x-=.44*aim+.20*attack;
    if(kind==='acguy'){
      j.RForearm.rotation.x-=.24;j.LForearm.rotation.x-=.30;
      extension+=(Math.min(1,Math.max(0,attack))-extension)*(1-Math.exp(-Math.min(.1,Math.max(0,dt))*(attack>extension?15:7)));
      j.RExtension.position.y=-design.lower-1.55*extension;
    }
  }
  return {group,muzzle:j.Muzzle,meleeSocket:j.MeleeSocket,height:design.height,update};
}
