import {createAceDuel} from './duels.js';
import {createShotGeometry} from './shot-geometry.js';
import {RIFLE_MUZZLE,VULCAN_EYELET} from './weapon-aim.js';
// Arcade encounter for the RX-78-2 simulator. World distances are in metres.
export function createCombat(THREE, scene, world, units, initialEncounter) {
  const clamp = THREE.MathUtils.clamp;
  const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const layer = new THREE.Group();
  layer.name = 'Sector patrol and beam effects';
  scene.add(layer);

  const defaultWave = [
    {x: 2, z: 84}, {x: -111, z: 0}, {x: 7, z: -172},
    {x: 237, z: -108}, {x: -210, z: 244}, {x: 248, z: 216, commander: true},
  ];
  let wave=defaultWave, encounterName='', experience=0;
  // Rates are per simulated second. Each weapon keeps its own readable cadence
  // as the campaign adds pilots who recognise evasions and alternate firing lanes.
  const machineGun={burst:2,damage:8,reload:2.38,tell:.78,lead:.56,stride:1,range:75,label:'기관총 점사'};
  const bazooka={burst:1,damage:18,reload:2.45,tell:.89,lead:.63,stride:1.34,range:76,label:'바주카 조준'};
  const beamGun={burst:1,damage:14,reload:2.08,tell:.73,lead:.76,stride:1.13,range:87,label:'빔 조준'};
  const brawler={burst:2,damage:8,reload:2.22,tell:.72,lead:.55,stride:1.2,range:26,label:'근접 사격'};
  const unarmed={burst:0,damage:0,reload:0,tell:0,lead:0,stride:1.38,range:8,label:''};
  const artillery={burst:1,damage:18,reload:2.68,tell:.88,lead:.65,stride:.82,range:96,label:'주포 조준'};
  function armament(kind){
    if(kind==='zaku-i')return unarmed;
    if(['dom','rick-dom'].includes(kind))return bazooka;
    if(['gouf','zgok','char-zgok','gyan','gogg','acguy'].includes(kind))return brawler;
    if(['gelgoog','char-gelgoog','zeong','elmeth','brau-bro'].includes(kind))return beamGun;
    if(['big-zam','bigro','grabro','adzam','zakrello'].includes(kind))return artillery;
    return machineGun;
  }
  const unitPool=new Map(), glowPool=[];
  const suitNames={zaku:'MS-06F 자쿠 II','char-zaku':'샤아 전용 자쿠 II',gouf:'MS-07B 구프',dom:'MS-09 돔',
    'rick-dom':'MS-09R 릭 돔',zgok:'MSM-07 즈고크','char-zgok':'샤아 전용 즈고크',gelgoog:'MS-14A 겔구그',
    'char-gelgoog':'샤아 전용 겔구그','big-zam':'MA-08 빅 잠','brau-bro':'MAN-03 브라우 브로',adzam:'MAX-03 앗잠',grabro:'MAM-07 그라브로',bigro:'MA-05 비그로',zakrello:'MA-04X 자쿠레로',gyan:'YMS-15 걍',elmeth:'MAN-08 엘메스',zeong:'MSN-02 지옹'};
  const enemies = [], pending=[];
  const approachOrigin=v(),spawnEye=v(),spawnTarget=v();
  let assault=false,showdown=false,markedBoss=null,reinforceAt=Infinity,approachYaw=0,domLine=false;
  let sweepAttack=null,sweepHits=0;
  const deploymentLimit=5;
  const rounds = [];
  const effects = [];
  const unitY = v(0, 1, 0);
  const endpoint = v(), from = v(), toward = v(), scratch = v();
  const startOfRound = v(), next = v();
  const barrelTip = v().fromArray(RIFLE_MUZZLE);
  const geometry = createShotGeometry(THREE,world);
  let friendlies=[], storyTargets=null, storyHit=null, storyStroke=null;
  const sightRay = new THREE.Raycaster(), shotRay = new THREE.Ray();
  const aiRay=new THREE.Ray(), rifleRay=new THREE.Ray(), focus=v(), scout=v();
  const playerVelocity=v(), lastPosition=v(), velocitySample=v();
  let positionSampled=false, nextVolley=0;
  const centerNdc = new THREE.Vector2(), worldAim = v(), cachedRay = new THREE.Ray();
  let hullEpoch=0, aimEpoch=-1, aimGroup, aimRange=-1, sceneryHit=Infinity, explicitAim=false;
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 8);
  const sphere = new THREE.IcosahedronGeometry(1, 1);
  const bladeRay = new THREE.Ray(), bladePoint = v();
  const sampleHilt = v(), sampleTip = v(), rayStart = v(), rayEnd = v();
  const sliceA = v(), sliceB = v(), bladeSide = v();
  const additive = (color, opacity = 1) => new THREE.MeshBasicMaterial({
    color, transparent: true, opacity, blending: THREE.AdditiveBlending,
    depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
  });
  const glow = {
    friendly: additive(0xff3eac, .48), enemy: additive(0xff7123, .65),
    bright: additive(0xffe8f8), ember: additive(0xffaa3b), pink: additive(0xff69bd),
    hot: additive(0xffedbc), brass: additive(0xffbf50,.75), ace: additive(0x81ebee,.88),
  };

  let time = 0, health = 100, kills = 0, withdrawn=0, locked = null, lastPlayerShot = -9;
  let rifleTime = -9, vulcanTime=-9, shooterSide=1, hitTime = -9, damageTime = -9;
  let message = '', messageUntil = 0, lockScreen = null, lastFrame = null;
  let rifleJoint, headJoint, jointOwner;
  const ground = (x, z) => world.heightAt?.(x, z) ?? 0;
  const obstructed = (x, y, z, radius = .18, clearance = .2) => Boolean(world.blocks?.(x, z, radius, y, clearance));

  function detach(object) {
    object.removeFromParent();
  }

  function clearTransient() {
    for (const round of rounds) detach(round.object);
    for (const fx of effects) detach(fx.mesh);
    rounds.length = 0;
    effects.length = 0;
  }

  function announce(text, seconds) {
    message = text;
    messageUntil = time + seconds;
  }

  function recycle(e){
    detach(e.unit.group);detach(e.chargeGlow);glowPool.push(e.chargeGlow);
    if(!unitPool.has(e.kind))unitPool.set(e.kind,[]);
    unitPool.get(e.kind).push(e.unit);
  }
  function repair(amount){
    if(health<=0||!Number.isFinite(amount)||amount<=0)return 0;
    const previous=health;health=Math.min(100,health+amount);return health-previous;
  }
  function changeEncounter(configuration,repair){
    clearTransient();storyHit=null;storyStroke=null;sweepAttack=null;sweepHits=0;pending.length=0;reinforceAt=Infinity;markedBoss=null;
    hullEpoch++;aimEpoch=-1;aimRange=-1;explicitAim=false;
    for(const e of enemies)recycle(e);
    enemies.length=0;
    if(configuration!==undefined){
      wave=Array.isArray(configuration)?configuration:(configuration?.enemies||configuration?.roster||[]);
      encounterName=configuration?.name||configuration?.title||'';
      experience=clamp(((Number(configuration?.episode)||1)-1)/42,0,1);
      assault=configuration?.assault===true;
      showdown=assault&&(configuration.boss===true||wave.some(entry=>entry?.boss===true));
    }
    const origin=configuration?.origin||lastFrame?.actor?.position;
    approachOrigin.set(origin?.x||0,origin?.y||0,origin?.z||0);
    approachYaw=Number.isFinite(configuration?.heading)?configuration.heading:lastFrame?.yaw||0;
    time=0;kills=0;withdrawn=0;nextVolley=0;positionSampled=false;playerVelocity.set(0,0,0);if(repair)health=100;
    locked=null;lockScreen=null;lastPlayerShot=rifleTime=vulcanTime=hitTime=damageTime=-9;
    lastFrame=null;message='';messageUntil=0;
    domLine=wave.length>1&&wave.every(spec=>spec.kind==='dom'&&spec.ace);
    const entries=wave.map((entry,index)=>({spec:typeof entry==='string'?{kind:entry}:entry,index}));
    if(!assault){for(const entry of entries)deploy(entry,entry.index);return;}
    // A named captain must be reachable before the reserve can enter the field.
    const priority=e=>e.spec.boss||e.spec.captain?0:e.spec.reserve?2:1;
    entries.sort((a,b)=>priority(a)-priority(b));
    for(const entry of entries){
      if(enemies.length<deploymentLimit&&priority(entry)<2)deploy(entry,enemies.length);
      else pending.push(entry);
    }
    if(!enemies.length)deployReserves();
  }
  function deployReserves(){
    reinforceAt=Infinity;
    if(!pending.length)return;
    let active=enemies.filter(e=>e.hp>0||e.withdrawing).length;
    const batch=Math.min(pending.length,3,deploymentLimit-active);
    if(lastFrame?.actor){
      approachOrigin.copy(lastFrame.actor.position);approachYaw=lastFrame.yaw||0;
    }
    for(let i=0;i<batch;i++)deploy(pending.shift(),active+i,true);
    if(batch&&time>0)announce('적 증원 진입 · '+batch+'기',1.35);
  }
  function deploy({spec,index},slot,reinforcement=false){
    const sn=Math.sin(approachYaw),cs=Math.cos(approachYaw),player=approachOrigin;
    const kind=spec.kind||(spec.commander?'commander':'zaku');
    const boss=assault&&spec.boss===true,captain=assault&&spec.captain===true;
    const ace=boss||(spec.ace??(kind.startsWith('char-')||['zeong','elmeth','gyan','big-zam','brau-bro','adzam','grabro','bigro','zakrello'].includes(kind)));
    const commander=!!(spec.commander||ace||captain||kind==='commander');
    const unit=unitPool.get(kind)?.pop()||(units.createEnemy?units.createEnemy(kind,spec):units.createZaku(commander?'commander':'green'));
    const height=Number(unit.height||unit.group.userData.height)||17.5;
    const hitRadius=unit.group.userData.hitRadius||Math.max(3.5,height*.235),hullRadius=clamp(height*.14,2.4,8.5);
    const p=unit.group.position;
    let lateral=domLine?[0,-2.8,2.8][index%3]:[0,-24,35,-52,61,10][index%6];
    let forward=domLine?61+index*16:72+(index%5)*10;
    if(assault){
      // The lead pair is close enough to engage by blade. Two offset elements
      // share the forward field of view without standing on the same armor.
      lateral=([0,-7.8,8.0,-20,20][slot%5])*(reinforcement?-1:1);
      forward=[26,27.3,27.7,41,43][slot%5]+(reinforcement?15:0);
      if(boss)forward=Math.max(44,height*1.15);
    }
    const limit=(world.bounds||610)-hullRadius;
    let x=clamp(Number.isFinite(spec.x)?spec.x:player.x+cs*lateral+sn*forward,-limit,limit);
    let z=clamp(Number.isFinite(spec.z)?spec.z:player.z-sn*lateral+cs*forward,-limit,limit);
    const flightLevel=assault&&world.isSpace?Math.max(0,player.y):0;
    const floorAt=(px,pz)=>assault&&world.isSpace?Math.max(ground(px,pz),flightLevel):ground(px,pz);
    const minRange=assault&&!Number.isFinite(spec.x)&&!Number.isFinite(spec.z)?Math.max(15,hullRadius+9):0;
    const canSpawn=(px,pz)=>Math.abs(px)<=limit&&Math.abs(pz)<=limit&&Math.hypot(px-player.x,pz-player.z)>=minRange&&
      !obstructed(px,floorAt(px,pz)+.1,pz,hullRadius,height*.88)&&
      enemies.every(other=>other.hp<=0||Math.hypot(other.unit.group.position.x-px,other.unit.group.position.z-pz)>other.hullRadius+hullRadius+(assault?.8:2));
    spawnEye.copy(player);spawnEye.y+=9;
    const inSight=(px,pz)=>!assault||clearSight(spawnEye,spawnTarget.set(px,floorAt(px,pz)+height*.54,pz),2.4);
    if(!canSpawn(x,z)||!inSight(x,z)){
      const initialX=x,initialZ=z;let fallback=null;
      outer:for(let r=4;r<=100;r+=5)for(let j=0;j<24;j++){
        const angle=(assault?approachYaw:0)+j*Math.PI/12;
        const tx=initialX+Math.sin(angle)*r,tz=initialZ+Math.cos(angle)*r;
        if(!canSpawn(tx,tz))continue;
        fallback??=[tx,tz];
        if(inSight(tx,tz)){fallback=[tx,tz];break outer;}
      }
      if(fallback)[x,z]=fallback;
    }
    unit.group.visible=true;p.set(x,floorAt(x,z),z);
    unit.group.rotation.set(0,Math.atan2(player.x-x,player.z-z),0);layer.add(unit.group);
    const chargeGlow=glowPool.pop()||new THREE.Mesh(sphere,glow.ember);
    chargeGlow.material=ace?glow.ace:glow.ember;chargeGlow.visible=false;layer.add(chargeGlow);
    const gruntHp=['zaku','zaku-i'].includes(kind)?29:48;
    const defaultHp=boss?Math.min(285,155+Math.round(experience*55+height*.65)):ace?205:captain?83:commander?130:assault?gruntHp:76;
    const maxHp=Number.isFinite(spec.hp)&&spec.hp>0?spec.hp:defaultHp;
    const engageAt=assault?time+(reinforcement?1.45:2.35):0;
    const e={unit,chargeGlow,kind,index,height,hitRadius,hullRadius,hover:!!(unit.hover||unit.group.userData.hover),home:p.clone(),hp:maxHp,maxHp,commander,ace,boss,captain,flightLevel,engageAt,gun:armament(kind),domLine,duel:ace?createAceDuel(THREE,kind,index,experience):null,
      name:spec.name||suitNames[kind]||(commander?'MS-06S 지휘관형':'MS-06F 자쿠 II'),
      retreat:!!spec.retreat,withdrawing:false,withdrawTime:0,poise:0,staggerReady:-1,
      shotAt:assault?engageAt+slot*.27:1.10-.28*experience+index*.52,warm:0,warning:0,burst:0,volleySize:0,burstAt:0,burstPoint:v(),pinned:false,
      dodgeReady:time+.7+slot*.35,seenRifle:-9,sightIn:0,sees:false,hitAt:-10,muzzle:null,reacted:false,gait:0,
      maneuver:'',startAt:0,duration:0,direction:v(),leap:false,leapHeight:0,landAt:-10,
      nextMove:time+3.45+slot*.67-experience*.63,moveIndex:index,vx:0,vz:0,struckBy:null,altitude:0,fallSpeed:0,
    };
    enemies.push(e);
    if(boss&&!markedBoss)markedBoss=e;
  }
  function reset(configuration){changeEncounter(configuration,true);}
  function setEncounter(configuration){changeEncounter(configuration,false);}

  function clearSight(a, b, spacing = 5.5) {
    const length = a.distanceTo(b);
    const count = Math.ceil(length / spacing);
    for (let step = 1; step < count; step++) {
      const f = step / count;
      if (obstructed(a.x + (b.x-a.x)*f, a.y + (b.y-a.y)*f, a.z + (b.z-a.z)*f)) return false;
    }
    return true;
  }

  function setFriendlySurfaces(roots=[]) {
    friendlies=roots.filter(root=>root?.isObject3D).map(group=>({unit:{group},dynamicMembership:true}));
    hullEpoch++;aimEpoch=-1;
  }

  function coverDistance(ray,limit,except=null,cameraSample=false){
    let cover=Infinity;
    for(const surface of friendlies){
      const t=geometry.armorDistance(surface,ray,Math.min(limit,cover),hullEpoch*2+Number(cameraSample),except);
      if(t<cover)cover=t;
    }
    return cover;
  }

  function setStoryTargets(controller){storyTargets=controller;storyHit=null;storyStroke=null;}
  function consumeStoryHit(){const hit=storyHit;storyHit=null;return hit;}
  function nearestSurface(ray,far){
    let nearest=Math.min(geometry.sceneryDistance(ray,far),coverDistance(ray,far));
    for(const e of enemies)nearest=Math.min(nearest,geometry.armorDistance(e,ray,Math.min(far,nearest),hullEpoch));
    return nearest;
  }

  // One world point serves the reticle, weapon pose and physical muzzle direction.
  // The HUD only identifies armor actually intersected by that exact camera ray.
  function aim(frame=lastFrame, internal=false) {
    if(!frame?.actor)return worldAim;
    if(!internal)explicitAim=true;
    const ndc=frame.aimNdc || centerNdc;
    const camera=frame.camera, ray=sightRay.ray;
    let near=0,far=1200;
    if(camera){
      camera.updateWorldMatrix(true,false);
      sightRay.setFromCamera(ndc,camera);
      const depth=ray.direction.dot(camera.getWorldDirection(scratch));
      near=Math.max(0,camera.near/depth);
      far=(Number.isFinite(camera.far)?camera.far:5000)/depth-near;
      ray.origin.addScaledVector(ray.direction,near);
    }else{
      ray.origin.copy(frame.actor.position);ray.origin.y+=frame.fighter?1:10;
      ray.direction.set(Math.sin(frame.yaw||0),0,Math.cos(frame.yaw||0));
    }
    const group=world.group;
    const sameRay=group===aimGroup && far===aimRange && ray.origin.equals(cachedRay.origin) &&
      ray.direction.equals(cachedRay.direction);
    if(sameRay && aimEpoch===hullEpoch)return worldAim;
    if(!sameRay||!group){
      sceneryHit=geometry.sceneryDistance(ray,far);
      cachedRay.copy(ray);aimGroup=group;aimRange=far;
    }
    aimEpoch=hullEpoch;
    const cover=coverDistance(ray,Math.min(far,sceneryHit),null,true);
    let best=Math.min(far,sceneryHit,cover);
    locked=null;
    for(const enemy of enemies){
      const distance=geometry.armorDistance(enemy,ray,best,hullEpoch);
      if(distance<best){best=distance;locked=enemy;}
    }
    // With empty sky there is no surface depth. Zero both the shoulder camera
    // and the muzzle at normal engagement range so their parallel offset stays small.
    const noSurface=!locked && sceneryHit===Infinity && cover===Infinity;
    ray.at(noSurface?Math.max(0,Math.min(far,115-near)):best,worldAim);
    lockScreen=locked?{x:ndc.x*.5+.5,y:.5-ndc.y*.5}:null;
    return worldAim;
  }

  function mesh(geometry, material, position) {
    const object = new THREE.Mesh(geometry, material);
    object.position.copy(position);
    layer.add(object);
    return object;
  }

  function fx(type, object, duration, size, velocity) {
    effects.push({type, mesh: object, age: 0, duration, size, velocity});
  }

  function flash(pos, friendly, intensity = 1) {
    const flashMesh = mesh(sphere, friendly ? glow.bright : glow.hot, pos);
    flashMesh.scale.setScalar(intensity);
    fx('flash', flashMesh, .12, intensity);
  }

  function impact(pos, friendly, destroyed = false) {
    const count = destroyed ? 19 : 7;
    for (let j = 0; j < count; j++) {
      const velocity = v(Math.random()-.5, Math.random()*.98-.18, Math.random()-.5)
        .normalize().multiplyScalar((destroyed ? 9 : 6) + Math.random() * (destroyed ? 16 : 9));
      const spark = mesh(cylinder, j % 3 ? (friendly && !destroyed ? glow.pink : glow.ember) : glow.hot, pos);
      spark.quaternion.setFromUnitVectors(unitY, scratch.copy(velocity).normalize());
      const size = destroyed ? .13 : .085;
      spark.scale.set(size, destroyed ? 2.1 : 1, size);
      fx('spark', spark, .24 + Math.random() * (destroyed ? .5 : .24), size, velocity);
    }
    flash(pos, friendly && !destroyed, destroyed ? 5 : 1.3);
    if (destroyed) {
      const bloom = mesh(sphere, glow.ember, pos);
      fx('burst', bloom, .43, 6);
    }
  }

  function addRound(source, direction, friendly, damage, weapon='rifle', emitter=null) {
    const vulcan=weapon==='vulcan', ace=weapon==='ace', support=weapon==='support';
    const object=new THREE.Group();object.position.copy(source);
    const length=vulcan?1.85:support?3.6:ace?8.7:friendly?7.3:4.5;
    const radius=vulcan?.113:support?.25:ace?.54:friendly?.31:.33;
    const halo=new THREE.Mesh(cylinder,vulcan||support?glow.brass:ace?glow.ace:friendly?glow.friendly:glow.enemy);
    halo.scale.set(radius,length,radius);
    const core=new THREE.Mesh(cylinder,friendly&&!vulcan&&!support?glow.bright:glow.hot);
    core.scale.set(vulcan?.052:.105,length,vulcan?.052:.105);
    halo.position.y=core.position.y=-length/2;object.add(halo,core);
    if(support){
      const shell=new THREE.Mesh(sphere,glow.hot);
      shell.scale.set(.19,.43,.19);object.add(shell);
    }
    object.quaternion.setFromUnitVectors(unitY,direction);layer.add(object);
    const speed=vulcan?265:support?138:ace?164:friendly?225:112;
    rounds.push({object,friendly,damage,weapon,emitter,direction:direction.clone(),speed,age:0,
      lifetime:vulcan?.46:support?1.55:friendly?1.35:2.0});
    flash(source,vulcan||support?false:friendly,vulcan?.32:ace?1.5:support?.60:friendly?.78:.55);
  }

  function removeOpponent(e) {
    e.unit.group.visible=false;e.withdrawing=false;if(e.retreat)withdrawn++;else kills++;
    const cut=e.cutOff?' · 증원 '+e.cutOff+'기 차단':'';
    announce(e.name+(e.retreat?' 이탈':' 격파')+cut,2);
    if(pending.length&&enemies.filter(other=>other.hp>0||other.withdrawing).length<=2)reinforceAt=Math.min(reinforceAt,time+.45);
    if(kills+withdrawn===wave.length){
      for(let i=rounds.length-1;i>=0;i--)if(!rounds[i].friendly){detach(rounds[i].object);rounds.splice(i,1);}
    }
  }

  function hitEnemy(e,damage,point,weapon='rifle',blade=null) {
    if(e.hp<=0)return;
    const exposed=e.duel?.exposed, timed=blade?.quality==='perfect', combo=blade?.combo||1;
    let strength=weapon==='saber'?damage*(combo===3?1.28:combo===2?1.08:1):damage;
    if(e.ace && weapon==='saber' && (exposed || timed))strength*=exposed&&timed?1.55:1.35;
    e.hp=Math.max(0,e.hp-Math.round(strength));e.hitAt=time;if(weapon!=='support')hitTime=time;e.reacted=true;
    e.poise+=weapon==='vulcan'?2.2:weapon==='support'?3:weapon==='rifle'?11:32;
    const stagger=weapon==='saber'?(exposed||timed||!e.ace):e.poise>=(e.ace?53:17);
    if(stagger && time>=e.staggerReady && !e.withdrawing){
      e.poise=0;e.staggerReady=time+(e.ace?2.1:1.05);
      e.maneuver='stagger';e.startAt=time;e.duration=exposed||timed?.72:.39;
      e.warm=0;e.burst=0;e.shotAt=Math.max(e.shotAt,time+.80);e.nextMove=Math.max(e.nextMove,time+1.25);
      if(e.duel)e.duel.opening(time,exposed?.70:1.15);
      if(e.ace && weapon==='saber')announce(timed?'완벽한 연계 · 자세 붕괴':'반격 성공 · 자세 붕괴',1.1);
    }
    if(weapon==='vulcan' && e.hp>0)flash(point,false,.35);
    else impact(point,weapon!=='support',e.hp===0&&!e.retreat);
    if(e.hp===0){
      e.chargeGlow.visible=false;if(locked===e){locked=null;lockScreen=null;}
      if(e.captain&&!showdown&&pending.length){
        e.cutOff=pending.length;withdrawn+=e.cutOff;pending.length=0;reinforceAt=Infinity;
      }
      if(e.retreat){e.withdrawing=true;e.withdrawTime=time;announce(e.name+' 이탈 기동',1.15);}
      else removeOpponent(e);
    }
  }

  function hitPlayer(damage, point) {
    if(health===0||kills+withdrawn===wave.length||(assault&&lastFrame?.deploymentGrace))return;
    health = Math.max(0, health - damage);
    damageTime = time;
    impact(point, false, health === 0);
    if (health === 0) { locked = null; lockScreen = null; announce('기체 가동 정지', 30); }
  }

  // The gun's authored grip lives at BeamRifle; the offset is the centre of its barrel tip.
  function playerOrigin(frame, vulcan=false) {
    if (jointOwner !== frame.actor) {
      jointOwner = frame.actor;
      rifleJoint = frame.actor.getObjectByName('BeamRifle');
      headJoint = frame.actor.getObjectByName('Head');
    }
    if(vulcan){
      const side=shooterSide;shooterSide=-shooterSide;
      if(frame.fighter){
        const model=frame.fighterModel;
        const socket=model?.userData.vulcanSocket;
        if(socket)return model.localToWorld(from.set(side*socket[0],socket[1],socket[2]));
        return frame.actor.localToWorld(from.set(side*.65,.3,3.4));
      }
      if(headJoint)return headJoint.localToWorld(from.set(side*VULCAN_EYELET.x,VULCAN_EYELET.y,VULCAN_EYELET.z));
      return from.set(side*.51,16.35,1.02).applyAxisAngle(unitY,frame.yaw||0).add(frame.actor.position);
    }
    if (rifleJoint) return rifleJoint.localToWorld(from.copy(barrelTip));
    from.set(-2.3, 9.5, 2.8).applyAxisAngle(unitY, frame.yaw || 0).add(frame.actor.position);
    return from;
  }

  function playerFire(mode, supplied) {
    const frame = supplied || lastFrame;
    if (!frame?.actor || frame.active===false || health===0) return false;
    if(mode==='saber'||mode==='melee'){
      if(frame.fighter || !frame.saber?.start())return false;
      lastPlayerShot=time;return true;
    }
    if((!frame.fighter && frame.saber?.state.active) || !['rifle','vulcan'].includes(mode))return false;
    const vulcan=mode==='vulcan';
    if(time-lastPlayerShot<(vulcan?.065:.29))return false;
    if(!frame.fighter && frame.reserve && !frame.reserve.spendShot(mode))return false;
    const target=aim(frame,true);
    const start=playerOrigin(frame,vulcan);
    if(vulcan)vulcanTime=time;else rifleTime=time;
    lastPlayerShot=time;
    toward.subVectors(target,start).normalize();
    if(!vulcan)rifleRay.set(start,toward);
    addRound(start,toward,true,vulcan?4:29,mode);
    return true;
  }

  // Allied guns supply a world-space muzzle and aim direction. Their shots share
  // the enemy/terrain sweeps and never enter the branch that damages the player.
  function supportFire(muzzle,direction,emitter=null) {
    if(!lastFrame?.active || health<=0 || kills+withdrawn>=wave.length || !muzzle || !direction) return false;
    if(![muzzle.x,muzzle.y,muzzle.z,direction.x,direction.y,direction.z].every(Number.isFinite)) return false;
    toward.copy(direction);
    if(toward.lengthSq()<.000001) return false;
    if(!emitter){
      for(const surface of friendlies){
        emitter=geometry.emittingBranch(surface,muzzle,hullEpoch*2);
        if(emitter)break;
      }
    }
    addRound(muzzle,toward.normalize(),true,5,'support',emitter);
    return true;
  }

  // Test the real skinned player's blade against the posed enemy armor. No area damage
  // is awarded when the blade is holstered or when a swing passes beside the mesh.
  function bladeContact(a, b, e, wallOrigin) {
    toward.subVectors(b,a);
    const length=toward.length();
    if (length<.01) return null;
    bladeRay.set(a,toward.multiplyScalar(1/length));
    const distance=geometry.armorDistance(e,bladeRay,length+.02,hullEpoch);
    if(!Number.isFinite(distance))return null;
    bladeRay.at(distance,bladePoint);
    return seesPilot(wallOrigin,bladePoint) && !obstructed(bladePoint.x,bladePoint.y,bladePoint.z) ? bladePoint : null;
  }

  function sweepSaber(frame) {
    const blade=frame.saber?.state;
    if (!blade?.striking || !blade.active) return;
    const {hilt,tip,previousHilt,previousTip,attackId}=blade;
    if(storyTargets?.hitStoryBlade && storyStroke!==attackId){
      const hit=storyTargets.hitStoryBlade(blade,nearestSurface);
      if(hit){storyHit=hit;storyStroke=attackId;}
    }
    const travel=Math.max(hilt.distanceTo(previousHilt),tip.distanceTo(previousTip));
    const slices=Math.max(1,Math.min(40,Math.ceil(travel/.42)));
    for (const e of enemies) {
      if (e.hp<=0 || e.struckBy===attackId) continue;
      endpoint.copy(e.unit.group.position); endpoint.y+=e.height*.51;
      if (Math.min(hilt.distanceTo(endpoint),previousHilt.distanceTo(endpoint)) >
          hilt.distanceTo(tip)+travel+Math.max(13,e.height*.8)) continue;
      let contact=null;
      for (let j=0;j<=slices && !contact;j++) {
        const t=j/slices;
        sampleHilt.lerpVectors(previousHilt,hilt,t);
        sampleTip.lerpVectors(previousTip,tip,t);
        contact=bladeContact(sampleHilt,sampleTip,e,sampleHilt);
        if (!contact) {
          // The glowing blade has finite diameter; graze its motion-facing edge too.
          bladeSide.subVectors(tip,previousTip);
          if (bladeSide.lengthSq()>.001) {
            bladeSide.normalize().multiplyScalar(.14);
            rayStart.copy(sampleHilt).add(bladeSide);rayEnd.copy(sampleTip).add(bladeSide);
            contact=bladeContact(rayStart,rayEnd,e,sampleHilt);
          }
        }
      }
      // The spanwise test catches thin armor protrusions lying between successive blade poses.
      if (!contact && travel>.2) {
        const spans=Math.min(20,Math.ceil(hilt.distanceTo(tip)/.55));
        for (let j=1;j<=spans&&!contact;j++) {
          const t=j/spans;
          sliceA.lerpVectors(previousHilt,previousTip,t);sliceB.lerpVectors(hilt,tip,t);
          contact=bladeContact(sliceA,sliceB,e,hilt);
        }
      }
      if (contact) {
        e.struckBy=attackId;
        hitEnemy(e,66,contact,'saber',blade);
        if(assault){
          if(sweepAttack!==attackId){sweepAttack=attackId;sweepHits=0;}
          if(++sweepHits>=2)announce(sweepHits+'기 연속 참격',.95);
        }
      }
    }
  }

  function muzzlePosition(e,salvo=null) {
    const unit=e.unit;
    if(salvo?.multi){
      const second=salvo.burstIndex>0;
      if(e.kind==='elmeth'){
        e.bits??=[unit.group.getObjectByName('Bit0'),unit.group.getObjectByName('Bit1')];
        const bit=e.bits[Number(second)];
        if(bit)return bit.localToWorld(from.set(0,0,1.44));
      }
      // Zeong's second hand and Brau Bro's opposite gun pod carry the other
      // authored aperture (also used as their close-contact socket).
      if(second && unit.meleeSocket)return unit.meleeSocket.getWorldPosition(from);
    }
    e.muzzle ||= unit.muzzle || unit.group.getObjectByName('Muzzle');
    if (e.muzzle) return e.muzzle.getWorldPosition(from);
    return from.set(-2.4, 9.2, 5).applyAxisAngle(unitY, unit.group.rotation.y).add(unit.group.position);
  }

  function flightBase(e,x,z){
    const surface=ground(x,z);
    return assault&&world.isSpace?Math.max(surface,e.flightLevel):surface;
  }
  function freeRun(e, sx, sz, dx, dz, length, leapHeight) {
    const steps=Math.ceil(length/2);
    let travelled=0;
    for(let n=1;n<=steps;n++) {
      const t=n/steps, x=sx+dx*length*t, z=sz+dz*length*t;
      const altitude=flightBase(e,x,z)+leapHeight*4*t*(1-t);
      if(obstructed(x,altitude+.1,z,e.hullRadius,e.height*.88))break;
      let crowded=false;
      for(const ally of enemies) {
        if(ally===e || ally.hp<=0) continue;
        const p=ally.unit.group.position;
        if(Math.hypot(x-p.x,z-p.z)<e.hullRadius+ally.hullRadius+.8 && Math.abs(p.y-altitude)<12) {crowded=true;break;}
      }
      if(crowded) break;
      travelled=length*t;
    }
    return travelled;
  }

  function seesPilot(fromPoint,toPoint){
    aiRay.direction.subVectors(toPoint,fromPoint);
    const distance=aiRay.direction.length();
    if(distance<.1)return true;
    aiRay.origin.copy(fromPoint);aiRay.direction.multiplyScalar(1/distance);
    const reach=distance-.1;
    return geometry.sceneryDistance(aiRay,reach)===Infinity && coverDistance(aiRay,reach)===Infinity;
  }

  function prepareManeuver(e,nx,nz,range,player,evade=false) {
    const p=e.unit.group.position;
    const side=e.moveIndex++%2 ? -1 : 1;
    const leap=!evade&&!['big-zam','grabro'].includes(e.kind) && (e.moveIndex%3===2 || player.y>p.y+16);
    const approach=evade?-.26:range<e.gun.range*.54?-.76:range>e.gun.range? .72:.15;
    const choices=[
      [-nz*side+nx*approach,nx*side+nz*approach],
      [nz*side+nx*approach,-nx*side+nz*approach],
      [nx*(range<e.gun.range*.55?-1:1),nz*(range<e.gun.range*.55?-1:1)],
    ];
    const length=(evade?(e.ace?17:11):(leap?19:e.commander?24:18))*e.gun.stride;
    const leapHeight=leap?(e.commander?9.2:7):0;
    let bestScore=-Infinity,best=0,chosenX=0,chosenZ=0;
    for(const [x,z] of choices){
      const size=Math.hypot(x,z);
      if(size<.01)continue;
      const dx=x/size,dz=z/size,room=freeRun(e,p.x,p.z,dx,dz,length,leapHeight);
      if(room<4.5)continue;
      const ex=p.x+dx*room,ez=p.z+dz*room;
      let score=room;
      if(!evade){
        // Prefer a flank which actually clears the obstruction. A squad also
        // prefers a different bearing to its wingmate instead of filing behind it.
        scout.set(ex,flightBase(e,ex,ez)+e.height*.58,ez);
        focus.copy(player);focus.y+=9;
        if(seesPilot(scout,focus))score+=e.sees?5:24;
        for(const mate of enemies){
          if(e===mate||mate.hp<=0)continue;
          const other=mate.unit.group.position;
          const bearing=Math.atan2(ex-player.x,ez-player.z)-Math.atan2(other.x-player.x,other.z-player.z);
          score+=Math.min(Math.abs(Math.atan2(Math.sin(bearing),Math.cos(bearing))),.95)*12;
        }
      }
      if(score>bestScore){bestScore=score;best=room;chosenX=dx;chosenZ=dz;}
      if(evade&&room>length-.1)break;
    }
    if(!best){e.nextMove=time+.8;return false;}
    e.direction.set(chosenX,0,chosenZ);
    e.maneuver='brace';e.startAt=time;e.duration=evade?(e.ace?.12:.18):leap?.44:.35;
    e.leap=leap;e.leapHeight=leapHeight;e.runLength=best;e.slip=evade;
    e.warm=0;e.burst=0;
    return true;
  }

  function moveZaku(e,dt,frame,awake,range,dx,dz,special) {
    const unit=e.unit.group,p=unit.position, nx=dx/Math.max(range,1), nz=dz/Math.max(range,1);
    if(awake && !special && !e.maneuver && !e.warm && !e.burst && range>5){
      const age=time-rifleTime;
      if(e.sees && e.seenRifle!==rifleTime && age>=(e.ace?.095:.18) && age<.36){
        e.seenRifle=rifleTime;
        focus.copy(p);focus.y+=e.height*.55;
        const noticed=rifleRay.distanceToPoint(focus)<e.hitRadius+2;
        if(noticed && time>=e.dodgeReady && e.kind!=='big-zam' && (e.ace||e.reacted)){
          if(prepareManeuver(e,nx,nz,range,frame.actor.position,true))e.dodgeReady=time+(e.ace?2.50:4.35)-experience*.48;
        }
      }
      if(!e.maneuver && time>=e.nextMove)prepareManeuver(e,nx,nz,range,frame.actor.position);
    }
    let age=time-e.startAt, progress=clamp(age/(e.duration||1),0,1);
    if(e.maneuver && age>=e.duration) {
      if(e.maneuver==='brace' && awake){
        e.maneuver=e.leap?'hop':'dash';e.startAt=time;e.duration=e.leap?1.18:e.slip?.55:.76;
        age=0;progress=0;
      }else{
        if(e.maneuver==='hop') {e.landAt=time;e.altitude=0;e.fallSpeed=0;}
        e.maneuver='';e.nextMove=time+(e.commander?2.55:3.45)-experience*.56+(e.index%3)*.32;
      }
    }
    let vx=0,vz=0,boost=0;
    if(special && e.maneuver!=='stagger'){
      vx=special.vx;vz=special.vz;boost=special.boost;
    }else if(e.maneuver==='hop'||e.maneuver==='dash') {
      // Integrates to runLength over the manoeuvre. Feet push off, glide, then brake before contact.
      const speed=e.runLength/e.duration*(.28+1.44*Math.sin(Math.PI*progress)**2);
      vx=e.direction.x*speed;vz=e.direction.z*speed;
      boost=.55+.45*Math.sin(Math.PI*progress);
      if(e.maneuver==='hop') {
        e.altitude=4*e.leapHeight*progress*(1-progress);
        e.fallSpeed=4*e.leapHeight/e.duration*(1-2*progress);
      }
    }else if(e.maneuver==='stagger') {
      const force=3.6*(1-progress)**2;
      vx=-nx*force;vz=-nz*force;
    }else if(awake && e.maneuver!=='brace'){
      const strafeSign=(Math.floor((time+e.index*.62)/3.7)+e.index)%2 ? 1 : -1;
      const rush=e.domLine&&time<5;
      const preferred=assault&&!e.commander?18+(e.index%3)*5:e.gun.range;
      const forward=(rush?8.1:clamp((range-preferred)*.115,-4.1,6.4))*e.gun.stride;
      const side=rush?strafeSign*.48:strafeSign*(e.sees ? (e.commander?4.7:3.3)+experience*1.4 : 4.7)*e.gun.stride;
      vx=nx*forward-nz*side;vz=nz*forward+nx*side;
      // Give nearby rivals distinct lanes as they converge on the same squad target.
      for(const ally of enemies){
        if(ally===e||ally.hp<=0)continue;
        const other=ally.unit.group.position, ax=p.x-other.x, az=p.z-other.z, d=Math.hypot(ax,az);
        if(d>.1 && d<10){const repulsion=(10-d)*.68/d;vx+=ax*repulsion;vz+=az*repulsion;}
      }
    }else if(!awake && !e.maneuver){
      const northSouth=Math.abs(e.home.x)<14||Math.abs(e.home.x-245)<15;
      const offset=12*Math.sin(time*.12+e.index*.8);
      vx=clamp((e.home.x+(northSouth?0:offset)-p.x)*.6,-2.0,2.0);
      vz=clamp((e.home.z+(northSouth?offset:0)-p.z)*.6,-2.0,2.0);
    }
    if(e.maneuver!=='hop'&&e.altitude>0) {
      e.fallSpeed-=31*dt;
      e.altitude=Math.max(0,e.altitude+e.fallSpeed*dt);
      if(e.altitude===0){e.fallSpeed=0;e.landAt=time;}
    }
    if(e.maneuver!=='hop' && e.altitude<=0) e.fallSpeed=0;
    const rate=special?.boost?48:e.maneuver==='dash'||e.maneuver==='hop'?24:8.5;
    e.vx+=(vx-e.vx)*(1-Math.exp(-rate*dt));e.vz+=(vz-e.vz)*(1-Math.exp(-rate*dt));
    if(e.kind==='big-zam'){e.vx=clamp(e.vx,-11,11);e.vz=clamp(e.vz,-11,11);}
    const hoverLift=e.hover ? (e.kind==='grabro'?.7:5)+.38*Math.sin(time*.85+e.index):0;
    const x=p.x+e.vx*dt,z=p.z+e.vz*dt;
    const feet=Math.max(p.y,ground(x,z)+e.altitude+hoverLift)+.1;
    if(!obstructed(x,feet,p.z,e.hullRadius,e.height*.88))p.x=x;else e.vx=0;
    if(!obstructed(p.x,feet,z,e.hullRadius,e.height*.88))p.z=z;else e.vz=0;
    if(assault&&world.isSpace)e.flightLevel+=(Math.max(0,frame.actor.position.y)-e.flightLevel)*(1-Math.exp(-dt*.65));
    p.y=flightBase(e,p.x,p.z)+e.altitude+hoverLift;
    const speed=Math.hypot(e.vx,e.vz);
    e.gait+=(speed-e.gait)*(1-Math.exp(-dt*7));
    const heading=awake?Math.atan2(dx,dz):speed>.1?Math.atan2(e.vx,e.vz):unit.rotation.y;
    const turn=Math.atan2(Math.sin(heading-unit.rotation.y),Math.cos(heading-unit.rotation.y));
    unit.rotation.y+=turn*(1-Math.exp(-dt*(awake?3.5:1.6)));
    const recovering=e.maneuver==='stagger' || e.maneuver==='brace';
    const landing=Math.max(0,1-(time-e.landAt)/.36);
    const bank=(e.vx*Math.cos(unit.rotation.y)-e.vz*Math.sin(unit.rotation.y))/Math.max(4,speed);
    return {
      speed:e.gait,boost,melee:special?.swing||0,shot:Math.max(0,1-(time-(e.firedAt??-10))/.18),airborne:clamp((e.altitude+hoverLift)/1.3,0,1),
      vertical:clamp(e.fallSpeed/19,-1,1),strafe:clamp(bank,-1,1),turn:clamp(turn,-1,1),
      land:Math.max(landing,e.maneuver==='brace'?.74*Math.sin(Math.PI*progress):0),
      status:special?.phase||e.maneuver||(!awake?'patrol':'track'),hit:Math.max(0,1-(time-e.hitAt)/.43),
      aim:awake&&!recovering ? {yaw:turn,pitch:Math.atan2(frame.actor.position.y-p.y,Math.max(1,range))} : 0,
    };
  }

  function commitAim(e,frame,range){
    // Predict the current lane, then hold it through the burst. Breaking stride
    // after the visible tell defeats the prediction; bullets never steer.
    const lead=Math.min(.88,range/112)*(e.gun.lead+.17*experience);
    e.burstPoint.copy(frame.actor.position).addScaledVector(playerVelocity,lead);
    e.burstPoint.y+=frame.fighter?1:9;
    const spread=(e.ace?.48:1.8)*(1-experience*.42);
    e.burstPoint.x+=Math.sin(time*2.7+e.index)*spread;
    e.burstPoint.z+=Math.cos(time*1.9+e.index)*spread;
    e.pinned=true;
  }

  function stepEnemy(e, dt, frame) {
    if (e.hp <= 0) return;
    const group=e.unit.group, p=group.position, player=frame.actor.position;
    const dx=player.x-p.x, dz=player.z-p.z, range=Math.hypot(dx,dz);
    const awake=health>0 && range<(e.ace?212:e.reacted?191:155+experience*19);
    const alert=awake&&time>=e.engageAt;
    const special=e.duel?.advance(time,frame,e,alert,freeRun);
    const pose=moveZaku(e,dt,frame,awake,range,dx,dz,special);
    e.sightIn -= dt;
    if (e.sightIn <= 0) {
      e.sightIn=.18+(e.index%3)*.023;
      from.copy(p);from.y+=e.height*.54;endpoint.copy(player);endpoint.y+=frame.fighter?1:9;
      e.sees=awake && range<(e.ace?196:153+experience*18) && seesPilot(from,endpoint);
    }
    const canShoot=e.gun.burst>0 && !special && alert && e.sees && !e.maneuver && Math.abs(pose.turn)<.35;
    if(!canShoot){
      e.warm=0;e.burst=0;
      e.shotAt=Math.max(e.shotAt,time+.30);
    }else if(!e.warm && !e.burst && time>=e.shotAt && time>=nextVolley){
      e.warning=e.gun.tell-experience*.12;e.warm=e.warning;e.pinned=false;
      e.volleySize=e.gun.burst+(e.gun===machineGun&&experience>.58?1:0);
      nextVolley=time+(assault?.62:.28);
    }
    e.unit.update(dt,pose);
    if(special){
      e.chargeGlow.visible=special.phase==='tell'||(special.phase==='counter'&&special.multi&&special.burstIndex===1&&!special.fire);
      if(e.chargeGlow.visible){
        e.chargeGlow.position.copy(muzzlePosition(e,special));
        e.chargeGlow.scale.setScalar(.4+(1-e.duel.remaining(time))*1.6);
      }
      if(special.fire){
        const source=muzzlePosition(e,special);
        toward.copy(special.aimPoint).sub(source).normalize();
        addRound(source,toward,false,Math.round((special.multi?16:23)+experience*5),'ace');e.firedAt=time;e.duel.markFired();
      }else if(special.slash){
        const shoulder=e.kind==='zaku-i' && e.unit.group.getObjectByName('LArm');
        const socket=shoulder||e.unit.meleeSocket||e.unit.group.getObjectByName('RHand');
        if(socket)socket.getWorldPosition(from);else from.copy(p).addScaledVector(unitY,e.height*.54);
        endpoint.copy(player);endpoint.y+=frame.fighter?1:shoulder?13.1:9;
        const planar=Math.hypot(from.x-endpoint.x,from.z-endpoint.z);
        if(planar<(frame.fighter?4.4:6.4) && Math.abs(from.y-endpoint.y)<(frame.fighter?2.8:5.8) && clearSight(from,endpoint,.85)){
          hitPlayer(25+Math.round(4*experience),endpoint);e.duel.markFired();
        }
      }
      return;
    }
    e.chargeGlow.visible=e.warm>0;
    if(e.warm>0){
      e.warm-=dt;
      if(!e.pinned && e.warm<=.20)commitAim(e,frame,range);
      if(e.warm>0){
        e.chargeGlow.position.copy(muzzlePosition(e));
        e.chargeGlow.scale.setScalar(.32+1.24*(1-e.warm/e.warning));
        return;
      }
      e.warm=0;e.chargeGlow.visible=false;e.burst=e.volleySize;e.burstAt=time;
    }
    if(!e.burst||time<e.burstAt)return;
    const source=muzzlePosition(e);
    toward.subVectors(e.burstPoint,source).normalize();
    const damage=e.gun.damage+Math.round(experience*(e.gun.burst===1?4:2));
    addRound(source,toward,false,assault&&!e.commander?Math.ceil(damage*.72):damage);
    e.firedAt=time;e.burst--;e.burstAt=time+.235;
    if(!e.burst)e.shotAt=time+e.gun.reload-.53*experience+(e.index%3)*.21;
  }

  function hitAt(a,b,pos,rad,height=17.5,minY=.7) {
    const dx=b.x-a.x, dz=b.z-a.z, h=dx*dx+dz*dz;
    const t=h>1e-8 ? clamp(((pos.x-a.x)*dx+(pos.z-a.z)*dz)/h,0,1) : .5;
    const x=a.x+dx*t-pos.x, z=a.z+dz*t-pos.z, y=a.y+(b.y-a.y)*t-pos.y;
    return x*x+z*z <= rad*rad && y>minY && y<height ? t : Infinity;
  }

  function stepRounds(dt,frame) {
    for (let i=rounds.length-1;i>=0;i--) {
      const r=rounds[i];
      if (!r) continue;
      const p=r.object.position;
      startOfRound.copy(p);
      next.copy(p).addScaledVector(r.direction, r.speed*dt);
      const length=r.speed*dt;
      shotRay.set(startOfRound,r.direction);
      const terrain=geometry.sceneryDistance(shotRay,length);
      const obstruction=Math.min(terrain,coverDistance(shotRay,Math.min(length,terrain),r.emitter));
      const wallT=obstruction/length;
      let enemy=null,hitT=Infinity;
      if(r.friendly){
        let best=Math.min(length,obstruction);
        for(const e of enemies){
          const distance=geometry.armorDistance(e,shotRay,best,hullEpoch);
          if(distance<=best && distance<obstruction){best=distance;hitT=distance/length;enemy=e;}
        }
      }else if(health>0){
        hitT=hitAt(startOfRound,next,frame.actor.position,frame.fighter?2.2:3.7,frame.fighter?2.5:17.5,frame.fighter?-.5:.7);
      }
      if(r.friendly && r.weapon!=='support' && storyTargets?.hitStoryRay){
        const first=Math.min(length,obstruction,hitT*length);
        const event=storyTargets.hitStoryRay(shotRay,first+1e-4,r.weapon);
        if(event){
          storyHit=event;
          const distance=storyTargets.traceStoryRay?.(shotRay,first+.025);
          shotRay.at(Number.isFinite(distance)?distance:first,p);
          flash(p,true,.85);detach(r.object);rounds.splice(i,1);continue;
        }
      }
      if (hitT < wallT) {
        p.lerpVectors(startOfRound,next,hitT);
        // Remove this projectile first, since the final kill may clear enemy rounds.
        detach(r.object); rounds.splice(i,1);
        if (enemy) hitEnemy(enemy,r.damage,p,r.weapon); else hitPlayer(r.damage,p);
        continue;
      }
      if (Number.isFinite(wallT)) p.lerpVectors(startOfRound,next,wallT);
      else p.copy(next);
      r.age += dt;
      if (Number.isFinite(wallT) || r.age > r.lifetime) {
        if (Number.isFinite(wallT)) flash(p,r.friendly&&r.weapon!=='support',.65);
        detach(r.object); rounds.splice(i,1);
      }
    }
  }

  function stepEffects(dt) {
    for (let i=effects.length-1;i>=0;i--) {
      const e=effects[i];
      e.age+=dt;
      if (e.age>=e.duration) { detach(e.mesh); effects.splice(i,1); continue; }
      const p=e.age/e.duration, left=1-p;
      if (e.type==='spark') {
        e.mesh.position.addScaledVector(e.velocity,dt);
        e.velocity.y-=15*dt;
        e.mesh.scale.set(e.size*left,1.5*left,e.size*left);
      } else if (e.type==='burst') {
        e.mesh.scale.setScalar(Math.sin(Math.PI*p)*e.size+.1);
      } else e.mesh.scale.setScalar(e.size*left);
    }
  }

  function update(dt,frame) {
    lastFrame=frame;
    if (!frame?.actor || frame.active===false || !Number.isFinite(dt) || dt<=0) return;
    dt=Math.min(dt,.10);
    time+=dt;hullEpoch++;
    if(positionSampled){
      velocitySample.subVectors(frame.actor.position,lastPosition).multiplyScalar(1/dt).clampLength(0,61);
      playerVelocity.lerp(velocitySample,1-Math.exp(-dt*6.2));
    }
    lastPosition.copy(frame.actor.position);positionSampled=true;
    if (health > 0 && kills+withdrawn<wave.length) {
      for(const e of enemies) {
        if(e.withdrawing){
          const age=time-e.withdrawTime;
          e.unit.group.position.y+=dt*(7+age*24);
          e.unit.group.position.x-=Math.sin(e.unit.group.rotation.y)*dt*(4+age*9);
          e.unit.group.position.z-=Math.cos(e.unit.group.rotation.y)*dt*(4+age*9);
          e.unit.update(dt,{airborne:1,vertical:1,boost:1,speed:8,hit:0});
          if(age>=1.05)removeOpponent(e);
        }else stepEnemy(e,dt,frame);
      }
    } else {
      for(const e of enemies) e.chargeGlow.visible=false;
    }
    if(health>0)sweepSaber(frame);
    stepRounds(dt,frame);
    if(assault){
      for(let i=enemies.length-1;i>=0;i--){
        const e=enemies[i];
        if(e.hp<=0&&!e.withdrawing){recycle(e);enemies.splice(i,1);}
      }
      if(health>0&&time>=reinforceAt)deployReserves();
    }
    stepEffects(dt);
    if(!explicitAim)aim(frame,true);
    explicitAim=false;
  }

  function getHud() {
    let threat=locked?.duel?.cue ? locked : null;
    if(!threat && lastFrame?.actor){
      let closest=165;
      for(const e of enemies)if(e.hp>0&&e.duel?.cue){
        const range=e.unit.group.position.distanceTo(lastFrame.actor.position);
        if(range<closest){closest=range;threat=e;}
      }
    }
    const warning=!threat && enemies.reduce((soonest,e)=>e.hp>0&&e.warm>0&&(!soonest||e.warm<soonest.warm)?e:soonest,null);
    const targetState=locked?.duel?.cue||'';
    const leader=assault&&enemies.find(e=>e.captain&&e.hp>0);
    const captain=leader?{name:leader.name,position:leader.unit.group.position.clone()}:null;
    const boss=markedBoss?{name:markedBoss.name,hp:markedBoss.hp,maxHp:markedBoss.maxHp}:null;
    return {
      mission:encounterName,boss,captain,pending:pending.length,neutralized:kills+withdrawn,withdrawn,targetAce:!!locked?.ace,targetState,
      cue:threat ? threat.name+' · '+threat.duel.cue : warning?warning.name+' · '+warning.gun.label:'',
      cueKind:threat?.duel.cueKind||(warning?'danger':''),
      cueWindow:threat?threat.duel.remaining(time):warning?warning.warm/warning.warning:0,vulcanPulse:Math.max(0,1-(time-vulcanTime)/.12),
      hp:health, maxHp:100, kills, enemies:wave.length, wave:1, defeated:health===0,
      cleared:wave.length>0 && kills+withdrawn===wave.length, targetName:locked?.name || '', targetHp:locked?.hp || 0,
      targetMaxHp:locked?.maxHp || 0, targetScreen:lockScreen,
      message:time<messageUntil ? message : '',
      hitPulse:Math.max(0,1-(time-hitTime)/.22), damagePulse:Math.max(0,1-(time-damageTime)/.55),
      aimPulse:Math.max(0,1-(time-rifleTime)/.65), saberPulse:lastFrame?.saber?.state.striking ? 1 : 0,
    };
  }
  function getBlips() {
    return enemies.filter(e=>e.hp>0).map(e=>({x:e.unit.group.position.x,y:e.unit.group.position.y,z:e.unit.group.position.z,
      height:e.height,aimY:e.unit.group.position.y+e.height*.54,
      name:e.name,kind:e.kind,captain:e.captain,boss:e.boss,commander:e.commander,locked:e===locked}));
  }
  reset(initialEncounter);
  return {update,reset,repair,setEncounter,setFriendlySurfaces,setStoryTargets,consumeStoryHit,aim,playerFire,supportFire,getHud,getBlips};
}
