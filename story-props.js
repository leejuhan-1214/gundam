import {getStoryCarrier} from './ambient-craft.js';
// Mission targets face local +Z. Only their visible fitted meshes can confirm a shot.
const Y_AXIS=[0,1,0],face=[Math.PI/2,0,0];
const paint={navy:0x3d5064,blue:0x7585a0,iron:0x485259,black:0x272e32,metal:0xa4ada9,
  olive:0x788569,deep:0x4e6058,khaki:0xb0ac81,maroon:0x945451,rust:0x975f43,
  chalk:0xe1ddc4,amber:0xedb854,window:0x5f9d9a,red:0xcc6252,burn:0x514139};

function workshop(T){
  const cube=new T.BoxGeometry(),orb=new T.SphereGeometry(1,16,10),tubes=new Map();
  const standard=new T.MeshStandardMaterial({vertexColors:true,metalness:.28,roughness:.55,side:T.DoubleSide});
  const illuminated=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide});
  const xyz=new T.Vector3(),norm=new T.Vector3(),up=new T.Vector3(...Y_AXIS),paintColor=new T.Color();
  const transform=new T.Object3D(),normalMatrix=new T.Matrix3();
  function build(){
    const buf=Array.from({length:2},()=>({p:[],n:[],c:[],i:[]}));
    function add(geo,color,at,size=[1,1,1],rot=[0,0,0],light=false,q){
      const b=buf[+light],start=b.p.length/3,va=geo.attributes.position,na=geo.attributes.normal;
      transform.position.fromArray(at);transform.scale.fromArray(size);if(q)transform.quaternion.copy(q);else transform.rotation.set(...rot);
      transform.updateMatrix();normalMatrix.getNormalMatrix(transform.matrix);paintColor.setHex(color);
      for(let i=0;i<va.count;i++){
        xyz.fromBufferAttribute(va,i).applyMatrix4(transform.matrix);norm.fromBufferAttribute(na,i).applyMatrix3(normalMatrix).normalize();
        b.p.push(xyz.x,xyz.y,xyz.z);b.n.push(norm.x,norm.y,norm.z);b.c.push(paintColor.r,paintColor.g,paintColor.b);
      }
      if(geo.index)for(const i of geo.index.array)b.i.push(start+i);else for(let i=0;i<va.count;i++)b.i.push(start+i);
    }
    const box=(c,at,size,rot,light)=>add(cube,c,at,size,rot,light),ell=(c,at,size,rot,light)=>add(orb,c,at,size,rot,light);
    function tube(c,at,r,h,rot=[0,0,0],rb=r,light=false){
      const ratio=rb/r;let g=tubes.get(ratio);if(!g){g=new T.CylinderGeometry(1,ratio,1,16);tubes.set(ratio,g);}add(g,c,at,[r,h,r],rot,light);
    }
    function bar(c,a,b,r){
      const dir=new T.Vector3(...b).sub(new T.Vector3(...a)),len=dir.length(),mid=new T.Vector3(...a).addScaledVector(dir,.5);
      const q=new T.Quaternion().setFromUnitVectors(up,dir.normalize());if(!tubes.has(1))tubes.set(1,new T.CylinderGeometry(1,1,1,16));add(tubes.get(1),c,mid.toArray(),[r,len,r],[0,0,0],false,q);
    }
    function wing(c,points,y,depth){
      const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z))),g=new T.ExtrudeGeometry(shape,{depth,steps:1,bevelEnabled:true,bevelSize:Math.min(.12,depth*.2),bevelThickness:Math.min(.12,depth*.2),bevelSegments:1});
      add(g,c,[0,y,0],[1,1,1],[-Math.PI/2,0,0]);
    }
    function finish(name){
      const root=new T.Group();root.name=name;
      for(const [i,b] of buf.entries()){
        if(!b.i.length)continue;
        const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));
        g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));g.setIndex(b.i);g.computeBoundingBox();g.computeBoundingSphere();
        const m=new T.Mesh(g,i?illuminated:standard);m.name=i?'Instrument lights':'Mission target body';m.castShadow=!i;m.receiveShadow=!i;root.add(m);
      }
      return root;
    }
    return {box,ell,tube,bar,wing,finish};
  }
  return build;
}

function wreckage(w,v){
  const c=paint;
  if(v==='zaku'||v==='mobile-suit'||!v){
    // Embedded Zaku helmet with a torn neck, a dark optics band and broken shoulder shell.
    w.ell(c.iron,[-.95,1.48,.05],[2.84,1.62,2.38],[.10,0,-.09]);
    w.ell(c.black,[-.91,2.52,.07],[2.94,.52,2.47],[.11,0,-.09]);w.ell(c.olive,[-.93,3.12,.02],[2.98,1.07,2.55],[.12,0,-.10]);
    w.box(c.deep,[-.91,1.57,1.83],[2.15,1.27,1.31],[.11,.05,-.08]);w.tube(c.black,[-.90,1.75,2.55],.46,.29,face);
    for(const s of [-1,1]){w.bar(c.deep,[-.91+s*.96,1.53,2.01],[-.91+s*2.47,1.72,.69],.30);w.bar(c.iron,[-.91+s*2.47,1.72,.69],[-.91+s*2.53,1.85,-.38],.25);}
    w.ell(c.iron,[2.58,.70,-1.72],[2.04,1.13,1.69],[.12,0,.18]);w.ell(c.olive,[2.75,1.01,-1.79],[2.07,.99,1.66],[.12,0,.18]);w.bar(c.black,[3.77,.18,-1.18],[5.13,1.06,-1.49],.22);
    w.ell(c.maroon,[-.64,2.56,2.49],[.33,.25,.08],[0,0,-.09]);
  }else{
    w.ell(c.iron,[0,1.32,.10],[2.8,1.31,5.3],[0,.11,.10]);w.ell(c.window,[.09,2.29,1.21],[1.38,.54,1.67]);
    w.wing(c.blue,[[-1,1],[-7,-1],[-7.8,-4],[-1.3,-3.6]],.49,.33);w.wing(c.rust,[[1.1,.4],[3.0,-.9],[2.33,-2.0],[3.74,-2.7],[1.2,-3.7]],.62,.28);
    w.tube(c.black,[-.87,1.52,-4.77],.65,.83,face);w.box(c.burn,[2.1,.48,-3.1],[3.1,.3,.63],[.1,.50,-.12]);
  }
}
function timeBomb(w){
  const c=paint;w.box(c.iron,[0,.52,0],[7.9,1.02,5.3],[0,.07,.05]);w.box(c.olive,[0,1.07,-.28],[7.1,.34,4.50],[0,.07,.05]);
  for(const [x,z] of [[-2.0,.70],[0,-.81],[1.87,.65]]){
    w.tube(c.black,[x,1.48,z],.89,.35);w.tube(c.maroon,[x,1.82,z],.83,.45,undefined,.89);w.tube(c.iron,[x,2.11,z],.62,.19);
    w.ell(c.amber,[x,2.27,z+.11],[.16,.12,.17],undefined,true);w.bar(c.iron,[x-.55,1.71,z+.35],[x-.79,1.32,z+.83],.09);
  }
}
function warhead(w){
  const c=paint;w.box(c.iron,[0,.65,0],[5.6,1.26,8.6]);for(const s of [-1,1])w.box(c.olive,[s*2.40,1.41,-.6],[.64,.89,7.1]);
  w.tube(c.chalk,[0,3.30,0],1.41,7.66,face);w.tube(c.black,[0,3.30,-3.83],1.5,.47,face);w.tube(c.maroon,[0,3.30,3.65],1.33,.42,face);
  w.tube(c.chalk,[0,3.30,5.43],.025,3.24,face,1.40);for(const s of [-1,1]){w.wing(c.khaki,[[s*.90,-3.0],[s*2.42,-4.23],[s*2.16,-5.02],[s*.86,-4.39]],3.28,.20);w.bar(c.iron,[s*1.46,1.36,-2.54],[s*.96,2.23,-2.58],.22);}
  w.box(c.amber,[0,2.09,3.08],[2.53,.30,.31]);
}
function fieldGear(w,v,radio=false){
  const c=paint;w.box(c.iron,[0,.36,0],[4.98,.67,4.4]);w.box(c.deep,[0,1.61,-.14],[4.37,2.02,3.37]);
  w.box(c.khaki,[0,2.78,.35],[4.31,.39,2.98],[-.10,0,0]);w.box(c.iron,[-.72,3.14,.32],[1.66,1.28,.48],[-.18,0,0]);w.box(c.window,[-.72,3.20,.59],[1.34,.82,.045],[-.18,0,0],true);
  for(let i=0;i<3;i++)w.ell(i===1?c.amber:c.red,[.50+i*.40,3.03,.81],[.13,.11,.13],undefined,true);
  if(radio){w.bar(c.metal,[1.46,2.55,-.91],[1.69,6.45,-1.08],.09);w.ell(c.chalk,[1.62,5.51,-1.03],[.77,.32,.69],[-.42,0,-.14]);w.box(c.khaki,[-1.31,1.51,1.68],[.99,.86,.12]);}
  else{w.box(c.navy,[0,2.56,-1.1],[4.59,.48,1.13]);for(let i=0;i<3;i++)w.box(c.black,[1.18,1.34+i*.26,1.59],[1.18,.11,.15]);}
  if(v==='base'){for(const s of [-1,1]){w.box(c.deep,[s*3.22,2.26,-1.70],[1.55,4.36,1.63]);w.ell(c.amber,[s*3.22,4.62,-1.71],[.28,.24,.28],undefined,true);}w.box(c.iron,[0,4.45,-1.70],[6.50,.56,1.36]);}
}
function cargo(w,v){
  const c=paint,buggy=v==='buggy',gallop=v==='gallop'||v==='hamon';
  if(gallop){
    w.ell(c.deep,[0,2.06,-.29],[5.15,2.02,7.30]);w.box(c.olive,[0,3.25,-.60],[7.52,2.51,9.36]);w.box(c.khaki,[0,4.82,.9],[5.76,1.73,4.14]);
    w.box(c.deep,[0,6.37,2.33],[3.23,1.72,2.83]);w.box(c.window,[0,6.58,3.78],[2.44,.51,.12]);
    for(const s of [-1,1]){w.ell(c.iron,[s*4.40,1.15,-.66],[1.59,1.13,6.61]);w.ell(c.olive,[s*4.42,1.83,-.72],[1.55,.82,6.41]);w.tube(c.black,[s*4.45,1.45,-6.15],.74,1.28,face);}
  }else{
    w.box(c.deep,[0,1.22,0],[buggy?2.68:3.8,.81,buggy?4.1:6.67]);w.box(c.olive,[0,2.33,buggy?.84:1.76],[buggy?2.38:3.56,1.49,buggy?1.61:2.49]);
    w.box(c.window,[0,2.72,buggy?1.67:3.05],[buggy?1.80:2.87,.70,.09]);
    if(!buggy){w.box(c.khaki,[0,2.26,-1.45],[3.30,1.62,3.51]);for(const x of [-1.29,1.29])w.box(c.iron,[x,2.31,-1.45],[.11,1.69,3.58]);}
    for(const s of [-1,1])for(const z of (buggy?[-1.29,1.29]:[-2.36,-.64,2.05])){const x=s*(buggy?1.28:1.86);w.tube(c.black,[x,.69,z],.68,.51,[0,0,Math.PI/2]);w.tube(c.metal,[x+s*.27,.69,z],.37,.08,[0,0,Math.PI/2]);}
  }
}
function aircraft(w,v){
  const c=paint;
  if(v==='gunperry'){
    w.box(c.olive,[0,1.79,-.28],[5.52,2.86,8.30]);w.box(c.iron,[0,.29,-.17],[5.87,.45,8.56]);w.ell(c.khaki,[0,3.27,3.40],[1.93,1.23,2.81]);w.ell(c.window,[0,3.95,4.08],[1.40,.71,1.88]);
    for(const s of [-1,1]){w.wing(c.olive,[[s*1,.91],[s*7.75,1.32],[s*8.52,-1.51],[s*2.31,-2.84]],3.21,.55);w.tube(c.deep,[s*6.11,3.79,-.21],2.65,.88);w.tube(c.black,[s*6.11,4.27,-.21],2.25,.11);w.tube(c.khaki,[s*6.11,4.35,-.21],.49,.15);
      for(let i=0;i<5;i++){const a=i*Math.PI*2/5;w.box(c.metal,[s*6.11+1.14*Math.cos(a),4.36,-.21+1.14*Math.sin(a)],[1.71,.07,.27],[0,-a,0]);}w.box(c.deep,[s*2.42,.45,-2.93],[.48,.84,2.45]);}
    return;
  }
  const scout=v==='luggun',hull=v==='garma-dopp'?0x9b6558:c.olive;
  w.ell(hull,[0,.87,.05],[scout?1.84:1.25,1.02,scout?5.53:4.35]);
  for(const s of [-1,1]){
    w.wing(hull,[[s*.72,1.62],[s*(scout?8.21:5.16),-1.24],[s*(scout?8.68:5.64),-3.98],[s*2.58,-3.41],[s*.73,-2.66]],.77,.35);
    if(scout){w.ell(c.deep,[s*2.32,.95,1.50],[.82,.73,2.35]);w.ell(c.window,[s*2.32,1.39,2.31],[.58,.48,1.02]);w.bar(c.metal,[s*1.50,1.79,-1.39],[s*2.24,2.54,-1.70],.13);w.tube(c.khaki,[s*2.27,2.68,-1.70],.98,.27);}
    else{w.box(c.deep,[s*1.13,1.79,-2.91],[.22,1.62,1.75],[-.31,0,-s*.34]);w.tube(c.black,[s*.61,.87,-3.87],.46,.60,face);}
  }
  w.ell(c.window,[0,1.63,1.51],[.86,.54,1.65]);w.box(c.chalk,[0,2.14,1.48],[.10,.09,1.68]);
}
function ship(w,v){
  const c=paint,zeon=v==='musai',hull=zeon?c.olive:c.blue;
  w.wing(hull,[[-1.02,15.7],[-3.37,8.71],[-3.68,-8.75],[-2.23,-14.2],[2.23,-14.2],[3.68,-8.75],[3.37,8.71],[1.02,15.7]],.76,1.47);
  w.ell(hull,[0,2.56,.12],[3.22,2.38,14.75]);w.box(zeon?c.deep:c.navy,[0,4.32,-3.29],[2.95,3.24,4.47]);w.box(c.window,[0,5.27,-.96],[2.31,.48,.27]);
  for(const s of [-1,1]){w.wing(hull,[[s*2,-3.9],[s*7.18,-7.52],[s*7.18,-9.54],[s*2.02,-7.20]],2.01,.48);w.ell(hull,[s*5.70,1.13,-7.89],[1.50,1.44,5.28]);w.tube(c.iron,[s*5.70,1.12,-12.49],1.02,.79,face);w.tube(c.black,[s*5.70,1.12,-12.92],.79,.15,face);
    for(const z of [2.18,6.17]){w.tube(c.deep,[s*1.00,4.01,z],.67,.49);w.bar(c.iron,[s*1.04,4.13,z+.36],[s*1.02,4.27,z+2.33],.115);}}
  if(zeon){for(const s of [-1,1])w.ell(c.khaki,[s*1.15,5.87,-2.92],[1.17,.78,2.09]);}else{w.box(c.chalk,[0,6.48,-3.73],[2.89,.89,2.91]);w.bar(c.metal,[0,6.83,-3.74],[0,8.47,-4.02],.11);}
}
function descentCraft(w,v){
  const c=paint;w.tube(c.iron,[0,1.08,0],3.1,1.49,undefined,3.32);w.tube(c.chalk,[0,3.01,0],1.86,2.49,undefined,3.02);w.tube(c.iron,[0,4.38,0],1.52,.26);
  for(const s of [-1,1]){w.bar(c.metal,[s*2.21,2.05,0],[s*3.61,.26,.55],.17);w.ell(c.iron,[s*3.61,.22,.55],[.92,.21,.78]);w.ell(c.window,[s*.83,3.24,2.11],[.54,.38,.17],[0,s*.24,0]);}
}
function buildProp(T,make,airframes,kind,variant){
  if(kind==='shuttle')return airframes.shuttle.clone(true);
  const w=make(),c=paint;
  if(kind==='wreckage'&&variant==='v-project'){
    w.box(c.iron,[.13,.64,-.30],[6.05,1.42,4.74],[.17,.22,.10]);w.box(c.blue,[-.42,1.63,-.20],[4.76,1.91,3.27],[.18,.22,.14]);
    for(const s of [-1,1]){w.box(c.amber,[s*1.44,1.98,1.32],[.95,.81,.28],[.23,.14,.15]);w.box(c.rust,[s*2.31,.38,1.85],[2.41,.85,1.92],[.27,s*.36,.19]);}
    w.box(c.chalk,[2.24,1.25,-.81],[1.02,.69,2.43],[.36,.46,.18]);
  }else if(kind==='wreckage'&&['musai','salamis','magellan'].includes(variant)){ship(w,variant);}
  else if(kind==='wreckage')wreckage(w,variant);
  else if(kind==='mine'&&variant==='texas'){
    for(const [x,y,z,r] of [[0,2.55,0,1.75],[-2.58,1.55,-1.77,.97],[2.67,1.48,-2.02,.91]]){
      w.ell(c.navy,[x,y,z],[r,r,r]);w.tube(c.iron,[x,y,z],r*1.014,.23);w.ell(c.red,[x,y+.08,z+r*.96],[.19*r,.18*r,.1*r],undefined,true);
      for(const direction of [[1,.25,.18],[-1,.25,.18],[.16,.80,.42],[.10,-.66,.64]]){const tip=direction.map((d,i)=>[x,y,z][i]+d*r*1.32);w.bar(c.metal,[x,y,z],tip,.08);w.ell(c.iron,tip,[.15,.15,.15]);}
    }
  }else if(kind==='mine')timeBomb(w);
  else if(kind==='warhead')warhead(w);
  else if(kind==='aircraft')aircraft(w,variant);
  else if(kind==='ship')ship(w,variant);
  else if(kind==='lander')descentCraft(w,variant);
  else if(kind==='cargo')cargo(w,variant);
  else if(kind==='radio')fieldGear(w,variant,true);
  else if(kind==='control'&&variant==='big-tray'){
    w.wing(c.deep,[[-2.7,8.3],[-6.7,2.3],[-8.5,-7.0],[8.5,-7.0],[6.7,2.3],[2.7,8.3]],.65,1.88);w.box(c.olive,[0,3.39,-.65],[8.5,2.11,8.4]);w.box(c.khaki,[0,5.52,-1.9],[4.9,2.48,4.29]);w.box(c.window,[0,5.97,.31],[3.93,.61,.13]);w.bar(c.metal,[1.42,6.43,-2.74],[1.36,8.79,-2.83],.10);
  }else if(kind==='control')fieldGear(w,variant);
  else return null;
  return w.finish((variant||kind)+' mission asset');
}

export function createStoryProps(T,airframes){
  const root=new T.Group();root.name='Physical mission target';root.visible=false;
  const templates=new Map(),targets=[],bounds=new T.Box3(),cast=new T.Raycaster();
  const cameraRay=new T.Raycaster(),bladeRay=new T.Ray(),hilt=new T.Vector3(),tip=new T.Vector3(),first=new T.Vector3(),last=new T.Vector3(),boundsHit=new T.Vector3();
  const intersections=[];
  const pushRay=new T.Ray(),pushDirection=new T.Vector3(),pushCenter=new T.Vector3(),lastPush=new T.Vector3(),delta=new T.Vector3();
  const wingBox=new T.Box3(new T.Vector3(51,-5.4,-20),new T.Vector3(74,7.7,12));
  const wingPoint=new T.Vector3();
  let make=null,stage=null,stroke=-1,pushed=0,site=null,ground=0,carrier=null;
  function releaseCarrier(){
    // Preserve the ship's world pose when handing it back for the crash animation.
    if(carrier?.parent===root){
      carrier.updateWorldMatrix(true,false);const pose=carrier.matrixWorld.clone();root.remove(carrier);
      pose.decompose(carrier.position,carrier.quaternion,carrier.scale);carrier.updateWorldMatrix(false,true);
    }
    carrier=null;
  }
  function set(s,world){
    releaseCarrier();
    root.clear();root.visible=false;targets.length=0;stage=null;stroke=-1;pushed=0;lastPush.set(0,0,0);site=world;
    if(!s?.action?.prop||!s.point)return;
    const {prop,variant=''}=s.action,key=prop+'|'+variant;
    let model;
    if(variant==='gaw'&&prop==='aircraft'){
      // The goal lies on the port-side fan cowl of the complete 159 m carrier.
      carrier=getStoryCarrier(T,world);model=carrier;model.position.set(-62,-1.1,6);
      model.rotation.set(0,0,0);model.visible=true;
    }else{
      if(!templates.has(key)){make??=workshop(T);templates.set(key,buildProp(T,make,airframes,prop,variant));}
      model=templates.get(key);
    }
    if(!model)return;
    stage=s;ground=world.navigationSurfaceAt?.(s.point.x,s.point.z)??world.heightAt(s.point.x,s.point.z);root.add(model);root.visible=true;
    const airborne=prop==='aircraft'?variant==='gaw'?7.5:variant==='gunperry'?4.5:12:prop==='ship'?7.0:0;
    let y=s.action.height??airborne;
    if(s.minAltitude&&['fire','saber','boost'].includes(s.action.input))y=Math.max(y,s.minAltitude);
    root.position.set(0,y,0);root.rotation.set(0,carrier?1.99:Math.atan2(-s.point.x,-s.point.z||.001)+.38,0);
    root.traverseVisible(o=>{if(o.isMesh&&!o.userData.combatFx)targets.push(o);});
    root.updateWorldMatrix(true,true);
    if(carrier)bounds.copy(wingBox).applyMatrix4(carrier.matrixWorld);else bounds.setFromObject(root);
  }
  function trace(ray,far){
    if(!stage||!root.visible||!root.parent?.visible||!(far>=0))return Infinity;
    if(!bounds.containsPoint(ray.origin)){
      if(!ray.intersectBox(bounds,boundsHit)||boundsHit.distanceToSquared(ray.origin)>far*far)return Infinity;
    }
    cast.ray.copy(ray);cast.near=0;cast.far=far;intersections.length=0;
    cast.intersectObjects(targets,false,intersections);
    if(carrier){
      const first=intersections[0];if(!first)return Infinity;
      carrier.worldToLocal(wingPoint.copy(first.point));return wingBox.containsPoint(wingPoint)?first.distance:Infinity;
    }
    return intersections[0]?.distance??Infinity;
  }
  function event(weapon){return {stageId:stage.id,weapon};}
  function hitRay(ray,far,weapon){
    if(stage?.action.input!=='fire'||(weapon!=='rifle'&&weapon!=='vulcan'))return null;
    return Number.isFinite(trace(ray,far))?event(weapon):null;
  }
  function bladeSegment(from,to,nearest){
    const len=bladeRay.direction.subVectors(to,from).length();if(len<.009)return false;
    bladeRay.origin.copy(from);bladeRay.direction.multiplyScalar(1/len);
    const d=trace(bladeRay,len+.012);if(!Number.isFinite(d))return false;
    return !nearest||d<=nearest(bladeRay,d+.02)+.002;
  }
  function hitBlade(blade,nearest){
    if(stage?.action.input!=='saber'||!blade?.active||!blade.striking||blade.attackId===stroke)return null;
    const travel=Math.max(blade.hilt.distanceTo(blade.previousHilt),blade.tip.distanceTo(blade.previousTip));
    const slices=Math.min(40,Math.max(1,Math.ceil(travel/.34)));
    for(let j=0;j<=slices;j++){
      const f=j/slices;hilt.lerpVectors(blade.previousHilt,blade.hilt,f);tip.lerpVectors(blade.previousTip,blade.tip,f);
      if(bladeSegment(hilt,tip,nearest)){stroke=blade.attackId;return event('saber');}
    }
    if(travel>.21){
      const spans=Math.min(25,Math.max(1,Math.ceil(blade.hilt.distanceTo(blade.tip)/.47)));
      for(let j=1;j<=spans;j++){
        const f=j/spans;first.lerpVectors(blade.previousHilt,blade.previousTip,f);last.lerpVectors(blade.hilt,blade.tip,f);
        if(bladeSegment(first,last,nearest)){stroke=blade.attackId;return event('saber');}
      }
    }
    return null;
  }
  function canInteract(actor,camera,ndc,aimPoint){
    if(!stage||stage.action.input!=='interact'||!camera||!actor||!aimPoint||bounds.distanceToPoint(actor)>(stage.radius??24))return false;
    camera.updateWorldMatrix(true,false);cameraRay.setFromCamera(ndc,camera);
    return Number.isFinite(trace(cameraRay.ray,cameraRay.ray.origin.distanceTo(aimPoint)+.075));
  }
  function push(dt,actor,velocity){
    if(stage?.action.input!=='boost'||!root.parent?.visible||!actor||!velocity||!(dt>0))return false;
    pushDirection.set(velocity.x,0,velocity.z);const speed=pushDirection.length();if(speed<2.8)return false;
    pushDirection.multiplyScalar(1/speed);bounds.getCenter(pushCenter);
    delta.subVectors(pushCenter,actor);delta.y=0;
    if(delta.lengthSq()>.01&&delta.normalize().dot(pushDirection)<.44)return false;
    const reach=3.15+Math.min(speed*dt,2.5);let contact=false;
    pushRay.direction.copy(pushDirection);
    for(const height of [1.25,3.0,5.0]){
      pushRay.origin.set(actor.x,actor.y+height,actor.z);
      if(Number.isFinite(trace(pushRay,reach))){contact=true;break;}
    }
    if(!contact)return false;
    if(!pushed)lastPush.copy(pushDirection);
    if(lastPush.dot(pushDirection)<.40)return false;
    const movement=Math.min(4.2-pushed,Math.min(dt,.12)*speed*.84);
    if(movement>0){
      root.getWorldPosition(pushCenter);delta.copy(lastPush).multiplyScalar(movement);
      if(!site.isSpace){const nx=pushCenter.x+delta.x,nz=pushCenter.z+delta.z;
        const next=site.navigationSurfaceAt?.(nx,nz)??site.heightAt(nx,nz);delta.y=next-ground;ground=next;}
      pushCenter.add(delta);root.parent.worldToLocal(pushCenter);root.position.copy(pushCenter);
      root.updateWorldMatrix(true,true);bounds.translate(delta);pushed+=movement;
    }
    return pushed>=4.19;
  }
  const center=out=>stage?bounds.getCenter(out):null;
  return {root,set,releaseCarrier,center,trace,hitRay,hitBlade,canInteract,push};
}
