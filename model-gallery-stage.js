// Runs only inside the gallery frame. The game and the viewer share their model
// factories and asset URLs, with independent live objects and WebGL resources.
import * as T from 'three';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';

const origin=new URL(import.meta.url).origin;
const notify=(type,id)=>parent.postMessage({gallery:'stage',type,id},origin);
const canvas=document.querySelector('canvas');
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.14;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(31,1,.02,130);
const mount=new T.Group();scene.add(mount);
const lights=new T.HemisphereLight(0xe9f5ff,0xb1a497,1.67);scene.add(lights);
function light(color,power,xyz){const l=new T.DirectionalLight(color,power);l.position.set(...xyz);scene.add(l);}
light(0xffe8c8,2.28,[-6,9,5]);light(0xc4e4ff,1.18,[6,4,5]);light(0xb3d9f6,2.22,[2,6,-7]);

// Broad reflected light cards stay visible on curved painted metal at any zoom.
const envScene=new T.Scene();envScene.background=new T.Color(0x64717a);
const lightsheets=[];
function card(color,w,h,x,y,z){
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color,side:T.DoubleSide}));
  m.position.set(x,y,z);m.lookAt(0,0,0);envScene.add(m);lightsheets.push(m);
}
card(0xffeed9,6,5,-4,4,4);card(0xe6f8ff,7,3,2,4,-5);card(0xb8cadb,3,6,5,1,3);
const pmrem=new T.PMREMGenerator(renderer);
const environment=pmrem.fromScene(envScene,0,0.1,20);scene.environment=environment.texture;scene.environmentIntensity=.65;
pmrem.dispose();for(const s of lightsheets){s.geometry.dispose();s.material.dispose();}

const pad=new T.Group();scene.add(pad);
const padMat=new T.MeshStandardMaterial({color:0x233440,metalness:.16,roughness:.87});
const disc=new T.Mesh(new T.CylinderGeometry(2.25,2.29,.06,80),padMat);disc.position.y=-.048;pad.add(disc);
const marks=[],colors=[];
function line(x1,z1,x2,z2,c){marks.push(x1,0,z1,x2,0,z2);colors.push(...c,...c);}
for(const [r,c] of [[2.16,[.10,.145,.16]],[2.06,[.052,.077,.090]]]){
  for(let i=0;i<120;i++){
    const a=i*Math.PI/60,b=(i+1)*Math.PI/60;line(r*Math.cos(a),r*Math.sin(a),r*Math.cos(b),r*Math.sin(b),c);
  }
}
for(let i=0;i<72;i++){
  const a=i*Math.PI/36,long=i%6===0;
  const c=long?[.34,.245,.135]:[.105,.15,.165],r=long?1.96:2.03;
  line(r*Math.sin(a),r*Math.cos(a),2.11*Math.sin(a),2.11*Math.cos(a),c);
}
const marksGeo=new T.BufferGeometry();marksGeo.setAttribute('position',new T.Float32BufferAttribute(marks,3));marksGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
pad.add(new T.LineSegments(marksGeo,new T.LineBasicMaterial({vertexColors:true})));
const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;
const ctx=shadowCanvas.getContext('2d'),gradient=ctx.createRadialGradient(64,64,3,64,64,64);
gradient.addColorStop(0,'rgba(0,0,0,.8)');gradient.addColorStop(.43,'rgba(0,0,0,.56)');gradient.addColorStop(1,'rgba(0,0,0,0)');
ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
const shadowTexture=new T.CanvasTexture(shadowCanvas);
const shadow=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false}));
shadow.rotation.x=-Math.PI/2;shadow.position.y=.009;scene.add(shadow);

const asset=file=>new URL('./assets/'+file,import.meta.url).href;
const loader=new GLTFLoader(),groundControl={},box=new T.Box3(),size=new T.Vector3(),center=new T.Vector3();
let enemyFactory,airframeFactory,rxAsset,g3Job,rxOriginal,rxPaint,carrier,vessel;
let generation=0,disposed=false,pending=0,currentId='',width=0,height=0;
let rotation=.48,pitch=.16,zoom=1,defaultPitch=.16,halfWidth=1,halfHeight=1,depth=1;
const target=new T.Vector3(),dir=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3(),corner=new T.Vector3();
const pointer=new Map(),airIds={'core-fighter':'fighter',medea:'medea',shuttle:'shuttle'};
const cachedModels=new Map(), originalBounds=new WeakMap(), retained=new Set();
let displayed;
function resetJob(factory,reset){return factory().catch(error=>{reset();throw error;});}
// Settle the display rig into a supported stance, keeping both boot soles level.
// These joints belong to the isolated gallery copy and are posed once at load.
function poseLeg(thigh,knee,foot,spread,advance){
  thigh.rotation.z+=spread;
  thigh.rotation.x-=advance;
  knee.rotation.x+=.18;
  foot.rotation.x+=advance-.18;
  foot.rotation.z-=spread;
}
const standingSuits=new Set(['zaku-i','gouf','gogg','acguy','zgok','char-zgok','gyan','gelgoog','char-gelgoog']);
const displayAzimuth={gyan:-.34,gelgoog:.36,'char-gelgoog':.36};
function poseEnemy(unit,id){
  if(!standingSuits.has(id))return;
  const root=unit.group, aquatic=['gogg','acguy','zgok','char-zgok'].includes(id);
  unit.update(.09,{aim:aquatic ? .42 : .25});
  for(const [side,sign] of [['R',-1],['L',1]]){
    const part=name=>root.getObjectByName(side+name);
    poseLeg(part('Thigh'),part('Shin'),part('Foot'),sign*(aquatic ? .061 : .092),sign < 0 ? .20 : .055);
    part('Arm').rotation.z+=sign*(aquatic ? .08 : .045);
    part('Forearm').rotation.x-=side==='R' ? .19 : .10;
  }
  root.getObjectByName('Chest').rotation.y-=.055;
  root.getObjectByName('Head').rotation.y+=.095;
  // Open the shield side of the stance so the weapon hand and visor read together.
  if(id==='gyan'){
    root.getObjectByName('RArm').rotation.x-=.32;
    root.getObjectByName('RForearm').rotation.x-=.39;
    root.getObjectByName('LArm').rotation.z+=.15;
    root.getObjectByName('LForearm').rotation.y+=.34;
    root.getObjectByName('Chest').rotation.y-=.14;
  }else if(id==='gelgoog'||id==='char-gelgoog'){
    root.getObjectByName('RArm').rotation.z-=.10;
    root.getObjectByName('RForearm').rotation.x-=.25;
    root.getObjectByName('Gun').rotation.x+=.40;
    root.getObjectByName('LForearm').rotation.y+=.37;
  }else if(id==='gouf'){
    root.getObjectByName('RArm').rotation.z-=.09;
    root.getObjectByName('LForearm').rotation.y+=.17;
  }
}
async function loadModel(id){
  if(id==='rx78'||id==='g3'){
    rxAsset??=resetJob(async()=>{
      const [gltf,{createPilot}]=await Promise.all([loader.loadAsync(asset('gundam.glb')),import('./motion.js')]);
      const model=gltf.scene;
      model.traverse(o=>{if(!rxPaint&&o.isMesh&&o.material.map){rxPaint=o.material;rxOriginal=rxPaint.map;}});
      createPilot(T,model).update(.016,{});retained.add(model);return model;
    },()=>{rxAsset=null;});
    const model=await rxAsset;
    let paint=rxOriginal;
    if(id==='g3'){
      g3Job??=resetJob(async()=>{
        const tex=await new T.TextureLoader().loadAsync(asset('g3-paint.webp'));
        for(const key of ['flipY','wrapS','wrapT','colorSpace','anisotropy'])tex[key]=rxOriginal[key];
        return tex;
      },()=>{g3Job=null;});paint=await g3Job;
    }
    return {root:model,paint};
  }
  if(cachedModels.has(id)){const hit=cachedModels.get(id);cachedModels.delete(id);cachedModels.set(id,hit);return hit;}
  const job=resetJob(async()=>{
    let root;
    if(id==='guntank'||id==='guncannon'){
      const {buildArtillerySuit}=await import('./allied-armor.js');
      const suit=buildArtillerySuit(T,new T.Group(),id);root=suit.root;
      if(id==='guncannon'){
        poseLeg(suit.thigh[0],suit.shin[0],suit.foot[0],-.10,.24);
        poseLeg(suit.thigh[1],suit.shin[1],suit.foot[1],.10,.04);
        suit.shoulder[0].rotation.x=-.24;suit.elbow[0].rotation.x=-.43;
        suit.elbow[1].rotation.x=-.19;suit.waist.rotation.y=-.09;suit.head.rotation.y=.17;
      }
    }else if(Object.hasOwn(airIds,id)){
      const {createAirframes}=await import('./support-airframes.js');airframeFactory??=createAirframes(T);root=airframeFactory[airIds[id]];
    }else if(id==='gaw'){
      const {getStoryCarrier}=await import('./ambient-craft.js');carrier??=getStoryCarrier(T,groundControl);root=carrier;
    }else if(id==='white-base'){
      const {createWhiteBase}=await import('./white-base.js');vessel??=createWhiteBase(T);root=await vessel.ready;
    }else{
      const {preloadZaku,createUnits}=await import('./units.js');
      if(!await preloadZaku(T,loader,[id]))throw new Error('Model unavailable: '+id);
      enemyFactory??=createUnits(T);
      const unit=enemyFactory.createEnemy(id);poseEnemy(unit,id);root=unit.group;
    }
    retained.add(root);return {root};
  },()=>{cachedModels.delete(id);});
  cachedModels.set(id,job);return job;
}
function bounds(root){
  root.updateWorldMatrix(true,true);const b=new T.Box3(),local=new T.Box3();
  root.traverseVisible(o=>{
    if(!o.isMesh||o.userData.combatFx)return;
    if(o.isSkinnedMesh){o.skeleton.update();o.computeBoundingBox();}
    else if(o.isInstancedMesh)o.computeBoundingBox();
    else if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
    const bb=(o.isSkinnedMesh||o.isInstancedMesh)?o.boundingBox:o.geometry.boundingBox;
    if(bb)b.union(local.copy(bb).applyMatrix4(o.matrixWorld));
  });
  if(b.isEmpty())throw new Error('No visible model geometry');return b;
}
async function show(id){
  const ticket=++generation;currentId=id;mount.visible=false;pad.visible=false;shadow.visible=false;invalidate();
  try{
    const {root,paint}=await loadModel(id);
    if(disposed||ticket!==generation)return;
    if(paint){rxPaint.map=paint;rxPaint.needsUpdate=true;}
    if(displayed&&displayed!==root)releaseTree(displayed);
    mount.clear();mount.position.set(0,0,0);mount.scale.setScalar(1);mount.add(root);
    // SkinnedMesh.updateMatrixWorld refreshes bindMatrixInverse; updateWorldMatrix
    // alone leaves the previous display scale in the character's skinning matrices.
    mount.updateMatrixWorld(true);
    if(!originalBounds.has(root))originalBounds.set(root,bounds(root));
    box.copy(originalBounds.get(root));box.getCenter(center);box.getSize(size);displayed=root;
    // Keep a small working set for quick comparisons. The game factories already
    // pool common parts. A removed material or geometry can re-upload on reuse.
    for(const [key,job] of cachedModels){
      if(cachedModels.size<=3)break;
      if(key===id)continue;
      cachedModels.delete(key);
      job.then(entry=>{if(entry.root!==displayed&&!disposed){releaseTree(entry.root);retained.delete(entry.root);}}).catch(()=>{});
    }
    const scale=3.35/Math.max(size.x,size.y,size.z);
    mount.scale.setScalar(scale);mount.position.set(-center.x*scale,-box.min.y*scale+.012,-center.z*scale);
    halfWidth=size.x*scale/2;halfHeight=size.y*scale/2;depth=size.z*scale/2;
    target.set(0,halfHeight+.02,0);
    defaultPitch=(size.y<Math.max(size.x,size.z)*.72||id==='guntank')?.30:.12;
    const padRadius=Math.min(1.05,Math.max(.65,Math.max(halfWidth,depth)*.7));pad.scale.set(padRadius,1,padRadius);
    shadow.scale.set(Math.min(4,halfWidth*2.2+.4),Math.min(4,depth*2.4+.42),1);
    mount.visible=true;pad.visible=true;shadow.visible=true;
    fit();render();notify('loaded',id);
  }catch(error){if(!disposed&&ticket===generation){console.error(error);notify('error',id);}}
}
function fit(){
  rotation=displayAzimuth[currentId]??.47;
  pitch=defaultPitch;zoom=1;invalidate();
}
function zoomBy(ratio){zoom=T.MathUtils.clamp(zoom*ratio,.52,4);invalidate();}
function orbit(dx,dy){rotation-=dx;pitch=T.MathUtils.clamp(pitch+dy,-.43,1.27);invalidate();}
function render(){
  if(disposed)return;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(w<1||h<1)return;
  if(width!==w||height!==h){width=w;height=h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  dir.set(Math.sin(rotation)*Math.cos(pitch),Math.sin(pitch),Math.cos(rotation)*Math.cos(pitch));
  right.set(dir.z,0,-dir.x).normalize();up.crossVectors(dir,right);
  const tanV=Math.tan(T.MathUtils.degToRad(camera.fov/2)),tanH=tanV*camera.aspect;
  // Fit every corner in screen space, accounting for depth as well as aspect ratio.
  let fitDistance=0;
  for(const x of [-halfWidth,halfWidth])for(const y of [-halfHeight,halfHeight])for(const z of [-depth,depth]){
    corner.set(x,y,z);
    const span=Math.max(Math.abs(corner.dot(right))/tanH,Math.abs(corner.dot(up))/tanV);
    fitDistance=Math.max(fitDistance,corner.dot(dir)+span*1.115);
  }
  // Move the camera in response to zoom; keep it outside the model at the closest stop.
  const nearest=Math.max(.24,Math.abs(dir.x)*halfWidth+Math.abs(dir.y)*halfHeight+Math.abs(dir.z)*depth+.18);
  const distance=Math.max(nearest,fitDistance/zoom);
  camera.position.copy(target).addScaledVector(dir,distance);camera.lookAt(target);
  pad.visible=mount.visible&&pitch>=-.015;shadow.visible=pad.visible;
  renderer.render(scene,camera);
}
function invalidate(){if(!disposed&&!pending)pending=requestAnimationFrame(()=>{pending=0;render();});}
const watcher=new ResizeObserver(invalidate);watcher.observe(canvas);
const abort=new AbortController();
const on=(target,event,fn,options={})=>target.addEventListener(event,fn,{...options,signal:abort.signal});
on(canvas,'wheel',e=>{e.preventDefault();zoomBy(Math.exp(-T.MathUtils.clamp(e.deltaY*(e.deltaMode===1?18:1),-160,160)*.0022));},{passive:false});
on(canvas,'pointerdown',e=>{
  if(e.pointerType==='mouse'&&e.button!==0)return;
  canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);pointer.set(e.pointerId,{x:e.clientX,y:e.clientY});
});
function spread(){
  const p=[...pointer.values()];
  return p.length===2?Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y):0;
}
on(canvas,'pointermove',e=>{
  const p=pointer.get(e.pointerId);if(!p)return;
  const oldGap=spread(),dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(pointer.size===1)orbit(dx*.009,dy*.007);
  else if(pointer.size===2&&oldGap>3){const next=spread();if(next>3)zoomBy(next/oldGap);}
});
for(const name of ['pointerup','pointercancel','lostpointercapture'])on(canvas,name,e=>pointer.delete(e.pointerId));
on(window,'blur',()=>pointer.clear());
on(window,'keydown',e=>{
  switch(e.key){
    case 'ArrowLeft':orbit(-.13,0);break;case 'ArrowRight':orbit(.13,0);break;
    case 'ArrowUp':orbit(0,.10);break;case 'ArrowDown':orbit(0,-.10);break;
    case '+':case '=':zoomBy(1.22);break;case '-':case '_':zoomBy(1/1.22);break;
    case 'Home':fit();break;case 'Escape':notify('close');break;default:return;
  }
  e.preventDefault();
});
on(window,'message',e=>{
  if(e.source!==parent||e.origin!==origin||e.data?.gallery!=='command')return;
  const {cmd,value}=e.data;
  if(cmd==='model')show(value);
  else if(cmd==='fit')fit();
  else if(cmd==='zoom'&&Number.isFinite(value))zoomBy(value);
});
on(canvas,'webglcontextlost',e=>{e.preventDefault();if(!disposed)notify('boot-error',currentId);});
function releaseTree(root){
  const geometries=new Set(),materials=new Set(),textures=new Set();
  root.traverse(o=>{
    if(o.geometry)geometries.add(o.geometry);
    for(const m of [].concat(o.material||[]))materials.add(m);
  });
  for(const m of materials){for(const t of Object.values(m))if(t?.isTexture)textures.add(t);m.dispose();}
  for(const g of geometries)g.dispose();for(const t of textures)t.dispose();
}
function dispose(){
  if(disposed)return;disposed=true;++generation;abort.abort();watcher.disconnect();cancelAnimationFrame(pending);
  for(const root of retained)releaseTree(root);
  retained.clear();cachedModels.clear();releaseTree(scene);
  environment.dispose();renderer.dispose();renderer.forceContextLoss();
}
window.releaseModelGallery=dispose;on(window,'pagehide',dispose);notify('ready');
