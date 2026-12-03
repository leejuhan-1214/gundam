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
  let wave=defaultWave, encounterName='';
  const unitPool=new Map(), glowPool=[];
  const suitNames={zaku:'MS-06F 자쿠 II','char-zaku':'샤아 전용 자쿠 II',gouf:'MS-07B 구프',dom:'MS-09 돔',
    'rick-dom':'MS-09R 릭 돔',zgok:'MSM-07 즈고크','char-zgok':'샤아 전용 즈고크',gelgoog:'MS-14A 겔구그',
    'char-gelgoog':'샤아 전용 겔구그','big-zam':'MA-08 빅 잠','brau-bro':'MAN-03 브라우 브로',adzam:'MAX-03 앗잠',grabro:'MAM-07 그라브로',bigro:'MA-05 비그로',zakrello:'MA-04X 자쿠레로',gyan:'YMS-15 걍',elmeth:'MAN-08 엘메스',zeong:'MSN-02 지옹'};
  const enemies = [];
  const rounds = [];
  const effects = [];
  const unitY = v(0, 1, 0);
  const endpoint = v(), from = v(), toward = v(), scratch = v();
  const startOfRound = v(), next = v();
  const barrelTip = v().fromArray(RIFLE_MUZZLE);
  const geometry = createShotGeometry(THREE,world);
  let friendlies=[];
  const sightRay = new THREE.Raycaster(), shotRay = new THREE.Ray();
  const centerNdc = new THREE.Vector2(), worldAim = v(), cachedRay = new THREE.Ray();
  let hullEpoch=0, aimEpoch=-1, aimGroup, aimRange=-1, sceneryHit=Infinity, explicitAim=false;
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 8);
  const sphere = new THREE.IcosahedronGeometry(1, 1);
  const bladeRay = new THREE.Raycaster();
  const sampleHilt = v(), sampleTip = v(), rayStart = v(), rayEnd = v();
  const sliceA = v(), sliceB = v(), bladeSide = v(), rayHits = [];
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

  function changeEncounter(configuration, repair) {
    clearTransient();
    hullEpoch++;aimEpoch=-1;aimRange=-1;explicitAim=false;
    for(const e of enemies) {
      detach(e.unit.group);detach(e.chargeGlow);glowPool.push(e.chargeGlow);
      if(!unitPool.has(e.kind))unitPool.set(e.kind,[]);
      unitPool.get(e.kind).push(e.unit);
    }
    enemies.length=0;
    if(configuration!==undefined){
      wave=Array.isArray(configuration)?configuration:(configuration?.enemies||configuration?.roster||[]);
      encounterName=configuration?.name||configuration?.title||'';
    }
    const player=lastFrame?.actor?.position;
    const bearing=lastFrame?.yaw || 0, sn=Math.sin(bearing), cs=Math.cos(bearing);
    time=0;kills=0;withdrawn=0;if(repair)health=100;
    locked=null;lockScreen=null;lastPlayerShot=rifleTime=vulcanTime=hitTime=damageTime=-9;
    lastFrame=null;message='';messageUntil=0;
    for(const [index,entry] of wave.entries()){
      const spec=typeof entry==='string'?{kind:entry}:entry;
      const kind=spec.kind || (spec.commander?'commander':'zaku');
      const ace=spec.ace ?? (kind.startsWith('char-')||['zeong','elmeth','gyan','big-zam','brau-bro','adzam','grabro','bigro','zakrello'].includes(kind));
      const commander=!!(spec.commander || ace || kind==='commander');
      const unit=unitPool.get(kind)?.pop() || (units.createEnemy ? units.createEnemy(kind,spec) : units.createZaku(commander?'commander':'green'));
      const height=Number(unit.height||unit.group.userData.height)||17.5;
      const hitRadius=unit.group.userData.hitRadius||Math.max(3.5,height*.235);
      const hullRadius=clamp(height*.14,2.4,8.5);
      const p=unit.group.position;
      // Stage encounters join within sight of the current flight path, including after travelling to an objective.
      const lanes=[0,-24,35,-52,61,10];
      const lateral=lanes[index%lanes.length], forward=72+(index%5)*10;
      let x=Number.isFinite(spec.x)?spec.x:(player?.x||0)+cs*lateral+sn*forward;
      let z=Number.isFinite(spec.z)?spec.z:(player?.z||0)-sn*lateral+cs*forward;
      const limit=(world.bounds||610)-3;x=clamp(x,-limit,limit);z=clamp(z,-limit,limit);
      const canSpawn=(px,pz)=>!obstructed(px,ground(px,pz)+.1,pz,hullRadius,height*.88) &&
        enemies.every(other=>Math.hypot(other.home.x-px,other.home.z-pz)>other.hullRadius+hullRadius+2);
      if(!canSpawn(x,z)){
        const initialX=x,initialZ=z;
        outer:for(let r=4;r<=100;r+=5)for(let j=0;j<24;j++){
          const tx=initialX+Math.sin(j*Math.PI/12)*r,tz=initialZ+Math.cos(j*Math.PI/12)*r;
          if(canSpawn(tx,tz)){x=tx;z=tz;break outer;}
        }
      }
      unit.group.visible=true;p.set(x,ground(x,z),z);
      unit.group.rotation.set(0,Math.atan2((player?.x||0)-x,(player?.z||0)-z),0);layer.add(unit.group);
      const chargeGlow=glowPool.pop()||new THREE.Mesh(sphere,glow.ember);
      chargeGlow.material=ace?glow.ace:glow.ember;chargeGlow.visible=false;layer.add(chargeGlow);
      const maxHp=Number.isFinite(spec.hp)&&spec.hp>0?spec.hp:ace?205:commander?130:76;
      enemies.push({
        unit,chargeGlow,kind,index,height,hitRadius,hullRadius,hover:!!(unit.hover||unit.group.userData.hover),home:p.clone(),hp:maxHp,maxHp,commander,ace,duel:ace?createAceDuel(THREE,kind,index):null,
        name:spec.name||suitNames[kind]||(commander?'MS-06S 지휘관형':'MS-06F 자쿠 II'),
        retreat:!!spec.retreat,withdrawing:false,withdrawTime:0,poise:0,staggerReady:-1,
        shotAt:3.25+index*.67,warm:0,sightIn:0,sees:false,hitAt:-10,muzzle:null,reacted:false,gait:0,
        maneuver:'',startAt:0,duration:0,direction:v(),leap:false,leapHeight:0,landAt:-10,
        nextMove:5.3+index*1.17,moveIndex:index,vx:0,vz:0,struckBy:null,armor:[],armorAttack:null,altitude:0,fallSpeed:0,
      });
    }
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
    const speed=vulcan?265:support?138:ace?149:friendly?225:94;
    rounds.push({object,friendly,damage,weapon,emitter,direction:direction.clone(),speed,age:0,
      lifetime:vulcan?.46:support?1.55:friendly?1.35:2.0});
    flash(source,vulcan||support?false:friendly,vulcan?.32:ace?1.5:support?.60:friendly?.78:.55);
  }

  function removeOpponent(e) {
    e.unit.group.visible=false;e.withdrawing=false;if(e.retreat)withdrawn++;else kills++;
    announce(e.name+(e.retreat?' 이탈':' 격파'),2);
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
      e.poise=0;e.staggerReady=time+(e.ace?1.35:.68);
      e.maneuver='stagger';e.startAt=time;e.duration=exposed||timed?.72:.39;
      e.warm=0;e.shotAt=Math.max(e.shotAt,time+.78);e.nextMove=Math.max(e.nextMove,time+1.25);
      if(e.duel)e.duel.opening(time,exposed?.70:1.15);
      if(e.ace && weapon==='saber')announce(timed?'완벽한 연계 · 자세 붕괴':'반격 성공 · 자세 붕괴',1.1);
    }
    if(weapon==='vulcan' && e.hp>0)flash(point,false,.35);
    else impact(point,weapon!=='support',e.hp===0&&!e.retreat);
    if(e.hp===0){
      e.chargeGlow.visible=false;if(locked===e){locked=null;lockScreen=null;}
      if(e.retreat){e.withdrawing=true;e.withdrawTime=time;announce(e.name+' 이탈 기동',1.15);}
      else removeOpponent(e);
    }
  }

  function hitPlayer(damage, point) {
    if (health === 0 || kills+withdrawn === wave.length) return;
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
    const target=aim(frame,true);
    const start=playerOrigin(frame,vulcan);
    if(vulcan)vulcanTime=time;else rifleTime=time;
    lastPlayerShot=time;
    toward.subVectors(target,start).normalize();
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
    bladeRay.set(a, toward.multiplyScalar(1/length));
    bladeRay.near=0; bladeRay.far=length+.02;
    rayHits.length=0;
    bladeRay.intersectObjects(e.armor,false,rayHits);
    for (const h of rayHits) {
      if (clearSight(wallOrigin,h.point,.55) && !obstructed(h.point.x,h.point.y,h.point.z)) return h.point;
    }
    return null;
  }

  function sweepSaber(frame) {
    const blade=frame.saber?.state;
    if (!blade?.striking || !blade.active) return;
    const {hilt,tip,previousHilt,previousTip,attackId}=blade;
    const travel=Math.max(hilt.distanceTo(previousHilt),tip.distanceTo(previousTip));
    const slices=Math.max(1,Math.min(40,Math.ceil(travel/.42)));
    for (const e of enemies) {
      if (e.hp<=0 || e.struckBy===attackId) continue;
      endpoint.copy(e.unit.group.position); endpoint.y+=e.height*.51;
      if (Math.min(hilt.distanceTo(endpoint),previousHilt.distanceTo(endpoint)) >
          hilt.distanceTo(tip)+travel+Math.max(13,e.height*.8)) continue;
      if (e.armorAttack!==attackId) {
        e.armorAttack=attackId;e.armor.length=0;
        e.unit.group.traverseVisible(node=>{
          if (!node.isMesh) return;
          for(let n=node;n&&n!==e.unit.group;n=n.parent) if(n.userData.combatFx) return;
          e.armor.push(node);
        });
      }
      e.unit.group.updateWorldMatrix(true,true);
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
      }
    }
  }

  function muzzlePosition(e) {
    const unit = e.unit;
    e.muzzle ||= unit.muzzle || unit.group.getObjectByName('Muzzle');
    if (e.muzzle) return e.muzzle.getWorldPosition(from);
    return from.set(-2.4, 9.2, 5).applyAxisAngle(unitY, unit.group.rotation.y).add(unit.group.position);
  }

  function freeRun(e, sx, sz, dx, dz, length, leapHeight) {
    const steps=Math.ceil(length/2);
    let travelled=0;
    for(let n=1;n<=steps;n++) {
      const t=n/steps, x=sx+dx*length*t, z=sz+dz*length*t;
      const altitude=leapHeight * 4*t*(1-t);
      if(obstructed(x,ground(x,z)+altitude+.1,z,e.hullRadius,e.height*.88)) break;
      let crowded=false;
      for(const ally of enemies) {
        if(ally===e || ally.hp<=0) continue;
        const p=ally.unit.group.position;
        if(Math.hypot(x-p.x,z-p.z)<e.hullRadius+ally.hullRadius+.8 && Math.abs(p.y-(ground(x,z)+altitude))<12) {crowded=true;break;}
      }
      if(crowded) break;
      travelled=length*t;
    }
    return travelled;
  }

  function prepareManeuver(e,nx,nz,range,playerY) {
    const p=e.unit.group.position;
    const side=(e.moveIndex%2 ? -1 : 1);
    e.moveIndex++;
    const leap=!['big-zam','grabro'].includes(e.kind) && (e.moveIndex%3===2 || playerY>p.y+16);
    const lateral=e.moveIndex%3===1 ? .9 : .68;
    const approach=range<33 ? -.73 : range>95 ? .95 : .20;
    const choices=[
      [-nz*side*lateral+nx*approach,nx*side*lateral+nz*approach],
      [nz*side*lateral+nx*approach,-nx*side*lateral+nz*approach],
      [nx*(range<50?-1:1),nz*(range<50?-1:1)],
    ];
    const length=leap?20:(e.commander?25:19);
    const leapHeight=leap?(e.commander?9.2:7):0;
    let best=0, chosenX=0,chosenZ=0;
    for(const [x,z] of choices) {
      const size=Math.hypot(x,z);
      if(size<.01)continue;
      const dx=x/size,dz=z/size;
      const room=freeRun(e,p.x,p.z,dx,dz,length,leapHeight);
      if(room>best) {best=room;chosenX=dx;chosenZ=dz;}
      if(room>=length-.05) break;
    }
    if(best<6) {e.nextMove=time+1.5;return;}
    e.direction.set(chosenX,0,chosenZ);
    e.maneuver='brace';e.startAt=time;e.duration=leap?.55:.44;
    e.leap=leap;e.leapHeight=leapHeight;e.runLength=best;
    e.warm=0;
  }

  function moveZaku(e,dt,frame,awake,range,dx,dz,special) {
    const unit=e.unit.group,p=unit.position, nx=dx/Math.max(range,1), nz=dz/Math.max(range,1);
    if(awake && !special && !e.maneuver && time>=e.nextMove && e.warm<=0 && range>5)
      prepareManeuver(e,nx,nz,range,frame.actor.position.y);
    let age=time-e.startAt, progress=clamp(age/(e.duration||1),0,1);
    if(e.maneuver && age>=e.duration) {
      if(e.maneuver==='brace' && awake){
        e.maneuver=e.leap?'hop':'dash';e.startAt=time;e.duration=e.leap?1.32:.74;
        age=0;progress=0;
      }else{
        if(e.maneuver==='hop') {e.landAt=time;e.altitude=0;e.fallSpeed=0;}
        e.maneuver='';e.nextMove=time+(e.commander?2.8:4.6)+(e.index%3)*.39;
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
      const strafeSign=(Math.floor(time/4.6)+e.index)%2 ? 1 : -1;
      const forward=range>89?3.7:range<32?-2.1:range>62?.65:0;
      const side=strafeSign*(e.sees ? (e.commander?2.5:1.5) : 2.3);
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
    p.y=ground(p.x,p.z)+e.altitude+hoverLift;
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

  function stepEnemy(e, dt, frame) {
    if (e.hp <= 0) return;
    const group=e.unit.group, p=group.position, player=frame.actor.position;
    const dx=player.x-p.x, dz=player.z-p.z, range=Math.hypot(dx,dz);
    const awake=health>0 && range<(e.ace?195:e.reacted?175:133);
    const special=e.duel?.advance(time,frame,e,awake,freeRun);
    const pose=moveZaku(e,dt,frame,awake,range,dx,dz,special);
    e.sightIn -= dt;
    if (e.sightIn <= 0) {
      e.sightIn=.23+e.index*.023;
      from.copy(p);from.y+=e.height*.54;endpoint.copy(player);endpoint.y+=frame.fighter?1:9;
      e.sees=awake && range<(e.ace?174:143) && clearSight(from,endpoint);
    }
    const canShoot=!special && awake && e.sees && !e.maneuver && Math.abs(pose.turn)<.35;
    if(!canShoot) {
      e.warm=0;
      e.shotAt=Math.max(e.shotAt,time+.56);
    }else if(!e.warm && time>=e.shotAt) e.warm=.84;
    e.unit.update(dt,pose);
    if(special){
      e.chargeGlow.visible=special.phase==='tell';
      if(e.chargeGlow.visible){
        e.chargeGlow.position.copy(muzzlePosition(e));
        e.chargeGlow.scale.setScalar(.4+(1-e.duel.remaining(time))*1.6);
      }
      if(special.fire){
        const source=muzzlePosition(e);
        toward.copy(special.aimPoint).sub(source).normalize();
        addRound(source,toward,false,19,'ace');e.firedAt=time;e.duel.markFired();
      }else if(special.slash){
        const socket=e.unit.meleeSocket||e.unit.group.getObjectByName('RHand');
        if(socket)socket.getWorldPosition(from);else from.copy(p).addScaledVector(unitY,e.height*.54);
        endpoint.copy(player);endpoint.y+=frame.fighter?1:9;
        const planar=Math.hypot(from.x-endpoint.x,from.z-endpoint.z);
        if(planar<(frame.fighter?4.4:6.4) && Math.abs(from.y-endpoint.y)<(frame.fighter?2.8:5.8) && clearSight(from,endpoint,.85)){
          hitPlayer(21,endpoint);e.duel.markFired();
        }
      }
      return;
    }
    e.chargeGlow.visible=e.warm>0;
    if(e.warm<=0) return;
    const source=muzzlePosition(e);
    e.warm-=dt;
    if(e.warm>0){
      e.chargeGlow.position.copy(source);
      e.chargeGlow.scale.setScalar(.26+.83*(1-e.warm/.84));
    }else{
      e.warm=0;e.chargeGlow.visible=false;
      endpoint.copy(player);endpoint.y+=frame.fighter?1:9;
      const spread=e.commander?1.2:2.8;
      endpoint.x+=Math.sin(time*1.8+e.index)*spread;
      endpoint.z+=Math.cos(time*1.1+e.index)*spread;
      toward.copy(endpoint).sub(source).normalize();
      addRound(source,toward,false,e.commander?11:7);e.firedAt=time;
      e.shotAt=time+(e.commander?2.25:3.15)+(e.index%3)*.43;
    }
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
      sweepSaber(frame);
    } else {
      for(const e of enemies) e.chargeGlow.visible=false;
    }
    stepRounds(dt,frame);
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
    const targetState=locked?.duel?.cue||'';
    return {
      mission:encounterName,neutralized:kills+withdrawn,withdrawn,targetAce:!!locked?.ace,targetState,
      cue:threat ? threat.name+' · '+threat.duel.cue : '',cueKind:threat?.duel.cueKind||'',
      cueWindow:threat?threat.duel.remaining(time):0,vulcanPulse:Math.max(0,1-(time-vulcanTime)/.12),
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
      commander:e.commander,locked:e===locked}));
  }
  reset(initialEncounter);
  return {update,reset,setEncounter,setFriendlySurfaces,aim,playerFire,supportFire,getHud,getBlips};
}
