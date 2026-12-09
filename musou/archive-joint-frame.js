// A single skinned surface continues the adjacent armor through each moving seam.
import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Matrix4, MeshStandardMaterial,
  Skeleton, Sphere, SkinnedMesh, Uint16BufferAttribute, Vector2, Vector3,
} from 'three';

const shade=new MeshStandardMaterial({vertexColors:true,roughness:.65,metalness:.22,side:DoubleSide});
const xAxis=new Vector3(1,0,0), yAxis=new Vector3(0,1,0), identity=new Matrix4();
const nativeShapes=new WeakMap(), paintMaps=new WeakMap();
// RX-78 already has complete elbow and knee hinges. Its left-hand pivot carries the shield.
const rxAuthoredJoints=new Set(['fArmR','fArmL','shinR','shinL','handL']);
const bounds={
  head:[.10,.24],torso:[.25,.46],uArm:[.15,.27],fArm:[.105,.205],
  hand:[.065,.145],thigh:[.165,.32],shin:[.14,.27],foot:[.10,.21],
};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const mix=(a,b,h)=>a+(b-a)*h;
const quantile=(a,q)=>a[Math.round((a.length-1)*q)];
const sectors=16;
const directions=Array.from({length:sectors},(_,i)=>new Vector2(
  Math.cos(2*Math.PI*i/sectors),Math.sin(2*Math.PI*i/sectors)));

function paintPixels(map) {
  if(map.isDataTexture)return map.image;
  if(!paintMaps.has(map)){
    const image=map.image, canvas=document.createElement('canvas');
    canvas.width=Math.min(256,image.width);canvas.height=Math.min(256,image.height);
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    paintMaps.set(map,ctx.getImageData(0,0,canvas.width,canvas.height));
  }
  return paintMaps.get(map);
}

function surfaceColor(shell, material, ids, weights) {
  const {color,uv}=shell.geometry.attributes, result=new Color().copy(material.color);
  if(material.vertexColors && color){
    const tint=new Color(0,0,0), corner=new Color();
    for(let i=0;i<ids.length;i++)tint.add(corner.fromBufferAttribute(color,ids[i]).multiplyScalar(weights[i]));
    result.multiply(tint);
  }
  const map=material.map;
  if(map?.image && uv){
    const coord=new Vector2(), corner=new Vector2();
    for(let i=0;i<ids.length;i++)coord.addScaledVector(corner.fromBufferAttribute(uv,ids[i]),weights[i]);
    map.transformUv(coord);
    const {width,height,data}=paintPixels(map);
    const offset=4*(clamp(Math.floor(coord.y*height),0,height-1)*width+clamp(Math.floor(coord.x*width),0,width-1));
    result.multiply(new Color().setRGB(data[offset]/255,data[offset+1]/255,data[offset+2]/255,map.colorSpace||undefined));
  }
  return result;
}

function shellSection(shells,anchor,axis,side,u,v,min,max) {
  const seat=side*min*.62, reach=max*1.65, segments=[],near=[];
  const position=new Vector3();
  for(const shell of shells){
    const g=shell.geometry, attr=g.attributes.position, index=g.index;
    const coords=new Float32Array(attr.count*3);
    for(let i=0;i<attr.count;i++){
      position.fromBufferAttribute(attr,i).applyMatrix4(shell.bind).sub(anchor);
      coords[3*i]=position.dot(u);coords[3*i+1]=position.dot(v);coords[3*i+2]=position.dot(axis)-seat;
    }
    const groups=Array.isArray(shell.material)?g.groups:[{start:0,count:index?.count??attr.count}];
    for(const group of groups){
      const material=Array.isArray(shell.material)?shell.material[group.materialIndex]:shell.material;
      if(!material?.color || !material.visible)continue;
      const seen=new Uint8Array(attr.count);
      for(let t=group.start;t<group.start+group.count;t+=3){
        const a=index?index.getX(t):t, b=index?index.getX(t+1):t+1, c=index?index.getX(t+2):t+2;
        const za=coords[3*a+2],zb=coords[3*b+2],zc=coords[3*c+2];
        if(Math.min(za,zb,zc)>max*.65 || Math.max(za,zb,zc)<-max*.65)continue;
        const ids=[a,b,c], cuts=[];
        for(let j=0;j<3;j++){
          const i=ids[j],k=ids[(j+1)%3],x=coords[3*i],y=coords[3*i+1],z=coords[3*i+2],zk=coords[3*k+2];
          if(!seen[i] && Math.abs(z)<max*.65 && x*x+y*y<reach*reach){
            near.push({x,y,z,shell,material,i});
            seen[i]=1;
          }
          if((z<0)===(zk<0))continue;
          const w=z/(z-zk);
          cuts.push({x:mix(x,coords[3*k],w),y:mix(y,coords[3*k+1],w),j,w});
        }
        if(cuts.length===2)segments.push({a:cuts[0],b:cuts[1],shell,material,ids});
      }
    }
  }
  if(!near.length && !segments.length)return null;
  // A weapon mount or the far edge of a shoulder plate can share the same
  // cutting plane. Use the local armor only to estimate the section's center.
  const xs=near.map(p=>p.x).sort((a,b)=>a-b), ys=near.map(p=>p.y).sort((a,b)=>a-b);
  const center=a=>a.length?clamp((quantile(a,.15)+quantile(a,.85))*.5,-max*.52,max*.52):0;
  const radius=a=>a.length?clamp((quantile(a,.90)-quantile(a,.10))*.55,min*.65,max):min;
  const cx=center(xs), cy=center(ys), rx=radius(xs), ry=radius(ys);
  const outline=[];
  for(const dir of directions){
    const target=1/Math.hypot(dir.x/rx,dir.y/ry);
    let cut=null,distance=0,best=Infinity,along=0;
    for(const s of segments){
      const dx=s.b.x-s.a.x,dy=s.b.y-s.a.y,det=dir.x*dy-dir.y*dx;
      if(Math.abs(det)<1e-9)continue;
      const x=s.a.x-cx,y=s.a.y-cy,r=(x*dy-y*dx)/det,w=(x*dir.y-y*dir.x)/det;
      if(w<0||w>1||r<target*.42||r>Math.min(reach,target*1.55))continue;
      const error=Math.abs(r-target);
      if(error<best){cut=s;best=error;along=w;distance=r;}
    }
    let color;
    if(cut){
      const weights=[0,0,0];
      for(const [p,w] of [[cut.a,1-along],[cut.b,along]]){
        weights[p.j]+=w*(1-p.w);weights[(p.j+1)%3]+=w*p.w;
      }
      color=surfaceColor(cut.shell,cut.material,cut.ids,weights);
    }else{
      // Open or separately cast plates can stop short of the cutting plane.
      // Continue the nearest painted edge into the joint in that case.
      let edge=null;
      const x=cx+dir.x*target,y=cy+dir.y*target;
      for(const p of near){
        const error=(x-p.x)**2+(y-p.y)**2+p.z*p.z*.75;
        if(error<best){edge=p;best=error;}
      }
      if(!edge)return null;
      distance=clamp((edge.x-cx)*dir.x+(edge.y-cy)*dir.y,target*.68,target*1.25);
      color=surfaceColor(edge.shell,edge.material,[edge.i],[1]);
    }
    outline.push({x:dir.x*distance*.84,y:dir.y*distance*.84,color});
  }
  return {cx,cy,seat,outline};
}

export function frameShape(positions, links, shells) {
  const names=Object.keys(positions),vertices=[],colors=[],bones=[],weights=[],indices=[];
  const scale=clamp((positions.head?.y-positions.hips?.y || 1.12)/1.12,.70,1.45);
  let count=0;
  for(const [name,parent] of Object.entries(links)){
    if(!parent || !positions[parent] || !positions[name] || !shells[name]?.length || !shells[parent]?.length)continue;
    const family=name.replace(/[RL]$/,''), range=bounds[family];
    if(!range)continue;
    const limit=range.map(v=>v*scale), anchor=positions[name];
    const side=name.endsWith('L')?'L':'R';
    const next=family==='uArm'?'fArm'+side:family==='thigh'?'shin'+side:family==='fArm'?(side==='L'?'handL':'hand'):family==='shin'?'foot'+side:null;
    const axis=family==='head'||family==='torso'?yAxis.clone():
      (next && positions[next]?positions[next].clone().sub(anchor):anchor.clone().sub(positions[parent])).normalize();
    if(axis.lengthSq()<.5)continue;
    const u=xAxis.clone().addScaledVector(axis,-axis.x);
    if(u.lengthSq()<.025)u.copy(yAxis).addScaledVector(axis,-axis.y);
    u.normalize();const v=new Vector3().crossVectors(axis,u).normalize();
    const a=shellSection(shells[parent],anchor,axis,-1,u,v,...limit);
    const b=shellSection(shells[name],anchor,axis,1,u,v,...limit);
    if(!a || !b)continue;
    const pIndex=names.indexOf(parent), cIndex=names.indexOf(name);
    function vertex(p,w,col) {
      vertices.push(p.x,p.y,p.z);colors.push(col.r,col.g,col.b);
      bones.push(pIndex,cIndex,0,0);weights.push(1-w,w,0,0);
      return vertices.length/3-1;
    }
    const start=vertices.length/3, steps=4;
    for(let k=0;k<=steps;k++){
      const h=k/steps,w=h*h*(3-2*h),inset=1-.18*Math.sin(Math.PI*h);
      const center=anchor.clone().addScaledVector(axis,mix(a.seat,b.seat,h))
        .addScaledVector(u,mix(a.cx,b.cx,h)).addScaledVector(v,mix(a.cy,b.cy,h));
      for(let j=0;j<sectors;j++){
        const from=a.outline[j],to=b.outline[j];
        vertex(center.clone().addScaledVector(u,mix(from.x,to.x,h)*inset)
          .addScaledVector(v,mix(from.y,to.y,h)*inset),w,from.color.clone().lerp(to.color,h));
        if(k<steps){
          const n=start+k*sectors+j,m=start+k*sectors+(j+1)%sectors;
          indices.push(n,m,n+sectors,m,m+sectors,n+sectors);
        }
      }
    }
    for(const [section,w] of [[a,0],[b,1]]){
      const color=new Color(0,0,0);
      for(const p of section.outline)color.add(p.color);
      const cap=vertex(anchor.clone().addScaledVector(axis,section.seat).addScaledVector(u,section.cx)
        .addScaledVector(v,section.cy),w,color.multiplyScalar(1/sectors));
      const rim=start+w*steps*sectors;
      for(let j=0;j<sectors;j++){
        const n=rim+j,m=rim+(j+1)%sectors;
        indices.push(cap,w?n:m,w?m:n);
      }
    }
    count++;
  }
  if(!count)return null;
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
  geometry.setAttribute('skinIndex',new Uint16BufferAttribute(bones,4));
  geometry.setAttribute('skinWeight',new Float32BufferAttribute(weights,4));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  return {geometry,names,count,rest:names.map(n=>new Matrix4().makeTranslation(-positions[n].x,-positions[n].y,-positions[n].z))};
}

export function bindFrame(rig,shape,shadows) {
  if(!shape)return null;
  const skeleton=new Skeleton(shape.names.map(n=>rig.nodes[n]),shape.rest);
  const mesh=new SkinnedMesh(shape.geometry,shade);
  mesh.name='articulated-joint-frame';
  mesh.bind(skeleton,identity);
  // Bounds include the crouched sortie and airborne attacks without having
  // to scan every deformed vertex when the player or an officer leaves view.
  mesh.boundingSphere=new Sphere(new Vector3(0,1.75,0),4.8);
  mesh.castShadow=false;mesh.receiveShadow=shadows;
  rig.root.add(mesh);
  return {mesh,dispose(){mesh.removeFromParent();skeleton.dispose();}};
}

export function fitNativeFrame(rig,shadows) {
  const def=rig.def;
  if(!def.armorId || !rig.nodes.thighR || !rig.nodes.fArmR)return;
  let shape=nativeShapes.get(def);
  if(shape===undefined){
    const positions={},links={},shells={};
    rig.root.updateMatrixWorld(true);
    for(const [name,node] of Object.entries(rig.nodes)){
      if(!bounds[name.replace(/[RL]$/,'')] && name!=='hips')continue;
      positions[name]=node.getWorldPosition(new Vector3());
      if(def.armorId!=='gundam' || !rxAuthoredJoints.has(name))links[name]=def.parts[name].parent;
      const geometry=def._geoms[name]?.solid;
      const plate=node.children.find(mesh=>mesh.geometry===geometry && mesh.isMesh);
      if(geometry && plate)shells[name]=[{geometry,material:plate.material,bind:plate.matrixWorld}];
    }
    shape=frameShape(positions,links,shells);nativeShapes.set(def,shape);
  }
  const fit=bindFrame(rig,shape,shadows);
  if(fit){
    // Native suits can be removed then attached again by selection or co-op.
    // Three rebuilds the bone texture lazily the next time it draws the rig.
    rig.root.addEventListener('removed',()=>fit.mesh.skeleton.dispose());
  }
}
