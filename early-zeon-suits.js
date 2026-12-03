// Original articulated exteriors following the TV model sheets for MS-05B, MSM-03 and MSM-04.
// https://gundam-official.com/series/mobile-suit-gundam
import {geometryTools} from './campaign-suits.js';
import {enemyMotion} from './enemy-motion.js';

import {coreArmor,goggShoulder,paint} from './early-zeon-armor.js';

const designs={
  'zaku-i':{name:'MS-05B Zaku I',height:17.5,hip:8.65,leg:1.10,shoulder:2.58,shoulderY:2.99,upper:2.25,lower:2.05},
  gogg:{name:'MSM-03 Gogg',height:18.3,hip:7.32,leg:1.73,shoulder:3.03,shoulderY:2.90,upper:2.62,lower:2.54},
  acguy:{name:'MSM-04 Acguy',height:19.2,hip:7.68,leg:1.59,shoulder:2.67,shoulderY:2.80,upper:2.12,lower:2.30}
};
const {metal,dark,black,rubber,zBlue,zNavy,zOlive,zLight,gBrown,gShadow,gOchre,gTrim,aMaroon,aDark,aTan,aTrim}=paint;
const front=[Math.PI/2,0,0],side=[0,0,Math.PI/2];
function bootsAndLegs({thigh,shin,foot},s,kind){
  const z=kind==='zaku-i',g=kind==='gogg';
  thigh.ell(rubber,[0,-.16,0],[.71,.70,.69]);
  thigh.bar(dark,[0,-1.94,0],[0,z?-3.45:-3.08,.06],z?.44:.59);
  if(z){
    thigh.hull(zBlue,[0,-1.38,-.03],[[-1.50,.57,.58],[-1.18,.82,.84],[-.63,.95,.98],[.44,.99,.99],[1.09,.75,.76]],2.41);
    shin.ell(zNavy,[0,.16,-.04],[.76,.84,.79]);
    shin.hull(zOlive,[0,-1.53,-.05],[[-1.62,1.14,1.17,-.06,s*.14],[-1.44,1.20,1.22,-.09,s*.10],[-.65,.99,1.03,-.06],[.19,.75,.88],[1.22,.68,.78],[1.45,.49,.59]],3.28);
    shin.hull(zLight,[0,-.35,.71],[[-1.36,.26,.23],[-.95,.44,.34],[.25,.56,.43],[.88,.36,.37],[1.14,.18,.20]],3.25);
    for(const sideSign of [-1,1])shin.disk(zOlive,[sideSign*.68,.04,.02],.50,.14,side);
    foot.hull(zNavy,[0,.26,.37],[[-.54,1.10,1.84,.24],[-.41,1.19,1.99,.34],[-.14,1.22,1.96,.33],[.24,1.13,1.66,.15],[.54,.89,1.26,-.12]],3.85);
    foot.hull(zBlue,[0,.76,.40],[[-.53,1.07,1.68,.28],[-.35,1.10,1.62,.21],[.28,.86,1.12,-.04],[.65,.59,.70,-.20]],3.05);
  }else if(g){
    thigh.hull(gOchre,[0,-1.16,-.04],[[-1.49,.81,.88],[-1.18,.97,1.06],[-.18,1.29,1.28],[.56,1.25,1.26],[.96,.82,.85]],2.13);
    shin.ell(gShadow,[0,.08,0],[.90,.77,.79]);
    shin.hull(gOchre,[0,-1.59,0],[[-1.43,1.47,1.58,.07,s*.07],[-1.24,1.51,1.62,.07],[-.62,1.37,1.47,.01],[.12,1.08,1.17,-.03],[.81,.79,.94,-.04],[1.02,.67,.78]],2.89);
    shin.hull(0x43556b,[0,-.01,.60],[[-.74,.43,.40],[-.59,.70,.45],[.47,.74,.44],[.76,.53,.33]],4.06,[.05,0,0]);
    foot.hull(0x2c3547,[0,.18,.32],[[-.51,1.37,2.02,.25],[-.34,1.50,2.09,.26],[.36,1.43,1.90,.19],[.77,1.31,1.45,-.12],[.91,1.07,1.11,-.16]],3.71);
    foot.hull(0x39465b,[0,.30,.76],[[-.38,1.36,1.51,.22],[.15,1.33,1.49,.16],[.53,1.22,1.08,-.13]],3.79);
  }else{
    thigh.hull(aDark,[0,-1.17,-.03],[[-1.47,.81,.90],[-1.16,.98,1.00],[.38,1.16,1.09],[.85,.88,.90]],2.25);
    thigh.hull(aMaroon,[0,-1.15,.19],[[-.90,.86,.77],[-.63,1.04,.89],[.37,1.16,1.03],[.81,.89,.87]],2.27);
    shin.ell(aDark,[0,-.12,-.04],[.84,.87,.92]);
    shin.hull(aMaroon,[0,-1.55,-.08],[[-1.54,1.30,1.44,-.08,s*.09],[-1.20,1.32,1.47,-.06],[.18,1.08,1.11,.07],[1.04,.86,.88,.05],[1.18,.74,.76]],2.55);
    shin.hull(aDark,[s*.24,-.84,-.66],[[-1.47,.89,.73],[-.88,.97,.82],[.59,.69,.68],[.92,.47,.45]],2.52);
    // The ankle armor extends right down into a broad flat flipper. Round side
    // bosses and the split trailing heel identify the Acguy from the rear.
    foot.hull(aTan,[0,.43,.28],[[-.74,1.33,1.92,.19],[-.53,1.40,2.00,.21],[.09,1.32,1.75,.06],[.66,1.18,1.29,-.18],[.85,1.12,1.16,-.18]],3.27);
    foot.disk(aDark,[s*1.28,.51,-.02],.57,.13,side);foot.disk(aTrim,[s*1.38,.51,-.02],.43,.12,side);
    for(const dx of [-.56,.56])foot.box(aDark,[dx,.04,2.35],[.055,.29,.039],[.37,0,0]);
    rearJet(foot,0,.42,-1.15,.31);
  }
}
function rearJet(p,x,y,z,r){
  p.disk(metal,[x,y,z],r,.12,front);p.disk(black,[x,y,z-.079],r*.75,.046,front);
}
function zakuArms({arm,fore,hand},s){
  arm.ell(dark,[0,-.07,0],[.72,.80,.77]);
  if(s>0){
    // The unspiked crash shield wraps the left arm and hangs beyond the pivot.
    arm.hull(zNavy,[s*.18,.09,-.02],[[-.73,.76,.78],[-.53,1.12,1.05],[.24,1.18,1.13],[.43,.98,1.02]],2.22);
    arm.hull(zOlive,[s*.23,.26,-.02],[[-.72,.87,.86,0,s*.10],[-.54,1.19,1.10,0,s*.07],[-.02,1.38,1.22],[.55,1.30,1.18],[.98,1.02,.96],[1.21,.64,.61],[1.29,.24,.24],[1.30,.04,.04]],2.14,[.035,0,-s*.14]);
  }else{
    arm.hull(zBlue,[0,-.12,0],[[-.65,.69,.83],[-.43,.94,.99],[.39,.95,.97],[.65,.83,.89]],4.2);
    arm.plate(zNavy,[0,-.27,.83],[[-.68,.34],[.68,.34],[.68,-.31],[.46,-.52],[-.43,-.52],[-.68,-.30]],.15,.10);
  }
  arm.hull(zBlue,[0,-1.30,-.02],[[-.92,.53,.54],[-.57,.66,.66],[.43,.71,.75],[.82,.53,.56]],2.85);
  fore.ell(zNavy,[0,-.02,0],[.63,.67,.60]);fore.disk(zBlue,[s*.63,-.05,.03],.53,.18,side);
  fore.hull(zBlue,[s*.02,-1.00,.05],[[-1.01,.56,.53],[-.72,.73,.72],[.21,.84,.80],[.63,.75,.71],[.79,.50,.48]],3.36);
  fore.plate(zNavy,[0,-1.05,.73],[[-.53,.55],[.42,.55],[.52,.26],[.38,-.66],[-.39,-.66],[-.51,-.46]],.056,.041);
  hand.hull(zNavy,[0,-.32,.03],[[-.45,.45,.40],[-.22,.59,.47],[.29,.56,.42],[.45,.40,.35]],3.48);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.244,drop=.09*Math.abs(i-1.6);
    hand.hull(zBlue,[x,-.66+drop,.13],[[-.32,.113,.158,.12],[-.22,.125,.21,.15],[.07,.126,.258,.04],[.28,.103,.209]],3.53);
  }
  hand.ell(zNavy,[-s*.43,-.53,.39],[.25,.34,.22],[.30,0,-s*.37]);
}
function seaArms(T,parts,s,ac){
  const {arm,fore,hand}=parts;
  if(ac){
    // A narrow flexible shoulder joins two large, distinct pressure cuffs. The
    // extending cable and piston stay attached to the moving right-hand carriage.
    arm.ell(aDark,[0,.08,0],[.97,.85,1.01]);
    arm.hull(aTan,[0,-.11,0],[[-.83,.79,.83],[-.60,.99,1.04],[.21,1.11,1.11],[.53,1.03,1.01],[.68,.79,.79]],2.36);
    arm.hull(aMaroon,[0,-1.28,.04],[[-.91,.78,.77],[-.66,.97,.95],[.06,1.02,1.0],[.62,.86,.86]],2.34,[.08,0,0]);
    for(const [height,r] of [[-.08,.85],[-.47,.84],[-.86,.80]])fore.disk(rubber,[0,height,0],r,.33);
    fore.hull(aMaroon,[0,-1.01,0],[[-1.0,.82,.86],[-.78,.96,.99],[-.19,1.05,1.05],[.44,.92,.96],[.56,.77,.78]],2.28);
    for(let i=0;i<2;i++)fore.disk(aDark,[0,-1.86-i*.20,0],.77-i*.05,.16);
    const glove=0x8e849e,lip=0xb5aabf,plum=0x676274;
    hand.hull(glove,[0,-.18,.06],[[-.88,.96,1.00],[-.71,1.22,1.25],[-.30,1.33,1.33],[.19,1.24,1.26],[.58,.93,.95],[.75,.64,.66]],2.07);
    hand.disk(plum,[0,-1.00,.06],1.055,.15);hand.disk(glove,[0,-1.095,.06],.977,.078);
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3,xx=Math.sin(a),zz=Math.cos(a),x=xx*.66,z=.06+zz*.66;
      hand.disk(lip,[x,-1.15,z],.254,.072);hand.disk(black,[x,-1.194,z],.186,.036);
      if(s>0){hand.disk(0x444051,[x,-1.217,z],.104,.014);}
      else{
        // Six articulated steel claws stow radial to the central emitter.
        hand.blade(lip,[[xx*.80,-.86,.06+zz*.80,.135,.13],[xx*.99,-1.24,.06+zz*.99,.157,.13],[xx*.92,-1.52,.06+zz*.92,.12,.095],[xx*.76,-1.77,.06+zz*.76,.026,.033]]);
      }
    }
    if(s<0){hand.disk(plum,[0,-1.15,.06],.35,.095);hand.disk(black,[0,-1.215,.06],.256,.055);hand.disk(0x536d82,[0,-1.25,.06],.154,.024);}
  }else{
    arm.ell(gShadow,[0,0,0],[1.18,1.11,1.19]);
    goggShoulder(T,arm,s);
    arm.hull(gShadow,[0,-1.52,0],[[-1.02,.60,.63],[.89,.85,.93]],2.16);
    for(let j=0;j<4;j++){
      const r=1.13-.096*j;
      arm.hull(gOchre,[0,-.80-.45*j,0],[[-.30,r*.85,r*.92],[-.17,r,r*1.06],[.20,r*1.04,r*1.09],[.32,r*.93,r]],2.17,[.06,0,-s*.055]);
    }
    fore.ell(gShadow,[0,.02,0],[.77,.74,.76]);
    for(let j=0;j<4;j++){
      const r=.65+.095*j;
      fore.hull(gOchre,[0,-.37-.52*j,0],[[-.31,r,r*1.04],[-.20,r*1.13,r*1.13],[.18,r*1.09,r*1.10],[.28,r*.88,r*.92]],2.16,[.055,0,s*.035]);
    }
    hand.hull(gOchre,[0,-.32,.04],[[-.91,.89,.68],[-.56,1.11,.91],[.00,1.17,.93],[.49,.96,.87],[.73,.73,.71]],2.26);
    for(const [x,reach] of [[-.80,.78],[-.32,.98],[.25,1.00],[.80,.83]]){
      const z=.52-.31*Math.abs(x);
      hand.blade(gTrim,[[x,-.67,z,.30,.28],[x*1.25,-1.15,z+.15,.32,.29],[x*1.36,-1.86*reach-.23,z+.46,.228,.205],[x*1.24,-2.45*reach-.19,z+.72,.111,.095],[x*.975,-2.82*reach-.15,z+.93,.010,.013]]);
    }
    hand.blade(gOchre,[[-s*.62,-.42,-.56,.38,.35],[-s*1.12,-.77,-.51,.34,.31],[-s*1.43,-1.23,-.19,.29,.26],[-s*1.46,-1.66,.28,.17,.14],[-s*1.24,-1.94,.72,.024,.023]]);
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
  const head=joint('Head','Chest',[0,z?3.79:ac?4.00:3.57,ac?.18:.06]),scanner=joint('MonoEyeScanner','Head',[0,z?.33:ac?.24:.30,0]);
  coreArmor(T,{hip,chest,head,scanner},kind);
  for(const s of [-1,1]){
    const k=s>0?'L':'R';
    const thigh=joint(k+'Thigh','Hip',[s*d.leg,-.13,0]),shin=joint(k+'Shin',k+'Thigh',[s*.09,z?-3.53:-3.17,.07]),foot=joint(k+'Foot',k+'Shin',[s*.05,z?-3.68:-3.28,-.06]);
    bootsAndLegs({thigh,shin,foot},s,kind);
    const arm=joint(k+'Arm','Chest',[s*d.shoulder,d.shoulderY,ac?.18:0]),fore=joint(k+'Forearm',k+'Arm',[s*.16,-d.upper,.05]);
    if(ac){
      const telescope=joint(k+'Extension',k+'Forearm',[0,-d.lower,.04]);
      for(let j=0;j<4;j++)telescope.disk(j%2?metal:rubber,[0,.37+j*.33,0],.58-j*.038,.54);
    }
    const hand=joint(k+'Hand',ac?k+'Extension':k+'Forearm',[0,ac?0:-d.lower,.08]);
    if(z)zakuArms({arm,fore,hand},s);else seaArms(T,{arm,fore,hand},s,ac);
  }
  if(z){
    // Gadem launches unarmed from the Papua and rams with his rounded shoulder shield.
    joint('Muzzle','RHand',[0,-.66,.26]);joint('MeleeSocket','LArm',[.87,.36,.98]);
  }else if(ac){joint('Muzzle','RHand',[0,-1.30,.06]);rig.Muzzle.rotation.x=Math.PI/2;joint('MeleeSocket','RHand',[0,-1.77,.82]);}
  else{joint('Muzzle','Chest',[-.73,.62,2.09]);joint('MeleeSocket','RHand',[.27,-2.93,1.35]);}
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
      j.RForearm.rotation.x-=.60;j.LForearm.rotation.x-=.69;
      extension+=(Math.min(1,Math.max(0,attack))-extension)*(1-Math.exp(-Math.min(.1,Math.max(0,dt))*(attack>extension?15:7)));
      j.RExtension.position.y=-design.lower-1.55*extension;
    }
  }
  update(0,{aim:0});
  return {group,muzzle:j.Muzzle,meleeSocket:j.MeleeSocket,height:design.height,update};
}
