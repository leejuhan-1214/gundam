// Recover a continuous casting from the occupied cells of a reference rig part. A surface
// vertex is placed at the average of the solid/air crossings around a lattice corner.
// Paint boundaries duplicate color vertices while sharing the casting's continuous normals.
const corners=[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]];
const edges=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
const faces=[
  [1,0,0,1,3,7,5],[-1,0,0,0,4,6,2],
  [0,1,0,2,6,7,3],[0,-1,0,0,1,5,4],
  [0,0,1,4,5,7,6],[0,0,-1,0,2,3,1]
];

export function geometry(T,p,n,c,i){
  if(!i.length)return null;
  const out=new T.BufferGeometry();
  for(const [key,a]of [['position',p],['normal',n],['color',c]])out.setAttribute(key,new T.Float32BufferAttribute(a,3));
  out.setIndex(i);out.computeBoundingSphere();return out;
}

export function formShell(T,model,scale,resolution,remap){
  if(!model?.map.size)return {solid:null,glow:null};
  let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
  for(const v of model.map.values()){
    x0=Math.min(x0,v.x);y0=Math.min(y0,v.y);z0=Math.min(z0,v.z);
    x1=Math.max(x1,v.x);y1=Math.max(y1,v.y);z1=Math.max(z1,v.z);
  }
  x0-=2;y0-=2;z0-=2;
  const w=x1-x0+3,h=y1-y0+3,d=z1-z0+3,wh=w*h,grid=new Uint16Array(wh*d),cornerIds=new Int32Array(grid.length);
  const address=(x,y,z)=>(x-x0)+(y-y0)*w+(z-z0)*wh;
  for(const v of model.map.values())grid[address(v.x,v.y,v.z)]=v.id;
  const neighbor=corners.map(([x,y,z])=>x-1+(y-1)*w+(z-1)*wh);
  const p=[],quads=[],textures=[],occ=new Uint8Array(8);
  function vertex(x,y,z){
    const a=address(x,y,z);
    if(cornerIds[a])return cornerIds[a]-1;
    for(let i=0;i<8;i++)occ[i]=grid[a+neighbor[i]]?1:0;
    let xx=0,yy=0,zz=0,count=0;
    for(const [u,v]of edges){
      if(occ[u]===occ[v])continue;
      xx+=corners[u][0]+corners[v][0]-1;yy+=corners[u][1]+corners[v][1]-1;zz+=corners[u][2]+corners[v][2]-1;count++;
    }
    const div=2*count,idx=p.length/3;
    p.push(x+xx/div,y+yy/div,z+zz/div);cornerIds[a]=idx+1;return idx;
  }
  for(const v of model.map.values()){
    const a=address(v.x,v.y,v.z);
    for(const f of faces){
      if(grid[a+f[0]+f[1]*w+f[2]*wh])continue;
      for(let k=3;k<7;k++){const c=corners[f[k]];quads.push(vertex(v.x+c[0],v.y+c[1],v.z+c[2]));}
      textures.push(v.id);
    }
  }
  const degree=new Uint16Array(p.length/3),sum=new Float32Array(p.length);
  // Relax the cell-frequency stair steps without moving an articulated part's local origin.
  for(const amount of resolution>1?[.67,.67,.67,.67,-.16]:[.54,.48,-.12]){
    sum.fill(0);degree.fill(0);
    for(let q=0;q<quads.length;q+=4)for(let j=0;j<4;j++){
      const u=quads[q+j],v=quads[q+(j+1)%4];degree[u]++;degree[v]++;
      for(let k=0;k<3;k++){sum[u*3+k]+=p[v*3+k];sum[v*3+k]+=p[u*3+k];}
    }
    for(let j=0;j<degree.length;j++)for(let k=0;k<3;k++){
      const a=3*j+k;p[a]+=(sum[a]/degree[j]-p[a])*amount;
    }
  }
  const normals=new Float32Array(p.length);
  for(let q=0;q<quads.length;q+=4){
    const a=3*quads[q],b=3*quads[q+1],c=3*quads[q+2],d=3*quads[q+3];
    const x=p[c]-p[a],y=p[c+1]-p[a+1],z=p[c+2]-p[a+2],u=p[d]-p[b],v=p[d+1]-p[b+1],w=p[d+2]-p[b+2];
    const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
    for(const k of [a,b,c,d]){normals[k]+=nx;normals[k+1]+=ny;normals[k+2]+=nz;}
  }
  const bank=()=>({p:[],n:[],c:[],i:[],vertices:new Map()}),solid=bank(),glow=bank();
  const palette=model.palette.entries;
  const colors=remap?palette.map(e=>e?.color&&remap[e.color.getHex()]!==undefined?new T.Color(remap[e.color.getHex()]):e?.color):null;
  for(let q=0;q<textures.length;q++){
    const id=textures[q],entry=palette[id],store=entry.glow?glow:solid,idx=[];
    for(let j=0;j<4;j++){
      const v=quads[q*4+j],k=v*3,key=v*palette.length+id;
      let index=store.vertices.get(key);
      if(index===undefined){
        index=store.p.length/3;store.vertices.set(key,index);
        store.p.push(p[k]*scale,p[k+1]*scale,p[k+2]*scale);
        const d=Math.hypot(normals[k],normals[k+1],normals[k+2])||1;
        store.n.push(normals[k]/d,normals[k+1]/d,normals[k+2]/d);
        const shade=entry.glow?Math.min(2.2,.70+.40*entry.glow):.90+.10*Math.max(0,normals[k+1]/d);
        const color=colors?colors[id]:entry.color;store.c.push(color.r*shade,color.g*shade,color.b*shade);
      }idx.push(index);
    }
    store.i.push(idx[0],idx[1],idx[2],idx[0],idx[2],idx[3]);
  }
  return {solid:geometry(T,solid.p,solid.n,solid.c,solid.i),glow:geometry(T,glow.p,glow.n,glow.c,glow.i)};
}
