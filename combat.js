// Arcade encounter for the RX-78-2 simulator. World distances are in metres.
export function createCombat(THREE, scene, world, units) {
  const clamp = THREE.MathUtils.clamp;
  const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const layer = new THREE.Group();
  layer.name = 'Sector patrol and beam effects';
  scene.add(layer);

  const wave = [
    {x: 2, z: 84}, {x: -111, z: 0}, {x: 7, z: -172},
    {x: 237, z: -108}, {x: -210, z: 244}, {x: 248, z: 216, commander: true},
  ];
  const enemies = [];
  const rounds = [];
  const effects = [];
  const unitY = v(0, 1, 0);
  const cameraRay = v(), endpoint = v(), from = v(), toward = v(), scratch = v();
  const startOfRound = v(), next = v();
  const barrelTip = v(.023, -5.41, 5.265);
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
    hot: additive(0xffedbc),
  };

  let time = 0, health = 100, kills = 0, locked = null, lastPlayerShot = -9;
  let rifleTime = -9, hitTime = -9, damageTime = -9;
  let message = '', messageUntil = 0, lockScreen = null, lastFrame = null;
  let rifleJoint, jointOwner;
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

  function reset() {
    clearTransient();
    // A new sortie keeps the detailed models and GPU resources already loaded for this squad.
    const previous = enemies.splice(0);
    time = 0; kills = 0; health = 100; locked = null; lockScreen = null;
    lastPlayerShot = rifleTime = hitTime = damageTime = -9;
    lastFrame = null;
    message = ''; messageUntil = 0;
    for (const [index, spawn] of wave.entries()) {
      const unit = previous[index]?.unit || units.createZaku(spawn.commander ? 'commander' : 'green');
      unit.group.visible = true;
      const p = unit.group.position;
      p.set(spawn.x, ground(spawn.x, spawn.z), spawn.z);
      unit.group.rotation.y = Math.atan2(-p.x, -p.z);
      if (!unit.group.parent) layer.add(unit.group);
      const chargeGlow = previous[index]?.chargeGlow || new THREE.Mesh(sphere, glow.ember);
      chargeGlow.visible = false;
      if (!chargeGlow.parent) layer.add(chargeGlow);
      const maxHp = spawn.commander ? 130 : 76;
      enemies.push({
        unit, chargeGlow, index, home: p.clone(), hp: maxHp, maxHp, commander: !!spawn.commander,
        name: spawn.commander ? 'MS-06S 지휘관형' : 'MS-06F 자쿠 II',
        shotAt: 4.3 + index * .85, warm: 0, sightIn: 0, sees: false,
        hitAt: -10, muzzle: null, reacted: false, gait: 0,
        maneuver: '', startAt: 0, duration: 0, direction: v(), leap: false, leapHeight: 0, landAt: -10,
        nextMove: 5.3 + index * 1.17, moveIndex: index, vx: 0, vz: 0,
        struckBy: null, armor: [], armorAttack: null, altitude: 0, fallSpeed: 0,
      });
    }
  }

  function clearSight(a, b, spacing = 5.5) {
    const length = a.distanceTo(b);
    const count = Math.ceil(length / spacing);
    for (let step = 1; step < count; step++) {
      const f = step / count;
      if (obstructed(a.x + (b.x-a.x)*f, a.y + (b.y-a.y)*f, a.z + (b.z-a.z)*f)) return false;
    }
    return true;
  }

  function selectTarget(frame) {
    locked = null;
    lockScreen = null;
    const camera = frame.camera;
    if (!camera) return;
    camera.updateMatrixWorld();
    let best = Infinity;
    for (const e of enemies) {
      if (e.hp <= 0) continue;
      const p = e.unit.group.position;
      const distance = p.distanceTo(frame.actor.position);
      if (distance > 255) continue;
      endpoint.set(p.x, p.y + 9.5, p.z);
      const projected = scratch.copy(endpoint).project(camera);
      if (projected.z < -1 || projected.z > 1) continue;
      const error = Math.hypot(projected.x * camera.aspect, projected.y);
      if (error > .69 || Math.abs(projected.x) > .95 || Math.abs(projected.y) > .92) continue;
      const score = error + distance / 1400;
      if (score >= best) continue;
      from.copy(frame.actor.position); from.y += 10;
      if (!clearSight(from, endpoint)) continue;
      best = score; locked = e; lockScreen = {x: projected.x * .5 + .5, y: .5 - projected.y * .5};
    }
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

  function addRound(source, direction, friendly, damage) {
    const object = new THREE.Group();
    object.position.copy(source);
    const length = friendly ? 7.3 : 4.5;
    const halo = new THREE.Mesh(cylinder, friendly ? glow.friendly : glow.enemy);
    halo.scale.set(friendly ? .31 : .33, length, friendly ? .31 : .33);
    const core = new THREE.Mesh(cylinder, friendly ? glow.bright : glow.hot);
    core.scale.set(.105, length, .105);
    halo.position.y = core.position.y = -length / 2;
    object.add(halo, core);
    object.quaternion.setFromUnitVectors(unitY, direction);
    layer.add(object);
    rounds.push({object, friendly, damage, direction: direction.clone(), speed: friendly ? 225 : 94, age: 0});
    flash(source, friendly, friendly ? .78 : .55);
  }

  function hitEnemy(e, damage, point) {
    if (e.hp <= 0) return;
    e.hp = Math.max(0, e.hp - damage);
    hitTime = time;
    e.hitAt = time;
    e.reacted = true;
    // Let the first impact break a charge or dash, then let the opponent finish its recovery.
    if (e.maneuver !== 'stagger') {
      e.maneuver = 'stagger'; e.startAt = time; e.duration = .43;
      e.warm = 0; e.shotAt = Math.max(e.shotAt,time+.85);
      e.nextMove = Math.max(e.nextMove,time+1.25);
    }
    impact(point, true, e.hp === 0);
    if (e.hp === 0) {
      kills++;
      e.unit.group.visible = false;
      e.chargeGlow.visible = false;
      if (locked === e) { locked = null; lockScreen = null; }
      announce(kills === wave.length ? '작전 구역 확보' : e.name + ' 격파', 2);
      if (kills === wave.length) {
        for (let i = rounds.length-1; i >= 0; i--) {
          if (!rounds[i].friendly) {detach(rounds[i].object); rounds.splice(i, 1);}
        }
      }
    }
  }

  function hitPlayer(damage, point) {
    if (health === 0 || kills === wave.length) return;
    health = Math.max(0, health - damage);
    damageTime = time;
    impact(point, false, health === 0);
    if (health === 0) { locked = null; lockScreen = null; announce('기체 가동 정지', 30); }
  }

  // The gun's authored grip lives at BeamRifle; the offset is the centre of its barrel tip.
  function playerOrigin(frame) {
    if (jointOwner !== frame.actor) {
      jointOwner = frame.actor;
      rifleJoint = frame.actor.getObjectByName('BeamRifle');
    }
    if (rifleJoint) return rifleJoint.localToWorld(from.copy(barrelTip));
    from.set(-2.3, 9.5, 2.8).applyAxisAngle(unitY, frame.yaw || 0).add(frame.actor.position);
    return from;
  }

  function cameraTarget(frame, start) {
    if (locked && locked.hp > 0) {
      endpoint.copy(locked.unit.group.position); endpoint.y += 9.5;
    } else if (frame.camera) {
      // Unproject viewport centre to respect asymmetric projection / shoulder view.
      frame.camera.getWorldPosition(scratch);
      cameraRay.set(0, 0, .5).unproject(frame.camera).sub(scratch).normalize();
      endpoint.copy(scratch).addScaledVector(cameraRay, 290);
    } else {
      endpoint.set(Math.sin(frame.yaw || 0), .01, Math.cos(frame.yaw || 0)).multiplyScalar(275).add(start);
    }
    return endpoint;
  }

  function playerFire(mode, supplied) {
    const frame = supplied || lastFrame;
    if (!frame?.actor || frame.active === false || health === 0 || kills === wave.length) return false;
    if (frame.saber?.state.active) return false;
    if (mode === 'saber' || mode === 'melee') {
      if (time-lastPlayerShot<.23 || !frame.saber?.start()) return false;
      lastPlayerShot = time;
      return true;
    }
    if (time-lastPlayerShot<.29) return false;
    if (frame.camera) selectTarget(frame);
    const start = playerOrigin(frame);
    rifleTime = lastPlayerShot = time;
    toward.copy(cameraTarget(frame, start)).sub(start).normalize();
    addRound(start, toward, true, 29);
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
      endpoint.copy(e.unit.group.position); endpoint.y+=9;
      if (Math.min(hilt.distanceTo(endpoint),previousHilt.distanceTo(endpoint)) >
          hilt.distanceTo(tip)+travel+13) continue;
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
        hitEnemy(e,66,contact);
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
      if(obstructed(x,ground(x,z)+altitude+.1,z,2.5,15.5)) break;
      let crowded=false;
      for(const ally of enemies) {
        if(ally===e || ally.hp<=0) continue;
        const p=ally.unit.group.position;
        if(Math.hypot(x-p.x,z-p.z)<6 && Math.abs(p.y-(ground(x,z)+altitude))<12) {crowded=true;break;}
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
    const leap=e.moveIndex%3===2 || playerY>p.y+16;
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

  function moveZaku(e,dt,frame,awake,range,dx,dz) {
    const unit=e.unit.group,p=unit.position, nx=dx/Math.max(range,1), nz=dz/Math.max(range,1);
    if(awake && !e.maneuver && time>=e.nextMove && e.warm<=0 && range>5)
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
    if(e.maneuver==='hop'||e.maneuver==='dash') {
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
    const rate=e.maneuver==='dash'||e.maneuver==='hop'?24:8.5;
    e.vx+=(vx-e.vx)*(1-Math.exp(-rate*dt));e.vz+=(vz-e.vz)*(1-Math.exp(-rate*dt));
    const x=p.x+e.vx*dt,z=p.z+e.vz*dt;
    const feet=Math.max(p.y,ground(x,z)+e.altitude)+.1;
    if(!obstructed(x,feet,p.z,2.4,15.5))p.x=x;else e.vx=0;
    if(!obstructed(p.x,feet,z,2.4,15.5))p.z=z;else e.vz=0;
    p.y=ground(p.x,p.z)+e.altitude;
    const speed=Math.hypot(e.vx,e.vz);
    e.gait+=(speed-e.gait)*(1-Math.exp(-dt*7));
    const heading=awake?Math.atan2(dx,dz):speed>.1?Math.atan2(e.vx,e.vz):unit.rotation.y;
    const turn=Math.atan2(Math.sin(heading-unit.rotation.y),Math.cos(heading-unit.rotation.y));
    unit.rotation.y+=turn*(1-Math.exp(-dt*(awake?3.5:1.6)));
    const recovering=e.maneuver==='stagger' || e.maneuver==='brace';
    const landing=Math.max(0,1-(time-e.landAt)/.36);
    const bank=(e.vx*Math.cos(unit.rotation.y)-e.vz*Math.sin(unit.rotation.y))/Math.max(4,speed);
    return {
      speed:e.gait, boost, airborne:clamp(e.altitude/1.3,0,1),
      vertical:clamp(e.fallSpeed/19,-1,1),strafe:clamp(bank,-1,1),turn:clamp(turn,-1,1),
      land:Math.max(landing,e.maneuver==='brace'?.74*Math.sin(Math.PI*progress):0),
      status:e.maneuver||(!awake?'patrol':'track'),hit:Math.max(0,1-(time-e.hitAt)/.43),
      aim:awake&&!recovering ? {yaw:turn,pitch:Math.atan2(frame.actor.position.y-p.y,Math.max(1,range))} : 0,
    };
  }

  function stepEnemy(e, dt, frame) {
    if (e.hp <= 0) return;
    const group=e.unit.group, p=group.position, player=frame.actor.position;
    const dx=player.x-p.x, dz=player.z-p.z, range=Math.hypot(dx,dz);
    const awake=health>0 && range<(e.reacted?175:133);
    const pose=moveZaku(e,dt,frame,awake,range,dx,dz);
    e.sightIn -= dt;
    if (e.sightIn <= 0) {
      e.sightIn=.23+e.index*.023;
      from.copy(p);from.y+=9.5;endpoint.copy(player);endpoint.y+=9;
      e.sees=awake && range<143 && clearSight(from,endpoint);
    }
    const canShoot=awake && e.sees && !e.maneuver && Math.abs(pose.turn)<.35;
    if(!canShoot) {
      e.warm=0;
      e.shotAt=Math.max(e.shotAt,time+.56);
    }else if(!e.warm && time>=e.shotAt) e.warm=.84;
    e.unit.update(dt,pose);
    e.chargeGlow.visible=e.warm>0;
    if(e.warm<=0) return;
    const source=muzzlePosition(e);
    e.warm-=dt;
    if(e.warm>0){
      e.chargeGlow.position.copy(source);
      e.chargeGlow.scale.setScalar(.26+.83*(1-e.warm/.84));
    }else{
      e.warm=0;e.chargeGlow.visible=false;
      endpoint.copy(player);endpoint.y+=9;
      const spread=e.commander?1.2:2.8;
      endpoint.x+=Math.sin(time*1.8+e.index)*spread;
      endpoint.z+=Math.cos(time*1.1+e.index)*spread;
      toward.copy(endpoint).sub(source).normalize();
      addRound(source,toward,false,e.commander?11:7);
      e.shotAt=time+(e.commander?2.25:3.15)+(e.index%3)*.43;
    }
  }

  function hitAt(a,b,pos,rad) {
    const dx=b.x-a.x, dz=b.z-a.z, h=dx*dx+dz*dz;
    const t=h>1e-8 ? clamp(((pos.x-a.x)*dx+(pos.z-a.z)*dz)/h,0,1) : .5;
    const x=a.x+dx*t-pos.x, z=a.z+dz*t-pos.z, y=a.y+(b.y-a.y)*t-pos.y;
    return x*x+z*z <= rad*rad && y>.7 && y<17.0 ? t : Infinity;
  }

  function stepRounds(dt,frame) {
    for (let i=rounds.length-1;i>=0;i--) {
      const r=rounds[i];
      if (!r) continue;
      const p=r.object.position;
      startOfRound.copy(p);
      next.copy(p).addScaledVector(r.direction, r.speed*dt);
      // Sweep between frames so beams cannot tunnel through a wall during a slow frame.
      const samples = Math.ceil(r.speed*dt/1.5);
      let wallT = Infinity, enemy = null, hitT = Infinity;
      for (let s=1; s<=samples; s++) {
        const t=s/samples;
        scratch.lerpVectors(startOfRound,next,t);
        if (obstructed(scratch.x,scratch.y,scratch.z) || scratch.y < ground(scratch.x,scratch.z)+.08) {
          wallT=t;
          break;
        }
      }
      if (r.friendly) {
        for (const e of enemies) {
          if (e.hp<=0) continue;
          const t=hitAt(startOfRound,next,e.unit.group.position,4.2);
          if (t<hitT) { hitT=t; enemy=e; }
        }
      } else if (health > 0) {
        hitT=hitAt(startOfRound,next,frame.actor.position,3.7);
      }
      if (hitT < wallT) {
        p.lerpVectors(startOfRound,next,hitT);
        // Remove this projectile first, since the final kill may clear enemy rounds.
        detach(r.object); rounds.splice(i,1);
        if (enemy) hitEnemy(enemy,r.damage,p); else hitPlayer(r.damage,p);
        continue;
      }
      if (Number.isFinite(wallT)) p.lerpVectors(startOfRound,next,wallT);
      else p.copy(next);
      r.age += dt;
      if (Number.isFinite(wallT) || r.age > (r.friendly ? 1.35 : 2.0)) {
        if (Number.isFinite(wallT)) flash(p,r.friendly,.65);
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
    time+=dt;
    if (health > 0 && kills<wave.length) {
      for(const e of enemies) stepEnemy(e,dt,frame);
      sweepSaber(frame);
      selectTarget(frame);
    } else {
      for(const e of enemies) e.chargeGlow.visible=false;
    }
    stepRounds(dt,frame);
    stepEffects(dt);
  }

  function getHud() {
    return {
      hp:health, maxHp:100, kills, enemies:wave.length, wave:1, defeated:health===0,
      cleared:kills===wave.length, targetName:locked?.name || '', targetHp:locked?.hp || 0,
      targetMaxHp:locked?.maxHp || 0, targetScreen:lockScreen,
      message:time<messageUntil ? message : '',
      hitPulse:Math.max(0,1-(time-hitTime)/.22), damagePulse:Math.max(0,1-(time-damageTime)/.55),
      aimPulse:Math.max(0,1-(time-rifleTime)/.65), saberPulse:lastFrame?.saber?.state.striking ? 1 : 0,
    };
  }
  function getBlips() {
    return enemies.filter(e=>e.hp>0).map(e=>({x:e.unit.group.position.x,z:e.unit.group.position.z,
      commander:e.commander,locked:e===locked}));
  }
  reset();
  return {update, reset, playerFire, getHud, getBlips};
}
