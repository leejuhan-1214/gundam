import * as THREE from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import { createWorld } from './world.js';
import { createUnits, preloadZaku } from './units.js';
import { createCombat } from './combat.js';
import { createLaunch, createThrusters } from './flight.js';
import { createPilot } from './motion.js';
import { createSaber } from './saber.js';
import { createDrive } from './pilot.js';
import { bindInputs } from './input.js';
import { createMaps } from './map.js';

const $=id=>document.getElementById(id);
const stage=$('stage'), canvas=$('scene');
const clamp=THREE.MathUtils.clamp;
const ease=(rate,dt)=>1-Math.exp(-rate*dt);
const angleDelta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));

function studioEnvironment(renderer) {
  const width=256, height=128;
  const data=new Float32Array(width*height*4);
  const dir=new THREE.Vector3();
  const windows=[
    [new THREE.Vector3(-0.65,0.5,0.6).normalize(),[5.4,4.5,3.1],0.81,0.95],
    [new THREE.Vector3(0.7,0.25,-0.6).normalize(),[1.7,2.4,3.5],0.86,0.96],
    [new THREE.Vector3(0,1,0),[2.1,2.2,2.4],0.78,0.95]
  ];
  for(let y=0;y<height;y++) for(let x=0;x<width;x++){
    const phi=Math.PI*((y+.5)/height-.5), theta=2*Math.PI*((x+.5)/width-.5);
    dir.set(Math.cos(phi)*Math.cos(theta),Math.sin(phi),Math.cos(phi)*Math.sin(theta));
    const base=.14+.15*Math.max(0,dir.y);
    const i=(y*width+x)*4;
    data[i]=base*.9; data[i+1]=base; data[i+2]=base*1.13;
    for(const [normal,color,lower,upper] of windows) {
      const strength=THREE.MathUtils.smoothstep(dir.dot(normal),lower,upper);
      for(let k=0;k<3;k++) data[i+k]+=color[k]*strength;
    }
    data[i+3]=1;
  }
  const image=new THREE.DataTexture(data,width,height,THREE.RGBAFormat,THREE.FloatType);
  image.mapping=THREE.EquirectangularReflectionMapping; image.needsUpdate=true;
  const pmrem=new THREE.PMREMGenerator(renderer);
  const target=pmrem.fromEquirectangular(image); image.dispose(); pmrem.dispose();
  return target.texture;
}

async function start() {
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.02;
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0xa6c9df);
  scene.fog=new THREE.FogExp2(0xb5ccda,.00104);
  scene.environment=studioEnvironment(renderer);
  scene.add(new THREE.HemisphereLight(0xe2f1ff,0x9d8470,1.30));
  const sun=new THREE.DirectionalLight(0xffe8c5,2.65);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-50,right:50,top:48,bottom:-48,near:1,far:210});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1536,1536);
  sun.shadow.normalBias=.05;sun.shadow.bias=-.0001;
  scene.add(sun,sun.target);
  const fill=new THREE.DirectionalLight(0xc1ddff,.85);fill.position.set(45,29,-58);scene.add(fill);
  const world=createWorld(THREE,scene);
  const actor=new THREE.Group();scene.add(actor);
  const camera=new THREE.PerspectiveCamera(43,1,.25,3100);
  const drive=createDrive(actor,world), vehicle=drive.state;
  const maps=createMaps(world,$('radar-canvas'),$('world-map'));
  const mobile=()=>stage.clientWidth/stage.clientHeight<.9;
  let phase='ready', initialized=false, introTime=0, follow=true, yaw=Math.PI, pitch=.17, distance=38;
  let hasView=false, lastHud=-1000, shotAim=0, equip='rx78';
  let launch, jets, rig, saber, combat;
  const focus=new THREE.Vector3(),nextFocus=new THREE.Vector3(),boom=new THREE.Vector3();
  const cameraAim=new THREE.Vector3();
  const frame={actor,camera,yaw:0,active:false};
  const mapDialog=$('map-dialog'),help=$('help-dialog');
  const paused=()=>mapDialog.open || help.open || document.hidden;
  function setProjection() {
    const w=stage.clientWidth, h=stage.clientHeight;
    if(!w || !h)return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,mobile()?1.35:1.55));
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.fov=(phase==='ready'||phase==='launch')?(mobile()?52:45):(mobile()?57:47);
    camera.clearViewOffset();
    if(phase==='ready'||phase==='launch')frameLaunchCamera(phase==='ready'?0:Math.min(introTime/5.1,1));
    camera.updateProjectionMatrix();
  }
  function frameLaunchCamera(progress) {
    const w=stage.clientWidth,h=stage.clientHeight;
    const offset=1-THREE.MathUtils.smoothstep(progress,0,.8);
    const x=mobile()?0:Math.round(-.135*w*offset);
    const y=mobile()?Math.round(.082*h*offset):0;
    if(!camera.view?.enabled || camera.view.offsetX!==x || camera.view.offsetY!==y || camera.view.fullWidth!==w || camera.view.fullHeight!==h)
      camera.setViewOffset(w,h,x,y,w,h);
  }
  new ResizeObserver(setProjection).observe(stage);setProjection();
  function setPhase(value) {
    phase=value;stage.dataset.phase=value;frame.active=value==='play';setProjection();
    if(value==='play')canvas.focus({preventScroll:true});
  }
  function setView(newValue) {
    follow=newValue;$('view').setAttribute('aria-pressed',String(follow));
    $('view-label').textContent=follow?'추적 시점':'자유 시점';
  }
  function light() {
    sun.target.position.copy(actor.position);
    sun.position.set(actor.position.x-54,actor.position.y+84,actor.position.z+48);
  }
  function zone() {
    let nearest=world.zones[0], d=Infinity;
    for(const z of world.zones){const n=(actor.position.x-z.x)**2+(actor.position.z-z.z)**2;if(n<d){nearest=z;d=n;}}
    return nearest;
  }
  function mapFrame(now) {
    maps.update({actor,yaw:vehicle.yaw,blips:combat.getBlips(),zone:zone().name,now,expanded:mapDialog.open});
  }
  function toggleMap() {
    if(mapDialog.open){mapDialog.close();return;}
    if(help.open || !initialized)return;
    input.clear();mapDialog.showModal();mapFrame(performance.now());
  }
  function openHelp() {
    if(mapDialog.open)mapDialog.close();
    input.clear();help.showModal();
  }
  function finishIntro() {
    if(!initialized)return;
    saber.reset();shotAim=0;launch.clear();drive.reset();
    setPhase('play');hasView=false;setView(true);yaw=vehicle.yaw+Math.PI;pitch=.16;distance=37;input.clear();
  }
  function go() {
    if(!initialized || paused())return;
    if(phase==='ready'){
      introTime=0;input.clear();
      if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) {finishIntro();return;}
      setPhase('launch');canvas.focus({preventScroll:true});
    }else if(phase==='launch')finishIntro();
    else if(phase==='down'){combat.reset();finishIntro();}
  }
  function returnToLaunch() {
    if(!initialized)return;
    input.clear();drive.reset();combat.reset();maps.clearWaypoint();introTime=0;hasView=false;
    shotAim=0;saber.reset();setPhase('ready');launch.pose(0);jets.update(.1,{power:0,airborne:false});$('next-sortie').hidden=true;
  }
  const input=bindInputs(canvas,{
    canPlay:()=>initialized && phase==='play'&&!paused(),
    command(code){
      if(code==='Enter'){go();return;}
      if(code==='KeyM'){toggleMap();return;}
      if(!initialized || paused() || phase!=='play')return;
      if(code==='KeyV')setView(!follow);
      if(code==='KeyH')drive.toggleHold();
    },
    orbit(dx,dy){setView(false);yaw-=dx*.006;pitch=clamp(pitch+dy*.004,-.29,1.12);},
    zoom(scale){distance=clamp(distance*scale,21,80);}
  });
  $('launch').addEventListener('click',go);$('skip').addEventListener('click',go);$('respawn').addEventListener('click',go);
  $('view').addEventListener('click',()=>setView(!follow));$('reset').addEventListener('click',returnToLaunch);
  $('next-sortie').addEventListener('click',()=>{if(phase==='play'&&combat.getHud().cleared){saber.reset();shotAim=0;combat.reset();$('next-sortie').hidden=true;canvas.focus({preventScroll:true});}});
  $('help').addEventListener('click',openHelp);$('close-help').addEventListener('click',()=>help.close());
  $('open-map').addEventListener('click',toggleMap);$('close-map').addEventListener('click',()=>mapDialog.close());
  for(const dlg of [help,mapDialog]){
    dlg.addEventListener('close',()=>{input.clear();if(phase==='play')canvas.focus({preventScroll:true});});
    dlg.addEventListener('click',e=>{
      if(e.target!==dlg)return;
      const r=dlg.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close();
    });
  }
  const fs=$('fullscreen');if(!document.documentElement.requestFullscreen)fs.hidden=true;
  fs.addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{fs.hidden=true;}});
  document.addEventListener('fullscreenchange',()=>fs.setAttribute('aria-pressed',String(!!document.fullscreenElement)));
  $('launch').disabled=true;
  const loader=new GLTFLoader();
  const [gltf]=await Promise.all([
    loader.loadAsync('./assets/gundam.glb'),
    preloadZaku(THREE,loader)
  ]);
  combat=createCombat(THREE,scene,world,createUnits(THREE));
  const suit=gltf.scene;actor.add(suit);
  let armor;
  suit.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.isSkinnedMesh)o.frustumCulled=false;if(!armor&&o.material.map)armor=o.material;}});
  const original=armor.map;
  const g3=await new THREE.TextureLoader().loadAsync('./assets/g3-paint.webp');
  g3.flipY=original.flipY;g3.colorSpace=THREE.SRGBColorSpace;g3.wrapS=original.wrapS;g3.wrapT=original.wrapT;g3.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());original.anisotropy=g3.anisotropy;
  const select=$('unit-select');
  function equipSuit(){
    equip=select.value==='g3'?'g3':'rx78';armor.map=equip==='g3'?g3:original;armor.needsUpdate=true;
    $('unit-name').textContent=equip==='g3'?'RX-78-3 G-3':'RX-78-2';
  }
  select.addEventListener('change',equipSuit);equipSuit();
  rig=createPilot(THREE,suit);launch=createLaunch(THREE,actor,suit);jets=createThrusters(THREE,actor,suit);
  saber=createSaber(THREE,actor,suit);frame.saber=saber;
  initialized=true;$('launch').disabled=false;
  function introView(progress){
    const cue=launch.pose(progress);camera.position.copy(cue.camera);
    frameLaunchCamera(progress);
    if(mobile())camera.position.sub(cue.target).multiplyScalar(Math.max(1.24,.78/camera.aspect)).add(cue.target);
    camera.lookAt(cue.target);camera.updateMatrixWorld();light();
  }
  function playView(dt) {
    if(follow)yaw+=angleDelta(vehicle.yaw+Math.PI,yaw)*ease(7,dt);
    const sn=Math.sin(yaw), cs=Math.cos(yaw);
    const lead=follow?6.7:0, shoulder=follow?3.6:0;
    const shoulderX=cs*shoulder, shoulderZ=-sn*shoulder;
    nextFocus.set(actor.position.x-sn*lead+shoulderX,
      actor.position.y+(vehicle.crouch?8:11),actor.position.z-cs*lead+shoulderZ);
    if(!hasView){focus.copy(nextFocus);hasView=true;}
    else focus.lerp(nextFocus,ease(12,dt));
    const radius=distance*(mobile()?1.10:1);
    const up=follow?Math.sin(pitch)*radius+1.2:Math.sin(pitch)*radius;
    boom.set(sn*Math.cos(pitch)*radius,up,cs*Math.cos(pitch)*radius);
    // Pull the camera in along the current sight line when a roof or wall intervenes.
    let fraction=1;
    const samples=Math.ceil(radius/2);
    for(let i=1;i<=samples;i++){
      const t=i/samples,x=focus.x+boom.x*t,y=focus.y+boom.y*t,z=focus.z+boom.z*t;
      if(world.blocks(x,z,.35,y,.45)){fraction=Math.max(.15,(i-1)/samples);break;}
    }
    camera.position.copy(focus).addScaledVector(boom,fraction);
    camera.position.y=Math.max(camera.position.y,world.heightAt(camera.position.x,camera.position.z)+.9);
    camera.lookAt(focus);camera.updateMatrixWorld();light();
  }
  function text(id,value){const el=$(id);if(el && el.textContent!==String(value))el.textContent=String(value);}
  function hud(now,vital){
    const hp=Math.max(0,Math.round(vital.hp)),energy=Math.round(vehicle.energy);
    text('zone',zone().name);text('hp',hp);text('energy',energy);text('altitude',Math.round(vehicle.altitude));
    text('state',vehicle.status);text('mode',vehicle.airborne?'공중':'지상');text('speed',Math.round(vehicle.speed*3.6));text('kills',vital.kills);
    text('heading',String((Math.round(180+THREE.MathUtils.radToDeg(-vehicle.yaw))+360)%360).padStart(3,'0')+'°');
    text('target',vital.targetName?vital.targetName+' · '+Math.ceil(vital.targetHp/vital.targetMaxHp*100)+'%':'표적 없음');
    text('battle-note',vital.message||'');
    text('coord','X '+Math.round(actor.position.x)+'　Z '+Math.round(actor.position.z));
    stage.style.setProperty('--energy',energy+'%');stage.style.setProperty('--hp',hp+'%');
    stage.style.setProperty('--hit-flash',vital.hitPulse.toFixed(2));
    stage.style.setProperty('--damage-flash',vital.damagePulse.toFixed(2));
    const lock=$('lock-on');lock.hidden=!vital.targetScreen || !vital.targetName;
    if(!lock.hidden){lock.style.left=vital.targetScreen.x*100+'%';lock.style.top=vital.targetScreen.y*100+'%';}
    $('next-sortie').hidden=!vital.cleared;
    const hold=document.querySelector('[data-key="KeyH"]');hold?.setAttribute('aria-pressed',String(vehicle.hold));
    mapFrame(now);
  }
  function simulate(dt){
    const pressed=input.read();camera.getWorldDirection(cameraAim);
    pressed.follow=follow;pressed.aimYaw=Math.atan2(cameraAim.x,cameraAim.z);
    drive.step(dt,pressed);frame.yaw=vehicle.yaw;
    playView(dt);
    if(pressed.saber)combat.playerFire('saber',frame);
    else if(pressed.fire && combat.playerFire('rifle',frame))shotAim=1;
    shotAim=saber.state.active?0:Math.max(0,shotAim-dt*1.65);
    const speed=clamp(vehicle.speed/(vehicle.boost?30:7.2),0,1);
    rig.update(dt,{speed,boosting:vehicle.boost,crouch:vehicle.crouch,turn:vehicle.turn,
      reverse:vehicle.reverse,airborne:vehicle.airborne,vertical:clamp(vehicle.vy/21,-1,1),
      forward:vehicle.forward,lateral:vehicle.lateral,aim:shotAim,firing:shotAim});
    saber.update(dt);
    jets.update(dt,{power:vehicle.power,vertical:clamp(vehicle.vy/21,-1,1),speed:clamp(vehicle.speed/48,0,1),forward:vehicle.forward,airborne:vehicle.airborne});
    combat.update(dt,frame);
    const stats=combat.getHud();
    if(stats.defeated){input.clear();saber.reset();jets.update(.2,{power:0,airborne:false});setPhase('down');}
    return stats;
  }
  let previousTime=0;
  setPhase('ready');introView(0);
  renderer.setAnimationLoop(time=>{
    const dt=Math.min(.08,Math.max(.001,(time-previousTime)*.001||.016));previousTime=time;
    if(document.hidden)return;
    if(!paused()){
      if(phase==='launch'){
        introTime+=dt;const t=Math.min(introTime/5.1,1);
        introView(t);if(t>=1)finishIntro();
      }else if(phase==='ready')introView(0);
      else if(phase==='play'){
        const stats=simulate(dt);
        if(time-lastHud>65){hud(time,stats);lastHud=time;}
      }
      renderer.render(scene,camera);
    }else if(mapDialog.open)mapFrame(time);
    if(!$('loading').hidden)$('loading').hidden=true;
  });
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();renderer.setAnimationLoop(null);showError('그래픽 연결이 끊겼습니다.');});
}
function showError(message) {
  const loading=$('loading');loading.hidden=false;$('loading-label').textContent=message;
  if(!loading.querySelector('button')){
    const retry=document.createElement('button');retry.type='button';retry.textContent='다시 불러오기';retry.onclick=()=>location.reload();loading.append(retry);
  }
}
start().catch(error=>{console.error(error);showError(/WebGL/i.test(error.message)?'이 기기에서 WebGL 3D 화면을 열 수 없습니다.':'작전 구역을 불러오지 못했습니다.');});
