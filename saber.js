// One of the two beam sabers in the original backpack mesh is detachable.
// The other remains part of the armor. Both keep the original paint and UVs.
const gripInHand = [.2312, -.6165, .9120];
const rackPoint = [-2.04, 16.56, -1.386];
const rackAxis = [-.274, .962, 0];
const emitterHeight = 1.42;
const bladeLength = 10.2;
const times = [0,.26,.43,.66,.89,1.05,1.26,1.44,1.72,1.92,2.16,2.45,2.76,3.02];
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
const smooth = t => t*t*(3-2*t);
function interval(t,a,b) { return clamp((t-a)/(b-a),0,1); }

// This range is the pair of Saber handles, pCylinder27 in Davix's source mesh.
// Selecting by the side as well preserves the left-hand handle in the backpack.
function releaseRackGeometry(THREE, armor, rackQ) {
  const source=armor.geometry, index=source.index.array, p=source.getAttribute('position');
  const body=[], handle=[], remap=new Map(), vertices=[];
  for (let n=0;n<index.length;n+=3) {
    const i=index[n];
    if (i>=8036 && i<8806 && p.getX(i)<0) {
      for (let j=n;j<n+3;j++) {
        const old=index[j];
        if (!remap.has(old)) {remap.set(old,vertices.length);vertices.push(old);}
        handle.push(remap.get(old));
      }
    } else body.push(i,index[n+1],index[n+2]);
  }
  if (!handle.length) throw new Error('RX-78 right backpack hilt mesh is missing');
  const retained=new THREE.BufferGeometry();
  for (const [name,attr] of Object.entries(source.attributes)) retained.setAttribute(name,attr);
  retained.setIndex(body); retained.boundingBox=source.boundingBox; retained.boundingSphere=source.boundingSphere;
  armor.geometry=retained;
  const handPiece=new THREE.BufferGeometry(),center=new THREE.Vector3(...rackPoint);
  const inverse=rackQ.clone().invert(), v=new THREE.Vector3();
  for (const name of ['position','normal','uv','tangent']) {
    const attr=source.getAttribute(name); if (!attr) continue;
    const out=[];
    for (const i of vertices) {
      if (name==='uv') out.push(attr.getX(i),attr.getY(i));
      else {
        v.fromBufferAttribute(attr,i);
        if (name==='position') v.sub(center);
        v.applyQuaternion(inverse);out.push(v.x,v.y,v.z);
        if(name==='tangent')out.push(attr.getW(i));
      }
    }
    handPiece.setAttribute(name,new THREE.Float32BufferAttribute(out,attr.itemSize));
  }
  handPiece.setIndex(handle); handPiece.computeBoundingSphere();
  return handPiece;
}

function buildPlasma(THREE) {
  const root=new THREE.Group();
  // Rounded base, nearly parallel sides and a single pointed cap.
  const outline=[[0,0],[.11,.025],[.15,.18],[.147,.73],[.127,.91],[.085,.985],[0,1]];
  const profile=outline.map(([r,y])=>new THREE.Vector2(r,y*bladeLength));
  const shape=new THREE.LatheGeometry(profile,14);
  for (const [size,color,opacity] of [[2.85,0xff187d,.24],[1.65,0xff58a9,.67],[.77,0xffedf8,1]]) {
    const material=new THREE.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1,toneMapped:false});
    const layer=new THREE.Mesh(shape,material);layer.scale.set(size,1,size);
    layer.renderOrder=opacity===1?2:3;root.add(layer);
  }
  root.position.y=emitterHeight; root.visible=false;
  return root;
}

function createRibbon(THREE,actor) {
  const count=9, trail=new THREE.BufferGeometry();
  const coords=new Float32Array(count*2*3), alphas=new Float32Array(count*2), triangles=[];
  for(let n=0;n<count-1;n++) {const i=n*2;triangles.push(i,i+1,i+2,i+1,i+3,i+2);}
  trail.setAttribute('position',new THREE.BufferAttribute(coords,3).setUsage(THREE.DynamicDrawUsage));
  trail.setAttribute('alpha',new THREE.BufferAttribute(alphas,1).setUsage(THREE.DynamicDrawUsage));trail.setIndex(triangles);
  const mesh=new THREE.Mesh(trail,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:'attribute float alpha; varying float vAlpha;void main(){vAlpha=alpha;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying float vAlpha;void main(){gl_FragColor=vec4(1.,.17,.51,vAlpha);}'
  }));
  mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=2;actor.add(mesh);
  const samples=Array.from({length:count},()=>({a:new THREE.Vector3(),b:new THREE.Vector3(),time:-10}));
  const v=new THREE.Vector3(); let latest=-1;
  function clear(){latest=-1;mesh.visible=false;}
  function update(t,striking,from,to){
    if(striking) {
      latest=(latest+1)%count; const s=samples[latest];s.a.copy(from);s.b.copy(to);s.time=t;
    }
    if(latest<0 || t-samples[latest].time>.15){mesh.visible=false;return;}
    mesh.visible=true;
    for(let i=0;i<count;i++){
      const s=samples[(latest+count-i)%count],age=t-s.time;
      const valid=age>=0 && age<.15;
      const e=valid?s:samples[(latest+count-Math.max(0,i-1))%count];
      // Collapse an expired pair onto the prior pair instead of drawing to 0,0,0.
      if(!valid && i>0){coords.copyWithin(i*6,(i-1)*6,i*6);}
      else for(let k=0;k<2;k++){v.copy(k?e.b:e.a);actor.worldToLocal(v);v.toArray(coords,(i*2+k)*3);}
      alphas[i*2]=valid?.11*(1-age/.15):0;
      alphas[i*2+1]=valid?.35*(1-age/.15):0;
    }
    trail.attributes.position.needsUpdate=trail.attributes.alpha.needsUpdate=true;
  }
  return {clear,update};
}

// Analytic shoulder/elbow and hip/knee solver. The pole keeps each limb folding
// on the anatomical side of its shoulder or pelvis when reaching overhead.
function chainSolver(THREE,upper,lower,tip){
  const aDir=lower.position.clone().normalize(), bDir=tip.position.clone().normalize();
  const lenA=lower.position.length(), lenB=tip.position.length();
  const a=new THREE.Vector3(),b=new THREE.Vector3(),axis=new THREE.Vector3(),bend=new THREE.Vector3(),v=new THREE.Vector3();
  const q=new THREE.Quaternion();
  function aim(node,localDir,direction){
    node.parent.getWorldQuaternion(q).invert();
    node.quaternion.setFromUnitVectors(localDir,v.copy(direction).normalize().applyQuaternion(q));
    node.updateWorldMatrix(false,true);
  }
  return (goal,pole)=>{
    upper.getWorldPosition(a);
    axis.subVectors(goal,a);const d=clamp(axis.length(),Math.abs(lenA-lenB)+.001,lenA+lenB-.001);axis.normalize();
    bend.copy(pole).addScaledVector(axis,-pole.dot(axis)).normalize();
    const along=(lenA*lenA-lenB*lenB+d*d)/(2*d);
    b.copy(a).addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,lenA*lenA-along*along)));
    aim(upper,aDir,b.sub(a));
    lower.getWorldPosition(b);aim(lower,bDir,b.subVectors(goal,b));
  };
}

export function createSaber(THREE,actor,suit){
  const joint=name=>suit.getObjectByName(name);
  const hip=joint('Hip'),chest=joint('Chest'),head=joint('Head'),hand=joint('RightHand'),rifle=joint('BeamRifle');
  let armor; suit.traverse(o=>{if(o.isSkinnedMesh && !armor)armor=o;});
  const up=new THREE.Vector3(0,1,0);
  const qRack=new THREE.Quaternion().setFromUnitVectors(up,new THREE.Vector3(...rackAxis).normalize());
  const rack=new THREE.Group();rack.name='RightSaberRack';
  const bind=armor.skeleton.boneInverses[armor.skeleton.bones.indexOf(chest)].clone().invert();
  rack.position.set(...rackPoint).sub(new THREE.Vector3().setFromMatrixPosition(bind));
  rack.quaternion.copy(qRack);chest.add(rack);
  const hilt=new THREE.Mesh(releaseRackGeometry(THREE,armor,qRack),armor.material);
  hilt.name='DetachableBeamSaber';hilt.castShadow=hilt.receiveShadow=true;rack.add(hilt);
  const plasma=buildPlasma(THREE);hilt.add(plasma);
  const ribbon=createRibbon(THREE,actor);
  const originalRiflePos=rifle.position.clone(),originalRifleRot=rifle.quaternion.clone();
  const gripOffset=new THREE.Vector3(...gripInHand);
  const armJoints=[joint('RightUpperArm'),joint('RightLowerArm'),hand];
  const restArm=armJoints.map(()=>new THREE.Quaternion());
  const arm=chainSolver(THREE,...armJoints);
  const legs=['Right','Left'].map((s,i)=>{
    const foot=joint(s+'Foot');
    return {solve:chainSolver(THREE,joint(s+'UpperLeg'),joint(s+'LowerLeg'),foot),
      foot,at:new THREE.Vector3(),rot:new THREE.Quaternion(),sign:i?-1:1};
  });
  const state={active:false,stage:'idle',striking:false,attackId:0,
    hilt:new THREE.Vector3(),tip:new THREE.Vector3(),previousHilt:new THREE.Vector3(),previousTip:new THREE.Vector3()};
  const point=new THREE.Vector3(),p0=new THREE.Vector3(),p1=new THREE.Vector3(),dir=new THREE.Vector3();
  const rackAt=new THREE.Vector3(),axis=new THREE.Vector3(),naturalGrip=new THREE.Vector3();
  const actorQ=new THREE.Quaternion(),rackWorld=new THREE.Quaternion(),handQ=new THREE.Quaternion(),naturalQ=new THREE.Quaternion();
  const helperQ=new THREE.Quaternion(),wrist=new THREE.Vector3(),pole=new THREE.Vector3();
  const leftArm=joint('LeftUpperArm'),leftElbow=joint('LeftLowerArm');
  const holsterPosition=new THREE.Vector3(-2.78,-.26,-1.57),holsterQ=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),1.15);
  // Grip positions in body space. The right hand passes around the V-fin, then
  // cuts from above the outside shoulder through centerline toward the left hip.
  const path={
    around:[-4.85,15.05,-.32],
    chamber:[-4.8,15.85,2.1], mid:[-3.0,13.64,4.8],
    end:[-.86,11.64,3.50], follow:[-.61,11.15,2.78],
    guard:[-2.52,13.6,3.64]
  };
  const direction={
    around:[-.38,.91,.1],chamber:[-.91,.4,-.10],
    mid:[-.02,.11,1],end:[.87,-.32,.37],follow:[.69,-.64,.34],
    guard:[.36,.83,.43]
  };
  let elapsed=0, held=false, stowed=false;
  const sampleBody=(values,i,u)=>values[i]+(values[i+1]-values[i])*u;
  const turn=[0,-.10,-.16,-.21,-.33,-.45,.06,.46,.53,.22,-.12,-.15,-.05,0];
  const tilt=[0,-.04,.0,.03,-.09,-.11,.04,.19,.20,.06,0,.03,-.02,0];
  const shift=[0,.06,.14,.18,.30,.40,-.16,-.53,-.56,-.28,.06,.13,.06,0];

  function start(){
    if(state.active)return false;
    elapsed=0;state.active=true;state.striking=false;state.stage='stow';state.attackId++;
    ribbon.clear();return true;
  }
  function reset(){
    if(held){rack.add(hilt);hilt.position.set(0,0,0);hilt.quaternion.identity();held=false;}
    if(stowed){hand.add(rifle);rifle.position.copy(originalRiflePos);rifle.quaternion.copy(originalRifleRot);stowed=false;}
    plasma.visible=false;state.active=false;state.striking=false;state.stage='idle';elapsed=0;ribbon.clear();
  }

  // Resolve each end of the grip curve in world space, including moving rack,
  // waist and wrist sockets, so a running or airborne draw remains attached.
  function poseAt(key,out,q){
    if(key==='natural'){out.copy(naturalGrip);q.copy(naturalQ);return;}
    if(key==='holster'){
      if(stowed){rifle.getWorldPosition(out);rifle.getWorldQuaternion(q);}
      else {out.copy(holsterPosition);hip.localToWorld(out);hip.getWorldQuaternion(q).multiply(holsterQ);}
      return;
    }
    if(key==='rack'||key==='pull'){
      out.copy(rackAt);q.copy(rackWorld);
      if(key==='pull')out.addScaledVector(axis,.96);
      return;
    }
    out.set(...path[key]);actor.localToWorld(out);
    q.setFromUnitVectors(up,dir.set(...direction[key]).normalize()).premultiply(actorQ);
  }
  const targets=['natural','holster','around','rack','pull','chamber','mid','end','follow','guard','pull','rack','holster','natural'];
  const labels=['stow','reach','reach','draw','windup','strike','strike','follow','extinguish','sheath','sheath','recover','recover'];
  const q0=new THREE.Quaternion(),q1=new THREE.Quaternion();
  function update(dt){
    if(!state.active)return state;
    elapsed=Math.min(times.at(-1),elapsed+clamp(dt,0,.1));
    const t=elapsed;
    let i=0;while(i<times.length-2 && t>=times[i+1])i++;
    const progress=interval(t,times[i],times[i+1]);
    // Maintain angular momentum through the center of a single continuous cut.
    const u=i===5 ? progress*progress*(2-progress)
      : i===6 ? progress+progress*progress*(1-progress) : smooth(progress);
    state.stage=labels[i];state.striking=t>=1.05 && t<=1.44;
    actor.getWorldQuaternion(actorQ);
    hand.getWorldQuaternion(naturalQ);naturalGrip.copy(gripOffset);hand.localToWorld(naturalGrip);
    legs.forEach(l=>{l.foot.getWorldPosition(l.at);l.foot.getWorldQuaternion(l.rot);});
    // Counter-rotate the chest and pelvis and plant the lead boot through impact.
    const lead=Math.sin(Math.PI*interval(t,.91,1.90));
    hip.position.x+=sampleBody(shift,i,u);
    hip.position.z+=.42*lead;
    hip.position.y-=.27*lead;
    chest.rotation.y+=sampleBody(turn,i,u);chest.rotation.x+=sampleBody(tilt,i,u);
    chest.rotation.z+=.058*lead;
    head.rotation.y-=sampleBody(turn,i,u)*.51;
    leftArm.rotation.x-=.12*lead;leftElbow.rotation.x-=.20*lead;
    actor.updateWorldMatrix(true,true);
    for(const l of legs){
      const leadStep=l.sign===1 ? lead : 0;
      l.at.add(pole.set(0,.18*Math.sin(leadStep*Math.PI),.61*leadStep).applyQuaternion(actorQ));
      l.solve(l.at,pole.set(-l.sign*.16,-.02,1).applyQuaternion(actorQ));
      l.foot.parent.getWorldQuaternion(helperQ).invert();l.foot.quaternion.copy(helperQ.multiply(l.rot));
    }
    rack.getWorldPosition(rackAt);rack.getWorldQuaternion(rackWorld);axis.copy(up).applyQuaternion(rackWorld);
    poseAt(targets[i],p0,q0);poseAt(targets[i+1],p1,q1);
    point.lerpVectors(p0,p1,u);handQ.copy(q0).slerp(q1,u);
    wrist.copy(gripOffset).applyQuaternion(handQ).negate().add(point);
    armJoints.forEach((bone,j)=>restArm[j].copy(bone.quaternion));
    arm(wrist,pole.set(-1,.02, t<.9?-.09:.24).applyQuaternion(actorQ));
    hand.parent.getWorldQuaternion(helperQ).invert();hand.quaternion.copy(helperQ.multiply(handQ));
    const armWeight=smooth(interval(t,0,.14))*(1-smooth(interval(t,2.84,3.02)));
    if(armWeight<1) armJoints.forEach((bone,j)=>bone.quaternion.slerp(restArm[j],1-armWeight));
    hand.updateWorldMatrix(true,true);

    if(!stowed && t>=.26 && t<2.76){hip.attach(rifle);stowed=true;}
    if(!held && t>=.66 && t<2.45){hand.add(hilt);hilt.position.copy(gripOffset);hilt.quaternion.identity();held=true;}
    if(held && t>=2.45){rack.add(hilt);hilt.position.set(0,0,0);hilt.quaternion.identity();held=false;}
    if(stowed && t>=2.76){hand.add(rifle);rifle.position.copy(originalRiflePos);rifle.quaternion.copy(originalRifleRot);stowed=false;}
    const extension=smooth(interval(t,.84,1.01))*(1-smooth(interval(t,1.72,1.92)));
    plasma.visible=extension>.001;
    plasma.scale.y=Math.max(.001,extension);
    state.previousHilt.copy(state.hilt);state.previousTip.copy(state.tip);
    state.hilt.set(0,emitterHeight,0);hilt.localToWorld(state.hilt);
    state.tip.set(0,emitterHeight+extension*bladeLength,0);hilt.localToWorld(state.tip);
    ribbon.update(t,state.striking,state.hilt,state.tip);
    if(t>=times.at(-1))reset();
    return state;
  }
  return {start,update,reset,state};
}
