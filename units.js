import { enemyMotion } from './enemy-motion.js';
import { sculptedCampaignSuit, attachFieldEquipment, loadSurfaceBake } from './campaign-suits.js';
import { applyZeonMarkings } from './zeon-markings.js';
import { createSpaceEnemy } from './space-enemies.js';

// Red Zaku by wintrez, CC BY 4.0. Game adaptation includes field paint, mobile optics and articulated hard-surface parts.
let zakuArt;
const assetJobs=new Map();
const campaignModels=new Map();
let createEarlyZeon;
const earlyKinds=new Set(['zaku-i','gogg','acguy']);
const paintedKinds=new Set(['gyan','gelgoog','char-gelgoog','zgok','char-zgok']);
const alias={green:'zaku',red:'char-zaku',commander:'char-zaku','zaku-ii':'zaku',zaku2:'zaku'};

async function loadFieldModel(THREE,loader,key) {
  if(key==='surface'){await loadSurfaceBake();return;}
  if(key==='early'){({createEarlyZeon}=await import('./early-zeon-suits.js'));return;}
  const gltf=await loader.loadAsync(new URL('./assets/'+key+'.glb',import.meta.url).href);
  if(key!=='zaku'){
    attachFieldEquipment(THREE,gltf.scene,key);
    applyZeonMarkings(THREE,gltf.scene,key);
    campaignModels.set(key,gltf.scene);return;
  }
    const variants = gltf.parser.json.materials;
    const green = await gltf.parser.getDependency('material', variants.findIndex(m => m.name === 'ArmorGreen'));
    let cable;
    gltf.scene.traverse(node => {
      if (!node.isMesh) return;
      node.castShadow = true;
      node.receiveShadow = true;
      if (node.material.name === 'Hose') cable = node.material;
    });
    if (!green || !cable || !gltf.scene.getObjectByName('MonoEyeScanner')) throw new Error('Incomplete MS-06 optics or paint');
    applyZeonMarkings(THREE,gltf.scene,'zaku');
    green.vertexColors=true;
    const greenCable = cable.clone();
    greenCable.color.setRGB(.23,.31,.18);
    zakuArt = {scene:gltf.scene,green,greenCable,
      nozzle:new THREE.ConeGeometry(.31,1.55,16,1,true),
      flame:new THREE.MeshBasicMaterial({color:0x89d1ff,transparent:true,opacity:.56,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false})};
}

// An episode requests just the rigs used by its roster. Variants share one asset job.
export function preloadZaku(THREE,loader,kinds){
  const keys=new Set();
  for(const value of kinds??['zaku','dom','gouf','gyan','zaku-i']){
    const name=typeof value==='string'?value:value?.kind,kind=alias[name]||name;
    if(kind==='zaku'||kind==='char-zaku')keys.add('zaku');
    else if(kind==='dom'||kind==='rick-dom')keys.add('dom');
    else if(kind==='gouf')keys.add('gouf');
    else if(paintedKinds.has(kind))keys.add('surface');
    else if(earlyKinds.has(kind))keys.add('early');
  }
  const jobs=[];
  for(const key of keys){
    if(!assetJobs.has(key))assetJobs.set(key,loadFieldModel(THREE,loader,key).then(()=>true).catch(error=>{
      assetJobs.delete(key);console.warn('Mobile suit asset unavailable: '+key,error);return false;
    }));
    jobs.push(assetJobs.get(key));
  }
  return Promise.all(jobs).then(results=>results.every(Boolean));
}

function createDetailedZaku(T, red) {
  const scene=zakuArt.scene.clone(true), group=new T.Group();
  group.name=red?'MS-06S Zaku II Commander':'MS-06F Zaku II';
  group.add(scene);
  if (!red) scene.scale.setScalar(1.085);
  const joint={};
  for (const name of ['Hip','Chest','Head','MonoEyeScanner','CommanderFin','LArm','RArm','LForearm','RForearm','LHand','RHand','LThigh','RThigh','LShin','RShin','LFoot','RFoot','Gun','Muzzle']) joint[name]=scene.getObjectByName(name);
  joint.CommanderFin.visible=red;
  if(!red) scene.traverse(node=>{
    if (!node.isMesh) return;
    if(node.material.name==='ArmorRed') node.material=zakuArt.green;
    if(node.material.name==='Hose') node.material=zakuArt.greenCable;
  });
  const jets=[];
  for (const side of [-1,1]) {
    const socket=new T.Group();
    socket.name='BackpackExhaust';socket.userData.combatFx=true;
    socket.position.set(side*.58,.95,-2.73);socket.rotation.x=.34;joint.Chest.add(socket);
    const plume=new T.Mesh(zakuArt.nozzle,zakuArt.flame);
    plume.position.y=-.77;plume.rotation.z=Math.PI;plume.renderOrder=3;plume.userData.combatFx=true;
    socket.add(plume);jets.push(socket);socket.visible=false;
  }
  return {group,muzzle:joint.Muzzle,meleeSocket:joint.LHand,update:enemyMotion(joint,red?'char-zaku':'zaku',jets)};

}

// Original MS-06 exterior and rigid animation rig. Geometry is shared between units of each color.
export function createUnits(T) {
  const cache = new Map();
  const standard = new T.MeshStandardMaterial({vertexColors:true, roughness:0.59, metalness:0.31});
  const eyeLight = new T.MeshBasicMaterial({color:0xff59a9, toneMapped:false});
  const eyeCore = new T.MeshBasicMaterial({color:0xffd7ed, toneMapped:false});
  const primitive = {
    cube: new T.BoxGeometry(1,1,1), sphere: new T.SphereGeometry(1,24,16),
    cylinder: new T.CylinderGeometry(1,1,1,22), spike:new T.ConeGeometry(1,1,24),
  };
  const green = {main:0x738866, light:0x929f79, dark:0x424f39, edge:0xa6af88};
  const commander = {main:0xaf6968, light:0xc4837b, dark:0x734446, edge:0xd09887};
  const frame=0x343b3c, rubber=0x242b29, inner=0x474d47, steel=0x787e74;
  const ink=0xeee4bd, caution=0xc88f46;
  const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), up=v(0,1,0);

  // Radiused elliptical sections form bell-bottom greaves, helmets and press-formed armor plates.
  function form(rows, shape=2, count=32) {
    const verts=[], indices=[], profile = value => Math.sign(value)*Math.pow(Math.abs(value),2/shape);
    for(const [y,rx,rz,z=0,x=0] of rows) {
      for(let i=0;i<count;i++){const a=i/count*Math.PI*2;verts.push(x+rx*profile(Math.cos(a)),y,z+rz*profile(Math.sin(a)));}
    }
    for(let j=0;j<rows.length-1;j++)for(let i=0;i<count;i++){
      const a=j*count+i,b=j*count+(i+1)%count;
      indices.push(a,a+count,b,b,a+count,b+count);
    }
    for (const end of [0,rows.length-1]) {
      const [y,, ,z=0,x=0]=rows[end], center=verts.length/3;
      verts.push(x,y,z);
      for(let i=0;i<count;i++){
        const a=end*count+i,b=end*count+(i+1)%count;
        if(end) indices.push(center,b,a);else indices.push(center,a,b);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    g.setIndex(indices);g.computeVertexNormals();
    return g;
  }
  function design(isRed) {
    const p=isRed?commander:green, colors=new Map(), bones=new Map(), jointOrder=[];
    const pos=v(),norm=v(), transform=new T.Object3D(), normals=new T.Matrix3();
    function joint(name,parent,location) {
      bones.set(name,{name,parent,location,pos:[],normal:[],color:[],idx:[]}); jointOrder.push(name);
      return bones.get(name);
    }
    function put(b,g,color,at=[0,0,0],size=[1,1,1],rot=[0,0,0],quat=null) {
      transform.position.fromArray(at);transform.scale.fromArray(size);
      if(quat)transform.quaternion.copy(quat);else transform.rotation.fromArray(rot);
      transform.updateMatrix();normals.getNormalMatrix(transform.matrix);
      if(!colors.has(color))colors.set(color,new T.Color(color));
      const c=colors.get(color),offset=b.pos.length/3,pp=g.attributes.position,nn=g.attributes.normal;
      for(let i=0;i<pp.count;i++){
        pos.fromBufferAttribute(pp,i).applyMatrix4(transform.matrix);norm.fromBufferAttribute(nn,i).applyMatrix3(normals).normalize();
        b.pos.push(pos.x,pos.y,pos.z);b.normal.push(norm.x,norm.y,norm.z);b.color.push(c.r,c.g,c.b);
      }
      for(const i of g.index.array)b.idx.push(i+offset);
    }
    const box=(b,col,xyz,sz,rot)=>put(b,primitive.cube,col,xyz,sz,rot);
    const oval=(b,col,xyz,sz,rot)=>put(b,primitive.sphere,col,xyz,sz,rot);
    const cyl=(b,col,xyz,sz,rot)=>put(b,primitive.cylinder,col,xyz,sz,rot);
    const skin=(b,col,xyz,rows,squareness=2,rot)=>put(b,form(rows,squareness),col,xyz,[1,1,1],rot);
    function segment(b,col,a,c,r,geo=primitive.cylinder) {
      const dv=v().fromArray(c).sub(v().fromArray(a));const len=dv.length();
      const mid=v().fromArray(a).addScaledVector(dv,.5);
      put(b,geo,col,mid.toArray(),[r,len,r],[0,0,0],new T.Quaternion().setFromUnitVectors(up,dv.normalize()));
    }
    function hose(b,pts,r,n) {
      const curve=new T.CatmullRomCurve3(pts.map(a=>v().fromArray(a)));
      put(b,new T.TubeGeometry(curve,n*2,r*.72,10,false),rubber);
      for(let i=0;i<n;i++){
        const t=(i+.45)/n,axis=curve.getTangentAt(t).normalize(),center=curve.getPointAt(t);
        put(b,primitive.cylinder,i%5===0?p.dark:p.main,center.toArray(),[r,curve.getLength()/n*.84,r],[0,0,0],
          new T.Quaternion().setFromUnitVectors(up,axis));
      }
    }
    // A seven-segment stencil is baked into the shield geometry to avoid another texture draw.
    function serial(b,x,y,z,s) {
      const lines=[[0,.65,.44,.08],[.21,.35,.075,.57],[.21,-.33,.075,.55],[0,-.65,.44,.08],[-.21,-.33,.075,.55],[-.21,.35,.075,.57],[0,0,.44,.08]];
      for(const [digit,mask] of [[0,[0,1,2,3,4,5]],[1,[0,2,3,4,5,6]]]){
        for(const i of mask){const [dx,dy,w,h]=lines[i];box(b,ink,[x+(digit*.64+dx)*s,y+dy*s,z],[w*s,h*s,.014]);}
      }
    }

    const hips=joint('Hip',null,[0,9.1,0]);
    skin(hips,rubber,[0,.23,0],[[-.7,1.43,.79],[-.35,1.83,.98],[.42,1.61,.92],[.64,1.4,.8]],3.0);
    skin(hips,p.dark,[0,.45,.08],[[-.22,1.98,1.03],[-.05,2.04,1.1],[.3,2.0,1.04],[.45,1.72,.95]],3.4);
    for(const s of [-1,1]){
      skin(hips,p.main,[s*.91,-.35,.93],[[-.97,.58,.15,.2,s*.14],[-.78,.79,.25,.19,s*.09],[.48,.64,.21],[.62,.47,.14]],3.5,[-.09,0,-s*.12]);
      skin(hips,p.main,[s*1.75,-.34,-.01],[[-.95,.28,.84,0,s*.24],[-.66,.45,.96,0,s*.18],[.38,.38,.86],[.55,.2,.69]],3.4);
      box(hips,p.edge,[s*1.04,-.81,1.40],[.46,.06,.02],[0,0,-s*.12]);
      skin(hips,p.dark,[s*.86,-.35,-.87],[[-.79,.75,.2,-.18],[.44,.65,.23]],3.3);
    }
    skin(hips,p.main,[0,-.17,1.14],[[-.67,.29,.19,.09],[-.35,.43,.26],[.33,.47,.21],[.53,.31,.13]],3.0);
    const torso=joint('Chest','Hip',[0,1.24,0]);
    skin(torso,frame,[0,.65,0],[[-1.02,1.23,.87],[-.85,1.51,1.01],[1.07,1.69,1.10],[1.33,1.32,.86]],3);
    skin(torso,p.dark,[0,2.24,0],[[-1.48,1.60,1.01],[-1.25,1.99,1.19],[.06,2.38,1.35],[.73,2.27,1.16],[1.02,1.74,1.01]],3.1);
    skin(torso,frame,[0,1.84,1.03],[[-.95,.97,.25,.11],[-.72,1.07,.28,.09],[.86,.82,.43],[1.12,.66,.31]],3.25,[-.10,0,0]);
    for(const s of [-1,1]){
      skin(torso,p.main,[s*1.53,2.17,.91],[[-1.03,.49,.25,.07],[-.72,.63,.43,.13],[.62,.74,.48,-.05],[1.10,.51,.33,-.28]],3.15,[0,s*.18,-s*.085]);
      box(torso,p.dark,[s*1.53,1.96,1.49],[.76,.047,.027],[0,s*.23,0]);
      for(let i=0;i<3;i++)box(torso,inner,[s*1.60,2.55+i*.11,1.36-i*.008],[.55,.055,.12],[0,s*.20,0]);
      hose(torso,[[s*.42,.15,1.20],[s*1.45,.19,1.27],[s*1.95,.38,.67],[s*2.06,1.06,-.27],[s*1.62,1.68,-1.06]],.23,14);
    }
    for(let i=0;i<3;i++)box(torso,steel,[0,1.12+i*.19,1.47],[.94-i*.08,.045,.025]);
    skin(torso,p.dark,[0,2.02,-1.2],[[-1.14,1.14,.55],[-.83,1.38,.69],[.86,1.37,.71],[1.04,1.14,.52]],3.8);
    for(const s of [-1,1]){
      skin(torso,frame,[s*.77,1.37,-1.72],[[-1.08,.46,.51],[-.93,.58,.58],[-.47,.39,.42],[.23,.37,.40]],2.0,[.17,0,0]);
      cyl(torso,steel,[s*.77,.39,-1.91],[.46,.15,.45]);cyl(torso,rubber,[s*.77,.29,-1.91],[.34,.08,.32]);
    }
    const head=joint('Head','Chest',[0,3.02,.04]);
    cyl(head,rubber,[0,.1,0],[.66,.48,.61]);
    skin(head,p.main,[0,0,0],[[.05,.75,.6],[.36,1.04,.8],[.74,1.04,1.01,-.03],[1.04,.96,.95,-.07]],2.35);
    skin(head,0x14191c,[0,0,0],[[.78,1.034,.97],[.85,1.091,1.025],[1.19,1.097,1.02],[1.26,1.03,.98]],2.1);
    skin(head,p.main,[0,0,0],[[1.24,1.15,1.10,.025],[1.32,1.17,1.1],[1.57,1.02,.99,-.04],[1.79,.78,.77,-.075],[1.95,.49,.52,-.09],[2.025,.21,.26,-.095],[2.04,.04,.06,-.10]],2.0);
    skin(head,p.dark,[0,.17,.74],[[.03,.43,.35],[.27,.56,.63,.12],[.53,.45,.74,.11],[.66,.32,.58]],3.1);
    cyl(head,inner,[0,.52,1.54],[.265,.15,.265],[Math.PI/2,0,0]);cyl(head,rubber,[0,.52,1.62],[.172,.025,.172],[Math.PI/2,0,0]);
    for(const s of [-1,1]){
      hose(head,[[s*.40,.52,1.25],[s*.79,.52,1.10],[s*1.01,.56,.48],[s*1.07,.64,-.28],[s*.89,.67,-.68]],.14,12);
      box(head,p.dark,[s*1.01,.99,-.20],[.095,.41,.095]);
      cyl(head,p.dark,[s*.91,.68,-.43],[.25,.13,.25],[0,0,Math.PI/2]);
    }
    if(isRed){
      skin(head,p.dark,[0,1.60,-.05],[[0,.15,.17],[.38,.10,.16,.02],[1.15,.033,.08,-.19],[1.30,.012,.019,-.24]],2.7);
      box(head,caution,[0,1.91,.15],[.12,.18,.035]);
    }
    for(const [side,s] of [['L',1],['R',-1]]) {
      const thigh=joint(side+'Thigh','Hip',[s*1.10,-.24,.02]);
      oval(thigh,frame,[0,-.27,0],[.62,.64,.62]);
      skin(thigh,p.light,[0,0,0],[[-3.04,.63,.64,.08],[-2.76,.78,.77,.07],[-1.27,1.02,.86],[-.61,.98,.77],[-.32,.73,.60]],2.65);
      skin(thigh,p.dark,[0,-1.63,-.67],[[-.72,.34,.21],[.62,.5,.22]],3);
      const shin=joint(side+'Shin',side+'Thigh',[s*.12,-3.19,.03]);
      cyl(shin,frame,[0,.03,0],[.64,1.65,.64],[0,0,Math.PI/2]);
      cyl(shin,steel,[s*.85,.03,0],[.42,.11,.42],[0,0,Math.PI/2]);
      skin(shin,p.dark,[0,.02,.42],[[-.63,.57,.42],[.07,.74,.57,.15],[.72,.62,.51],[.86,.45,.30]],3.0);
      skin(shin,p.main,[0,0,0],[[-3.98,1.01,.98],[-3.85,1.11,1.04],[-3.56,1.15,1.07],[-2.92,1.10,1.10,-.07],[-1.73,.90,.98,-.10],[-1.04,.70,.74],[-.55,.55,.57]],2.45);
      skin(shin,p.dark,[0,0,0],[[-3.78,1.145,1.077],[-3.68,1.16,1.08]],2.45);
      hose(shin,[[s*.61,-.08,-.19],[s*.93,-.46,-.18],[s*1.01,-1.05,-.14],[s*.90,-1.64,-.05]],.18,9);
      box(shin,inner,[0,-2.68,1.005],[.64,.075,.035]);
      box(shin,p.edge,[0,-3.14,1.075],[.72,.055,.035]);
      const foot=joint(side+'Foot',side+'Shin',[0,-4.03,0]);
      skin(foot,rubber,[0,0,0],[[-1.64,.90,1.36,.44],[-1.55,1.04,1.56,.51],[-1.28,1.07,1.56,.53],[-1.19,1.0,1.43,.49]],3.5);
      skin(foot,p.dark,[0,0,0],[[-1.24,1.01,1.51,.52],[-1.11,1.07,1.56,.56],[-.88,1.03,1.51,.56],[-.64,.91,1.31,.44],[-.37,.75,.95,.23],[-.21,.62,.59,.06]],3.0);
      skin(foot,p.main,[0,-.3,0],[[-.56,.82,1.25,.55],[-.43,.85,1.27,.55],[-.24,.78,1.11,.49],[-.06,.62,.76,.35]],3.0);
      for(let i=0;i<3;i++)box(foot,frame,[0,-1.38,1.79+i*.085],[1.5,.13,.035]);

      const arm=joint(side+'Arm','Chest',[s*2.18,2.57,-.01]);
      oval(arm,frame,[s*.18,.02,0],[.89,.80,.77]);
      skin(arm,p.light,[s*.20,-.23,0],[[-2.12,.58,.66],[-1.97,.73,.71],[-.55,.72,.71],[-.32,.60,.61]],2.85);
      if(s>0){
        skin(arm,p.dark,[s*.30,.17,0],[[-.95,1.33,1.16],[-.80,1.39,1.20],[-.7,1.32,1.15]],2);
        skin(arm,p.main,[s*.32,.17,0],[[-.76,1.37,1.19],[-.60,1.36,1.17],[-.12,1.29,1.14],[.36,1.10,1.01],[.69,.79,.77],[.91,.33,.35],[.94,.06,.08]],2);
        for(const [a,c,rad] of [[[.51,.80,.02],[.83,1.86,.00],.31],[[1.18,.23,.42],[2.11,.68,.70],.32],[[1.01,.12,-.55],[1.65,.51,-1.14],.29]]){
          segment(arm,p.dark,[a[0]-.1,a[1]-.1,a[2]],a,rad*1.14);
          segment(arm,p.light,a,c,rad,primitive.spike);
        }
      }else{
        skin(arm,p.dark,[-.45,0,0],[[-.76,.82,.83],[-.39,1.08,.92],[.46,.88,.83],[.63,.69,.62]],3.8);
        const at=[-1.04,-1.21,.03], rr=[0,0,-.10];
        skin(arm,frame,at,[[-2.16,.27,.95],[-2.02,.37,1.08],[1.84,.37,1.08],[2.05,.29,.98]],4.9,rr);
        skin(arm,p.main,[-1.23,-1.18,.03],[[-2.07,.24,.89],[-1.84,.32,1.06],[1.77,.32,1.06],[1.97,.21,.91]],4.8,rr);
        box(arm,p.light,[-.79,.76,.00],[1.65,.42,1.92],[0,0,.05]);
        serial(arm,-1.27,-.45,1.087,.48);
        for(let k=0;k<2;k++)box(arm,ink,[-1.27,-2.65+k*.16,1.04],[.40,.055,.021],[0,0,-.23]);
      }
      const elbow=joint(side+'Forearm',side+'Arm',[s*.22,-2.44,.05]);
      cyl(elbow,frame,[0,.03,0],[.51,1.27,.52],[0,0,Math.PI/2]);
      skin(elbow,p.main,[0,-.09,0],[[-2.05,.56,.58,.12],[-1.87,.66,.69,.12],[-.61,.81,.84],[-.28,.69,.69],[-.17,.52,.51]],3.1);
      oval(elbow,p.dark,[s*.51,-.85,0],[.30,.49,.52]);
      for(let i=0;i<3;i++)box(elbow,frame,[0,-.82-i*.18,.808-i*.022],[.55,.05,.035]);
      const hand=joint(side+'Hand',side+'Forearm',[0,-2.05,.14]);
      cyl(hand,frame,[0,.02,0],[.39,.35,.42]);oval(hand,inner,[0,-.42,.06],[.60,.60,.46]);
      for(let i=0;i<4;i++)oval(hand,frame,[(i-1.5)*.24,-.70,.29],[.145,.31,.19]);
      oval(hand,steel,[s*-.48,-.40,.39],[.19,.36,.19],[.43,0,s*.31]);
    }
    const gun=joint('Gun','RHand',[0,-.42,.33]);
    // The prop follows the articulated firing arm. Its local +Z is the muzzle direction.
    skin(gun,frame,[0,.25,.99],[[-.33,.34,1.42],[-.23,.48,1.66],[.11,.51,1.69],[.48,.38,1.45]],3.6);
    box(gun,rubber,[0,-.12,.30],[.37,.72,.40],[.24,0,0]);
    cyl(gun,inner,[0,.72,.96],[.65,.32,.69]);
    cyl(gun,steel,[0,.89,.96],[.57,.10,.60]);
    cyl(gun,frame,[0,.24,3.17],[.23,1.87,.23],[Math.PI/2,0,0]);
    cyl(gun,inner,[0,.25,3.04],[.36,1.20,.36],[Math.PI/2,0,0]);
    for(let i=0;i<5;i++)cyl(gun,frame,[0,.25,2.61+i*.18],[.37,.07,.37],[Math.PI/2,0,0]);
    cyl(gun,steel,[0,.24,4.04],[.25,.34,.25],[Math.PI/2,0,0]);
    cyl(gun,rubber,[0,.24,4.22],[.15,.035,.15],[Math.PI/2,0,0]);
    for(const b of bones.values()) {
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(b.pos,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(b.normal,3));
      g.setAttribute('color',new T.Float32BufferAttribute(b.color,3));
      g.setIndex(b.idx);g.computeBoundingSphere();
      b.geometry=g;delete b.pos;delete b.normal;delete b.color;delete b.idx;
    }
    return {bones,jointOrder};
  }
  function createZaku(variant='green') {
    if (zakuArt) return createDetailedZaku(T,variant==='commander'||variant==='red');
    const red=variant==='commander'||variant==='red', key=red?'red':'green';
    if(!cache.has(key)) cache.set(key,design(red));
    const {bones,jointOrder}=cache.get(key), group=new T.Group(), joints={};
    group.name=red?'MS-06S Zaku II Commander':'MS-06F Zaku II';
    // The local toes intersect y=0 in the neutral pose, including the animated sole.
    const scaleRoot=new T.Group();group.add(scaleRoot);
    const top=red?16.26:15.4;
    scaleRoot.scale.setScalar(17.5/top);
    for(const name of jointOrder){
      const b=bones.get(name), n=new T.Mesh(b.geometry,standard);
      n.castShadow=true;n.receiveShadow=true;n.name=name;n.position.fromArray(b.location);
      (b.parent?joints[b.parent]:scaleRoot).add(n);joints[name]=n;
    }
    const eyeMount=new T.Group();eyeMount.name='MonoEyeScanner';eyeMount.position.y=1.035;joints.Head.add(eyeMount);
    const eye=new T.Mesh(primitive.sphere,eyeLight);eye.scale.set(.20,.17,.095);eye.position.z=1.045;eyeMount.add(eye);
    const glint=new T.Mesh(primitive.sphere,eyeCore);glint.scale.set(.105,.078,.065);glint.position.set(-.018,0,1.104);eyeMount.add(glint);
    const muzzle=new T.Object3D();muzzle.name='Muzzle';muzzle.position.set(0,.24,4.25);joints.Gun.add(muzzle);
    joints.MonoEyeScanner=eyeMount;
    return {group,muzzle,meleeSocket:joints.LHand,update:enemyMotion(joints,red?'char-zaku':'zaku')};

  }
  const heights={'zaku-i':17.5,gogg:18.3,acguy:19.2,'zaku':17.5,'char-zaku':17.5,gouf:18.2,dom:18.6,'rick-dom':18.6,zgok:16.8,'char-zgok':16.8,gelgoog:19.2,'char-gelgoog':19.2,gyan:19.9,elmeth:20,zeong:17.3,'big-zam':59.6,'brau-bro':40.2,adzam:25,grabro:26,bigro:24,zakrello:14};
  const spaceKinds=new Set(['elmeth','zeong','big-zam','brau-bro','adzam','grabro','bigro','zakrello']);
  function namedRig(group) {
    const names=['Hip','Chest','Head','MonoEyeScanner','LArm','RArm','LForearm','RForearm','LHand','RHand','LThigh','RThigh','LShin','RShin','LFoot','RFoot','Gun','Muzzle','MeleeSocket'];
    return Object.fromEntries(names.map(name=>[name,group.getObjectByName(name)]));
  }
  let heatSword, spacePack;
  function attachRickDomPacks(joint) {
    if(!spacePack){
      spacePack=new T.Group();
      const metal=new T.MeshStandardMaterial({color:0x42434b,metalness:.61,roughness:.42});
      const lip=new T.MeshStandardMaterial({color:0x8b839a,metalness:.66,roughness:.37});
      const liner=new T.MeshStandardMaterial({color:0x191925,roughness:.68});
      const bell=new T.Mesh(new T.CylinderGeometry(.51,.86,1.32,28),metal);
      const rim=new T.Mesh(new T.TorusGeometry(.79,.085,9,30),lip);rim.rotation.x=Math.PI/2;rim.position.y=-.65;
      const throat=new T.Mesh(new T.CylinderGeometry(.64,.71,.09,24),liner);throat.position.y=-.69;
      spacePack.add(bell,rim,throat);
    }
    const jets=[];
    for(const side of [-1,1]){
      const housing=spacePack.clone(true);housing.name='RickDomBoosterHousing';housing.position.set(side*1.22,.37,-1.35);
      housing.rotation.x=.44;joint.Chest.add(housing);
      if(zakuArt){
        const flame=new T.Group();flame.name='RickDomExhaust';flame.userData.combatFx=true;housing.add(flame);
        const mesh=new T.Mesh(zakuArt.nozzle,zakuArt.flame);mesh.rotation.z=Math.PI;mesh.position.y=-1.61;mesh.userData.combatFx=true;flame.add(mesh);jets.push(flame);
      }
    }
    return jets;
  }
  function attachHeatSword(hand){
    if(!heatSword) {
      heatSword=new T.Group();heatSword.name='Type D heat sword';
      const grip=new T.Mesh(new T.CylinderGeometry(.13,.14,1.05,12),new T.MeshStandardMaterial({color:0x4d5255,metalness:.6,roughness:.48}));
      const guard=new T.Mesh(new T.BoxGeometry(1.0,.18,.26),new T.MeshStandardMaterial({color:0x6a7281,metalness:.65,roughness:.42}));
      guard.position.y=.48;heatSword.add(grip,guard);
      const profile=new T.Shape();profile.moveTo(-.20,.5);profile.lineTo(.20,.5);profile.bezierCurveTo(.19,1.9,.08,4.3,-.44,5.22);profile.lineTo(-.72,5.76);profile.bezierCurveTo(-.49,4.16,-.28,2.42,-.20,.5);
      const burn=new T.Mesh(new T.ExtrudeGeometry(profile,{depth:.11,bevelEnabled:true,bevelSize:.045,bevelThickness:.039,bevelSegments:2,steps:1,curveSegments:12}),new T.MeshStandardMaterial({color:0xdd9e58,emissive:0xda6321,emissiveIntensity:.48,roughness:.43,metalness:.42}));
      heatSword.add(burn);heatSword.rotation.x=1.1;
    }
    const sword=heatSword.clone(true);hand.add(sword);
    const socket=new T.Object3D();socket.name='SwordContact';socket.position.set(-.47,4.45,.05);sword.add(socket);return socket;
  }
  function createEnemy(key='zaku',spec={}) {
    const kind=alias[key]||key;
    if(!Object.hasOwn(heights,kind))throw new Error('Unknown mobile suit: '+kind);
    let unit;
    if(earlyKinds.has(kind)){
      if(!createEarlyZeon)throw new Error('Call preloadZaku before creating '+kind);
      unit=createEarlyZeon(T,kind,spec);
    }else if(spaceKinds.has(kind))unit=createSpaceEnemy(T,kind,spec);
    else if(kind==='zaku'||kind==='char-zaku')unit=createZaku(kind==='zaku'?'green':'commander');
    else if(['gouf','dom','rick-dom'].includes(kind)){
      const source=campaignModels.get(kind==='rick-dom'?'dom':kind);
      if(source){
        const group=source.clone(true),joint=namedRig(group);
        group.name=kind==='gouf'?'MS-07B Gouf':kind==='dom'?'MS-09 Dom':'MS-09R Rick Dom';
        group.traverse(node=>{if(node.isMesh){node.castShadow=true;node.receiveShadow=true;}});
        const meleeSocket=kind==='gouf'?attachHeatSword(joint.MeleeSocket||joint.RHand):(joint.MeleeSocket||joint.LHand);
        const jets=kind==='rick-dom'?attachRickDomPacks(joint):[];
        if(kind==='gouf')joint.Muzzle.rotation.x=Math.PI/2;
        unit={group,muzzle:joint.Muzzle,meleeSocket,update:enemyMotion(joint,kind,jets)};
      }else{
        unit=createZaku('green');
        unit.group.userData.fallback=true;
      }
    }else{
      const built=sculptedCampaignSuit(T,kind);
      applyZeonMarkings(T,built.group,kind);
      if(kind.includes('zgok'))built.muzzle.rotation.x=Math.PI/2;
      unit={group:built.group,muzzle:built.muzzle,meleeSocket:built.meleeSocket,update:enemyMotion(built.joint,kind,built.jets)};
    }
    unit.kind=kind;unit.height=unit.height||heights[kind];unit.hover=spaceKinds.has(kind)&&kind!=='big-zam';
    Object.assign(unit.group.userData,{kind,height:unit.height,hover:unit.hover});
    return unit;
  }
  return {createZaku,createEnemy};
}
