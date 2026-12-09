// Original polygon castings for the RB-79 Ball and RGM-79 GM.
// Units in the sketches below are design units. Only the completed geometry is scaled into the rig's local space.
import {drawGmHead, drawGmShield} from './gm-head-shield.js';
import {drawGmBody} from './gm-body.js';
import {drawGmArm} from './gm-arms.js';
import {formShell,geometry} from './roster-surface.js';
const cache=new WeakMap();
const dark=0x26303b,iron=0x475462,alloy=0x81909b;
const tau=Math.PI*2,front=[Math.PI/2,0,0],side=[0,0,Math.PI/2];
const power=(x,e)=>Math.sign(x)*Math.abs(x)**e;

export function casting(T,scale){
  const make=()=>({p:[],n:[],c:[],i:[]}),solid=make(),glow=make(),mat=new T.Matrix4(),normalMat=new T.Matrix3();
  const v=new T.Vector3(),n=new T.Vector3(),quat=new T.Quaternion(),rot=new T.Euler(),pos=new T.Vector3(),sz=new T.Vector3();
  function add(g,color,at=[0,0,0],size=[1,1,1],angles=[0,0,0],lit=false){
    const bank=lit?glow:solid,offset=bank.p.length/3,col=new T.Color(color),P=g.attributes.position,N=g.attributes.normal;
    mat.compose(pos.fromArray(at),angles.isQuaternion?angles:quat.setFromEuler(rot.set(...angles)),sz.fromArray(size));normalMat.getNormalMatrix(mat);
    for(let k=0;k<P.count;k++){
      v.fromBufferAttribute(P,k).applyMatrix4(mat).multiplyScalar(scale);n.fromBufferAttribute(N,k).applyMatrix3(normalMat).normalize();
      bank.p.push(v.x,v.y,v.z);bank.n.push(n.x,n.y,n.z);
      const shade=lit?1.18:.89+.11*Math.max(0,n.y);bank.c.push(col.r*shade,col.g*shade,col.b*shade);
    }
    if(g.index){for(const k of g.index.array)bank.i.push(k+offset);}else for(let k=0;k<P.count;k++)bank.i.push(k+offset);
    g.dispose();
  }
  function skin(color,rows,steps,func,closed=false,reverse=false,lit=false){
    const p=[],i=[],cols=steps+(closed?0:1);
    for(const row of rows)for(let k=0;k<cols;k++)p.push(...func(row,k/steps));
    for(let r=1;r<rows.length;r++)for(let j=0;j<steps;j++){
      const a=(r-1)*cols+j,b=(r-1)*cols+(j+1)%cols,c=a+cols,d=b+cols;
      if(reverse)i.push(a,c,b,b,c,d);else i.push(a,b,c,b,d,c);
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(i);g.computeVertexNormals();add(g,color,undefined,undefined,undefined,lit);
  }
  const hull=(color,rows,exponent=.75,steps=32)=>skin(color,rows,steps,([y,w,d,z=0,x=0],u)=>[x+w*power(Math.sin(u*tau),exponent),y,z+d*power(Math.cos(u*tau),exponent)],true);
  function plate(color,outline,depth=.12,bevel=.04,lit=false){
    // [x,y,z] points describe the front skin in counter-clockwise order; each may have its own depth.
    const face=outline.map(([x,y])=>new T.Vector2(x,y)),tri=T.ShapeUtils.triangulateShape(face,[]),p=[],i=[];
    for(const [x,y,z]of outline)p.push(x,y,z);
    for(const [x,y,z]of outline)p.push(x,y,z-depth);
    const count=outline.length;
    for(const [a,b,c]of tri)i.push(a,b,c,c+count,b+count,a+count);
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(i);g.computeVertexNormals();add(g,color,undefined,undefined,undefined,lit);
    // A separately shaded flange keeps the edge crisp; the shallow inset tapers the rear of a thick extrusion.
    const mid=outline.reduce((a,k)=>[a[0]+k[0]/count,a[1]+k[1]/count],[0,0]);
    skin(color,[0,1],count,(r,u)=>{const [x,y,z]=outline[Math.round(u*count)%count];return [x+(mid[0]-x)*bevel*r,y+(mid[1]-y)*bevel*r,z-depth*r];},true);
  }
  const ball=(color,at,size,lit=false)=>add(new T.SphereGeometry(1,24,14),color,at,size,undefined,lit);
  const cylinder=(color,at,top,bottom,length,angles=[0,0,0],steps=24,lit=false)=>add(new T.CylinderGeometry(top,bottom,length,steps),color,at,undefined,angles,lit);
  const tube=(color,a,b,r,r2=r,steps=14)=>{
    const A=new T.Vector3(...a),B=new T.Vector3(...b),axis=B.clone().sub(A),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.clone().normalize());
    cylinder(color,A.lerp(B,.5).toArray(),r2,r,axis.length(),q,steps);
  };
  const ring=(color,at,r,w,angles=[0,0,0])=>add(new T.TorusGeometry(r,w,6,34),color,at,undefined,angles);
  const box=(color,at,size,angle=[0,0,0])=>add(new T.BoxGeometry(...size),color,at,undefined,angle);
  const end=()=>({solid:geometry(T,solid.p,solid.n,solid.c,solid.i),glow:geometry(T,glow.p,glow.n,glow.c,glow.i)});
  return {add,skin,hull,plate,ball,cylinder,tube,ring,box,end};
}

function stripe(a,color,lo,hi,width,depth=.11){
  const dx=hi[0]-lo[0],dy=hi[1]-lo[1],len=Math.hypot(dx,dy)||1,x=-dy/len*width/2,y=dx/len*width/2;
  a.plate(color,[[lo[0]-x,lo[1]-y,lo[2]],[hi[0]-x,hi[1]-y,hi[2]],[hi[0]+x,hi[1]+y,hi[2]],[lo[0]+x,lo[1]+y,lo[2]]],depth,.025);
}
function ballPod(a,part){
  const white=0xcfd6d8,grey=0xa1adb4,orange=0xc54f29,gun=0x48515c;
  if(part==='torso'){
    a.ball(white,[0,0,0],[7.52,7.43,7.52]);
    a.ring(grey,[0,-.76,0],7.45,.10,front);a.ring(grey,[0,5.0,0],5.49,.10,front);
    a.cylinder(grey,[0,6.86,-.59],2.91,3.78,.54);
    const corners=(rad,z)=>Array.from({length:6},(_,i)=>{const q=(i+.5)*tau/6;return [rad*Math.cos(q),-1.34+rad*Math.sin(q),z];});
    a.plate(0x8e3a28,corners(4.03,7.10),1.14,.09);
    a.plate(orange,corners(3.91,7.45),.39,.07);a.plate(0x253c40,corners(2.92,7.53),.12,.05);
    a.plate(0x4ecf9d,corners(2.68,7.61),.11,.04,true);
    for(let i=0;i<6;i++){const [x,y]=corners(3.33,0)[i];a.cylinder(gun,[x,y,7.50],.095,.12,.12,front,10);}
    for(const s of [-1,1]){
      a.cylinder(grey,[s*6.75,-2.6,2.38],1.34,1.66,2.21,side);
      a.tube(gun,[s*1.73,4.91,4.66],[s*1.74,5.44,5.0],.13);
      a.tube(gun,[s*1.73,5.44,5.0],[s*2.80,5.19,4.85],.13);
      a.tube(gun,[s*2.8,5.19,4.85],[s*2.83,4.52,4.70],.13);
      a.cylinder(gun,[s*3.02,-3.65,-6.97],1.05,1.33,1.70,front);
      a.cylinder(iron,[s*3.02,-3.65,-8.24],1.18,1.49,1.25,front);
      a.cylinder(dark,[s*3.02,-3.65,-8.90],1.24,1.24,.055,front);
      a.ring(alloy,[s*3.02,-3.65,-8.83],1.38,.095);
      a.cylinder(dark,[s*2.59,-8.00,-2.35],1.01,1.33,1.22);
    }
    a.hull(grey,[[-8.11,2.94,2.77,-.46],[-7.69,3.72,3.19,-.39],[-6.12,3.62,3.03,-.40],[-5.84,2.85,2.42,-.40]],.45);
    a.cylinder(dark,[-4.41,2.66,5.56],.52,.60,.59,front);a.ball(0xffc674,[-4.41,2.66,5.95],[.39,.39,.15],true);
    for(const k of [-1,1])stripe(a,orange,[4.30+k*.32,2.5,5.66],[4.75+k*.32,3.14,5.23],.23);
  }else if(part==='head'){
    a.cylinder(gun,[0,.02,0],2.47,2.65,.93);a.ring(iron,[0,.54,0],2.23,.20,front);
    a.hull(gun,[[.30,1.38,1.80,-.43],[.81,1.93,2.13,-.43],[4.37,1.88,2.16,-.45],[5.12,1.45,1.72,-.24]],.34,24);
    a.box(iron,[0,2.78,-2.96],[2.74,2.88,2.03]);a.box(dark,[-1.87,3.87,-.05],[.73,1.40,1.53]);
    a.cylinder(iron,[0,5.24,0],.83,1.32,.89);
    a.cylinder(dark,[0,9.71,0],.58,.78,8.35);
    for(const [y,rt,rb,h]of [[6.05,.92,1.02,.47],[9.43,.79,.84,.64],[14.09,.88,.65,.56],[14.91,.93,.90,1.38]])a.cylinder(gun,[0,y,0],rt,rb,h);
    a.cylinder(0x1b222a,[0,15.62,0],.65,.66,.035);a.ring(alloy,[0,15.63,0],.80,.09,front);
  }else if(part.includes('Arm')){
    const upper=part.startsWith('u'),len=upper?4.8:4.4;
    a.ball(gun,[0,-.03,0],[1.19,1.19,1.19]);a.cylinder(grey,[0,-len*.52,0],.69,.74,len*.74);
    a.cylinder(upper?gun:iron,[0,-len*.64,0],.84,.86,upper?.76:.65);
    a.tube(iron,[.51,-.43,-.46],[.51,-len+.49,-.46],.17,.15,10);a.cylinder(gun,[0,-len+.23,0],.87,.82,.45);
  }else if(part==='hand'||part==='handL'){
    a.hull(iron,[[-1.35,.83,.72],[-1,1.12,.98],[.03,1.08,.91],[.30,.72,.63]],.45,18);
    for(const [x,z,sgn]of [[-.68,.46,1],[.68,.46,1],[0,-.58,-1]]){
      const mid=[x,-3.0,z+sgn*.53],tip=[x,-4.18,z-sgn*.14];a.tube(alloy,[x,-.92,z],mid,.32,.25,9);
      a.ball(gun,mid,[.35,.34,.30]);a.tube(gun,mid,tip,.25,.09,9);
    }
  }
}

export function buildRosterGeometry(T,def,id) {
  if (id !== 'gm' && id !== 'ball') return null;
  const previous = cache.get(def);
  if (previous) return previous;
  const resolution = def.R || 1;
  const parts = {};
  const ankleY = -10.19 * def.scale * resolution;
  if (id === 'gm') for (const side of ['L','R']) {
    def.parts['foot'+side] = {parent:'shin'+side,pivot:[0,ankleY/def.scale,0],model:null};
  }
  for (const [part, node] of Object.entries(def.parts)) {
    const armor = casting(T, def.scale * resolution);
    if (id === 'ball') ballPod(armor, part);
    else if (part === 'head') drawGmHead(armor, def);
    else if (part === 'handL') drawGmShield(armor, def);
    else if (!drawGmBody(armor, part, def) && !drawGmArm(armor, part, def)) {
      parts[part] = formShell(T, node.model, def.scale, resolution);
      continue;
    }
    parts[part] = armor.end();
    if (part.startsWith('foot')) parts[part].solid.translate(0,-ankleY,0);
  }
  cache.set(def, parts);
  return parts;
}
