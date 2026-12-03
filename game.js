import * as THREE from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import {createTheater} from './theaters.js';
import {CHAPTERS,SPEAKERS,createCampaign} from './campaign.js';
import {ASSAULT_CHAPTERS} from './assault-campaign.js';
import {drawAssaultRadar} from './assault-radar.js';
import {createView} from './view.js';
import {createTimeFocus} from './time-focus.js';
import {createWeaponReserve} from './weapon-reserve.js';
import {createWeaponAim} from './weapon-aim.js';
import {createStoryShips} from './ambient-craft.js';
import {createFinaleDuel} from './finale-duel.js';
import {createCockpit} from './cockpit.js';
import {createCockpitArms} from './cockpit-arms.js';
import {createSound} from './sound.js';
import {createSupportCraft} from './support-craft.js';
import { createUnits, preloadZaku } from './units.js';
import { createCombat } from './combat.js';
import { createLaunch, createThrusters } from './flight.js';
import { createPilot } from './motion.js';
import { createSaber } from './saber.js';
import { createDrive } from './pilot.js';
import { bindInputs } from './input.js';
import { createMaps } from './map.js';

const nodes=new Map();
function $(id){if(!nodes.has(id))nodes.set(id,document.getElementById(id));return nodes.get(id);}
const stage=$('stage'), canvas=$('scene');
const clamp=THREE.MathUtils.clamp;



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
  const modes={assault:ASSAULT_CHAPTERS,story:CHAPTERS};
  const campaigns={};
  for(const key of Object.keys(modes)){
    campaigns[key]=createCampaign({mode:key,onStage:activateStage,onComplete:completeEpisode});
  }
  const preference='gundam.side3.play-mode';
  let mode='assault';
  try{if(localStorage.getItem(preference)==='story')mode='story';}catch{}
  let campaign=campaigns[mode],menuMode=mode;
  function savedSelection(key){
    const save=campaigns[key].getSave();
    return Math.min(modes[key].length,save.chapterId+(save.chapterComplete?1:0));
  }
  let selected=savedSelection(mode);
  const chapter=()=>modes[mode][selected-1];
  const loader=new GLTFLoader();
  const rosterKinds=ep=>new Set(ep.stages.flatMap(order=>(order.roster||[]).map(unit=>unit.kind)));
  const episodeAssets=ep=>preloadZaku(THREE,loader,rosterKinds(ep));
  const startingAssets=Promise.all([loader.loadAsync('./assets/gundam.glb'),episodeAssets(chapter())]);
  const coarse=window.matchMedia('(pointer:coarse)').matches;
  const renderer=new THREE.WebGLRenderer({canvas,antialias:!coarse,powerPreference:'high-performance'});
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
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(coarse?512:1024,coarse?512:1024);
  sun.shadow.normalBias=.05;sun.shadow.bias=-.0001;
  scene.add(sun,sun.target);
  const fill=new THREE.DirectionalLight(0xc1ddff,.85);fill.position.set(45,29,-58);scene.add(fill);
  const sound=createSound();
  const world=createTheater(THREE,scene,chapter().theater);
  const actor=new THREE.Group();scene.add(actor);
  const camera=new THREE.PerspectiveCamera(55,1,.22,3700);
  scene.add(camera);
  let finale,cockpit,maps;
  const reserve=createWeaponReserve(),timeFocus=createTimeFocus({reducedMotion:window.matchMedia('(prefers-reduced-motion: reduce)').matches});
  const storyShips=createStoryShips(THREE,scene,world);
  const view=createView(THREE,camera,actor,world);
  const drive=createDrive(actor,world),vehicle=drive.state;
  const allyRoot=new THREE.Group();scene.add(allyRoot);
  let allies;
  async function loadWingmen(ep){
    if(allies||!ep.stages.some(order=>order.allies?.length))return;
    const {createAllies}=await import('./allies.js');
    allies=createAllies(THREE,allyRoot,world,(muzzle,direction,owner)=>combat.supportFire(muzzle,direction,owner));
  }
  const craft=createSupportCraft(THREE);scene.add(craft.marker);actor.add(craft.fighter);
  craft.marker.visible=craft.fighter.visible=false;
  const focus=new THREE.Vector3(),projected=new THREE.Vector3();
  const lastShot=new THREE.Spherical(),followShot=new THREE.Spherical();
  const orbitOffset=new THREE.Vector3(),followSight=new THREE.Vector3();
  const objectivePosition=new THREE.Vector3(),velocity=new THREE.Vector3();
  const mobile=()=>stage.clientWidth/stage.clientHeight<.9;
  const frame={actor,camera,reserve,yaw:0,active:false,fighter:false,fighterModel:craft.fighter,aimNdc:new THREE.Vector2()};
  const weapons=['rifle','saber','vulcan'];
  const weaponNames={rifle:'빔 라이플',saber:'빔 사벨',vulcan:'헤드 발칸'};
  const mapDialog=$('map-dialog'),pauseMenu=$('pause-dialog'),chapterSelect=$('chapter-select');
  let phase='ready',initialized=false,introTime=0,shotAim=0,lastHud=-1000,radioTTL=0,objectiveTTL=0;
  let awaitingPilot=true,audioStarted=false,starting=false,orderNow=null,serviceNotice=0;
  let previousBlade='',previousCue='',weapon='rifle',theater=world.id,episodeDone=false;
  let sectorNotice=0;
  let launch,jets,rig,saber,combat,suit,armorMesh,cockpitArms,lastRadio;
  let onFoot=false;
  const paused=()=>mapDialog.open||pauseMenu.open||stage.dataset.gallery==='true'||document.hidden;
  function text(id,value){const el=$(id);if(el.textContent!==String(value??''))el.textContent=value??'';}
  function playFov(aspect){
    const cockpitFov=Math.max(70,THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(27.5))/aspect)));
    return THREE.MathUtils.lerp(58,cockpitFov,view.cockpitBlend);
  }
  function projection(fov){
    const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
    const angle=fov??(phase==='launch'?(mobile()?52:45):playFov(w/h));
    if(camera.aspect!==w/h||camera.fov!==angle){
      camera.aspect=w/h;camera.fov=angle;camera.updateProjectionMatrix();
    }
  }
  function resize(){
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,coarse?1.15:1.5));
    renderer.setSize(stage.clientWidth,stage.clientHeight,false);projection();
  }
  new ResizeObserver(()=>{resize();if(mapDialog.open)mapFrame();}).observe(stage);resize();
  function syncCamera(){
    const internal=phase==='play'&&view.cockpitBlend>.88;
    stage.dataset.camera=internal?'cockpit':'chase';
    if(internal){
      cockpit??=createCockpit(THREE,camera);
      if(!frame.fighter&&armorMesh)cockpitArms??=createCockpitArms(THREE,armorMesh);
    }
    if(armorMesh)armorMesh.visible=!internal&&!frame.fighter;
    if(cockpitArms)cockpitArms.visible=internal&&!frame.fighter;
    if(craft.fighter)craft.fighter.visible=frame.fighter&&!internal;
    $('view').setAttribute('aria-pressed',String(view.mode==='cockpit'));
    text('view-label',view.mode==='cockpit'?'조종석 시점':'후방 시점');projection();
  }
  function setPhase(value){
    phase=value;stage.dataset.phase=value;frame.active=value==='play';syncCamera();
    if(value!=='play'&&value!=='launch')input.releaseMouse();
    if(value==='play'&&!paused())canvas.focus({preventScroll:true});
    $('skip').hidden=value!=='launch';
    $('pause-toggle').hidden=value!=='play'&&value!=='launch';
    $('gallery-toggle').hidden=$('pause-toggle').hidden;
    $('episode-report').hidden=value!=='report';
    $('assault-hud').hidden=value!=='play'||mode!=='assault';
    if(value!=='play'){$('duel-cue').hidden=true;$('mission-marker').hidden=true;$('objective-toast').hidden=true;}
  }
  function light(){
    sun.target.position.copy(actor.position);sun.position.copy(actor.position).add(focus.set(-54,84,48));
  }
  function selectWorld(id){
    if(theater===id)return;world.setTheater(id);theater=id;maps?.refresh();
  }
  function radio(line,seconds=5.4){
    if(!line?.text)return;
    lastRadio=line;radioTTL=seconds;
    const img=$('radio').querySelector('img');const person=SPEAKERS[line.speaker];
    if(person&&img.dataset.person!==line.speaker){img.src='./assets/radio/'+line.speaker+'.webp';img.dataset.person=line.speaker;img.alt=person;}
    img.parentElement.hidden=!person;text('speaker',person||'함내 방송');text('dialogue',line.text);$('radio').hidden=false;
  }
  function arm(id){
    if(frame.fighter)id='vulcan';
    else if(orderNow?.weapons&&!orderNow.weapons.includes(id))id=orderNow.weapons.includes(weapon)?weapon:orderNow.weapons[0];
    if(weapon!==id&&phase==='play'){if(id==='saber')sound.play('draw');else if(weapon==='saber')sound.play('sheath');}
    weapon=id;saber.equip(id==='saber');stage.dataset.weapon=id;
    text('weapon-name',frame.fighter?'코어 파이터 기관포':weaponNames[id]);
  }
  function refreshSelection(){
    const ep=modes[menuMode][Number(chapterSelect.value)-1];
    if(!ep)return;
    const resume=menuMode!==mode && campaigns[menuMode].getSave();
    const atSaved=resume?.hasProgress&&resume.chapterId===ep.id;
    const continuing=atSaved&&!resume.chapterComplete;
    const current=menuMode===mode&&ep.id===selected;
    const noun=menuMode==='assault'?'작전':'에피소드';
    text('briefing',ep.briefing);
    const record=atSaved&&resume.chapterComplete&&menuMode==='assault'&&ep.id===modes.assault.length;
    text('launch-label',record?'승리 기록 보기':continuing?noun+' 이어하기':current?noun+' 다시 시작':noun+' 시작');
  }
  function selectMenuMode(key){
    menuMode=key;
    for(const name of Object.keys(modes))$('mode-'+name).setAttribute('aria-pressed',String(name===key));
    text('chapter-label',key==='assault'?'작전':'에피소드');
    const options=modes[key].map(ep=>new Option(ep.id+(key==='assault'?'작전':'화')+' · '+ep.title,String(ep.id)));
    chapterSelect.replaceChildren(...options);
    chapterSelect.value=String(key===mode?selected:savedSelection(key));
    refreshSelection();
  }
  function showObjective(order){
    text('objective',order.text);text('pause-objective',order.text);
    objectiveTTL=6;$('objective-toast').hidden=phase!=='play';
  }
  function activateStage({chapter:ep,stage:order,index,chapterChanged,resumed}){
    orderNow=order;selectWorld(ep.theater);
    const assault=mode==='assault';
    if(assault&&index>0&&!chapterChanged&&!resumed){
      combat.repair(18);
      reserve.resupply();
      sectorNotice=2.8;
      sound.play(order.boss?'boss':'sector');
    }
    combat.setEncounter({roster:order.roster||[],episode:ep.storyId??ep.id,assault,boss:!!order.boss,
      origin:actor.position,heading:vehicle.yaw});
    onFoot=order.type==='duel';stage.dataset.footDuel=String(onFoot);
    if(onFoot){input.clear();finale??=createFinaleDuel(THREE,scene);finale.start();}else finale?.clear();
    frame.fighter=order.vehicle==='core-fighter';
    suit.visible=!frame.fighter;arm(frame.fighter?'vulcan':weapon);
    syncCamera();craft.setObjective(order,world);storyShips.set(ep.storyId??ep.id,order,index);allies?.set(order.allies||[]);
    if(frame.fighter){actor.position.y=Math.max(actor.position.y,world.heightAt(actor.position.x,actor.position.z)+3.5);}
    if(order.point){
      const {x,z}=order.point;
      if(order.action&&craft.storyTarget?.visible)craft.storyCenter(objectivePosition);
      else objectivePosition.set(x,(world.navigationSurfaceAt?.(x,z)??world.heightAt(x,z))+Math.max(5.2,order.minAltitude||0),z);
    }
    showObjective(order);text('objective-progress','');
    if(phase==='play')radio(order.radio,assault?3.8:5.4);
    else lastRadio=order.radio;
  }
  function completeEpisode(){
    episodeDone=true;storyShips.clear();allies?.set([]);craft.marker.visible=false;$('mission-marker').hidden=true;
    const ep=chapter();text('objective-progress','');
    setPhase('report');input.clear();$('radio').hidden=true;
    const tv=ep.storyId??ep.id,assault=mode==='assault',last=selected===modes[mode].length;
    $('episode-frame').src='./assets/episodes/'+String(tv).padStart(2,'0')+'.webp';
    $('episode-frame').alt='기동전사 건담 TV판 제'+tv+'화의 한 장면';
    $('episode-report').dataset.result=assault&&last?'victory':'clear';
    text('report-number',assault?'작전 '+ep.id+' 완료 · '+campaign.getState().sortieKills+'기 격추':'제'+ep.id+'화 · 작전 기록');
    text('report-title',assault&&last?'최종 승리 · '+ep.title:ep.title);
    text('report-text',ep.ending||ep.debrief);
    $('next-sortie').hidden=false;text('next-sortie',last?'작전 기록으로':assault?'다음 전역 출격':'다음 화 시작');
    $('next-sortie').focus({preventScroll:true});
  }
  function mapFrame(){
    if(!combat||!mapDialog.open)return;
    maps??=createMaps(world,$('world-map'));
    maps.update({actor,yaw:vehicle.yaw,blips:combat.getBlips(),supply:!frame.fighter&&reserve.needsService(),
      objective:phase==='play'&&!episodeDone?campaign.getState()?.point:null});
  }
  function toggleMap(){
    if(stage.dataset.gallery==='true')return;
    if(mapDialog.open){mapDialog.close();return;}
    if(!initialized||onFoot||starting)return;
    input.clear();input.releaseMouse();mapDialog.showModal();mapFrame();
  }
  function finishIntro(){
    launch.clear();drive.reset();view.reset();setPhase('play');input.clear();
    const order=campaign.getState().stage;showObjective(order);radio(order.radio);view.update(0,vehicle,frame.fighter);
  }
  function gesture(){
    awaitingPilot=false;
    if(!audioStarted){audioStarted=true;sound.wake();}
  }
  async function begin(resume=true,retrying=false){
    if(!initialized||starting)return;
    starting=true;input.clear();
    try{
      await Promise.all([episodeAssets(chapter()),loadWingmen(chapter())]);
      previousBlade=previousCue='';episodeDone=false;shotAim=0;introTime=0;lastHud=-1000;
      reserve.resupply();serviceNotice=sectorNotice=0;timeFocus.reset();sound.setTimeScale(1);stage.style.setProperty('--focus','0');
      maps?.clearWaypoint();$('next-sortie').hidden=true;$('radio').hidden=true;radioTTL=0;
      frame.fighter=false;suit.visible=true;selectWorld(chapter().theater);saber.reset();weapon='rifle';
      launch.clear();drive.reset();view.reset();combat.reset([]);
      const save=campaign.getSave();
      const finalRecord=mode==='assault'&&selected===modes.assault.length&&save.chapterComplete;
      const continueStage=resume&&save.chapterId===selected&&(!save.chapterComplete||finalRecord);
      const useIntro=!retrying&&selected===1&&(!continueStage||save.stageIndex===0)&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setPhase(useIntro?'launch':'play');campaign.start(selected,{resume:continueStage});
      text('episode-label',(mode==='assault'?'작전 '+selected:'제'+selected+'화')+' · '+chapter().title);
      if(useIntro){sound.play('startup');introView(0);}
      else {view.update(0,vehicle,frame.fighter);light();}
    }finally{starting=false;}
  }
  function playEpisode(resume,retrying=false){begin(resume,retrying).catch(err=>{console.error(err);showError('작전을 불러오지 못했습니다.');});}
  function pauseGame(showOperations=false){
    if(!initialized||paused()||starting)return;
    input.clear();input.releaseMouse();selectMenuMode(mode);
    $('operations').open=showOperations;pauseMenu.showModal();$('resume').focus();
  }
  function resumeGame(){
    if(mapDialog.open)return;
    pauseMenu.close();canvas.focus({preventScroll:true});gesture();input.capture();
  }
  const input=bindInputs(canvas,{
    canPlay:()=>initialized&&!starting&&phase==='play'&&!paused(),
    canCapture:()=>initialized&&!paused()&&(starting||phase==='play'||phase==='launch'),
    gesture,pause:pauseGame,look(){awaitingPilot=false;},
    command(code){
      if(code==='Escape'){if(!document.pointerLockElement)pauseGame();return;}
      if(code==='Enter'){if(phase==='launch')finishIntro();else if(phase==='down')playEpisode(true,true);input.capture();return;}
      if(code==='KeyM'){toggleMap();return;}
      if(code==='KeyC'&&phase==='play'&&!paused()){timeFocus.activate();return;}
      if(!initialized||phase!=='play'||paused()||onFoot)return;
      if(code==='KeyV'){view.toggle();syncCamera();}
      if(code==='KeyH')drive.toggleHold();
      if(code==='KeyK'){const available=orderNow?.weapons||weapons;arm(available[(available.indexOf(weapon)+1)%available.length]);}
      if(code.startsWith('Digit'))arm(weapons[Number(code.slice(5))-1]);
    },
    turn(dx,dy){if(!onFoot)view.turn(dx,dy);},zoom(scale){if(!onFoot)view.zoom(scale);}
  });
  pauseMenu.addEventListener('cancel',e=>{e.preventDefault();resumeGame();});
  $('pause-toggle').addEventListener('click',()=>pauseGame());
  $('resume').addEventListener('click',resumeGame);
  $('return-record').addEventListener('click',()=>pauseGame(true));
  $('view').addEventListener('click',()=>{view.toggle();syncCamera();});
  for(const key of Object.keys(modes))$('mode-'+key).addEventListener('click',()=>selectMenuMode(key));
  $('launch').addEventListener('click',()=>{
    if(starting)return;
    const switching=mode!==menuMode;
    mode=menuMode;campaign=campaigns[mode];
    try{localStorage.setItem(preference,mode);}catch{}
    selected=Number(chapterSelect.value)||1;pauseMenu.close();gesture();playEpisode(switching);input.capture();
  });
  $('skip').addEventListener('click',()=>{resumeGame();if(phase==='launch')finishIntro();});
  $('respawn').addEventListener('click',()=>{gesture();playEpisode(true,true);input.capture();});
  $('next-sortie').addEventListener('click',()=>{
    if(!episodeDone||starting)return;
    if(selected===modes[mode].length){pauseGame(true);return;}
    selected++;playEpisode(false);input.capture();
  });
  $('sound').addEventListener('click',()=>{
    const muted=sound.toggle();$('sound').setAttribute('aria-pressed',String(muted));$('sound').querySelector('span').textContent=muted?'효과음 꺼짐':'효과음 켜짐';
    $('sound').setAttribute('aria-label',muted?'효과음 켜기':'효과음 끄기');
  });
  $('open-map').addEventListener('click',toggleMap);
  async function showGallery(event){
    if(stage.dataset.gallery==='true'||starting||!initialized)return;
    const opener=event.currentTarget;
    const notice=$('gallery-error');
    notice.hidden=true;
    stage.dataset.gallery='true';
    input.clear();
    input.releaseMouse();
    try{
      const {openModelGallery}=await import('./model-gallery.js');
      await openModelGallery({opener});
    }catch(error){
      console.error(error);
      if(pauseMenu.open)$('open-gallery').closest('nav').after(notice);
      else stage.append(notice);
      notice.hidden=false;
    }finally{
      delete stage.dataset.gallery;
      input.clear();
      if(!paused()&&(phase==='play'||phase==='launch'))canvas.focus({preventScroll:true});
    }
  }
  document.querySelectorAll('button[data-gallery]').forEach(button=>button.addEventListener('click',showGallery));
  $('close-map').addEventListener('click',()=>mapDialog.close());
  mapDialog.addEventListener('close',()=>{input.clear();if(!paused()&&phase==='play'){canvas.focus({preventScroll:true});input.capture();}});
  const fs=$('fullscreen');if(!document.documentElement.requestFullscreen)fs.hidden=true;
  fs.addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{fs.hidden=true;}});
  document.addEventListener('fullscreenchange',()=>fs.setAttribute('aria-pressed',String(!!document.fullscreenElement)));
  const [gltf]=await startingAssets;
  combat=createCombat(THREE,scene,world,createUnits(THREE),[]);
  combat.setFriendlySurfaces([craft.marker,allyRoot,storyShips.group]);
  combat.setStoryTargets(craft);
  suit=gltf.scene;actor.add(suit);
  let armor,g3Promise;
  suit.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;if(o.isSkinnedMesh){o.frustumCulled=false;armorMesh=o;}if(!armor&&o.material.map)armor=o.material;}});
  const original=armor.map,select=$('unit-select');
  original.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  select.addEventListener('change',async()=>{
    try{
      if(select.value==='g3'){
        g3Promise??=new THREE.TextureLoader().loadAsync('./assets/g3-paint.webp');
        const tex=await g3Promise;
        if(select.value!=='g3')return;
        tex.flipY=original.flipY;tex.colorSpace=original.colorSpace;tex.wrapS=original.wrapS;tex.wrapT=original.wrapT;tex.anisotropy=original.anisotropy;
        armor.map=tex;
      }else armor.map=original;
      armor.needsUpdate=true;
    }catch{g3Promise=null;select.value='rx78';armor.map=original;}
  });
  rig=createPilot(THREE,suit);launch=createLaunch(THREE,actor,suit);jets=createThrusters(THREE,actor,suit);
  saber=createSaber(THREE,actor,suit,reserve);frame.saber=saber;
  const weaponAim=createWeaponAim(THREE,actor,suit);
  selectMenuMode(mode);chapterSelect.addEventListener('change',refreshSelection);
  initialized=true;refreshSelection();await begin(true);
  function introView(progress){
    const cue=launch.pose(progress);camera.position.copy(cue.camera);
    if(mobile())camera.position.sub(cue.target).multiplyScalar(Math.max(1.20,.73/camera.aspect)).add(cue.target);
    const fov=(cue.fov||45)+(mobile()?7:0);
    if(progress>.77){
      // Carry the final exterior shot around the suit into the exact playing camera.
      // Interpolating the two positions in a straight line would cross the torso.
      const t=THREE.MathUtils.smootherstep(progress,.77,1);
      lastShot.setFromVector3(orbitOffset.subVectors(camera.position,cue.target));
      view.update(0,vehicle,frame.fighter);
      followShot.setFromVector3(orbitOffset.subVectors(camera.position,cue.target));
      camera.getWorldDirection(followSight).multiplyScalar(followShot.radius).add(camera.position);
      const delta=followShot.theta-lastShot.theta;
      lastShot.theta+=Math.atan2(Math.sin(delta),Math.cos(delta))*t;
      lastShot.phi=THREE.MathUtils.lerp(lastShot.phi,followShot.phi,t);
      lastShot.radius=THREE.MathUtils.lerp(lastShot.radius,followShot.radius,t);
      camera.position.setFromSpherical(lastShot).add(cue.target);
      camera.lookAt(orbitOffset.lerpVectors(cue.target,followSight,t));
      projection(THREE.MathUtils.lerp(fov,playFov(camera.aspect),t));
    }else{
      projection(fov);camera.lookAt(cue.target);
    }
    camera.updateMatrixWorld();light();
  }
  function hud(now,stats){
    const hp=Math.max(0,Math.round(stats.hp)),energy=Math.round(vehicle.energy),s=saber.state;
    text('hp',hp);text('energy',energy);
    text('weapon-stock',reserve.readout(frame.fighter?'fighter':weapon));
    const servicing=reserve.state.serviceProgress;
    text('battle-note',episodeDone?'':servicing>0?'보급 '+Math.round(servicing*100)+'%':serviceNotice>0?'보급 완료':stats.message||(sectorNotice>0?'거점 확보 · 장갑 수리 및 탄약 보급':''));
    text('weapon-state',s.chainOpen?'연계':s.combo?s.combo+'연격':'');
    const panel=$('duel-cue'),signal=stats.cue||(s.chainOpen?'연계':'');
    panel.hidden=!signal||episodeDone;panel.dataset.kind=stats.cueKind||(s.chainOpen?'opening':'');
    panel.querySelector('strong').textContent=signal;panel.style.setProperty('--timer',(stats.cue?clamp(stats.cueWindow??1,0,1)*100:100)+'%');
    stage.style.setProperty('--energy',energy+'%');stage.style.setProperty('--hp',hp+'%');
    stage.style.setProperty('--hit-flash',stats.hitPulse.toFixed(2));stage.style.setProperty('--damage-flash',stats.damagePulse.toFixed(2));
    const lock=$('lock-on');lock.hidden=!stats.targetScreen||!stats.targetName||episodeDone;
    if(!lock.hidden){lock.style.left=stats.targetScreen.x*100+'%';lock.style.top=stats.targetScreen.y*100+'%';}
    const cs=campaign.getState();
    let contact=null;
    if(mode==='assault'&&!episodeDone){
      const blips=combat.getBlips();
      text('assault-sector',cs.stage.sector||cs.chapter.location);
      text('assault-count',(cs.stage.boss?'보스전':'거점 '+cs.stageNumber+'/'+(cs.stageCount-1))+' · 교전 '+blips.length+' · 격추 '+cs.sortieKills);
      const boss=stats.boss;
      $('assault-boss').hidden=!boss;
      if(boss){text('assault-boss-name',boss.name);$('assault-boss-fill').value=100*boss.hp/boss.maxHp;}
      drawAssaultRadar($('assault-radar'),actor.position,vehicle.yaw,blips);
      contact=blips.find(e=>e.boss)||blips.find(e=>e.captain);
      if(contact)objectivePosition.set(contact.x,contact.y+contact.height+2,contact.z);
    }
    if(!episodeDone&&!$('objective-toast').hidden)text('objective-progress',cs.progressText||'');
    const m=$('mission-marker');m.hidden=(!cs.point&&!contact)||episodeDone;
    if(!m.hidden){
      projected.copy(objectivePosition).project(camera);
      const off=projected.z< -1||projected.z>1||Math.abs(projected.x)>.90||Math.abs(projected.y)>.83;
      let dx=projected.x,dy=projected.y;
      if(off){
        if(projected.z>1){dx=-dx;dy=-dy;}
        if(Math.abs(dx)+Math.abs(dy)<.0001)dy=-1;
        const edge=Math.min(.90/Math.max(.00001,Math.abs(dx)),.83/Math.max(.00001,Math.abs(dy)));
        dx*=edge;dy*=edge;
      }
      m.querySelector('span').textContent=off?'▴':'◇';
      m.querySelector('span').style.transform=off?'rotate('+Math.atan2(dx*camera.aspect,dy)+'rad)':'';
      m.style.left=(dx*.5+.5)*100+'%';m.style.top=(.5-dy*.5)*100+'%';
      m.querySelector('small').textContent=(contact?(contact.boss?'보스 · ':'지휘기 · '):'')+Math.round(actor.position.distanceTo(objectivePosition))+' m';
    }
    document.querySelector('[data-key="KeyH"]')?.setAttribute('aria-pressed',String(vehicle.hold));
  }
  function simulate(dt){
    const pressed=input.read(dt);
    if(onFoot){
      const duel=finale.update(dt,pressed.attackPressed,camera);
      const cue=$('duel-cue');cue.hidden=false;cue.dataset.kind=duel.window>0?'opening':'danger';
      cue.querySelector('strong').textContent=duel.cue;cue.style.setProperty('--timer',Math.round(duel.window*100)+'%');
      text('objective-progress',Math.round(duel.progress*100)+'%');
      if(duel.window>0&&previousCue!=='fence')sound.play('opening');previousCue=duel.window>0?'fence':'';
      if(pressed.attackPressed&&duel.window>0)sound.play('strike',1);
      if(duel.done){cue.hidden=true;campaign.update(dt,{active:true,duelComplete:true});}
      return combat.getHud();
    }
    pressed.fighter=frame.fighter;view.steer(dt,pressed,vehicle,input.mouseLook);drive.step(dt,pressed);frame.yaw=vehicle.yaw;
    if(frame.fighter){craft.fighter.rotation.z=THREE.MathUtils.damp(craft.fighter.rotation.z,-vehicle.turn*.48+vehicle.lateral*.17,5,dt);
      craft.fighter.rotation.x=THREE.MathUtils.damp(craft.fighter.rotation.x,-vehicle.vy*.012,5,dt);}
    const previousBlend=view.cockpitBlend;
    view.update(dt,vehicle,frame.fighter);
    if(view.cockpitBlend!==previousBlend)syncCamera();
    light();
    frame.aimPoint=combat.aim(frame);
    const interacting=pressed.interactPressed&&orderNow?.action?.input==='interact'
      &&craft.canInteractStory(actor.position,camera,frame.aimNdc,frame.aimPoint);
    const servicing=pressed.interactHeld&&!pressed.fire&&!frame.fighter&&vehicle.speed<3
      &&!['strike','windup','follow'].includes(saber.state.stage);
    let atSupply=false;
    if(servicing){
      const p=actor.position,m=craft.marker.position;
      const atOrigin=Math.hypot(p.x,p.z)<16&&vehicle.altitude<25;
      const atCarrier=craft.marker.visible&&['white-base','medea'].includes(orderNow?.landmark)
        &&Math.hypot(p.x-m.x,p.z-m.z)<24&&Math.abs(p.y-m.y)<32;
      atSupply=atOrigin||atCarrier;
    }
    serviceNotice=Math.max(0,serviceNotice-dt);
    sectorNotice=Math.max(0,sectorNotice-dt);
    if(reserve.service(dt,{requested:servicing,eligible:atSupply}))serviceNotice=1.7;
    if(pressed.attackPressed&&!frame.fighter&&(weapon==='saber'?reserve.chooseHilt()===-1:reserve.state[weapon]===0))sound.play('empty');
    if(weapon==='saber'&&pressed.attackPressed)combat.playerFire('saber',frame);
    shotAim=saber.state.active?0:Math.max(0,shotAim-dt*1.65);
    const speed=clamp(vehicle.speed/(vehicle.boost?56:16),0,1);
    rig.update(dt,{speed,boosting:vehicle.boost,crouch:vehicle.crouch,turn:vehicle.turn,reverse:vehicle.reverse,
      airborne:vehicle.airborne,vertical:clamp(vehicle.vy/34,-1,1),forward:vehicle.forward,lateral:vehicle.lateral,aim:shotAim,firing:shotAim});
    saber.update(dt);
    if(!frame.fighter)weaponAim.update(dt,weapon,frame.aimPoint,pressed.fire,saber.state);
    if(weapon!=='saber'&&pressed.fire&&combat.playerFire(weapon,frame)){
      sound.play(weapon);if(weapon==='rifle')shotAim=1;
    }
    if(saber.state.stage==='strike'&&previousBlade!=='strike')sound.play('strike',saber.state.combo);
    previousBlade=saber.state.stage;
    jets.update(dt,{power:frame.fighter?0:vehicle.power,vertical:clamp(vehicle.vy/34,-1,1),speed:clamp(vehicle.speed/88,0,1),forward:vehicle.forward,airborne:vehicle.airborne&&!frame.fighter});
    storyShips.update(dt);
    frame.airborne=vehicle.airborne;frame.deploymentGrace=mode==='assault'&&awaitingPilot;
    allies?.update(dt,frame,combat.getBlips());
    combat.update(dt,frame);
    const stats=combat.getHud();
    if(stats.cueKind==='opening'&&previousCue!=='opening')sound.play('opening');previousCue=stats.cueKind;
    if(stats.defeated){input.clear();saber.reset();$('radio').hidden=true;setPhase('down');}
    else if(!episodeDone)campaign.update(dt,{position:actor.position,altitude:vehicle.altitude,combat:stats,active:true,
      interactPressed:interacting,boosting:orderNow?.action?.input==='boost'&&vehicle.boost&&craft.pushStory(dt,actor.position,velocity.set(vehicle.vx,vehicle.vy,vehicle.vz)),storyHit:combat.consumeStoryHit()});
    return combat.getHud();
  }
  let lastTime=null;
  document.addEventListener('visibilitychange',()=>{lastTime=null;});
  renderer.setAnimationLoop(now=>{
    const realDt=lastTime===null?.016:Math.max(0,(now-lastTime)*.001);lastTime=now;
    if(document.hidden||paused()||starting)return;
    const dt=Math.min(.08,realDt);
    if(phase==='launch'){
      const old=introTime;introTime+=mode==='assault'?realDt*3.5:dt;
      if(old<5.55&&introTime>=5.55)sound.play('contact');
      if(old<3.8&&introTime>=3.8)radio({speaker:'amuro',text:'메인 카메라가 켜졌어. 움직일 수 있어!'},3.8);
      const t=Math.min(introTime/8.4,1);introView(t);if(t===1)finishIntro();
    }else if(phase==='play'){
      const scaled=timeFocus.step(realDt,awaitingPilot&&mode!=='assault');
      sound.setTimeScale(timeFocus.state.scale);
      const simDt=realDt>0?dt*scaled/realDt:0;
      const stats=simDt>0?simulate(simDt):combat.getHud();
      const state=timeFocus.state;
      if(now-lastHud>=90){
        stage.style.setProperty('--focus',state.visualIntensity.toFixed(2));
        $('time-status').hidden=state.ready;
        if(!state.ready)text('time-status',state.active?'감속 '+state.remaining.toFixed(1):'회복 '+Math.ceil(state.cooldown));
        if(phase==='play'&&!onFoot)hud(now,stats);
        lastHud=now;
      }
      if(objectiveTTL>0){objectiveTTL=Math.max(0,objectiveTTL-dt);if(!objectiveTTL)$('objective-toast').hidden=true;}
    }
    if(radioTTL>0){radioTTL=Math.max(0,radioTTL-dt);if(!radioTTL)$('radio').hidden=true;}
    cockpit?.update(phase==='play'&&stage.dataset.camera==='cockpit',vehicle,{hp:combat.getHud().hp,fighter:frame.fighter});
    if(onFoot&&phase==='play')finale.render(renderer);else renderer.render(scene,camera);
    $('loading').hidden=true;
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
