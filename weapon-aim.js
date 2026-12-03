// Measured from the terminal ring of the authored RX-78 beam rifle and head guns.
export const RIFLE_MUZZLE=Object.freeze([-.0031,-5.489,5.14985]);
export const RIFLE_BORE=Object.freeze([0,-.8264,.5631]);
export const VULCAN_EYELET=Object.freeze({x:.51,y:.92,z:.588});

// The original model has flat end caps. An inner wall, dark recess and narrow
// chamfer retain the exterior profile and read as drilled bores in the close camera.
function boreMesh(T, openings, material){
  const positions=[],colors=[],tint=new T.Color();
  const v=new T.Vector3(),q=new T.Quaternion(),forward=new T.Vector3(0,0,1);
  function triangle(a,b,c,color){tint.setHex(color);for(const p of [a,b,c]){positions.push(...p);colors.push(tint.r,tint.g,tint.b);}}
  for(const {origin,axis,radius} of openings){
    q.setFromUnitVectors(forward,axis);
    const point=(scale,angle,depth)=>v.set(radius*scale*Math.cos(angle),radius*scale*Math.sin(angle),depth*radius).applyQuaternion(q).add(origin).toArray();
    const center=point(0,0,.018);
    for(let i=0;i<24;i++){
      const a=2*Math.PI*i/24,b=2*Math.PI*(i+1)/24;
      const rimA=point(1,a,.105),rimB=point(1,b,.105),lipA=point(.82,a,.18),lipB=point(.82,b,.18);
      const lowA=point(.69,a,.018),lowB=point(.69,b,.018);
      triangle(rimA,rimB,lipA,0x535a5d);triangle(lipA,rimB,lipB,0x535a5d);
      triangle(lipA,lipB,lowA,0x22282a);triangle(lowA,lipB,lowB,0x22282a);
      triangle(center,lowA,lowB,0x080b0d);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
  const mesh=new T.Mesh(g,material);mesh.name='Recessed bore';mesh.userData.combatFx=true;return mesh;
}

export function createWeaponAim(T,actor,suit){
  const bone=name=>suit.getObjectByName(name),chest=bone('Chest'),head=bone('Head');
  const upper=bone('RightUpperArm'),forearm=bone('RightLowerArm'),hand=bone('RightHand'),gun=bone('BeamRifle');
  const shieldUpper=bone('LeftUpperArm'),shieldElbow=bone('LeftLowerArm');
  const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const rigSpace=new T.Quaternion(),q=new T.Quaternion(),parentQ=new T.Quaternion(),desiredQ=new T.Quaternion();
  const desiredLocal=new T.Quaternion(),angles=new T.Euler(0,0,0,'YXZ');
  const muzzle=vec(...RIFLE_MUZZLE),bore=vec(...RIFLE_BORE).normalize(),headMuzzle=vec(0,VULCAN_EYELET.y,VULCAN_EYELET.z);
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.51,metalness:.42});
  const rifleBore=boreMesh(T,[{origin:muzzle,axis:bore,radius:.145}],material);
  const headBores=boreMesh(T,[-1,1].map(side=>({origin:vec(side*VULCAN_EYELET.x,VULCAN_EYELET.y,.568),axis:vec(0,0,1),radius:.050})),material);
  gun.add(rifleBore);head.add(headBores);
  let armor;suit.traverse(n=>{if(n.isSkinnedMesh&&!armor)armor=n;});
  const upperRest=forearm.position.clone().normalize(),lowerRest=hand.position.clone().normalize();
  const lenA=forearm.position.length(),lenB=hand.position.length(),bindPitch=-Math.atan2(-bore.y,bore.z);
  const handMuzzle=vec(),target=vec(),anchor=vec(),goal=vec(),wrist=vec(),pole=vec(),bend=vec(),axis=vec(),end=vec(),elbow=vec(),delta=vec();
  let yaw=0,pitch=0,weight=0,kick=0,cooldown=0,lastWeapon='';
  const clamp=T.MathUtils.clamp;
  function inSuit(node,out){return suit.worldToLocal(node.getWorldPosition(out));}
  function suitQuaternion(node,orientation,amount){
    node.parent.getWorldQuaternion(parentQ).invert();
    desiredLocal.copy(parentQ).multiply(rigSpace).multiply(orientation);
    node.quaternion.slerp(desiredLocal,amount);node.updateWorldMatrix(false,false);
  }
  function aimLink(node,rest,direction,amount){
    node.parent.getWorldQuaternion(parentQ).invert();
    delta.copy(direction).normalize().applyQuaternion(rigSpace).applyQuaternion(parentQ);
    q.setFromUnitVectors(rest,delta);node.quaternion.slerp(q,amount);node.updateWorldMatrix(false,false);
  }
  function rotateArm(wrist,pole,amount){
    inSuit(upper,anchor);axis.subVectors(wrist,anchor);
    const d=clamp(axis.length(),Math.abs(lenA-lenB)+.012,lenA+lenB-.018);axis.normalize();
    bend.copy(pole).addScaledVector(axis,-pole.dot(axis)).normalize();
    const along=(lenA*lenA-lenB*lenB+d*d)/(2*d);
    elbow.copy(anchor).addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,lenA*lenA-along*along)));
    aimLink(upper,upperRest,delta.subVectors(elbow,anchor),amount);
    inSuit(forearm,elbow);aimLink(forearm,lowerRest,delta.subVectors(wrist,elbow),amount);
  }
  // In the bore's coordinate system the target must have the same lateral and
  // vertical offsets as the aperture. Solve yaw and pitch from those two offsets
  // independently, including close targets where a long barrel matters most.
  function sightAt(part,origin,offset,bind,yawLimit,minPitch,maxPitch,amount){
    delta.subVectors(goal,origin);
    const horizontal=Math.hypot(delta.x,delta.z);
    desiredQ.setFromEuler(angles.set(bind,0,0,'YXZ'));end.copy(offset).applyQuaternion(desiredQ);
    const y=clamp(Math.atan2(delta.x,delta.z)-Math.asin(clamp(end.x/Math.max(.001,horizontal),-1,1)),-yawLimit,yawLimit);
    const z=delta.x*Math.sin(y)+delta.z*Math.cos(y),radius=Math.hypot(delta.y,z);
    const p=clamp(Math.atan2(delta.y,z)-Math.asin(clamp(end.y/Math.max(.001,radius),-1,1)),minPitch,maxPitch);
    desiredQ.setFromEuler(angles.set(-p+bind,y,0,'YXZ'));
    suitQuaternion(part,desiredQ,amount);
  }
  function update(dt,weapon,worldTarget,activeFiring=false,saberState){
    const exterior=actor.visible&&suit.visible&&(armor?.visible??true);
    headBores.visible=rifleBore.visible=exterior;
    if((weapon!=='rifle'&&weapon!=='vulcan')||!worldTarget||!Number.isFinite(worldTarget.x+worldTarget.y+worldTarget.z)||saberState?.active||!actor.visible||!suit.visible||gun.parent!==hand){weight=0;kick=0;cooldown=0;lastWeapon='';return;}
    dt=clamp(Number(dt)||0,0,.1);const rifle=weapon==='rifle';
    suit.getWorldQuaternion(rigSpace);target.copy(worldTarget);suit.worldToLocal(target);
    inSuit(rifle?upper:head,anchor);delta.subVectors(target,anchor);const distance=delta.length();if(distance<.1)return;
    const yawLimit=rifle?1.32:1.43, minPitch=rifle?-.94:-.63,maxPitch=rifle?1.08:.84;
    const targetYaw=clamp(Math.atan2(delta.x,delta.z),-yawLimit,yawLimit);
    const targetPitch=clamp(Math.atan2(delta.y,Math.hypot(delta.x,delta.z)),minPitch,maxPitch);
    const mix=1-Math.exp(-dt*17);
    if(lastWeapon!==weapon){if(!lastWeapon){yaw=targetYaw;pitch=targetPitch;}lastWeapon=weapon;cooldown=0;}
    yaw+=(targetYaw-yaw)*mix;pitch+=(targetPitch-pitch)*mix;weight+=(1-weight)*(1-Math.exp(-dt*12));
    cooldown=Math.max(0,cooldown-dt);kick*=Math.exp(-13*dt);
    if(activeFiring&&cooldown===0){kick=1;cooldown=rifle?.29:.068;}
    if(!activeFiring)cooldown=0;
    const cp=Math.cos(pitch);axis.set(Math.sin(yaw)*cp,Math.sin(pitch),Math.cos(yaw)*cp);
    goal.copy(anchor).addScaledVector(axis,Math.max(distance,rifle?6.5:1.6));
    chest.rotation.y+=yaw*(rifle?.32:.25)*weight;
    chest.rotation.x-=pitch*(rifle?.15:.09)*weight;chest.updateWorldMatrix(false,false);
    inSuit(head,anchor);
    // For the Vulcans the two physical tubes are parallel. Centre their pair on
    // the sight, preserving the alternating left/right muzzle parallax.
    sightAt(head,anchor,headMuzzle,0,1.45,-.65,.90,weight*(rifle?.86:1));
    if(!rifle)return;
    inSuit(upper,anchor);
    // Bend the elbow out and down. Stop the wrist short of the other shoulder so
    // the grip reaches across the chest without sweeping through its armor.
    wrist.copy(anchor).addScaledVector(axis,3.65-.22*kick);
    wrist.x=clamp(wrist.x-.12,-5.6,-.94);wrist.y-=1.29;wrist.z=Math.max(wrist.z,anchor.z+1.35);
    pole.set(-.80,-.89,-.37).normalize();rotateArm(wrist,pole,weight);
    handMuzzle.copy(muzzle).applyQuaternion(gun.quaternion).add(gun.position);
    inSuit(hand,anchor);sightAt(hand,anchor,handMuzzle,bindPitch,1.55,-1.13,1.23,weight);
    shieldUpper.rotation.x-=.12*weight;shieldElbow.rotation.x-=.13*weight;
  }
  return {update};
}
