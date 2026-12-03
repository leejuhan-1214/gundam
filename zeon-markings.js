// Stencils are projected onto the actual local armor surface once per model and color.
// Each actor reuses the resulting joint-local geometry even while the individual plates move.
const fieldPaint=new WeakMap();
const jointName=/^(Hip|Chest|Head|MonoEyeScanner|CommanderFin|[LR](Arm|Forearm|Hand|Thigh|Shin|Foot)|Gun|Muzzle|MeleeSocket)$/;
const boneFront=[0,0,1],shoulderFlank=[-1,0,0];
const boneTag='#e2d9ba',darkTag='#61646a';
const digitBars=[[[0,.91],[.10,1],[.53,1],[.61,.92],[.52,.84],[.10,.84]],[[.52,.82],[.61,.90],[.62,.57],[.53,.51],[.47,.57]],[[.52,.43],[.61,.49],[.61,.11],[.52,.03],[.47,.12]],[[.09,.16],[.52,.16],[.60,.08],[.52,0],[.09,0],[0,.08]],[[.01,.47],[.09,.42],[.15,.34],[.14,.16],[.06,.08],[0,.16]],[[0,.85],[.09,.92],[.15,.83],[.15,.59],[.08,.52],[0,.60]],[[.09,.55],[.50,.55],[.58,.48],[.50,.42],[.09,.42],[.025,.48]]];
const numerals={'0':[0,1,2,3,4,5],'1':[1,2],'4':[1,2,5,6],'5':[0,2,3,5,6],'6':[0,2,3,4,5,6],'7':[0,1,2],'9':[0,1,2,3,5,6]};
const emblem=[[[0,-.56],[-.09,-.26],[-.07,-.05],[-.20,.09],[-.08,.04],[0,.50],[.08,.04],[.20,.09],[.07,-.05],[.09,-.26]],[[.04,-.19],[.18,.02],[.51,.19],[.46,.31],[.32,.19],[.18,.14],[.40,.38],[.35,.43],[.11,.26],[.04,.05]],[[.06,-.32],[.21,-.18],[.44,-.09],[.50,.03],[.25,-.03],[.15,-.11]]];
function patterns(style){
  if(style==='crest')return [emblem[0],emblem[1],emblem[2],...emblem.slice(1).map(poly=>poly.map(([x,y])=>[-x,y]))];
  if(style==='service')return [[[-.45,-.02],[.45,-.02],[.45,.045],[-.45,.045]],[[-.44,.17],[-.30,.17],[-.39,.34],[-.53,.34]],[[-.18,.17],[-.04,.17],[-.13,.34],[-.27,.34]]];
  const shapes=[];
  for(let i=0;i<style.length;i++)for(const bar of numerals[style[i]]||[])shapes.push(digitBars[bar].map(([x,y])=>[(x+i*.76-style.length*.36)*.85,(y-.5)*.85]));
  return shapes;
}
function marksFor(kind){
  const front=boneFront,small=boneTag;
  if(kind.includes('zaku'))return [
    ['RArm',shoulderFlank,-.26,-.64,1.14,'crest',small],['RArm',shoulderFlank,-.30,-2.12,.60,'06',small],['LShin',front,.32,-2.73,.43,'06',small],['LArm',front,.47,.29,.40,'service',small]];
  if(kind==='gouf')return [['LArm',front,.04,.49,.76,'crest',small],['RShin',front,-.27,-2.63,.51,'07',small],['Chest',front,-.96,2.02,.51,'service',small]];
  if(kind.includes('dom'))return [['RShin',front,-.95,-3.65,.68,'09',small],['LShin',front,.91,-4.01,.49,'service',small]];
  if(kind.includes('zgok'))return [['Chest',front,-1.76,1.23,.37,'07',darkTag],['LForearm',front,.14,-.93,.39,'crest',small],['RShin',front,-.36,-2.61,.48,'service',small]];
  if(kind==='gyan')return [['LArm',front,.23,.13,.47,'crest',darkTag],['RShin',front,-.23,-2.75,.41,'15',darkTag],['Hip',front,.85,-.89,.44,'service',small]];
  return [['RArm',front,-.55,.04,.50,'crest',small],['LShin',front,.25,-2.45,.54,'14',small],['Chest',front,.90,1.73,.37,'service',small]];
}
export function applyZeonMarkings(T,root,kind){
  if(!fieldPaint.has(T))fieldPaint.set(T,{material:new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.13,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:T.DoubleSide}),models:new Map()});
  const cache=fieldPaint.get(T);
  if(!cache.models.has(kind)){
    root.updateMatrixWorld(true);
    const ray=new T.Raycaster(),ink=new T.Color(),normalMatrix=new T.Matrix3(),target=new T.Vector3(),rayDirection=new T.Vector3();
    const result=[];
    for(const [name,orientation,u,v,scale,style,tint] of marksFor(kind)){
      const pivot=root.getObjectByName(name);if(!pivot)continue;
      const surfaces=[];
      function collect(o){if(o!==pivot&&jointName.test(o.name))return;if(o.isMesh&&o.visible&&!o.userData.combatFx)surfaces.push(o);for(const child of o.children)collect(child);}
      collect(pivot);
      const dir=new T.Vector3(...orientation),tangent=new T.Vector3(0,1,0).cross(dir).normalize();
      const inv=pivot.matrixWorld.clone().invert(),cachePoints=new Map(),verts=[],normals=[],colors=[];ink.set(tint);
      function sample(x,y){
        const key=x.toFixed(4)+','+y.toFixed(4);if(cachePoints.has(key))return cachePoints.get(key);
        target.copy(tangent).multiplyScalar(u+x*scale);target.y=v+y*scale;target.addScaledVector(dir,16).applyMatrix4(pivot.matrixWorld);
        rayDirection.copy(dir).negate().transformDirection(pivot.matrixWorld);ray.set(target,rayDirection);
        const hit=ray.intersectObjects(surfaces,false)[0];let point=null;
        if(hit){
          normalMatrix.getNormalMatrix(inv.clone().multiply(hit.object.matrixWorld));
          const n=hit.face.normal.clone().applyNormalMatrix(normalMatrix);
          if(n.dot(dir)>.37){const q=hit.point.clone().applyMatrix4(inv).addScaledVector(n,.008);point={q,n};}
        }
        cachePoints.set(key,point);return point;
      }
      for(const polygon of patterns(style)){
        const outline=polygon.map(([x,y])=>new T.Vector2(x,y));
        for(const tri of T.ShapeUtils.triangulateShape(outline,[])){
          const pts=tri.map(i=>sample(...polygon[i]));if(pts.some(p=>!p))continue;
          const d=pts.map(({q})=>q.dot(dir));if(Math.max(...d)-Math.min(...d)>scale*.60)continue;
          for(const {q,n} of pts){verts.push(q.x,q.y,q.z);normals.push(n.x,n.y,n.z);colors.push(ink.r,ink.g,ink.b);}
        }
      }
      if(!verts.length)continue;
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeBoundingSphere();result.push([name,geo]);
    }
    cache.models.set(kind,result);
  }
  for(const [name,geo] of cache.models.get(kind)){
    const ink=new T.Mesh(geo,cache.material);ink.name='PaintedStencil';ink.userData.combatFx=true;root.getObjectByName(name).add(ink);
  }
}
