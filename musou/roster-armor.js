// Original polygon castings for the RB-79, RGM-79, MSN-001A1, F91, XM-X1 Kai and MSN-04.
// Units in the sketches below are design units. Only the completed geometry is scaled into the rig's local space.
import {formShell,geometry} from './roster-surface.js';
const cache=new WeakMap(),ids=new Set(['ball','gm','deltaplus','f91','x1kai','sazabi']);
const dark=0x26303b,iron=0x475462,alloy=0x81909b,bone=0xdfdfd9,pearl=0xedede4,shadow=0xa6b2b9;
const yellow=0xe7b949,red=0xa8343c,navy=0x293b5a,pink=0xff64af;
const tau=Math.PI*2,front=[Math.PI/2,0,0],side=[0,0,Math.PI/2];
const power=(x,e)=>Math.sign(x)*Math.abs(x)**e;

function casting(T,scale){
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
  return {skin,hull,plate,ball,cylinder,tube,ring,box,end};
}

function stripe(a,color,lo,hi,width,depth=.11){
  const dx=hi[0]-lo[0],dy=hi[1]-lo[1],len=Math.hypot(dx,dy)||1,x=-dy/len*width/2,y=dx/len*width/2;
  a.plate(color,[[lo[0]-x,lo[1]-y,lo[2]],[hi[0]-x,hi[1]-y,hi[2]],[hi[0]+x,hi[1]+y,hi[2]],[lo[0]+x,lo[1]+y,lo[2]]],depth,.025);
}
function skull(a,cx,cy,z,k,withBones){
  const outline=[[-.39,-.31],[-.54,-.10],[-.67,.18],[-.65,.52],[-.45,.77],[-.17,.85],[.18,.85],[.46,.76],[.66,.51],[.66,.18],[.52,-.11],[.37,-.30],[.28,-.62],[-.29,-.62]];
  a.plate(pearl,outline.map(([x,y])=>[cx+x*k,cy+y*k,z+.13*(1-Math.abs(x))]),.22*k,.05);
  for(const s of [-1,1])a.plate(dark,[[cx+s*.12*k,cy+.13*k,z+.19],[cx+s*.51*k,cy+.24*k,z+.16],[cx+s*.44*k,cy-.01*k,z+.19],[cx+s*.20*k,cy-.07*k,z+.20]],.03,0);
  a.plate(dark,[[cx-.095*k,cy-.22*k,z+.17],[cx+.10*k,cy-.22*k,z+.17],[cx,cy-.04*k,z+.20]],.03,0);
  for(const x of [-.16,0,.16])stripe(a,shadow,[cx+x*k,cy-.62*k,z+.15],[cx+x*k,cy-.40*k,z+.17],.045*k,.025);
  if(withBones)for(const s of [-1,1]){
    const A=[cx-s*.95*k,cy-.60*k,z-.025],B=[cx+s*.93*k,cy+.59*k,z-.025];
    a.tube(bone,A,B,.092*k);for(const P of [A,B])a.ball(bone,P,[.155*k,.13*k,.11*k]);
  }
}
function mobileHead(a,id){
  const gm=id==='gm',delta=id==='deltaplus',pirate=id==='x1kai';
  const base=delta?0x697b90:gm?0xd0d9d2:pearl,edge=delta?0x485a71:gm?0x9caeac:shadow;
  const width=gm?1.82:delta?1.65:1.50,high=gm?4.18:delta?3.78:3.15;
  a.cylinder(iron,[0,.10,-.18],.82,.83,.83);
  // Under the swept brow the optical band wraps continuously around both temples.
  a.hull(dark,[[.44,width*.68,1.02],[.78,width*.88,1.38],[high*.64,width*.99,1.52],[high*.79,width*.85,1.38]],.82);
  const dome=[[0,1,.98],[.14,1.015,1.01],[.37,.96,.96],[.60,.80,.83],[.79,.62,.68],[.93,.38,.46],[1,.06,.09]];
  a.skin(base,dome,36,([t,w,d],u)=>{
    const q=u*tau,s=Math.sin(q),c=Math.cos(q),rear=Math.max(-c,0),front=Math.max(c,0);
    return [width*w*s,high*(.61+.39*t)-(1-t)*(.98*rear+.14*front**10),-.16+1.69*d*c+.18*front**6*(1-t)];
  },true);
  for(const s of [-1,1]){
    a.cylinder(edge,[s*width*.94,high*.48,-.32],.70,.70,.35,side);a.cylinder(base,[s*width*1.04,high*.48,-.32],.54,.55,.10,side);
    a.plate(base,[[s*width*.61,.60,1.13],[s*width*.91,.32,.78],[s*width*1.01,high*.49,.64],[s*width*.89,high*.57,1.08],[s*width*.69,high*.36,1.39]],.42,.03);
  }
  if(gm||delta){
    const glass=gm?0x60bf9b:0xd17183;
    a.skin(dark,[[0,.06],[1,.16]],20,([t,d],u)=>{const v=(u-.5)*2;return [v*width*.9,high*(.40+.23*t)+.13*v*v,1.74-.64*v*v+d];});
    a.skin(glass,[[0,.04],[.35,.10],[.80,.10],[1,.04]],20,([t,d],u)=>{const v=(u-.5)*2;return [v*width*.83,high*(.425+.17*t)+.13*v*v,1.85-.55*v*v+d];},false,false,true);
    a.plate(edge,[[-.92,.46,1.56],[.92,.46,1.56],[1.04,high*.37,1.68],[-1.04,high*.37,1.68]],.34);
    for(const x of [-.52,-.18,.18,.52])stripe(a,dark,[x,.63,1.64],[x*.94,high*.34,1.73],.105,.04);
    a.hull(edge,[[high*.72,.42,1.22,-.30],[high*.96,.37,1.11,-.28],[high+.26,.29,.74,-.19],[high+.34,.16,.40,-.20]],.40,20);
    a.plate(gm?0xba4545:navy,[[-.31,high*.72,1.67],[.31,high*.72,1.67],[.29,high*.87,1.50],[-.29,high*.87,1.50]],.14);
    if(delta)for(const s of [-1,1])a.plate(edge,[[s*1.16,2.29,-.40],[s*1.61,2.36,-.34],[s*2.75,5.51,-1.09],[s*1.13,3.55,-.31]],.22);
    return;
  }
  for(const s of [-1,1]){
    a.plate(0x76ddba,[[s*.15,high*.56,1.81],[s*1.20,high*.64,1.45],[s*1.08,high*.49,1.52],[s*.24,high*.45,1.86]],.08,0,true);
    a.plate(base,[[s*.07,high*.60,1.87],[s*1.27,high*.70,1.40],[s*1.18,high*.65,1.56],[s*.17,high*.54,1.92]],.16);
    a.plate(yellow,[[s*.12,high*.75,1.53],[s*.43,high*.83,1.51],[s*(pirate?3.50:3.15),high+(pirate?1.56:2.00),.62],[s*.85,high*.72,1.52]],.13);
    if(!pirate)a.plate(bone,[[s*.15,high*.78,1.42],[s*.39,high*.88,1.38],[s*2.27,high+1.09,.92],[s*.65,high*.75,1.43]],.12);
  }
  a.plate(base,[[-.88,.84,1.54],[0,.48,1.99],[.88,.84,1.54],[.65,1.42,1.65],[0,1.61,2.04],[-.65,1.42,1.65]],.30);
  for(const s of [-1,1])for(const y of [.83,1.05])stripe(a,iron,[s*.18,y,1.98],[s*.63,y+.14,1.78],.095,.040);
  a.plate(red,[[-.50,.67,1.85],[0,.07,1.92],[.50,.67,1.85],[.32,.84,1.91],[-.32,.84,1.91]],.28);
  a.plate(pirate?navy:red,[[-.39,high*.69,1.74],[0,high*.62,1.84],[.39,high*.69,1.74],[.35,high*1.01,1.37],[-.35,high*1.01,1.37]],.27);
  if(pirate)skull(a,0,high*.84,1.67,.58,false);
  else a.plate(0x66c7a5,[[-.20,high*.80,1.67],[.20,high*.80,1.67],[.19,high*.94,1.49],[-.19,high*.94,1.49]],.06,.01,true);
}

function sazabiHead(a){
  const claret=0x8c2733,scarlet=0xcb4445,bright=0xda5550;
  a.cylinder(iron,[0,.32,-.25],1.43,1.19,1.10);
  a.hull(claret,[[.50,1.12,1.21],[1.12,2.02,1.82],[2.71,2.47,2.09],[4.01,2.34,2.06],[4.74,1.46,1.64]],.81);
  a.hull(dark,[[1.48,1.70,2.03],[1.76,2.38,2.30],[2.92,2.51,2.33],[3.27,2.44,2.26]],.84);
  a.skin(scarlet,[[0,1.01],[.10,1.02],[.30,.985],[.52,.90],[.74,.74],[.90,.48],[1,.06]],42,([t,r],u)=>{
    const s=Math.sin(tau*u),c=Math.cos(tau*u);return [2.67*r*s,2.76+t*2.91-(1-t)*(.94*Math.max(-c,0)+.21*Math.max(c,0)**10),-.23+2.51*r*c+.48*Math.max(c,0)**5*(1-t)];},true);
  a.cylinder(iron,[0,2.23,2.30],.40,.40,.19,front);a.ball(pink,[0,2.23,2.46],[.29,.25,.10],true);
  a.plate(claret,[[-1.66,1.18,2.28],[0,.41,2.80],[1.66,1.18,2.28],[1.38,1.83,2.39],[0,1.58,2.74],[-1.38,1.83,2.39]],.63);
  for(const s of [-1,1]){
    a.plate(scarlet,[[s*1.37,1.08,2.19],[s*1.80,.13,2.08],[s*2.66,.48,.84],[s*2.82,2.98,.29],[s*2.32,3.12,1.33],[s*2.02,1.81,2.08]],.78);
    stripe(a,claret,[s*2.49,.88,1.25],[s*2.59,2.24,1.04],.115,.06);
  }
  // Sagittal commander fin: a lenticular section and a swept tip, never a rectangular bar.
  a.hull(bright,[[3.18,.48,.72,1.77],[4.26,.53,1.22,1.16],[5.18,.46,1.27,.76],[6.42,.30,.97,.61],[8.60,.20,.54,.45],[11.16,.035,.085,.15]],.80,18);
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

function shield(a,id){
  if(id==='f91'){
    a.cylinder(iron,[.10,0,0],.94,.89,.62,side);
    a.cylinder(0x79beff,[.33,0,0],4.04,4.04,.14,side,48,true);
    a.cylinder(0x91d8ff,[.43,0,0],3.40,3.40,.13,side,48,true);
    a.ring(0x7ac7ef,[.55,0,0],3.87,.065,[0,Math.PI/2,0]);
    a.cylinder(0x718094,[.63,0,0],.94,.72,.24,side,28);return;
  }
  const saz=id==='sazabi',delta=id==='deltaplus';
  const rows=saz?[[-15,.07],[-11.8,1.40],[-6.4,3.3],[.42,4.15],[3.67,4.12],[5.30,3.09],[5.72,1.70]]:delta?[[-15.2,.04],[-11.9,.71],[-4.7,2.12],[1.41,2.91],[4.07,2.65],[5.51,1.17]]:[[-12.14,1.22],[-11.25,2.20],[-7.7,2.61],[2.75,2.65],[4.28,2.11],[5.05,1.47]];
  const rim=saz?0x932f36:delta?0x5f738c:0xd4dde0,paint=saz?0x34333f:delta?0x35466b:0x9e3335;
  const top=(t)=>t<.08||t>.95?.94:1;
  function shell(color,inset,offset){a.skin(color,rows,16,([y,w],u)=>{let z=2*u-1,h=(y+15)/21;
    return [offset+(1-z*z)*.55*top(h),y*(1-inset*.055)-inset*.26,z*w*(1-inset*.055)];
  },false,true);}
  a.skin(iron,rows,12,([y,w],u)=>[.04,y,(2*u-1)*w],false,false);
  for(const s of [-1,1])a.skin(rim,rows,1,([y,w],u)=>[.04+u*.72,y,s*w],false,s<0);
  for(const [y,w,sgn]of [[...rows[0],1],[...rows.at(-1),-1]])a.skin(rim,[[0],[1]],12,([r],u)=>[.04+r*(.70+.51*(1-(2*u-1)**2)),y,(2*u-1)*w],false,sgn>0);
  shell(rim,0,.73);shell(paint,1,.80);
  if(!delta){
    const crest=saz?0xe0ab49:0xe6b941;
    // Raised emblem runs on the shield's outer spine. GM has the long Federation cross.
    if(!saz){
      a.box(crest,[1.49,-2.10,0],[.10,7.25,.30]);a.box(crest,[1.49,-.19,0],[.10,.37,2.65]);
      a.box(dark,[1.48,3.09,0],[.13,.68,2.20]);a.box(iron,[1.51,3.09,0],[.14,.34,1.72]);
    }else{
      a.tube(crest,[1.47,-5.8,0],[1.48,-1.6,0],.12,.23);
      for(const s of [-1,1]){a.tube(crest,[1.46,-4.28,0],[1.39,-2.62,s*1.02],.19,.15);a.tube(crest,[1.39,-2.62,s*1.02],[1.37,-1.55,s*1.24],.15,.04);}
    }
  }else{
    a.box(iron,[.0,-3.21,-1.56],[1.15,6.25,.83]);a.cylinder(dark,[.0,-6.46,-1.56],.37,.37,.22);
  }
}

function details(a,id,part){
  if(part==='torso'){
    if(id==='f91')for(const s of [-1,1]){
      a.plate(0x29353d,[[s*.46,3.15,2.80],[s*3.13,3.66,2.46],[s*3.06,6.14,2.60],[s*.49,5.70,2.87]],.16);
      for(let j=0;j<4;j++){const y=3.26+j*.63;a.plate(0xd2d6d5,[[s*.48,y,3.00],[s*3.05,y+.48,2.65],[s*3.02,y+.69,2.62],[s*.46,y+.24,2.96]],.22,.05);}
    }else if(id==='x1kai'){
      a.ball(0x253249,[0,4.48,2.72],[2.16,1.77,.62]);skull(a,0,4.52,3.39,1.64,true);
    }else if(id==='sazabi'){
      a.cylinder(dark,[0,1.44,3.44],1.01,1.20,.44,front,30);a.ring(0xdfb147,[0,1.44,3.76],.77,.17);
      a.cylinder(0xb87222,[0,1.44,3.78],.53,.64,.10,front,28);
      for(const s of [-1,1])for(let k=0;k<3;k++){
        const x=s*(4.11+k*.56);a.cylinder(dark,[x,13.52,-7.11],.33,.39,3.32,undefined,14);
        a.cylinder(0xb44246,[x,15.1,-7.11],.36,.36,.37,undefined,14);
      }
    }else if(id==='deltaplus')for(const s of [-1,1]){
      for(let j=0;j<3;j++)stripe(a,0x75303f,[s*1.47,4.91+j*.61,3.02],[s*3.17,5.11+j*.55,2.99],.14,.12);
      a.cylinder(dark,[s*1.42,1.57,-3.37],.66,.98,1.06);
      a.ring(alloy,[s*1.42,1.08,-3.37],.85,.09,front);
    }
  }
  if(id==='x1kai'&&part==='mantle'){
    const rows=[0,.12,.38,.69,.91,1];
    for(const dir of [-1,1])a.skin(0x333b42,rows,28,(t,u)=>{
      const x=(u*2-1)*(3.62+t*1.45),ripple=Math.sin(u*24+.13)*(.14+t*.34),tip=t**5*(.48*Math.sin(u*27)+.40*Math.cos(u*15));
      return [x,2.2-9.5*t+tip,-1.49-t*.80-Math.cos(u*Math.PI*2)*.18-ripple+dir*.025];
    },false,dir>0);
  }
}

function joined(T,first,second){
  if(!first||!second)return first||second;
  const merged=new T.BufferGeometry(),split=first.getAttribute('position').count;
  for(const name of ['position','normal','color']){
    const a=first.getAttribute(name).array,b=second.getAttribute(name).array,res=new Float32Array(a.length+b.length);
    res.set(a);res.set(b,a.length);merged.setAttribute(name,new T.BufferAttribute(res,3));
  }
  const a=first.index.array,b=second.index.array,count=merged.getAttribute('position').count;
  const ind=count>65535?new Uint32Array(a.length+b.length):new Uint16Array(a.length+b.length);ind.set(a);for(let i=0;i<b.length;i++)ind[a.length+i]=b[i]+split;
  merged.setIndex(new T.BufferAttribute(ind,1));merged.computeBoundingSphere();first.dispose();second.dispose();return merged;
}

export function buildRosterGeometry(T,def,id){
  if(!ids.has(id))return null;
  const prev=cache.get(def);if(prev)return prev;
  const R=def.R||1,scale=def.scale*R,out={};
  for(const [part,node]of Object.entries(def.parts)){
    const a=casting(T,scale);let replace=false;
    if(id==='ball'){ballPod(a,part);replace=true;}
    else if(part==='head'){if(id==='sazabi')sazabiHead(a);else mobileHead(a,id);replace=true;}
    else if(part==='handL'&&id!=='x1kai'){shield(a,id);replace=true;}
    else{details(a,id,part);replace=id==='x1kai'&&part==='mantle';}
    const extra=a.end();
    if(replace){out[part]=extra;continue;}
    const source=formShell(T,node.model,def.scale,R,id==='deltaplus'?deltaPalette:null);
    out[part]={solid:joined(T,source.solid,extra.solid),glow:joined(T,source.glow,extra.glow)};
  }
  cache.set(def,out);return out;
}

const deltaPalette={0xe8ebf2:0x8496ab,0xc4c9d6:0x718298,0x9ea4b2:0x57697d};
