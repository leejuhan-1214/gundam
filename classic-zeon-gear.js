import {geometryTools} from './campaign-suits.js';

// All fittings use suit-local metres. Each rigid assembly has one shared geometry and one paint pass.
const workshops=new WeakMap();
const face=[Math.PI/2,0,0],side=[0,0,Math.PI/2],TAU=Math.PI*2;
const rubber=0x252a2e,iron=0x454b50,steel=0x788186,edge=0xa8ada4,brass=0xb59a62;
export const HEAT_HAWK_EDGE_PAINT=0xff9b36;
// Outside edge of heamou8801's Heat Hawk blade, from the front cap of blade.stl.
const edgeProfile=[[-30.66,40.67],[-31.41,39.16],[-32.92,35.13],[-34.03,30.95],[-34.72,26.66],
  [-35,22.31],[-34.86,17.93],[-34.29,13.56],[-33.31,9.26],[-31.93,5.05],
  [-30.15,.98],[-28,-2.90],[-25.50,-6.57],[-24.32,-8]];
const hawkArc=edgeProfile.map(([x,y])=>[(3.9-x)*.053,(y+25)*.055]);
function station(T){
  if(!workshops.has(T))workshops.set(T,{...geometryTools(T),models:new Map()});return workshops.get(T);
}
function fitting(T,parent,key,build){
  const shop=station(T);
  if(!shop.models.has(key)){
    const p=shop.components();build(p);
    const mesh=new T.Mesh(shop.merged(p.base),shop.coat);mesh.name=key;mesh.castShadow=true;mesh.receiveShadow=true;
    shop.models.set(key,mesh);
  }
  const mesh=shop.models.get(key).clone();parent.add(mesh);return mesh;
}
function pivot(T,parent,name,xyz){const g=new T.Group();g.name=name;g.position.fromArray(xyz);parent.add(g);return g;}
function nozzle(T,p,origin,direction,radius,length,metal=steel,deep=rubber){
  const axis=new T.Vector3(...direction).normalize(),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis);
  const profile=[[.72,0],[.84,.16],[1,.77],[1,.94],[.93,1],[.70,1],[.61,.77],[.54,.37]];
  const geo=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r*radius,y*length)),24);
  p.base.push({geo,color:metal,at:origin,sz:[1,1,1],q});
  const center=new T.Vector3(...origin).addScaledVector(axis,length*.32);
  p.base.push({geo:new T.CylinderGeometry(radius*.56,radius*.51,length*.09,18),color:deep,at:center.toArray(),sz:[1,1,1],q});
}
function zakuBazooka(T,p){
  // Receiver and loading collar follow the stock line up to the outer face of the shoulder.
  const x=-.58,z0=-5.18,pitch=.105,at=z=>[x,1.88-pitch*z,z];
  const axis=new T.Vector3(0,-pitch,1).normalize().toArray(),back=axis.map(v=>-v);
  const body=0x5b6265,highlight=0x7b8180;
  p.bar(body,at(z0+.77),at(5.30),.448);p.bar(iron,at(-3.61),at(-.74),.535);p.bar(body,at(-1.55),at(1.72),.61);
  for(const [z,w,r,c] of [[-3.83,.19,.53,steel],[-1.53,.22,.636,iron],[-1.16,.06,.628,highlight],[.81,.12,.64,iron],[1.70,.19,.64,highlight],[4.47,.125,.48,iron]])p.bar(c,at(z-w/2),at(z+w/2),r);
  nozzle(T,p,at(-3.94),back,.87,1.32,body);nozzle(T,p,at(4.96),axis,.59,1.41,highlight);
  p.hull(iron,[-.18,.93,.25],[[-.32,.32,.81],[-.22,.41,1.00],[.24,.42,.95],[.38,.32,.79]],3.1,[-.08,-.05,0]);
  p.bar(iron,[-.36,.32,-.18],[-.46,1.72,-.51],.24);p.bar(rubber,[.01,-.19,.05],[-.09,.94,.28],.16);p.bar(steel,[.02,-.14,.05],[-.05,.14,.80],.069);p.bar(steel,[-.05,.14,.80],[-.13,.73,.81],.069);
  p.bar(iron,[x-.32,2.21,-.67],[x-.32,2.35,.85],.205);nozzle(T,p,[x-.32,2.36,.72],[0,.06,1],.245,.32,steel,0x92724c);
  p.box(rubber,[x,1.30,-1.74],[.81,.48,1.42],[-.12,0,0]);
  for(const z of [-2.48,-2.25])p.bar(0xbd9c65,at(z-.032),at(z+.032),.541);
}
function fieldAxe(p){
  // The palm closes around the straight part of the shaft at the origin.
  const frame=0x323538,collar=0x55575a;
  p.bar(frame,[0,-2.25,0],[0,1.54,0],.137);
  p.bar(rubber,[0,-.86,0],[0,.70,0],.202);
  p.disk(collar,[0,-.93,0],.222,.15);
  p.disk(collar,[0,.75,0],.224,.15);
  for(let y=-.7;y<=.62;y+=.22)p.disk(0x424548,[0,y,0],.206,.063);
  p.hull(collar,[0,0,0],[[-2.69,.015,.018],[-2.36,.18,.16],[-2.21,.201,.18],[-2.10,.137,.137]],2);
  p.bar(frame,[0,1.54,0],[.33,1.86,0],.131);
  p.bar(frame,[.33,1.82,0],[.33,3.26,0],.125);
  p.box(collar,[.07,1.36,0],[.52,.53,.42]);
  p.box(iron,[.07,1.36,.225],[.39,.40,.09]);
  p.box(iron,[.07,1.36,-.225],[.39,.40,.09]);
  p.curve(0x25292b,[[-.14,1.47,0],[-.22,2.06,0],[-.39,2.74,0],[-.41,3.27,0],
    [-.27,3.52,0],[.01,3.59,0],[.25,3.43,0],[.33,3.23,0]],.098);
  p.box(frame,[.62,2.33,0],[.68,.53,.39]);
  for(const z of [-.218,.218]){
    p.box(collar,[.68,2.33,z],[.43,.36,.10]);
    p.disk(steel,[.69,2.33,z*1.18],.078,.045,face);
  }

  const seam=hawkArc.map(([x,y])=>[x-.38,y]).reverse();
  const root=[[.92,.97],[.70,1.19],[.97,1.45],[1.15,1.85],[1.16,2.04],
    [.89,2.09],[.89,2.55],[1.16,2.57],[1.16,2.82],[.99,3.14],[.79,3.29],[.87,3.49],[1.13,3.61]];
  p.plate(0x48474a,[0,0,-.144],[...root,...seam.slice().reverse()],.288,.034);
  p.plate(HEAT_HAWK_EDGE_PAINT,[0,0,-.085],[...hawkArc,...seam],.17,.026);
}
function zakuGear(T,joint,red){
  if(red){
    // Wintrez's normal receiver is itself the Gun pivot. Preserve the socket and its exact parent transform.
    const old=joint.Gun,gun=new T.Group();gun.name='Gun';gun.position.copy(old.position);gun.quaternion.copy(old.quaternion);gun.scale.copy(old.scale);
    old.parent.add(gun);gun.add(joint.Muzzle);old.removeFromParent();joint.Gun=gun;fitting(T,gun,'Zaku shoulder bazooka',p=>zakuBazooka(T,p));
    const axis=new T.Vector3(0,-.105,1).normalize();joint.Muzzle.position.set(-.58,1.88-.105*4.96,4.96).addScaledVector(axis,1.415);joint.Muzzle.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),axis);
    fitting(T,joint.Chest,'Commander main thrust bells',p=>{
      for(const s of [-1,1]){p.ell(iron,[s*.83,1.62,-2.78],[.62,.92,.54],[.24,0,0]);nozzle(T,p,[s*.83,1.31,-2.93],[0,-.91,-.42],.59,1.18,0x656b69);}
    });
    return joint.LHand;
  }
  const axe=fitting(T,joint.LHand,'Field heat hawk',fieldAxe);axe.position.set(.17,-.62,.47);axe.rotation.set(.87,-.24,-.37,'YXZ');
  const tip=pivot(T,axe,'AxeContact',[...hawkArc[5],0]);
  fitting(T,joint.Hip,'Spare drum and belt catch',p=>{
    const at=[1.32,-.59,-1.64];p.box(iron,[1.32,-.40,-1.49],[.90,.58,.43]);p.disk(rubber,at,.72,.41,face);p.disk(0x61675c,[1.32,-.59,-1.93],.68,.16,face);p.disk(steel,[1.32,-.59,-2.025],.20,.06,face);
    for(let i=0;i<8;i++){const a=i*TAU/8;p.box(iron,[1.32+Math.sin(a)*.45,-.59+Math.cos(a)*.45,-2.04],[.075,.24,.055],[0,0,-a]);}
  });
  return tip;
}
function turbine(T,p,where,axis,radius){
  nozzle(T,p,where,axis,radius,.45,steel);const dir=new T.Vector3(...axis).normalize(),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir);
  const center=new T.Vector3(...where).addScaledVector(dir,.285);p.ell(iron,center.toArray(),[.20*radius,.20*radius,.20*radius]);
  for(let i=0;i<9;i++){
    const a=i*TAU/9,inner=new T.Vector3(Math.cos(a)*radius*.18,0,Math.sin(a)*radius*.18).applyQuaternion(q).add(center);
    const outer=new T.Vector3(Math.cos(a+.43)*radius*.58,0,Math.sin(a+.43)*radius*.58).applyQuaternion(q).add(center);
    p.bar(0x92989a,inner.toArray(),outer.toArray(),.042*radius);
  }
}
function domPort(T,p){
  const center=[1.46,1,2.29];p.disk(iron,center,.462,.19,face);p.ring(steel,[1.46,1,2.408],.36,.048);
  p.ell(0xd29f42,[1.46,1,2.424],[.321,.321,.105]);p.ell(0xffd976,[1.46,1,2.50],[.19,.19,.058]);
  for(const [dx,dy] of [[.31,.21],[-.31,.21],[0,-.365]])p.disk(0x737879,[1.46+dx,1+dy,2.404],.042,.042,face);
}
function groundDom(T,joint){
  // The Black Tri-Stars' insulated heat saber leaves its empty clip on the back when held.
  joint.Chest.getObjectByName('Stowed heat saber')?.removeFromParent();
  fitting(T,joint.Chest,'Empty saber clips',p=>{for(const [x,y] of [[.75,.45],[1.17,2.92]]){p.box(iron,[x,y,-2.12],[.69,.26,.57]);p.plate(steel,[x,y,-2.34],[[-.28,-.10],[-.28,.14],[-.07,.22],[.03,.10],[.20,.18],[.29,.06],[.27,-.12]],.15,.025);}});
  const saber=fitting(T,joint.LHand,'Dom heat saber',p=>{
    p.bar(iron,[0,-1.14,0],[0,1.10,0],.19);for(let i=0;i<8;i++)p.disk(0x696454,[0,-.95+i*.26,0],.212,.075);
    p.disk(steel,[0,1.11,0],.36,.17);p.disk(brass,[0,1.29,0],.26,.19);p.hull(0xd99b57,[0,0,0],[[1.34,.186,.17],[1.48,.187,.17],[4.89,.159,.14],[6.72,.098,.084],[7.36,.022,.022]],2);
    for(const y of [2.13,3.00,3.87,4.75,5.63])p.disk(0xb58750,[0,y,0],.162-(y-2)*.009,.052);
  });saber.position.set(-.08,-.57,.56);saber.rotation.set(.91,-.22,-.44,'YXZ');
  for(const [part,s] of [['LFoot',1],['RFoot',-1]])fitting(T,joint[part],'Hover shoe fan '+part,p=>{
    const bottom=s===1?[-4.20,-3.91]:[-3.98,-3.80],normal=[-s*.24,-1,-.15];
    turbine(T,p,[s,bottom[0]+.36,1],normal,.94);turbine(T,p,[s,bottom[1]+.36,-1],normal,.83);
  });
  return pivot(T,saber,'HeatSaberContact',[0,6.73,0]);
}
function rickDom(T,joint){
  const jets=[],shop=station(T);
  fitting(T,joint.Chest,'Rick Dom space propulsion pack',p=>{
    p.hull(iron,[0,1.43,-1.92],[[-1.41,1.61,.74],[-1.06,2.03,1.08],[.88,1.87,.99],[1.28,1.52,.75]],3.45);
    for(const s of [-1,1]){
      p.hull(0x766889,[s*1.19,1.65,-2.57],[[-1.08,.79,.76],[-.83,1.03,.96],[.63,.94,.95],[1.06,.74,.77],[1.24,.49,.52]],2.69,[.24,0,-s*.04]);
      nozzle(T,p,[s*1.18,1.28,-3.12],[s*.08,-.56,-.83],1.03,1.79,0x777286);
      for(let i=0;i<3;i++)p.box(rubber,[s*1.19,1.93+i*.20,-3.55+i*.052],[.77,.077,.047],[.25,0,0]);
    }
    p.box(0x8e8797,[0,1.72,-3.00],[.55,1.38,.52]);p.box(iron,[0,1.74,-3.30],[.29,1.0,.15]);
  });
  for(const [s,leg] of [[1,joint.LShin],[-1,joint.RShin]]){
    fitting(T,leg,'Rick Dom lateral verniers '+leg.name,p=>{
      p.hull(0x9989ac,[s*3.76,-3.45,-1.22],[[-1.57,.57,.90],[-1.19,.83,1.03],[.62,.77,.96],[1.12,.53,.65]],2.48,[.16,0,s*.34]);
      for(const z of [-.57,-1.62])nozzle(T,p,[s*4.22,-4.44,z],[s*.40,-.87,-.27],.49,.79,0x777482);
    });
    const fx=pivot(T,joint.Chest,'Space booster plume',[s*1.323,.28,-4.61]);fx.userData.combatFx=true;fx.visible=false;
    const mesh=new T.Mesh(shop.plume,shop.emitter);mesh.rotation.z=Math.PI;mesh.position.y=-.77;mesh.userData.combatFx=true;
    fx.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),new T.Vector3(s*.08,-.56,-.83).normalize());fx.add(mesh);jets.push(fx);
  }
  return jets;
}
export function prepareDomRig(T,group){
  const chest=group.getObjectByName('Chest');
  fitting(T,chest,'Stowed heat saber',p=>{
    const gripZ=-2.39,gunmetal=0x363d43,metal=0x69727c,black=0x20252a,brass=0xc5a26a;
    // The Dom carries its unlit heat saber vertically in the left-hand rear clip.
    p.bar(gunmetal,[.60,-.48,gripZ],[1.31,3.80,gripZ],.168);
    p.bar(0xf0bc67,[1.31,3.80,gripZ],[1.57,5.37,gripZ],.168);
    p.bar(brass,[.61,-.42,gripZ],[.67,-.10,gripZ],.223);
    for(let i=0;i<5;i++){const y=4.16+.20*i,x=1.31+(y-3.8)*.166;p.disk(0x9c804d,[x,y,gripZ],.17,.054,[0,0,-.165]);}
    for(const y of [.42,2.85]){const x=.6+(y+.48)*.166;p.bar(black,[x,y,gripZ+.53],[x,y,gripZ],.26);p.disk(metal,[x,y,gripZ],.243,.20,[0,0,-.165]);}
  });
  fitting(T,chest,'Compound scattering lens',p=>domPort(T,p));
}
export function equipClassicUnit(T,joint,kind){
  if(kind==='zaku'||kind==='char-zaku')return {meleeSocket:zakuGear(T,joint,kind==='char-zaku')};
  if(kind==='dom')return {meleeSocket:groundDom(T,joint)};
  if(kind==='rick-dom')return {meleeSocket:joint.MeleeSocket,jets:rickDom(T,joint)};
  const mid=joint.RForearm.getObjectByName('HeatRodElbow'),tail=joint.RForearm.getObjectByName('HeatRodTipJoint');
  let time=0,amount=0;
  function animateRod(dt,pose={}){
    time+=dt;amount+=(T.MathUtils.clamp(Number(pose.melee)||0,0,1)-amount)*(1-Math.exp(-dt*13));
    mid.rotation.set(-.07+.06*Math.sin(time*1.8)-.46*amount,.035*Math.cos(time*2.1)+.43*amount,-.12*amount);
    tail.rotation.set(.12*Math.sin(time*1.8-.5)-.49*amount,.13*Math.cos(time*1.98-.6)+.52*amount,.14*amount);
  }
  return {meleeSocket:tail.getObjectByName('RodContact'),animateRod};
}
