// Articulated kit reconstructions of the MS-05B, MSM-03 and MSM-04. Adapted
// MS-05 running gear and model/photograph references are credited with the asset.
import {geometryTools} from './campaign-suits.js';
import {enemyMotion} from './enemy-motion.js';
import {coreArmor,goggShoulder,acguyBoot,paint} from './early-zeon-armor.js';
import {earlyHardware} from './early-zeon-hardware.js';

const designs={
  'zaku-i':{name:'MS-05B Zaku I',height:17.5,hip:8.75,leg:1.35,shoulder:2.75,shoulderY:3.04,upper:2.40,lower:2.05},
  gogg:{name:'MSM-03 Gogg',height:18.3,hip:7.03,leg:2.02,shoulder:3.15,shoulderY:2.99,upper:2.40,lower:2.27},
  acguy:{name:'MSM-04 Acguy',height:19.2,hip:7.45,leg:1.62,shoulder:2.84,shoulderY:2.86,upper:1.99,lower:2.09}
};
const {metal,dark,black,rubber,zBlue,zNavy,zOlive,zLight,gBrown,gShadow,gOchre,gTrim,aMaroon,aDark,aTan,aTrim}=paint;
const front=[Math.PI/2,0,0],side=[0,0,Math.PI/2];
function bootsAndLegs(T,{thigh,shin,foot},s,kind){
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
    thigh.hull(gOchre,[0,-1.03,-.03],[[-1.79,.77,.78],[-1.47,1.09,.99],[-.79,1.37,1.16],[.04,1.41,1.20],[.67,1.17,1.07],[1.03,.68,.68]],2.02);
    // Mold joint down the sides of the thigh and the submerged knee's guide piston.
    thigh.curve(gShadow,[[s*.99,-.35,.60],[s*1.26,-1.00,.53],[s*1.22,-1.76,.46],[s*.87,-2.58,.30]],.023);
    shin.ell(rubber,[0,.11,0],[.90,.77,.79]);
    shin.hull(gOchre,[0,-1.53,.08],[[-1.55,1.67,1.79,.19,s*.11],[-1.39,1.79,1.86,.18,s*.08],[-1.02,1.76,1.81,.17],[.10,1.34,1.43,.04],[1.00,.91,1.08,-.11],[1.17,.71,.82,-.13]],2.81);
    shin.hull(0x344451,[0,-.05,.88],[[-.99,.58,.31,.15],[-.83,.67,.43,.18],[.58,.72,.40],[.89,.59,.33]],3.60,[.12,0,0]);
    for(let j=0;j<3;j++)shin.box(metal,[0,-.86+j*.078,1.43],[.87,.019,.035]);
    shin.disk(gShadow,[s*1.26,-1.22,.37],.27,.08,side);shin.disk(gOchre,[s*1.32,-1.22,.37],.23,.06,side);
    foot.hull(0x293746,[0,.19,.34],[[-.55,1.51,2.18,.25],[-.45,1.64,2.27,.25],[.18,1.68,2.17,.21],[.59,1.61,1.91,.13],[.72,1.51,1.69,-.02]],3.48);
    foot.hull(gOchre,[0,.46,.43],[[.20,1.50,1.90,.16],[.26,1.55,1.98,.14],[.57,1.46,1.72,.04],[.66,1.34,1.48,-.05]],2.95);
  }else{
    thigh.hull(aDark,[0,-1.63,-.04],[[-1.28,.80,.84],[-1.17,.91,.94],[-.48,1.01,1.04],[.91,1.09,1.06],[1.32,.83,.80]],2.27);
    thigh.hull(aMaroon,[0,-1.44,.03],[[-1.34,.89,.94],[-1.24,.98,1.02],[-.40,1.06,1.12],[.74,1.15,1.12],[1.15,.86,.85]],2.45);
    shin.ell(aDark,[0,.05,-.08],[.76,.67,.78]);
    shin.hull(aMaroon,[0,0,0],[[-2.92,1.27,1.32,-.09,s*.12],[-2.66,1.40,1.44,-.07,s*.10],[-1.97,1.44,1.54,-.01,s*.10],[-1.17,1.32,1.39,.03,s*.07],[-.18,1.16,1.17,.08],[.44,.99,.98,.12],[.59,.92,.92,.12]],2.61,[.09,0,-s*.03]);
    shin.hull(aDark,[s*.19,-.85,-.64],[[-1.66,.91,.74],[-.88,1.02,.84],[.59,.80,.68],[.97,.62,.51]],2.41);
    acguyBoot(T,foot);
    foot.disk(aDark,[s*1.41,.67,-.24],.47,.10,side);foot.disk(aTrim,[s*1.47,.67,-.24],.35,.065,side);
    rearJet(foot,0,.42,-1.15,.31);
  }
}
function rearJet(p,x,y,z,r){
  p.disk(metal,[x,y,z],r,.12,front);p.disk(black,[x,y,z-.079],r*.75,.046,front);
}
function zakuArms({arm,fore,hand},s,hasHardware){
  arm.ell(dark,[0,-.07,0],[.72,.80,.77]);
  if(s>0){
    // The unspiked crash shield wraps the left arm and hangs beyond the pivot.
    arm.hull(zNavy,[s*.18,.09,-.02],[[-.73,.76,.78],[-.53,1.12,1.05],[.24,1.18,1.13],[.43,.98,1.02]],2.22);
    arm.hull(zOlive,[s*.23,.26,-.02],[[-.72,.87,.86,0,s*.10],[-.54,1.19,1.10,0,s*.07],[-.02,1.38,1.22],[.55,1.30,1.18],[.98,1.02,.96],[1.21,.64,.61],[1.29,.24,.24],[1.30,.04,.04]],2.14,[.035,0,-s*.14]);
  }else{
    arm.hull(zBlue,[0,-.12,0],[[-.65,.69,.83],[-.43,.94,.99],[.39,.95,.97],[.65,.83,.89]],4.2);
    arm.plate(zNavy,[0,-.27,.83],[[-.68,.34],[.68,.34],[.68,-.31],[.46,-.52],[-.43,-.52],[-.68,-.30]],.15,.10);
  }
  arm.disk(dark,[0,-2.21,-.01],.46,.40);
  arm.hull(zBlue,[0,-1.30,-.02],[[-.92,.53,.54],[-.57,.66,.66],[.43,.71,.75],[.82,.53,.56]],2.85);
  if(hasHardware)return;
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
    arm.ell(dark,[0,.10,0],[.96,.91,1.0]);
    arm.hull(aTan,[0,.20,0],[[-.56,.82,.87],[-.42,1.14,1.17],[-.19,1.21,1.22],[.23,1.11,1.12],[.52,.79,.83],[.64,.43,.46]],2.11,[0,0,s*.15]);
    arm.hull(aMaroon,[0,-1.08,0],[[-.93,.75,.78],[-.79,.98,.98],[.19,1.07,1.07],[.49,.99,1.00],[.68,.81,.82]],2.20);
    fore.ell(rubber,[0,.01,0],[.72,.63,.72]);fore.disk(metal,[s*.59,-.03,0],.38,.16,side);
    fore.hull(aDark,[0,-1.04,0],[[-1.16,1.18,1.18],[-1.05,1.30,1.32],[-.88,1.29,1.30],[.71,.79,.81],[.85,.72,.74]],2.16);
    fore.hull(aMaroon,[0,-1.00,0],[[-1.11,1.29,1.30],[-1.01,1.34,1.35],[-.76,1.31,1.34],[-.18,1.17,1.21],[.36,.99,1.00],[.61,.83,.85],[.68,.77,.77]],2.12);
    const glove=0x777288,lip=0xa39aaf,plum=0x4c495b;
    hand.hull(glove,[0,-.24,.02],[[-.99,.65,.67],[-.87,.94,.95],[-.70,1.07,1.08],[-.34,1.18,1.18],[.10,1.20,1.19],[.34,1.15,1.15],[.46,1.04,1.06]],2.12);
    if(s>0){
      // Six domed launcher doors are flush with the sloping cap, seen from both
      // the side and end of the real left gauntlet.
      for(let j=0;j<6;j++){
        const a=j*Math.PI/3+.18,xx=Math.sin(a),zz=Math.cos(a);
        const pos=t=>[xx*(1.035+.71*t),-.87-.70*t,.02+zz*(1.035+.71*t)];
        hand.bar(plum,pos(-.10),pos(.10),.305);hand.bar(lip,pos(.095),pos(.132),.238);
      }
      hand.disk(plum,[0,-1.26,.02],.57,.075);hand.disk(glove,[0,-1.309,.02],.46,.045);
    }else{
      hand.disk(plum,[0,-1.17,.02],.86,.12);
      hand.disk(black,[0,-1.255,.02],.28,.07);hand.disk(0x566b77,[0,-1.30,.02],.17,.033);
      for(let j=0;j<6;j++){
        const a=j*Math.PI/3+.11,xx=Math.sin(a),zz=Math.cos(a);
        hand.blade(lip,[[xx*.74,-.84,.02+zz*.74,.19,.17],[xx*.84,-1.30,.02+zz*.84,.225,.19],[xx*.64,-2.06,.02+zz*.64,.181,.155],[xx*.31,-2.73,.02+zz*.31,.10,.08],[xx*.07,-3.08,.02+zz*.07,.012,.015]]);
      }
    }
  }else{
    arm.ell(gShadow,[0,.04,-.04],[1.10,1.02,1.18]);goggShoulder(T,arm,s);
    const cuff=(part,y,r,h,tilt)=>{
      part.hull(gOchre,[0,y,0],[[-h*.50,r*.91,r*.94],[-h*.42,r,r*1.035],[h*.31,r*1.055,r*1.069],[h*.48,r*.97,r*1.00]],2.12,[.048,0,s*tilt]);
    };
    arm.bar(rubber,[0,-.20,0],[0,-2.39,0],.72);
    cuff(arm,-.68,1.02,1.04,-.095);cuff(arm,-1.80,.91,1.11,-.082);
    fore.ell(dark,[0,0,0],[.73,.64,.72]);fore.bar(rubber,[0,0,0],[0,-2.22,0],.57);
    cuff(fore,-.59,.79,1.08,.041);cuff(fore,-1.62,.66,1.0,.034);
    hand.hull(gOchre,[0,-.26,.07],[[-.95,.67,.45],[-.69,.81,.56],[-.36,.89,.66],[.11,.78,.58],[.44,.59,.49],[.64,.46,.41]],2.69);
    hand.plate(gTrim,[0,-.57,.627],[[-.62,.23],[-.42,.48],[.42,.48],[.62,.23],[.47,-.54],[-.43,-.54]],.045,.035,[.085,0,0]);
    // The wrist is slim. The four opposed rippers start at individual knuckles,
    // flatten into curved blades in profile, then sweep back under the palm.
    for(const [x,length] of [[-.68,.85],[-.25,1.0],[.21,1.04],[.62,.92]]){
      const z=.35-.27*Math.abs(x);
      hand.ell(gTrim,[x,-1.03,z],[.246,.31,.27]);
      hand.blade(gTrim,[[x,-1.01,z,.216,.23],[x*1.14,-1.45,z+.12,.235,.25],[x*1.25,-1.86*length-.23,z+.30,.173,.19],[x*1.22,-2.37*length-.18,z+.56,.090,.11],[x*1.04,-2.75*length-.12,z+.92,.014,.018]]);
    }
    hand.blade(gTrim,[[-s*.61,-.37,-.38,.245,.29],[-s*1.03,-.68,-.36,.26,.29],[-s*1.27,-1.29,-.17,.21,.25],[-s*1.27,-1.91,.19,.15,.19],[-s*1.08,-2.30,.50,.072,.10],[-s*.83,-2.46,.79,.016,.02]]);
  }
}
function build(T,lib,kind){
  const d=designs[kind],root=new T.Group(),rig={},parts=new Map();root.name=d.name;
  function joint(name,parent,position){
    const g=new T.Group();g.name=name;g.position.fromArray(position);(rig[parent]||root).add(g);rig[name]=g;
    const pieces=lib.components();parts.set(g,pieces);return pieces;
  }
  const z=kind==='zaku-i',ac=kind==='acguy',hardware=z?earlyHardware(T):null;
  const hip=joint('Hip',null,[0,d.hip,0]),chest=joint('Chest','Hip',[0,1.40,0]);
  const head=joint('Head','Chest',[0,z?3.79:ac?4.00:3.57,ac?.18:.06]),scanner=joint('MonoEyeScanner','Head',[0,z?.33:ac?.24:.30,0]);
  coreArmor(T,{hip,chest,head,scanner},kind);
  for(const s of [-1,1]){
    const k=s>0?'L':'R';
    const thigh=joint(k+'Thigh','Hip',[s*d.leg,-.13,0]),shin=joint(k+'Shin',k+'Thigh',[s*(ac?.52:z?.16:.31),z?-3.53:-3.17,.07]),foot=joint(k+'Foot',k+'Shin',[s*(ac?.44:z?.15:.27),z?-3.68:-3.28,-.06]);
    if(hardware){for(const part of ['Thigh','Shin','Foot'])hardware.attach(rig[k+part],part,s);}
    else bootsAndLegs(T,{thigh,shin,foot},s,kind);
    const arm=joint(k+'Arm','Chest',[s*d.shoulder,d.shoulderY,ac?.18:0]),fore=joint(k+'Forearm',k+'Arm',[s*.16,-d.upper,.05]);
    if(ac){
      const telescope=joint(k+'Extension',k+'Forearm',[0,-d.lower,.04]);
      for(let j=0;j<4;j++)telescope.disk(j%2?metal:rubber,[0,.37+j*.33,0],.58-j*.038,.54);
    }
    const hand=joint(k+'Hand',ac?k+'Extension':k+'Forearm',[0,ac?0:-d.lower,.08]);
    rig[k+'Arm'].rotation.z=s*(ac?.42:z?.065:.13);
    if(z){
      zakuArms({arm,fore,hand},s,!!hardware);
      if(hardware){hardware.attach(rig[k+'Forearm'],'Forearm',s);hardware.attach(rig[k+'Hand'],'Hand',s);}
    }else seaArms(T,{arm,fore,hand},s,ac);
  }
  if(z){
    // Gadem launches unarmed from the Papua and rams with his rounded shoulder shield.
    joint('Muzzle','RHand',[0,-.66,.26]);joint('MeleeSocket','LArm',[.87,.36,.98]);
  }else if(ac){joint('Muzzle','RHand',[0,-1.30,.06]);rig.Muzzle.rotation.x=Math.PI/2;joint('MeleeSocket','RHand',[0,-3.06,.16]);}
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
  if(!caches.has(T)){
    const original=geometryTools(T);
    const shell=new T.MeshPhysicalMaterial({vertexColors:true,side:T.DoubleSide,map:original.coat.map,
      normalMap:original.coat.normalMap,normalScale:new T.Vector2(.19,.19),roughness:.34,metalness:.24,
      clearcoat:.42,clearcoatRoughness:.28});
    caches.set(T,{lib:{...original,coat:shell},models:new Map()});
  }
  const {lib,models}=caches.get(T),key=kind==='zaku-i'&&earlyHardware(T)?'ms05-authored':kind;
  if(!models.has(key))models.set(key,build(T,lib,kind));
  const group=models.get(key).clone(true),j={};group.traverse(o=>{if(o.isGroup)j[o.name]=o;});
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
      j.RForearm.rotation.x-=.27;j.LForearm.rotation.x-=.30;
      extension+=(Math.min(1,Math.max(0,attack))-extension)*(1-Math.exp(-Math.min(.1,Math.max(0,dt))*(attack>extension?15:7)));
      j.RExtension.position.y=-design.lower-1.55*extension;
    }
  }
  update(0,{aim:0});
  return {group,muzzle:j.Muzzle,meleeSocket:j.MeleeSocket,height:design.height,update};
}
