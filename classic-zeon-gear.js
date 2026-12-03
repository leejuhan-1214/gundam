import {geometryTools} from './campaign-suits.js';

// All fittings use suit-local metres. Each rigid assembly has one shared geometry and one paint pass.
const workshops=new WeakMap();
const face=[Math.PI/2,0,0],side=[0,0,Math.PI/2],TAU=Math.PI*2;
const rubber=0x252a2e,iron=0x454b50,steel=0x788186,edge=0xa8ada4,brass=0xb59a62;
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
function swept(T,p,color,points,radii,steps=16,segments=12){
  const curve=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a))),frame=curve.computeFrenetFrames(steps,false),ps=[],ix=[];
  const point=new T.Vector3(),v=new T.Vector3();
  for(let j=0;j<=steps;j++){
    const t=j/steps,f=t*(radii.length-1),k=Math.min(radii.length-2,Math.floor(f)),r=T.MathUtils.lerp(radii[k],radii[k+1],f-k);
    curve.getPointAt(t,point);
    for(let i=0;i<segments;i++){
      const angle=i*TAU/segments;v.copy(point).addScaledVector(frame.normals[j],r*Math.cos(angle)).addScaledVector(frame.binormals[j],r*Math.sin(angle));ps.push(v.x,v.y,v.z);
      if(j<steps){const a=j*segments+i,b=j*segments+(i+1)%segments;ix.push(a,b,a+segments,b,b+segments,a+segments);}
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setIndex(ix);g.computeVertexNormals();p.base.push({geo:g,color,at:[0,0,0],sz:[1,1,1],rot:[0,0,0]});return curve;
}
// Revolved outer lip and return wall leave a real recess around a dark inner surface.
function nozzle(T,p,origin,direction,radius,length,metal=steel,deep=rubber){
  const axis=new T.Vector3(...direction).normalize(),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis);
  const profile=[[.72,0],[.84,.16],[1,.77],[1,.94],[.93,1],[.70,1],[.61,.77],[.54,.37]];
  const geo=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r*radius,y*length)),24);
  p.base.push({geo,color:metal,at:origin,sz:[1,1,1],q});
  const center=new T.Vector3(...origin).addScaledVector(axis,length*.32);
  p.base.push({geo:new T.CylinderGeometry(radius*.56,radius*.51,length*.09,18),color:deep,at:center.toArray(),sz:[1,1,1],q});
}
// The source palm supports four parallel cannon fingers and an offset thumb with bored tips.
function fingerGun(T,p){
  const gunBlue=0x3d628b,collar=0x395474;
  for(const [z,len] of [[-.76,2.15],[-.34,2.36],[.12,2.45],[.56,2.23]]){
    const x=.19;p.bar(iron,[x,-1.03,z],[x,-len+.22,z],.198);
    for(const [y,r] of [[-1.27,.208],[-1.77,.193]])p.disk(gunBlue,[x,y,z],r,.32);
    p.disk(collar,[x,-1.55,z],.20,.10);nozzle(T,p,[x,-len+.32,z],[0,-1,0],.205,.32,gunBlue);
  }
  const a=[.06,-.64,.68],b=[-.07,-1.02,1.07],c=[-.17,-1.52,1.21];
  p.ell(iron,a,[.24,.23,.23]);p.bar(gunBlue,a,b,.225);p.bar(collar,b,c,.195);nozzle(T,p,c,[-.08,-1,.18],.19,.30,gunBlue);
}
function wrapCable(T,p,pts,radii){
  const path=swept(T,p,0x51545a,pts,radii,22,12),v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3();
  const total=path.getLength(),n=Math.floor(total/.34);
  for(let i=0;i<n;i++){
    const t=(i+.41)/n,r=T.MathUtils.lerp(radii[0],radii.at(-1),t);path.getPointAt(t,v);const tangent=path.getTangentAt(t);
    a.copy(v).addScaledVector(tangent,-.052);b.copy(v).addScaledVector(tangent,.052);p.bar(i%5===0?steel:0x62636b,a.toArray(),b.toArray(),r*1.085);
  }
}
function prepareGouf(T,group){
  const head=group.getObjectByName('Head'),eye=group.getObjectByName('MonoEyeScanner');
  const hand=group.getObjectByName('LHand');
  fitting(T,hand,'Five-barrel left manipulator',p=>fingerGun(T,p));
  const gun=group.getObjectByName('Gun'),muzzle=group.getObjectByName('Muzzle');muzzle.position.set(.19,-2.45,.12).sub(gun.position);muzzle.rotation.x=Math.PI/2;
  // Set the travelling camera beneath the commander's brow on the authored head.
  fitting(T,head,'Gouf horizontal visor',p=>{
    p.ell(0x111723,[0,1.39,1.17],[.84,.187,.237]);
    p.hull(0x426084,[0,1.67,1.01],[[-.19,.93,.41],[-.12,.94,.43],[.04,.77,.39],[.17,.38,.24]],2.14);
  });
  const optic=new T.Mesh(new T.SphereGeometry(.135,18,12),new T.MeshBasicMaterial({color:0xff3b88,toneMapped:false}));
  optic.name='Mobile mono-eye lens';optic.position.set(0,.032,1.326);optic.scale.set(1,.85,.42);eye.add(optic);
  const vane=group.getObjectByName('CommanderFin');
  fitting(T,vane,'Gouf command blade',p=>{p.blade(0x3a5c83,[[0,-.30,.00,.166,.16],[0,.10,-.03,.150,.11],[0,.70,-.15,.102,.073],[0,1.26,-.33,.016,.019]]);});
  const shield=group.getObjectByName('Gouf forearm shield');
  if(shield){
    shield.position.set(1.25,-1.18,.19);shield.rotation.set(-.07,.98,-.13,'YXZ');
    const colors=shield.geometry.getAttribute('color');
    for(let i=0;i<colors.count;i++)colors.setXYZ(i,colors.getX(i)*.74,colors.getY(i)*.59,colors.getZ(i)*.81);
    // Fine chips follow the original plate's UVs, with heavier wear along the outer rolled lip.
    const texSize=128,bytes=new Uint8Array(texSize*texSize*4);
    let seed=4167;
    for(let i=0;i<texSize*texSize;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const x=i%texSize,y=Math.floor(i/texSize),n=seed/4294967296,e=Math.min(x,y,texSize-1-x,texSize-1-y);
      const light=n<(e<4?.28:.035)?(.70+n*.22):(.90+.10*n);
      bytes.set([Math.round(245*light),Math.round(249*light),Math.round(255*light),255],i*4);
    }
    const paint=new T.DataTexture(bytes,texSize,texSize);paint.wrapS=paint.wrapT=T.RepeatWrapping;
    paint.magFilter=T.LinearFilter;paint.minFilter=T.LinearMipmapLinearFilter;paint.generateMipmaps=true;paint.colorSpace=T.SRGBColorSpace;paint.needsUpdate=true;
    shield.material=shield.material.clone();shield.material.map=paint;
  }
  const wrist=group.getObjectByName('RForearm');
  const mount=pivot(T,wrist,'HeatRodBase',[-.43,-1.75,.94]);
  const A=[[-.00,.00,.00],[-.28,-.31,.41],[-.73,-.66,.99],[-1.26,-1.03,1.56],[-1.82,-1.35,2.01]];
  fitting(T,mount,'Heat rod armored feeder',p=>{wrapCable(T,p,A,[.255,.179]);});
  const mid=pivot(T,mount,'HeatRodElbow',A.at(-1));const B=[[0,0,0],[-.79,-.38,.49],[-1.47,-.75,1.0],[-1.84,-1.19,1.64],[-2.01,-1.55,2.23]];
  fitting(T,mid,'Heat rod articulated body',p=>wrapCable(T,p,B,[.184,.137]));
  const tail=pivot(T,mid,'HeatRodTipJoint',B.at(-1));const C=[[0,0,0],[-.10,-.44,.65],[.05,-.68,1.25],[.47,-.68,1.88],[.98,-.45,2.33],[1.48,-.08,2.61]];
  fitting(T,tail,'Heat rod tapered tip',p=>{wrapCable(T,p,C,[.142,.067]);p.ell(steel,C.at(-1),[.073,.069,.088]);});pivot(T,tail,'RodContact',C.at(-1));
  // The deactivated heat-sword handle stows on the inside face of the shield.
  if(shield)fitting(T,shield,'Shield sword stowage',p=>{p.bar(iron,[-.39,-1.09,-.29],[-.39,.71,-.29],.14);for(const y of [-.62,-.30,.03,.35])p.disk(rubber,[-.39,y,-.29],.16,.14);p.box(steel,[-.39,.58,-.29],[.69,.12,.24]);});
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
function fieldAxe(T,p){
  const shaft=0x66645b,head=0x70657a,gold=0xd79645;
  p.bar(shaft,[0,-1.52,0],[0,1.91,0],.176);p.bar(rubber,[0,-.78,0],[0,.65,0],.19);
  for(let i=0;i<6;i++)p.disk(0x62615d,[0,-.64+i*.24,0],.194,.068);
  p.disk(steel,[0,-1.51,0],.225,.20);p.disk(brass,[0,1.54,0],.24,.21);
  const axe=[[-.41,1.65],[.25,1.61],[.67,1.78],[1.35,1.56],[1.89,1.23],[1.70,1.87],[1.29,2.38],[.73,2.75],[.12,2.91],[-.33,2.90],[-.54,2.56],[-.45,2.25],[-.24,2.10]];
  p.plate(head,[0,0,-.16],axe,.32,.064);
  p.plate(0xb7814b,[0,0,-.19],[[.19,2.96],[.77,2.82],[1.34,2.43],[1.76,1.92],[1.93,1.26],[1.74,1.48],[1.54,1.90],[1.20,2.29],[.70,2.60],[.20,2.73]],.38,.024);
  p.plate(gold,[0,0,-.20],[[.29,2.91],[.83,2.72],[1.38,2.31],[1.72,1.82],[1.83,1.49],[1.68,1.76],[1.30,2.25],[.78,2.62],[.29,2.79]],.40,.01);
  for(const z of [-.22,.22])p.disk(iron,[0,2.31,z],.28,.10,face);p.disk(steel,[0,2.31,.27],.15,.05,face);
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
  const axe=fitting(T,joint.LHand,'Field heat hawk',p=>fieldAxe(T,p));axe.position.set(.17,-.62,.47);axe.rotation.set(.87,-.24,-.37,'YXZ');
  const tip=pivot(T,axe,'AxeContact',[1.49,2.07,.04]);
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
export function prepareClassicRig(T,group,kind){
  if(kind==='gouf')prepareGouf(T,group);else fitting(T,group.getObjectByName('Chest'),'Compound scattering lens',p=>domPort(T,p));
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
