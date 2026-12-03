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
  const arc = new THREE.RingGeometry(7.6, 9.2, 36, 1, -.08, 2.25);
  const additive = (color, opacity = 1) => new THREE.MeshBasicMaterial({
    color, transparent: true, opacity, blending: THREE.AdditiveBlending,
    depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
  });
  const glow = {
    friendly: additive(0xff3eac, .48), enemy: additive(0xff7123, .65),
    bright: additive(0xffe8f8), ember: additive(0xffaa3b), pink: additive(0xff69bd),
    hot: additive(0xffedbc), blade: additive(0xff5dd1, .8), trail: additive(0xff71df, .36),
  };

  let time = 0, health = 100, kills = 0, locked = null, lastPlayerShot = -9;
  let rifleTime = -9, saberTime = -9, hitTime = -9, damageTime = -9;
  let message = '', messageUntil = 0, lockScreen = null, lastFrame = null;
  let rifleJoint, handJoint, jointOwner;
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
    for (const enemy of enemies) {
      detach(enemy.unit.group);
      detach(enemy.chargeGlow);
    }
    enemies.length = 0;
    time = 0; kills = 0; health = 100; locked = null; lockScreen = null;
    lastPlayerShot = rifleTime = saberTime = hitTime = damageTime = -9;
    lastFrame = null;
    message = ''; messageUntil = 0;
    for (const [index, spawn] of wave.entries()) {
      const unit = units.createZaku(spawn.commander ? 'commander' : 'green');
      const p = unit.group.position;
      p.set(spawn.x, ground(spawn.x, spawn.z), spawn.z);
      unit.group.rotation.y = Math.atan2(-p.x, -p.z);
      layer.add(unit.group);
      const chargeGlow = new THREE.Mesh(sphere, glow.ember);
      chargeGlow.visible = false;
      layer.add(chargeGlow);
      const maxHp = spawn.commander ? 130 : 76;
      enemies.push({
        unit, chargeGlow, index, home: p.clone(), hp: maxHp, maxHp, commander: !!spawn.commander,
        name: spawn.commander ? 'MS-06S 지휘관형' : 'MS-06F 자쿠 II',
        shotAt: 4.3 + index * .85, warm: 0, sightIn: 0, sees: false,
        hitAt: -10, muzzle: null, reacted: false, gait: 0,
      });
    }
  }

  function clearSight(a, b) {
    const length = a.distanceTo(b);
    const count = Math.ceil(length / 5.5);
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
  function playerOrigin(frame, blade = false) {
    if (jointOwner !== frame.actor) {
      jointOwner = frame.actor;
      rifleJoint = frame.actor.getObjectByName('BeamRifle');
      handJoint = frame.actor.getObjectByName('RightHand');
    }
    const joint = blade ? handJoint : rifleJoint;
    if (joint) {
      if (blade) joint.getWorldPosition(from);
      else joint.localToWorld(from.copy(barrelTip));
      return from;
    }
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
    const blade = mode === 'saber' || mode === 'melee';
    if (time - lastPlayerShot < (blade ? .54 : .29)) return false;
    if ((blade && time - saberTime < .73) || (!blade && time - saberTime < .36)) return false;
    lastPlayerShot = time;
    if (frame.camera) selectTarget(frame);
    const start = playerOrigin(frame, blade);
    if (blade) {
      saberTime = time;
      const yaw = frame.yaw ?? frame.actor.rotation.y;
      const arcMesh = mesh(arc, glow.trail, frame.actor.position);
      arcMesh.position.y += 9.5;
      // Use the same left-to-right sweep for the blade ribbon and the hit sector.
      arcMesh.rotation.order = 'YXZ';
      arcMesh.rotation.set(-1.34, yaw, -.29, 'YXZ');
      fx('arc', arcMesh, .27, 1);
      const bladeMesh = mesh(cylinder, glow.blade, start);
      bladeMesh.scale.set(.28, 10, .28);
      effects.push({type:'blade', mesh:bladeMesh, age:0, duration:.29, owner:frame.actor, yaw});
      for (const e of enemies) {
        if (e.hp <= 0) continue;
        toward.copy(e.unit.group.position).sub(frame.actor.position);
        const dist = Math.hypot(toward.x, toward.z);
        const front = dist < 1 ? 1 : (toward.x * Math.sin(yaw) + toward.z * Math.cos(yaw)) / dist;
        const footY = e.unit.group.position.y;
        const withinBladeHeight = start.y + 2.5 >= footY + .75 && start.y - 1.5 <= footY + 17;
        if (dist < 15.5 && withinBladeHeight && (dist < 6 || front > -.08)) {
          endpoint.copy(e.unit.group.position); endpoint.y = clamp(start.y, footY + 1, footY + 16.5);
          if (clearSight(start, endpoint)) hitEnemy(e, 66, endpoint);
        }
      }
    } else {
      rifleTime = time;
      toward.copy(cameraTarget(frame, start)).sub(start).normalize();
      addRound(start, toward, true, 29);
    }
    return true;
  }

  function muzzlePosition(e) {
    const unit = e.unit;
    e.muzzle ||= unit.muzzle || unit.group.getObjectByName('Muzzle');
    if (e.muzzle) return e.muzzle.getWorldPosition(from);
    return from.set(-2.4, 9.2, 5).applyAxisAngle(unitY, unit.group.rotation.y).add(unit.group.position);
  }

  function stepEnemy(e, dt, frame) {
    if (e.hp <= 0) return;
    const group = e.unit.group, p = group.position, player = frame.actor.position;
    const dx = player.x - p.x, dz = player.z - p.z, range = Math.hypot(dx, dz);
    const awake = health > 0 && range < (e.reacted ? 175 : 133);
    let vx = 0, vz = 0;
    if (awake) {
      const inverse = 1 / Math.max(range, 1);
      const sign = Math.sin(time*.29 + e.index*1.8) > 0 ? 1 : -1;
      const approach = range > 88 ? 2.8 : range < 26 ? -1.1 : 0;
      vx = dx*inverse*approach - dz*inverse*sign*.85;
      vz = dz*inverse*approach + dx*inverse*sign*.85;
    } else {
      // Keep outlying patrols on the street on which they spawned.
      const northSouth = Math.abs(e.home.x)<14 || Math.abs(e.home.x-245)<15;
      const offset = 11*Math.sin(time*.1 + e.index*.8);
      vx = clamp((e.home.x + (northSouth ? 0 : offset) - p.x)*.6, -1.5, 1.5);
      vz = clamp((e.home.z + (northSouth ? offset : 0) - p.z)*.6, -1.5, 1.5);
    }
    const floor = ground(p.x, p.z);
    if (!obstructed(p.x+vx*dt, floor+.1, p.z, 2.4, 15.5)) p.x += vx*dt;
    else vx = 0;
    if (!obstructed(p.x, floor+.1, p.z+vz*dt, 2.4, 15.5)) p.z += vz*dt;
    else vz = 0;
    p.y = ground(p.x, p.z);
    const pace = Math.hypot(vx,vz);
    e.gait += (pace - e.gait) * (1 - Math.exp(-dt*7));
    const heading = awake ? Math.atan2(dx,dz) : pace>.1 ? Math.atan2(vx,vz) : group.rotation.y;
    const turn = Math.atan2(Math.sin(heading-group.rotation.y),Math.cos(heading-group.rotation.y));
    group.rotation.y += turn * (1-Math.exp(-dt*(awake?3:1.5)));
    e.sightIn -= dt;
    if (e.sightIn <= 0) {
      e.sightIn = .3 + e.index*.032;
      from.copy(p); from.y += 9.5; endpoint.copy(player); endpoint.y += 9;
      e.sees = awake && range < 137 && clearSight(from, endpoint);
    }
    if (!awake || !e.sees) {
      e.warm = 0;
      e.shotAt = Math.max(e.shotAt,time+1);
    } else if (!e.warm && time>=e.shotAt && Math.abs(turn)<.28) {
      e.warm = .88;
    }
    const charging = e.warm > 0;
    e.unit.update(dt, {speed:e.gait, aim:awake ? 1 : 0, hit:Math.max(0,1-(time-e.hitAt)/.24)});
    e.chargeGlow.visible = charging;
    if (!charging) return;
    const source = muzzlePosition(e);
    e.warm -= dt;
    if (e.warm > 0) {
      e.chargeGlow.position.copy(source);
      e.chargeGlow.scale.setScalar(.26 + .83 * (1-e.warm/.88));
    } else {
      e.warm = 0;
      e.chargeGlow.visible = false;
      endpoint.copy(player); endpoint.y += 9;
      // Enemy bolts travel visibly and miss if the player keeps moving.
      const spread = e.commander ? 1.2 : 2.8;
      endpoint.x += Math.sin(time*1.8 + e.index) * spread;
      endpoint.z += Math.cos(time*1.1 + e.index) * spread;
      toward.copy(endpoint).sub(source).normalize();
      addRound(source,toward,false,e.commander ? 11 : 7);
      e.shotAt = time + (e.commander ? 2.3 : 3.35) + (e.index%3)*.43;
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
      } else if (e.type==='blade') {
        const angle=e.yaw-1.36+2.75*p;
        toward.set(Math.sin(angle),.22-.37*p,Math.cos(angle)).normalize();
        if (handJoint) handJoint.getWorldPosition(e.mesh.position);
        else {e.mesh.position.copy(e.owner.position);e.mesh.position.y+=10;}
        e.mesh.position.addScaledVector(toward,4.7);
        e.mesh.quaternion.setFromUnitVectors(unitY,toward);
        e.mesh.scale.set(.24*Math.min(1,left*5),9.4,.24*Math.min(1,left*5));
      } else if (e.type==='arc') {
        e.mesh.scale.setScalar(.85+.15*Math.sin(Math.PI*p));
        e.mesh.visible=p<.81;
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
      aimPulse:Math.max(0,1-(time-rifleTime)/.65), saberPulse:Math.max(0,1-(time-saberTime)/.38),
    };
  }
  function getBlips() {
    return enemies.filter(e=>e.hp>0).map(e=>({x:e.unit.group.position.x,z:e.unit.group.position.z,
      commander:e.commander,locked:e===locked}));
  }
  reset();
  return {update, reset, playerFire, getHud, getBlips};
}
