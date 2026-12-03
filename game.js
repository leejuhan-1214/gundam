import * as THREE from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import {createTheater} from './theaters.js';
import {CHAPTERS,SPEAKERS,createCampaign} from './campaign.js';
import {createView} from './view.js';
import {createWeaponAim} from './weapon-aim.js';
import {createStoryShips} from './ambient-craft.js';
import {createFinaleDuel} from './finale-duel.js';
import {createCockpit} from './cockpit.js';
import {createCockpitArms} from './cockpit-arms.js';
import {createAllies} from './allies.js';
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

const $=id=>document.getElementById(id);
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
  const sound=createSound();
  const world=createTheater(THREE,scene);
  const actor=new THREE.Group();scene.add(actor);
  const camera=new THREE.PerspectiveCamera(55,1,.22,3700);
  scene.add(camera);
  let finale;
  const cockpit=createCockpit(THREE,camera);
  const storyShips=createStoryShips(THREE,scene,world);
  const view=createView(THREE,camera,actor,world);
  const drive=createDrive(actor,world),vehicle=drive.state;
  const allies=createAllies(THREE,scene,world,(muzzle,direction,owner)=>combat.supportFire(muzzle,direction,owner));
  const maps=createMaps(world,$('radar-canvas'),$('world-map'));
  const craft=createSupportCraft(THREE);scene.add(craft.marker);actor.add(craft.fighter);
  craft.marker.visible=craft.fighter.visible=false;
  const focus=new THREE.Vector3(),projected=new THREE.Vector3();
  const mobile=()=>stage.clientWidth/stage.clientHeight<.9;
  const frame={actor,camera,yaw:0,active:false,fighter:false,fighterModel:craft.fighter,aimNdc:new THREE.Vector2()};
  const reticle=$('crosshair');
  const weapons=['rifle','saber','vulcan'];
  const weaponNames={rifle:'빔 라이플',saber:'빔 사벨',vulcan:'헤드 발칸'};
  const mapDialog=$('map-dialog'),help=$('help-dialog'),pauseMenu=$('pause-dialog'),chapterSelect=$('chapter-select');
  let phase='ready',initialized=false,introTime=0,shotAim=0,lastHud=-1000,radioTTL=0;
  let previousBlade='',previousCue='',weapon='rifle',theater='',selected=1,chapterKills=0,episodeDone=false,savedStage=0;
  let launch,jets,rig,saber,combat,suit,armorMesh,cockpitArms,lastRadio;
  let onFoot=false;
  const campaign=createCampaign({onStage:activateStage,onComplete:completeEpisode});
  const paused=()=>mapDialog.open||help.open||pauseMenu.open||document.hidden;
  const chapter=()=>CHAPTERS[selected-1];
  function text(id,value){const el=$(id);if(el.textContent!==String(value??''))el.textContent=value??'';}
  function projection(fov){
    const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
    const angle=fov??((phase==='ready'||phase==='launch')?(mobile()?52:45):(view.mode==='cockpit'?Math.max(70,THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(27.5))/(w/h)))):58));
    let dx=0,dy=0;
    if(phase==='ready'){dx=mobile()?0:Math.round(w*-.14);dy=mobile()?Math.round(h*.11):0;}
    const change=camera.aspect!==w/h||camera.fov!==angle||camera.view?.offsetX!==dx||camera.view?.offsetY!==dy||camera.view?.fullWidth!==w||camera.view?.fullHeight!==h;
    if(change){camera.aspect=w/h;camera.fov=angle;camera.setViewOffset(w,h,dx,dy,w,h);camera.updateProjectionMatrix();}
  }
  function resize(){
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,mobile()?1.35:1.55));
    renderer.setSize(stage.clientWidth,stage.clientHeight,false);projection();
  }
  new ResizeObserver(resize).observe(stage);resize();
  function syncCamera(){
    stage.dataset.camera=view.mode;
    const internal=phase==='play'&&view.mode==='cockpit';
    if(armorMesh)armorMesh.visible=!internal&&!frame.fighter;
    if(cockpitArms)cockpitArms.visible=internal&&!frame.fighter;
    if(craft.fighter)craft.fighter.visible=frame.fighter&&!internal;
    $('view').setAttribute('aria-pressed',String(view.mode==='cockpit'));
    text('view-label',view.mode==='cockpit'?'조종석 시점':'후방 시점');projection();
  }
  function setPhase(value){
    phase=value;stage.dataset.phase=value;frame.active=value==='play';syncCamera();
    if(value!=='play'&&value!=='launch')input.releaseMouse();
    if(value==='play')canvas.focus({preventScroll:true});
    $('episode-report').hidden=value!=='report';
    if(value!=='play'){$('duel-cue').hidden=true;$('mission-marker').hidden=true;}
  }
  function light(){
    sun.target.position.copy(actor.position);sun.position.copy(actor.position).add(focus.set(-54,84,48));
  }
  function selectWorld(id){
    if(theater===id)return;world.setTheater(id);theater=id;maps.refresh();
  }
  function radio(line,seconds=9){
    if(!line?.text)return;
    lastRadio=line;radioTTL=seconds;
    const img=$('radio').querySelector('img');const person=SPEAKERS[line.speaker];
    if(person&&img.dataset.person!==line.speaker){img.src='./assets/radio/'+line.speaker+'.webp';img.dataset.person=line.speaker;img.alt=person;}
    img.parentElement.hidden=!person;text('speaker',person||'함내 방송');text('dialogue',line.text);$('radio').hidden=false;
  }
  function arm(id){
    if(frame.fighter)id='vulcan';
    if(weapon!==id&&phase==='play'){if(id==='saber')sound.play('draw');else if(weapon==='saber')sound.play('sheath');}
    weapon=id;saber.equip(id==='saber');stage.dataset.weapon=id;
    text('weapon-name',frame.fighter?'코어 파이터 기관포':weaponNames[id]);
  }
  function refreshSelection(){
    selected=Number(chapterSelect.value)||1;
    const ep=chapter();selectWorld(ep.theater);
    text('episode-label','기동전사 건담 · 제'+ep.id+'화');text('launch-title',ep.title);
    text('briefing',ep.briefing);text('opening-place',ep.location);
    const save=campaign.getSave();savedStage=!save?.chapterComplete&&save?.chapterId===selected?save.stageIndex:0;
    text('launch-label',savedStage>0?'작전 이어하기':save.completedIds.includes(selected)?'다시 출격':'작전 시작');
    if(initialized&&phase==='ready'){
      saber.reset();launch.clear();drive.reset();view.reset();craft.marker.visible=false;
      if(selected===1)introView(0);else briefingView();
    }
  }
  function activateStage({chapter:ep,stage:order,index}){
    selectWorld(ep.theater);
    if(index===0)chapterKills=0;
    else chapterKills+=combat.getHud().kills;
    combat.setEncounter(order.roster||[]);
    onFoot=order.type==='duel';stage.dataset.footDuel=String(onFoot);
    if(onFoot){input.clear();finale??=createFinaleDuel(THREE,scene);finale.start();}else finale?.clear();
    frame.fighter=order.vehicle==='core-fighter';
    suit.visible=!frame.fighter;arm(frame.fighter?'vulcan':weapon);
    syncCamera();craft.setObjective(order,world);storyShips.set(ep,order,index);allies.set(order.allies||[]);
    if(frame.fighter){actor.position.y=Math.max(actor.position.y,world.heightAt(actor.position.x,actor.position.z)+3.5);}
    text('zone',ep.location);text('objective',order.text);text('objective-progress','');
    if(phase==='play')radio(order.radio);
    else lastRadio=order.radio;
  }
  function completeEpisode(){
    episodeDone=true;storyShips.clear();allies.set([]);craft.marker.visible=false;$('mission-marker').hidden=true;
    const ep=chapter();text('objective','제'+ep.id+'화 작전 종료');text('objective-progress','');
    setPhase('report');input.clear();$('radio').hidden=true;
    $('episode-frame').src='./assets/episodes/'+String(ep.id).padStart(2,'0')+'.webp';
    $('episode-frame').alt='기동전사 건담 TV판 제'+ep.id+'화의 한 장면';
    text('report-number','제'+ep.id+'화 · 작전 기록');text('report-title',ep.title);text('report-text',ep.ending||ep.debrief);
    $('next-sortie').hidden=false;text('next-sortie',ep.id===43?'작전 기록으로':'다음 화 시작');
    $('next-sortie').focus({preventScroll:true});
  }
  function mapFrame(now){
    if(!combat)return;
    maps.update({actor,yaw:vehicle.yaw,blips:combat.getBlips(),zone:chapter().location,now,expanded:mapDialog.open,
      objective:phase==='play'&&!episodeDone?campaign.getState()?.point:null});
  }
  function toggleMap(){
    if(mapDialog.open){mapDialog.close();return;}if(help.open||pauseMenu.open||!initialized||onFoot)return;
    input.clear();input.releaseMouse();mapDialog.showModal();mapFrame(performance.now());
  }
  function finishIntro(){
    launch.clear();drive.reset();view.reset();setPhase('play');input.clear();radio(campaign.getState()?.stage?.radio||lastRadio);
  }
  function begin(resume=true){
    if(!initialized)return;
    sound.wake();previousBlade=previousCue='';episodeDone=false;chapterKills=0;shotAim=0;introTime=0;input.clear();maps.clearWaypoint();$('next-sortie').hidden=true;
    frame.fighter=false;suit.visible=true;selectWorld(chapter().theater);saber.reset();weapon='rifle';
    launch.clear();drive.reset();view.reset();combat.reset([]);
    const checkpoint=campaign.getSave();
    const continueStage=resume&&checkpoint.chapterId===selected&&!checkpoint.chapterComplete;
    const useIntro=selected===1&&(!continueStage||checkpoint.stageIndex===0)&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setPhase(useIntro?'launch':'play');
    campaign.start(selected,{resume:continueStage});input.capture();
    if(useIntro){sound.play('startup');introView(0);radio({speaker:'fraw',text:'아무로, 피난로가 막혔어. 저 수송대까지 갈 수 있겠어?'},3.8);}
    else {input.clear();view.update(0,vehicle,frame.fighter);}
  }
  function go(){
    if(!initialized||paused())return;
    if(phase==='ready')begin(true);
    else if(phase==='launch')finishIntro();
    else if(phase==='down'){begin(true);}
  }
  function hangar(){
    if(!initialized)return;
    onFoot=false;stage.dataset.footDuel='false';finale?.clear();
    input.clear();frame.fighter=false;suit.visible=true;saber.reset();weapon='rifle';
    shotAim=0;introTime=0;storyShips.clear();allies.set([]);combat.reset([]);craft.marker.visible=false;
    jets.update(.2,{power:0,airborne:false});$('next-sortie').hidden=true;$('radio').hidden=true;radioTTL=0;
    setPhase('ready');refreshSelection();
  }
  function pauseGame(){
    if(!initialized||paused()||!['play','launch'].includes(phase))return;
    input.clear();input.releaseMouse();pauseMenu.showModal();$('resume').focus();
  }
  const input=bindInputs(canvas,{
    canPlay:()=>initialized&&phase==='play'&&!paused(),
    canCapture:()=>initialized&&!paused()&&(phase==='play'||phase==='launch'),
    skip(){if(phase==='launch'&&!paused())finishIntro();},
    pause:pauseGame,
    aim(x,y){
      frame.aimNdc.set(x,y);
      reticle.style.left=((x+1)*50)+'%';reticle.style.top=((1-y)*50)+'%';
    },
    command(code){
      if(code==='Escape'){if(!document.pointerLockElement)pauseGame();return;}
      if(code==='Enter'){go();return;}if(code==='KeyM'){toggleMap();return;}
      if(!initialized||phase!=='play'||paused()||onFoot)return;
      if(code==='KeyV'){view.toggle();syncCamera();}
      if(code==='KeyH')drive.toggleHold();
      if(code==='KeyK')arm(weapons[(weapons.indexOf(weapon)+1)%3]);
      if(code.startsWith('Digit'))arm(weapons[Number(code.slice(5))-1]);
    },
    turn(dx,dy){if(!onFoot)view.turn(dx,dy);},zoom(scale){if(!onFoot)view.zoom(scale);}
  });
  pauseMenu.addEventListener('cancel',e=>e.preventDefault());
  $('resume').addEventListener('click',()=>{pauseMenu.close();canvas.focus({preventScroll:true});input.capture();});
  $('pause-hangar').addEventListener('click',()=>{pauseMenu.close();hangar();});
  $('sound').addEventListener('click',()=>{
    const muted=sound.toggle();$('sound').setAttribute('aria-pressed',String(muted));
    $('sound').setAttribute('aria-label',muted?'효과음 켜기':'효과음 끄기');$('sound').title=muted?'효과음 켜기':'효과음 끄기';
  });
  $('return-record').addEventListener('click',hangar);
  $('view').addEventListener('click',()=>{view.toggle();syncCamera();});$('reset').addEventListener('click',hangar);
  for(const id of ['launch','skip','respawn'])$(id).addEventListener('click',go);
  $('next-sortie').addEventListener('click',()=>{
    if(!episodeDone)return;
    if(selected===43){hangar();return;}
    chapterSelect.value=String(++selected);savedStage=0;begin(false);
  });
  function showHelp(){
    if(mapDialog.open)mapDialog.close();
    input.clear();input.releaseMouse();help.showModal();
  }
  $('help').addEventListener('click',showHelp);
  $('pause-help').addEventListener('click',showHelp);
  $('close-help').addEventListener('click',()=>help.close());$('open-map').addEventListener('click',toggleMap);$('close-map').addEventListener('click',()=>mapDialog.close());
  for(const dlg of [help,mapDialog]){
    dlg.addEventListener('close',()=>{input.clear();if(phase==='play'&&!paused()){canvas.focus({preventScroll:true});input.capture();}});
    dlg.addEventListener('click',e=>{if(e.target!==dlg)return;const r=dlg.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close();
    });
  }
  const fs=$('fullscreen');if(!document.documentElement.requestFullscreen)fs.hidden=true;
  fs.addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{fs.hidden=true;}});
  document.addEventListener('fullscreenchange',()=>fs.setAttribute('aria-pressed',String(!!document.fullscreenElement)));
  $('launch').disabled=true;const loader=new GLTFLoader();
  const [gltf,,g3]=await Promise.all([loader.loadAsync('./assets/gundam.glb'),preloadZaku(THREE,loader),new THREE.TextureLoader().loadAsync('./assets/g3-paint.webp'),craft.ready]);
  combat=createCombat(THREE,scene,world,createUnits(THREE),[]);
  combat.setFriendlySurfaces([craft.marker,allies.group,storyShips.group]);
  suit=gltf.scene;actor.add(suit);
  let armor;
  suit.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;if(o.isSkinnedMesh){o.frustumCulled=false;armorMesh=o;}if(!armor&&o.material.map)armor=o.material;}});
  const original=armor.map;g3.flipY=original.flipY;g3.colorSpace=THREE.SRGBColorSpace;g3.wrapS=original.wrapS;g3.wrapT=original.wrapT;
  g3.anisotropy=original.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const select=$('unit-select');
  function paint(){
    const variant=select.value==='g3';armor.map=variant?g3:original;armor.needsUpdate=true;
    text('unit-name',frame.fighter?'FF-X7':'RX-78-2');
  }
  select.addEventListener('change',paint);paint();
  rig=createPilot(THREE,suit);launch=createLaunch(THREE,actor,suit);jets=createThrusters(THREE,actor,suit);
  saber=createSaber(THREE,actor,suit);frame.saber=saber;
  const weaponAim=createWeaponAim(THREE,actor,suit);
  cockpitArms=createCockpitArms(THREE,armorMesh);
  for(const ep of CHAPTERS){const option=document.createElement('option');option.value=String(ep.id);option.textContent=ep.id+'화 · '+ep.title;chapterSelect.append(option);}
  const saved=campaign.getSave();
  chapterSelect.value=String(saved.chapterComplete?Math.min(43,saved.chapterId+1):saved.chapterId);chapterSelect.addEventListener('change',refreshSelection);
  initialized=true;setPhase('ready');refreshSelection();$('launch').disabled=false;
  function introView(progress){
    const cue=launch.pose(progress);camera.position.copy(cue.camera);
    if(mobile())camera.position.sub(cue.target).multiplyScalar(Math.max(1.20,.73/camera.aspect)).add(cue.target);
    projection((cue.fov||45)+(mobile()?7:0));camera.lookAt(cue.target);camera.updateMatrixWorld();light();
  }
  function briefingView(){
    focus.copy(actor.position);focus.y+=9;
    camera.position.copy(focus).add(projected.set(-18,5,28).multiplyScalar(mobile()?1.42:1));
    camera.lookAt(focus);camera.updateMatrixWorld();light();
  }
  function hud(now,stats){
    const hp=Math.max(0,Math.round(stats.hp)),energy=Math.round(vehicle.energy),s=saber.state;
    text('hp',hp);text('energy',energy);text('altitude',Math.round(vehicle.altitude));text('speed',Math.round(vehicle.speed*3.6));
    text('unit-name',frame.fighter?'FF-X7':'RX-78-2');
    text('state',vehicle.status);text('mode',world.isSpace?'우주':vehicle.airborne?'공중':'지상');text('kills',chapterKills+stats.kills);
    text('heading',String((Math.round(180+THREE.MathUtils.radToDeg(-vehicle.yaw))+360)%360).padStart(3,'0')+'°');
    text('target',stats.targetName?stats.targetName+' · '+Math.ceil(stats.targetHp/stats.targetMaxHp*100)+'%':'표적 없음');
    text('battle-note',episodeDone?'':stats.message||'');text('coord','X '+Math.round(actor.position.x)+'　Z '+Math.round(actor.position.z));
    const stages={draw:'발도',sheath:'수납',guard:'중단세',windup:'준비',strike:'베기',follow:'회수'};
    text('weapon-state',s.chainOpen?'연계 입력':s.combo?s.combo+'연격 · '+(stages[s.stage]||''):stages[s.stage]||'');
    const panel=$('duel-cue'),signal=stats.cue||(s.chainOpen?'연계 타이밍 · 좌클릭':'');
    panel.hidden=!signal||episodeDone;panel.dataset.kind=stats.cueKind||(s.chainOpen?'opening':'');
    panel.querySelector('strong').textContent=signal;panel.style.setProperty('--timer',(stats.cue?clamp(stats.cueWindow??1,0,1)*100:100)+'%');
    stage.style.setProperty('--energy',energy+'%');stage.style.setProperty('--hp',hp+'%');
    stage.style.setProperty('--hit-flash',stats.hitPulse.toFixed(2));stage.style.setProperty('--damage-flash',stats.damagePulse.toFixed(2));
    const lock=$('lock-on');lock.hidden=!stats.targetScreen||!stats.targetName||episodeDone;
    if(!lock.hidden){lock.style.left=stats.targetScreen.x*100+'%';lock.style.top=stats.targetScreen.y*100+'%';}
    const cs=campaign.getState();
    if(!episodeDone){text('objective-progress',cs.progressText||'');}
    const m=$('mission-marker');m.hidden=!cs.point||episodeDone;
    if(!m.hidden){
      const {x,z}=cs.point;projected.set(x,(world.navigationSurfaceAt?.(x,z)??world.heightAt(x,z))+Math.max(5.2,cs.stage.minAltitude||0),z).project(camera);
      if(projected.z< -1||projected.z>1||Math.abs(projected.x)>1.05||Math.abs(projected.y)>1.05)m.hidden=true;
      else {m.style.left=(projected.x*.5+.5)*100+'%';m.style.top=(.5-projected.y*.5)*100+'%';m.querySelector('small').textContent=Math.round(Math.hypot(x-actor.position.x,z-actor.position.z))+' m';}
    }
    $('next-sortie').hidden=!episodeDone;document.querySelector('[data-key="KeyH"]')?.setAttribute('aria-pressed',String(vehicle.hold));mapFrame(now);
  }
  function simulate(dt){
    const pressed=input.read();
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
    pressed.fighter=frame.fighter;view.steer(dt,pressed,vehicle,frame.aimNdc,input.freeCursor,input.captured);drive.step(dt,pressed);frame.yaw=vehicle.yaw;
    if(frame.fighter){craft.fighter.rotation.z=THREE.MathUtils.damp(craft.fighter.rotation.z,-vehicle.turn*.48+vehicle.lateral*.17,5,dt);
      craft.fighter.rotation.x=THREE.MathUtils.damp(craft.fighter.rotation.x,-vehicle.vy*.012,5,dt);}
    view.update(dt,vehicle,frame.fighter);light();
    frame.aimPoint=combat.aim(frame);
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
    frame.airborne=vehicle.airborne;allies.update(dt,frame,combat.getBlips());
    combat.update(dt,frame);
    const stats=combat.getHud();
    if(stats.cueKind==='opening'&&previousCue!=='opening')sound.play('opening');previousCue=stats.cueKind;
    if(stats.defeated){input.clear();saber.reset();$('radio').hidden=true;setPhase('down');}
    else if(!episodeDone)campaign.update(dt,{position:actor.position,altitude:vehicle.altitude,combat:stats,active:true});
    return combat.getHud();
  }
  let lastTime=null;
  renderer.setAnimationLoop(now=>{
    const dt=Math.min(.08,Math.max(.001,lastTime===null?.016:(now-lastTime)*.001));lastTime=now;
    if(document.hidden)return;
    if(!paused()){
      if(phase==='launch'){
        const old=introTime;introTime+=dt;const t=Math.min(introTime/8.4,1);
        if(old<5.55&&introTime>=5.55)sound.play('contact');
        if(old<3.8&&introTime>=3.8)radio({speaker:'amuro',text:'센서가 켜졌어. 지금 일어나면 저 자쿠를 막을 수 있어.'},4.6);
        introView(t);if(t===1)finishIntro();
      }else if(phase==='ready'){if(selected===1)introView(0);else briefingView();}
      else if(phase==='play'){const stats=simulate(dt);if(phase==='play'&&!onFoot&&now-lastHud>45){hud(now,stats);lastHud=now;}}
      if(radioTTL>0){radioTTL=Math.max(0,radioTTL-dt);if(!radioTTL)$('radio').hidden=true;}
      cockpit.update(phase==='play'&&view.mode==='cockpit',vehicle,{hp:combat.getHud().hp,fighter:frame.fighter});
      if(onFoot&&phase==='play')finale.render(renderer);else renderer.render(scene,camera);
    }else if(mapDialog.open)mapFrame(now);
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
