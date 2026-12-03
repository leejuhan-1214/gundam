// Each part is drawn around its live skeleton pivot. Solids and luminous optics stay in separate draw batches.
function geometry(T, positions, normals, colors, indices) {
  if (!indices.length) return null;
  const mesh = new T.BufferGeometry();
  mesh.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  mesh.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  mesh.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  mesh.setIndex(indices);
  mesh.computeBoundingSphere();
  return mesh;
}
const tau=Math.PI*2;
const power=(x,e)=>Math.sign(x)*Math.abs(x)**e;

export function casting(T,scale=1){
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
