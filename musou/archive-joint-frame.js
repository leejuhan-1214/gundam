// A two-bone mechanical bellows fits inside each pair of armor castings.
// The cuffs are rigidly seated in their own part, while the ribbed center
// follows both bones. The complete frame costs one skinned draw per actor.
import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Matrix4,
  MeshStandardMaterial, Skeleton, Sphere, SkinnedMesh, Uint16BufferAttribute, Vector3,
} from 'three';

const shade=new MeshStandardMaterial({vertexColors:true,color:0xffffff,roughness:.59,metalness:.37,side:DoubleSide});
const seal=new Color(0x343d47), recess=new Color(0x20272e), steel=new Color(0x707d86), bolt=new Color(0x47525b);
const xAxis=new Vector3(1,0,0), yAxis=new Vector3(0,1,0), identity=new Matrix4();
const nativeShapes=new WeakMap();
const bounds={
  head:[.10,.24],torso:[.25,.46],uArm:[.15,.27],fArm:[.105,.205],
  hand:[.065,.145],thigh:[.165,.32],shin:[.14,.27],foot:[.10,.21],
};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const quantile=(values,q)=>values[Math.round((values.length-1)*q)];
const capCount=16;

function shellSection(parts, anchor, axis, side, u, v, min, max) {
  const x=[],y=[],z=[], sample=new Vector3(), depth=min*.68, tolerance=max*.70;
  // Look only near the attachment, discarding the remote edges of a nearby
  // shield, rifle, binder or skirt. Quantiles suppress isolated decorations.
  for(const shell of parts || []){
    const a=shell.geometry.attributes.position;
    for(let i=0;i<a.count;i++){
      sample.fromBufferAttribute(a,i).applyMatrix4(shell.bind).sub(anchor);
      const t=sample.dot(axis), h=sample.dot(u), k=sample.dot(v);
      if(Math.abs(t-side*depth)>tolerance || h*h+k*k>max*max*3.1)continue;
      x.push(h);y.push(k);z.push(t);
    }
  }
  if(x.length<3)return {x:0,y:0,t:side*depth,w:min,d:min};
  x.sort((a,b)=>a-b);y.sort((a,b)=>a-b);z.sort((a,b)=>a-b);
  const mid=values=>clamp((quantile(values,.15)+quantile(values,.85))*.5,-max*.50,max*.50);
  const radius=values=>clamp((quantile(values,.90)-quantile(values,.10))*.48,min*.72,max);
  const t=clamp(side*(side<0?quantile(z,.25):quantile(z,.75)),depth*.65,max*1.10);
  return {x:mid(x),y:mid(y),t:t*side,w:radius(x),d:radius(y)};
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
    const pIndex=names.indexOf(parent), cIndex=names.indexOf(name);
    function vertex(p,w,col) {
      vertices.push(p.x,p.y,p.z);colors.push(col.r,col.g,col.b);
      bones.push(pIndex,cIndex,0,0);weights.push(1-w,w,0,0);
    }
    const at=vertices.length/3;
    // The terminal rings close the exposed cut even when seen from either
    // end. Between the collars, narrow overlapping folds articulate the joint.
    const bands=[[0,.001,seal],[0,1.00,steel],[.12,1.01,bolt],[.18,.82,recess],
      [.29,.90,seal],[.37,.76,recess],[.48,.89,seal],[.57,.74,recess],
      [.68,.89,seal],[.77,.80,recess],[.84,.96,bolt],[1,1,steel],[1,.001,seal]];
    for(const [h,width,col] of bands){
      const mix=(a,b)=>a+(b-a)*h;
      const center=anchor.clone().addScaledVector(axis,mix(a.t,b.t)).addScaledVector(u,mix(a.x,b.x)).addScaledVector(v,mix(a.y,b.y));
      for(let j=0;j<capCount;j++){
        const angle=2*Math.PI*j/capCount;
        vertex(center.clone().addScaledVector(u,Math.cos(angle)*mix(a.w,b.w)*width)
          .addScaledVector(v,Math.sin(angle)*mix(a.d,b.d)*width),h,col);
      }
    }
    for(let i=0;i<bands.length-1;i++)for(let j=0;j<capCount;j++){
      const t=at+i*capCount, k=(j+1)%capCount;
      indices.push(t+j,t+k,t+capCount+j,t+k,t+capCount+k,t+capCount+j);
    }
    // A knee or elbow loads the transverse metal axle inside the flexible
    // boot. Its dark cap and two bright collars remain visible at full flexion.
    if(family==='shin'||family==='fArm'){
      const start=vertices.length/3, radius=Math.min(a.d,b.d)*.62;
      const half=(a.w+b.w)*.49;
      const c=anchor.clone().addScaledVector(u,(a.x+b.x)*.5).addScaledVector(v,(a.y+b.y)*.5);
      const bands=[[-1,0,bolt],[-1,.62,bolt],[-.97,.9,steel],[-.84,1,bolt],[.84,1,bolt],[.97,.90,steel],[1,.62,bolt],[1,0,bolt]];
      for(const [h,w,col] of bands)for(let i=0;i<12;i++){
        const ang=i*Math.PI/6;
        vertex(c.clone().addScaledVector(u,h*half).addScaledVector(v,Math.cos(ang)*w*radius)
          .addScaledVector(axis,Math.sin(ang)*w*radius),.50,col);
      }
      for(let q=0;q<bands.length-1;q++)for(let i=0;i<12;i++){
        const a=start+q*12, j=(i+1)%12;indices.push(a+i,a+j,a+12+i,a+j,a+12+j,a+12+i);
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
      positions[name]=node.getWorldPosition(new Vector3());links[name]=def.parts[name].parent;
      const geometry=def._geoms[name]?.solid;
      if(geometry)shells[name]=[{geometry,bind:node.matrixWorld.clone()}];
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
