// Static scenery is indexed by horizontal world cell. A ray tests just the
// occupied cells it crosses, even when a whole city shares one InstancedMesh.
const CELL = 40;
const LEAF_SIZE = 16;

// Inclusive slab tests retain face/edge grazing hits and handle axis-aligned rays.
function entryDistance(ray, box, far) {
  const o=ray.origin,d=ray.direction,min=box.min,max=box.max;
  let lo=0,hi=far;
  if(d.x===0){if(o.x<min.x||o.x>max.x)return Infinity;}
  else{
    const a=(min.x-o.x)/d.x,b=(max.x-o.x)/d.x;
    lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));if(lo>hi)return Infinity;
  }
  if(d.y===0){if(o.y<min.y||o.y>max.y)return Infinity;}
  else{
    const a=(min.y-o.y)/d.y,b=(max.y-o.y)/d.y;
    lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));if(lo>hi)return Infinity;
  }
  if(d.z===0){if(o.z<min.z||o.z>max.z)return Infinity;}
  else{
    const a=(min.z-o.z)/d.z,b=(max.z-o.z)/d.z;
    lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));if(lo>hi)return Infinity;
  }
  return lo;
}

function collidable(object) {
  const material = object.material;
  if (!object.isMesh || !object.geometry?.attributes.position || !material) return false;
  // Plumes, transparent shadows, projected decals and leaf sprites have no solid hull.
  const solid = m => m && m.visible !== false && m.depthWrite !== false && !m.alphaTest;
  return Array.isArray(material) ? material.some(solid) : solid(material);
}

export function createShotGeometry(T, world) {
  const localRay = new T.Ray(), inverse = new T.Matrix4(), instance = new T.Matrix4();
  const matrix = new T.Matrix4(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  const contact = new T.Vector3(), box = () => new T.Box3();
  const geometryCache = new WeakMap();
  let currentGroup = null, cells = new Map(), spanning = [], stamp = 0;
  const cellKey = (x,z) => x * 65536 + z;

  // A shared geometry builds one local triangle hierarchy. Rigid armor parts
  // reuse this as their joint transforms move, and repeated scenery reuses it across instances.
  function triangleIndex(g) {
    if (geometryCache.has(g)) return geometryCache.get(g);
    const pos = g.attributes.position, indices = g.index?.array;
    const start = g.drawRange.start / 3 | 0;
    const end = Math.floor(Math.min((indices?.length ?? pos.count), g.drawRange.start + g.drawRange.count) / 3);
    const count = end-start;
    const order = new Uint32Array(count);
    for (let i=0; i<count; i++) order[i]=start+i;

    let tree = null;
    if (count > 96) {
      const bounds = new Float32Array(count*6);
      for (let i=0; i<count; i++) {
        const n = (start+i)*3;
        a.fromBufferAttribute(pos,indices?indices[n]:n);
        b.fromBufferAttribute(pos,indices?indices[n+1]:n+1);
        c.fromBufferAttribute(pos,indices?indices[n+2]:n+2);
        const k=i*6;
        bounds[k]=Math.min(a.x,b.x,c.x);bounds[k+1]=Math.min(a.y,b.y,c.y);bounds[k+2]=Math.min(a.z,b.z,c.z);
        bounds[k+3]=Math.max(a.x,b.x,c.x);bounds[k+4]=Math.max(a.y,b.y,c.y);bounds[k+5]=Math.max(a.z,b.z,c.z);
      }
      function build(first,last) {
        const region=box(), low=region.min, high=region.max;
        for(let i=first;i<last;i++) {
          const n=(order[i]-start)*6;
          low.x=Math.min(low.x,bounds[n]);low.y=Math.min(low.y,bounds[n+1]);low.z=Math.min(low.z,bounds[n+2]);
          high.x=Math.max(high.x,bounds[n+3]);high.y=Math.max(high.y,bounds[n+4]);high.z=Math.max(high.z,bounds[n+5]);
        }
        const node={region,first,last};
        if(last-first<=LEAF_SIZE)return node;
        const dx=high.x-low.x,dy=high.y-low.y,dz=high.z-low.z;
        const axis=dx>dy&&dx>dz?0:dy>dz?1:2;
        const split=axis===0?low.x+high.x:axis===1?low.y+high.y:low.z+high.z;
        let mid=first;
        for(let i=first;i<last;i++){
          const n=(order[i]-start)*6+axis;
          if(bounds[n]+bounds[n+3]<split){
            const k=order[mid];order[mid++]=order[i];order[i]=k;
          }
        }
        // Coplanar or exceptional long triangles can have identical centroids.
        if(mid===first||mid===last)mid=(first+last)>>1;
        node.left=build(first,mid);node.right=build(mid,last);
        return node;
      }
      tree=build(0,count);
    }
    const data={pos,indices,order,tree};
    geometryCache.set(g,data);
    return data;
  }

  function hullDistance(ray, obj, transform, far) {
    const g=obj.geometry, material=obj.material;
    // Keep the non-unit local direction. Distances in the local triangle
    // tests are still measured in world metres with a nonuniform instance scale.
    inverse.copy(transform).invert();
    localRay.origin.copy(ray.origin).applyMatrix4(inverse);
    const k=inverse.elements, d=ray.direction;
    localRay.direction.set(k[0]*d.x+k[4]*d.y+k[8]*d.z,k[1]*d.x+k[5]*d.y+k[9]*d.z,k[2]*d.x+k[6]*d.y+k[10]*d.z);
    if (!g.boundingBox) g.computeBoundingBox();
    if (entryDistance(localRay,g.boundingBox,far)===Infinity)return Infinity;
    const {pos,indices,order,tree}=triangleIndex(g);
    const invSq=1/localRay.direction.lengthSq();
    let best=far, found=false;
    function leaf(first,last) {
      for(let i=first;i<last;i++){
        const j=order[i]*3;
        a.fromBufferAttribute(pos,indices?indices[j]:j);
        b.fromBufferAttribute(pos,indices?indices[j+1]:j+1);
        c.fromBufferAttribute(pos,indices?indices[j+2]:j+2);
        let face=material;
        if(Array.isArray(material)){
          const group=g.groups.find(item=>j>=item.start&&j<item.start+item.count);
          face=group&&material[group.materialIndex];
        }
        if(!face || !face.visible)continue;
        const crossed=face.side===T.BackSide ? localRay.intersectTriangle(c,b,a,true,contact) :
          localRay.intersectTriangle(a,b,c,face.side!==T.DoubleSide,contact);
        if(!crossed)continue;
        const t=contact.sub(localRay.origin).dot(localRay.direction)*invSq;
        if(t>=0&&t<=best){best=t;found=true;}
      }
    }
    function visit(n) {
      if(!n.left){leaf(n.first,n.last);return;}
      const left=entryDistance(localRay,n.left.region,best),right=entryDistance(localRay,n.right.region,best);
      // Traversing the near node first often avoids an entire rear plate or the back of a hull.
      if(left<=right){
        if(left!==Infinity)visit(n.left);
        if(right!==Infinity&&right<=best)visit(n.right);
      }else{
        if(right!==Infinity)visit(n.right);
        if(left!==Infinity&&left<=best)visit(n.left);
      }
    }
    if(tree){if(entryDistance(localRay,tree.region,best)!==Infinity)visit(tree);}
    else leaf(0,order.length);
    return found?best:Infinity;
  }

  function transformOf(obj, id) {
    if(id<0)return obj.matrixWorld;
    obj.getMatrixAt(id,instance);
    return matrix.multiplyMatrices(obj.matrixWorld,instance);
  }

  function indexScenery(group) {
    currentGroup=group;cells=new Map();spanning=[];
    group.updateWorldMatrix(true,true);
    group.traverseVisible(obj=>{
      if(!collidable(obj))return;
      const g=obj.geometry;
      if(!g.boundingBox)g.computeBoundingBox();
      const count=obj.isInstancedMesh?obj.count:1;
      for(let n=0;n<count;n++){
        const id=obj.isInstancedMesh?n:-1;
        const region=box().copy(g.boundingBox).applyMatrix4(transformOf(obj,id));
        const entry={obj,id,region,stamp:0};
        const x0=Math.floor(region.min.x/CELL),z0=Math.floor(region.min.z/CELL);
        const x1=Math.floor(region.max.x/CELL),z1=Math.floor(region.max.z/CELL);
        if((x1-x0+1)*(z1-z0+1)>96){spanning.push(entry);continue;}
        for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
          const key=cellKey(x,z);
          if(!cells.has(key))cells.set(key,[]);
          cells.get(key).push(entry);
        }
      }
    });
  }

  function fallbackWorld(ray,far) {
    // Older embedders may supply only movement colliders and a height field.
    const {origin:o,direction:d}=ray;
    function inside(t) {
      const x=o.x+d.x*t,y=o.y+d.y*t,z=o.z+d.z*t;
      return world.blocks?.(x,z,.001,y,.002) || (!world.isSpace&&y<(world.heightAt?.(x,z)??-Infinity));
    }
    if (inside(0))return 0;
    for(let t=0;t<far;) {
      let low=t,high=Math.min(t+.5,far);t=high;
      if(!inside(high))continue;
      for(let j=0;j<12;j++){const mid=(low+high)/2;if(inside(mid))high=mid;else low=mid;}
      return high;
    }
    return Infinity;
  }

  function sceneryDistance(ray,far) {
    const group=world.group;
    if(!group)return fallbackWorld(ray,far);
    if(group!==currentGroup)indexScenery(group);
    const serial=++stamp;
    let best=far,hit=false;
    function test(entries){
      if(!entries)return;
      for(const entry of entries) {
        if(entry.stamp===serial)continue;
        entry.stamp=serial;
        if(entryDistance(ray,entry.region,best)===Infinity)continue;
        const t=hullDistance(ray,entry.obj,transformOf(entry.obj,entry.id),best);
        if(t<=best){best=t;hit=true;}
      }
    }
    test(spanning);
    const {origin:o,direction:d}=ray;
    let x=Math.floor(o.x/CELL),z=Math.floor(o.z/CELL);
    const sx=Math.sign(d.x),sz=Math.sign(d.z);
    const stepX=sx?CELL/Math.abs(d.x):Infinity,stepZ=sz?CELL/Math.abs(d.z):Infinity;
    let tx=sx?((x+(sx>0?1:0))*CELL-o.x)/d.x:Infinity;
    let tz=sz?((z+(sz>0?1:0))*CELL-o.z)/d.z:Infinity;
    for(;;){
      test(cells.get(cellKey(x,z)));
      if(Math.min(tx,tz)>best)break;
      if(tx<=tz){x+=sx;tx+=stepX;}else{z+=sz;tz+=stepZ;}
    }
    return hit?best:Infinity;
  }

  function prepareArmor(enemy,epoch) {
    if(enemy.hullEpoch===epoch)return;
    enemy.hullEpoch=epoch;
    const group=enemy.unit.group;
    group.updateWorldMatrix(true,true);
    if(!enemy.hullParts || enemy.dynamicMembership){
      enemy.hullParts??=[];enemy.hullParts.length=0;
      enemy.hullBounds??=box();enemy.partsByMesh??=new WeakMap();
      const visit=obj=>{
        if(!collidable(obj))return;
        for(let n=obj;n;n=n.parent){if(n.userData.combatFx)return;if(n===group)break;}
        let part=enemy.partsByMesh.get(obj);
        if(!part){
          if(!obj.geometry.boundingBox)obj.geometry.computeBoundingBox();
          part={obj,region:box(),visible:false};enemy.partsByMesh.set(obj,part);
        }
        enemy.hullParts.push(part);
      };
      if(enemy.dynamicMembership)group.traverseVisible(visit);else group.traverse(visit);
    }
    enemy.hullBounds.makeEmpty();
    for(const part of enemy.hullParts) {
      const obj=part.obj;
      part.visible=true;
      for(let n=obj;n;n=n.parent){if(!n.visible){part.visible=false;break;}if(n===group)break;}
      if(!part.visible||obj.isInstancedMesh&&obj.count===0)continue;
      if(obj.isInstancedMesh){
        part.region.makeEmpty();
        const temp=box();
        for(let i=0;i<obj.count;i++)part.region.union(temp.copy(obj.geometry.boundingBox).applyMatrix4(transformOf(obj,i)));
      }else part.region.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
      enemy.hullBounds.union(part.region);
    }
  }

  function armorDistance(enemy,ray,far,epoch,skip=null) {
    if(enemy.hp<=0||!enemy.unit.group.visible)return Infinity;
    prepareArmor(enemy,epoch);
    if(entryDistance(ray,enemy.hullBounds,far)===Infinity)return Infinity;
    let best=far,hit=false;
    for(const part of enemy.hullParts){
      if(!part.visible||entryDistance(ray,part.region,best)===Infinity)continue;
      const {obj}=part;
      if(skip){
        let excluded=false;
        for(let n=obj;n;n=n.parent){if(n===skip){excluded=true;break;}}
        if(excluded)continue;
      }
      const count=obj.isInstancedMesh?obj.count:1;
      for(let i=0;i<count;i++){
        const t=hullDistance(ray,obj,transformOf(obj,obj.isInstancedMesh?i:-1),best);
        if(t<=best){best=t;hit=true;}
      }
    }
    return hit?best:Infinity;
  }
  function emittingBranch(surface,origin,epoch) {
    if(!surface.unit.group.visible)return null;
    prepareArmor(surface,epoch);
    let closest=null,distance=.9;
    for(const part of surface.hullParts){
      const gap=part.region.distanceToPoint(origin);
      if(part.visible && gap<distance){distance=gap;closest=part.obj;}
    }
    const root=surface.unit.group;
    while(closest && closest!==root && closest.parent!==root)closest=closest.parent;
    return closest;
  }
  return {sceneryDistance,armorDistance,emittingBranch};
}
