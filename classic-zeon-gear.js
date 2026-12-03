import {geometryTools} from './campaign-suits.js';

// All fittings use suit-local metres. Each rigid assembly has one shared geometry and one paint pass.
const workshops=new WeakMap();
const face=[Math.PI/2,0,0],side=[0,0,Math.PI/2],TAU=Math.PI*2;
const rubber=0x252a2e,iron=0x454b50,steel=0x788186,edge=0xa8ada4,brass=0xb59a62;
const blue=0x5699c4,blueEdge=0x76afd0,deepBlue=0x31668a,navy=0x243d58;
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
// Keep the blue biceps from the source mesh while replacing the separate original pauldron castings.
function preserveBiceps(T,arm){
  const plates=arm.getObjectByName(arm.name+'Plates');
  plates?.traverse(mesh=>{
    if(!mesh.isMesh||mesh.material.name!=='Armor paint')return;
    const source=mesh.geometry,attr=source.getAttribute('position'),index=source.index.array;
    const linked=Int32Array.from({length:attr.count},(_,i)=>i),weld=new Map();let bottom=0;
    function root(i){while(linked[i]!==i){linked[i]=linked[linked[i]];i=linked[i];}return i;}
    for(let i=0;i<attr.count;i++){
      const x=Math.round(attr.getX(i)*100),y=Math.round(attr.getY(i)*100),z=Math.round(attr.getZ(i)*100),key=x+','+y+','+z;
      if(weld.has(key))linked[i]=weld.get(key);else weld.set(key,i);
      if(attr.getY(i)<attr.getY(bottom))bottom=i;
    }
    for(let i=0;i<index.length;i+=3){const r=root(index[i]);linked[root(index[i+1])]=r;linked[root(index[i+2])]=r;}
    const keep=[],bicep=root(bottom);
    for(let i=0;i<index.length;i+=3)if(root(index[i])===bicep)keep.push(index[i],index[i+1],index[i+2]);
    const geo=new T.BufferGeometry();for(const [key,buf] of Object.entries(source.attributes))geo.setAttribute(key,buf);geo.setIndex(keep);geo.computeBoundingSphere();mesh.geometry=geo;
  });
}
function shoulder(T,p,s){
  const x=s*.17;
  p.hull(navy,[x,-.16,-.03],[[-1.16,1.24,1.36],[-1.02,1.69,1.68],[-.73,1.72,1.73],[-.45,1.47,1.52]],2.22,[0,0,-s*.12]);
  p.hull(blue,[x,-.05,-.03],[[-1.04,1.63,1.68],[-.94,1.76,1.79],[-.75,1.79,1.82],[-.23,1.72,1.76],[.25,1.58,1.62],[.65,1.35,1.37],[.99,.99,1.00],[1.19,.64,.66],[1.27,.24,.29]],2.08,[0,0,-s*.12]);
  // The main horn grows outward before hooking back; the fore and aft studs are shorter and flatter.
  const main=[[s*.56,.70,-.14],[s*1.08,1.17,-.19],[s*1.60,1.77,-.23],[s*1.86,2.44,-.31],[s*1.75,3.10,-.42],[s*1.48,3.54,-.56]];
  swept(T,p,deepBlue,main.slice(0,2),[.65,.52],5,22);swept(T,p,blue,main,[.56,.51,.36,.22,.10,.014],22,22);
  for(const d of [-1,1]){
    const start=[s*.27,.05,d*1.41],mount=[s*.37,.24,d*1.66],tip=[s*.54,.66,d*2.22];
    swept(T,p,deepBlue,[start,mount],[.41,.35],5,18);swept(T,p,blueEdge,[mount,[s*.46,.41,d*1.95],tip],[.31,.20,.016],9,18);
  }
}
function goufHand(T,p){
  p.disk(rubber,[0,-.09,0],.39,.52);p.hull(deepBlue,[0,-.65,.10],[[-.58,.66,.58],[-.42,.72,.64],[.25,.61,.53],[.42,.46,.42]],3.55);
  p.plate(blue,[0,-.65,.52],[[-.57,.29],[.43,.36],[.61,.13],[.55,-.32],[-.51,-.37],[-.65,-.10]],.115,.047);
  const fingers=[[-.55,.12,2.14],[-.20,.22,2.36],[.16,.23,2.46],[.52,.14,2.28]];
  for(const [x,z,length] of fingers){
    p.bar(iron,[x,-1.03,z],[x,-length+.35,z+.028],.192);
    p.disk(blue,[x,-1.24,z],.204,.34);p.disk(blue,[x,-1.73,z+.02],.19,.32);
    p.disk(rubber,[x,-1.51,z+.01],.188,.076);nozzle(T,p,[x,-length+.35,z+.028],[0,-1,0],.19,.35,blue);
  }
  const a=[-.57,-.58,.37],b=[-.89,-1.08,.64],c=[-.85,-1.65,.75];
  p.ell(iron,a,[.24,.24,.25]);p.bar(deepBlue,a,b,.23);p.bar(blue,b,c,.193);nozzle(T,p,c,[.06,-1,.16],.185,.33,blue);
}
function wrapCable(T,p,pts,radii){
  const path=swept(T,p,0x51545a,pts,radii,22,12),v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3();
  const total=path.getLength(),n=Math.floor(total/.34);
  for(let i=0;i<n;i++){
    const t=(i+.41)/n,r=T.MathUtils.lerp(radii[0],radii.at(-1),t);path.getPointAt(t,v);const tangent=path.getTangentAt(t);
    a.copy(v).addScaledVector(tangent,-.052);b.copy(v).addScaledVector(tangent,.052);p.bar(i%5===0?steel:0x62636b,a.toArray(),b.toArray(),r*1.085);
  }
}
function goufTorso(T,p){
  // Sloped twin grilles follow the original upper-chest casting down to the cockpit seam.
  for(const sign of [-1,1]){
    const x=sign*.79,grille=[[-.56,-.49],[.51,-.49],[.63,.32],[.42,.52],[-.37,.55],[-.63,.30]];
    p.plate(0x34465a,[x,2.49,1.63],grille,.16,.055,[-.28,0,sign*.035]);
    p.plate(0x182a37,[x,2.48,1.80],grille.map(([x,y])=>[x*.84,y*.77]),.065,.026,[-.28,0,sign*.035]);
    for(let i=0;i<4;i++){
      const y=2.21+i*.183,z=1.90-(y-2.48)*.285;
      p.box(0x415364,[x,y,z],[.81-i*.014,.061,.12],[-.42,0,sign*.035]);
    }
  }
  p.plate(0x275283,[-.06,.77,1.59],[[-.52,-.63],[.51,-.63],[.64,.28],[.41,.74],[-.42,.74],[-.63,.28]],.11,.045,[-.12,0,0]);
  p.plate(0xc99649,[-.06,.50,1.726],[[-.31,-.11],[.30,-.11],[.34,.10],[-.33,.10]],.035,.014,[-.12,0,0]);
  // The original grey frame supports the welded rectangular pack, its side pipes and aft nozzles.
  p.hull(0x353f4b,[-.07,1.76,-2.21],[[-1.52,1.46,.48],[-1.30,1.72,.66],[1.14,1.73,.68],[1.54,1.46,.52]],4.8);
  for(const sign of [-1,1]){
    const x=-.07+sign*.77;
    p.hull(0x525e6d,[x,1.91,-2.66],[[-1.06,.62,.32],[-.90,.69,.45],[.83,.67,.43],[1.14,.54,.29]],4);
    for(let i=0;i<4;i++)p.box(0x26313a,[x,1.83+i*.20,-3.095],[.85,.083,.071],[-.18,0,0]);
    nozzle(T,p,[x,.52,-2.44],[0,-.74,-.67],.56,.81,0x606c79);
  }
  p.box(0x77818b,[-.07,2.08,-2.96],[.17,1.43,.12]);
}
function prepareGouf(T,group){
  fitting(T,group.getObjectByName('Chest'),'Gouf armored grilles and thruster pack',p=>goufTorso(T,p));
  for(const [name,s] of [['LArm',1],['RArm',-1]]){
    const arm=group.getObjectByName(name);preserveBiceps(T,arm);fitting(T,arm,'Gouf '+name+' cast pauldron',p=>shoulder(T,p,s));
  }
  const hand=group.getObjectByName('LHand');hand.getObjectByName('LHandPlates')?.removeFromParent();fitting(T,hand,'Five-barrel left manipulator',p=>goufHand(T,p));
  const gun=group.getObjectByName('Gun'),muzzle=group.getObjectByName('Muzzle');muzzle.position.set(.16,-2.47,.258).sub(gun.position);muzzle.rotation.x=Math.PI/2;
  const wrist=group.getObjectByName('RForearm');
  const mount=pivot(T,wrist,'HeatRodBase',[-.43,-1.75,.94]);
  const A=[[-.00,.00,.00],[-.28,-.31,.41],[-.73,-.66,.99],[-1.26,-1.03,1.56],[-1.82,-1.35,2.01]];
  fitting(T,mount,'Heat rod armored feeder',p=>{wrapCable(T,p,A,[.255,.179]);});
  const mid=pivot(T,mount,'HeatRodElbow',A.at(-1));const B=[[0,0,0],[-.79,-.38,.49],[-1.47,-.75,1.0],[-1.84,-1.19,1.64],[-2.01,-1.55,2.23]];
  fitting(T,mid,'Heat rod articulated body',p=>wrapCable(T,p,B,[.184,.137]));
  const tail=pivot(T,mid,'HeatRodTipJoint',B.at(-1));const C=[[0,0,0],[-.10,-.44,.65],[.05,-.68,1.25],[.47,-.68,1.88],[.98,-.45,2.33],[1.48,-.08,2.61]];
  fitting(T,tail,'Heat rod tapered tip',p=>{wrapCable(T,p,C,[.142,.067]);p.ell(steel,C.at(-1),[.073,.069,.088]);});pivot(T,tail,'RodContact',C.at(-1));
  const shield=group.getObjectByName('Gouf forearm shield');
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
