import {createWeaponReserve} from './weapon-reserve.js';

// Both original backpack handles keep their authored geometry, paint and UVs.
const gripInHand = [.2312, -.6165, .9120];
const rackPoint = [-2.04, 16.56, -1.386];
const rackAxis = [-.274, .962, 0];
const emitterHeight = 1.42;
const bladeLength = 10.2;
// Measured vector from the original Mignolo (pinky) to Indice (index) cluster
// in the right-hand bind frame. The emitter exits on the thumb/index side.
const forwardGrip = [.099706, .302455, .947934];
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
const smooth = t => t*t*(3-2*t);
function interval(t,a,b) { return clamp((t-a)/(b-a),0,1); }

// This range is the pair of Saber handles, pCylinder27 in Davix's source mesh.
// Selecting one side at a time leaves the rest of the skinned armor intact.
function releaseRackGeometry(THREE, armor, rackQ, center, side) {
  const source=armor.geometry, index=source.index.array, p=source.getAttribute('position');
  const body=[], handle=[], remap=new Map(), vertices=[];
  for (let n=0;n<index.length;n+=3) {
    const i=index[n];
    if (i>=8036 && i<8806 && p.getX(i)*side>0) {
      for (let j=n;j<n+3;j++) {
        const old=index[j];
        if (!remap.has(old)) {remap.set(old,vertices.length);vertices.push(old);}
        handle.push(remap.get(old));
      }
    } else body.push(i,index[n+1],index[n+2]);
  }
  if (!handle.length) throw new Error('RX-78 backpack hilt mesh is missing');
  const retained=new THREE.BufferGeometry();
  for (const [name,attr] of Object.entries(source.attributes)) retained.setAttribute(name,attr);
  retained.setIndex(body); retained.boundingBox=source.boundingBox; retained.boundingSphere=source.boundingSphere;
  armor.geometry=retained;
  const handPiece=new THREE.BufferGeometry();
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

export function createSaber(THREE,actor,suit,reserve=createWeaponReserve()){
  const joint=name=>suit.getObjectByName(name);
  const hip=joint('Hip'),chest=joint('Chest'),head=joint('Head'),hand=joint('RightHand'),rifle=joint('BeamRifle');
  let armor; suit.traverse(o=>{if(o.isSkinnedMesh && !armor)armor=o;});
  const up=new THREE.Vector3(0,1,0);
  const bind=armor.skeleton.boneInverses[armor.skeleton.bones.indexOf(chest)].clone().invert();
  const docks=[-1,1].map((side,index)=>{
    const center=new THREE.Vector3(Math.abs(rackPoint[0])*side,rackPoint[1],rackPoint[2]);
    const tilt=new THREE.Vector3(Math.abs(rackAxis[0])*side,rackAxis[1],0).normalize();
    const dockQ=new THREE.Quaternion().setFromUnitVectors(up,tilt);
    // Roll the grip about its own cylinder so the right wrist reaches the far
    // socket from the outside of the head. The mesh's bind shape is preserved.
    if(index===1)dockQ.multiply(new THREE.Quaternion().setFromAxisAngle(up,1.60));
    const rack=new THREE.Group();rack.name=index?'LeftSaberRack':'RightSaberRack';
    rack.position.copy(center).sub(new THREE.Vector3().setFromMatrixPosition(bind));
    rack.quaternion.copy(dockQ);chest.add(rack);
    const hilt=new THREE.Mesh(releaseRackGeometry(THREE,armor,dockQ,center,side),armor.material);
    hilt.name=index?'DetachableReserveSaber':'DetachableBeamSaber';hilt.castShadow=hilt.receiveShadow=true;rack.add(hilt);
    return {rack,hilt};
  });
  let slot=0,rack=docks[0].rack,hilt=docks[0].hilt;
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
  const state={equipped:false,active:false,stage:'idle',striking:false,attackId:0,combo:0,chainOpen:false,quality:'normal',hiltIndex:0,exchanging:false,
    hilt:new THREE.Vector3(),tip:new THREE.Vector3(),previousHilt:new THREE.Vector3(),previousTip:new THREE.Vector3()};
  const point=new THREE.Vector3(),p0=new THREE.Vector3(),p1=new THREE.Vector3(),dir=new THREE.Vector3();
  const rackAt=new THREE.Vector3(),axis=new THREE.Vector3(),naturalGrip=new THREE.Vector3();
  const actorQ=new THREE.Quaternion(),rackWorld=new THREE.Quaternion(),handQ=new THREE.Quaternion(),naturalQ=new THREE.Quaternion();
  const mount=new THREE.Quaternion().setFromUnitVectors(up,new THREE.Vector3(...forwardGrip).normalize());
  const unmount=mount.clone().invert();
  const helperQ=new THREE.Quaternion(),wrist=new THREE.Vector3(),pole=new THREE.Vector3();
  const leftArm=joint('LeftUpperArm'),leftElbow=joint('LeftLowerArm');
  const holsterPosition=new THREE.Vector3(-2.78,-.26,-1.57),holsterQ=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),1.15);
  const q0=new THREE.Quaternion(),q1=new THREE.Quaternion();
  const bridgePosition=new THREE.Vector3(),bridgeRotation=new THREE.Quaternion();

  // Each pose specifies the hand location in metres and the direction of the
  // blade, followed by torso yaw, forward lean, lateral shift and lunge weight.
  const poses={
    natural:[null,null,0,0,0,0], holster:[null,null,-.10,-.035,.06,0],
    cross:[[-.65,18.15,1.46],[.35,.88,.32],-.34,-.07,.15,0],
    clearLeft:[[.45,17.32,2.60],[.23,.86,.44],-.28,-.045,.12,0],
    around:[[-4.78,15.12,-.31],[-.38,.91,.1],-.17,.01,.14,0],
    rack:[null,null,-.22,.03,.18,0], pull:[null,null,-.28,-.02,.24,0],
    guard:[[-2.65,12.93,3.74],[.20,.53,.82],-.13,.035,.08,.27],
    bridge:[null,null,0,0,0,0],
    high:[[-4.75,15.79,2.09],[-.86,.48,-.16],-.49,-.11,.42,.13],
    downCenter:[[-3.07,13.69,4.64],[-.04,.16,.99],.04,.10,-.14,.95],
    lowInside:[[-.88,11.65,3.58],[.85,-.34,.40],.51,.17,-.53,.79],
    lowWind:[[-.93,11.24,2.92],[.77,-.53,.36],.54,.14,-.5,.26],
    upCenter:[[-2.66,12.64,4.72],[.1,-.03,.995],-.06,.15,.04,.89],
    highOutside:[[-4.05,15.38,3.18],[-.69,.63,.36],-.46,-.04,.43,.64],
    pointBack:[[-3.40,13.38,1.97],[.17,.055,.984],-.53,-.10,.45,.07],
    pointOut:[[-2.56,13.24,5.02],[.11,.01,.994],.18,.25,-.25,1],
    pointFull:[[-2.25,13.02,5.81],[.09,-.025,.995],.29,.28,-.43,1.22]
  };
  const transfer={times:[0,.24,.43,.64,.83,1.16], keys:['natural','holster','around','rack','pull','guard']};
  const crossTransfer={times:[0,.24,.43,.64,.83,.99,1.16],keys:['natural','holster','cross','rack','pull','clearLeft','guard']};
  const attacks=[
    {times:[0,.17,.31,.45,.83],keys:['bridge','high','downCenter','lowInside','guard'],window:[.31,.49,.70],cancel:.62},
    {times:[0,.14,.255,.40,.74],keys:['bridge','lowWind','upCenter','highOutside','guard'],window:[.27,.435,.64],cancel:.55},
    {times:[0,.23,.34,.52,.98],keys:['bridge','pointBack','pointOut','pointFull','guard']}
  ];
  const maxDraw=transfer.times.at(-1);
  let mode='rifle', drawTime=0, attackTime=0, clock=0, held=false, stowed=false;
  let openingQueued=false,nextQuality=null,pendingSlot=null,pendingAttack=false;
  function selectHilt(index){
    slot=index;({rack,hilt}=docks[index]);hilt.add(plasma);plasma.visible=false;
    reserve.state.activeHilt=state.hiltIndex=index;
  }
  const body=[0,0,0,0], bridgeBody=[0,0,0,0];

  function equip(wantSaber){
    const desired=Boolean(wantSaber);
    if(!desired){pendingSlot=null;pendingAttack=false;state.exchanging=false;}
    else if(pendingSlot!==null)return;
    if(mode==='rifle'&&desired){
      const available=reserve.chooseHilt(slot);
      if(available<0){state.equipped=true;state.stage='charging';return;}
      selectHilt(available);state.equipped=false;
    }
    if(state.equipped===desired)return;
    state.equipped=desired;
    if(mode==='rifle'&&!desired)state.stage='idle';
    if(!desired){openingQueued=false;nextQuality=null;state.chainOpen=false;}
    if(mode==='rifle'&&desired || mode==='guard'&&!desired)mode='transfer';
    if(mode==='transfer') {
      state.active=true;state.stage=desired?'draw':'sheath';
    }
  }
  function exchange(next,queueAttack){
    equip(false);pendingSlot=next;pendingAttack=queueAttack;state.exchanging=true;
  }
  function beginStrike(count,quality) {
    if(!reserve.spendStrike(slot))return false;
    actor.updateWorldMatrix(true,true);
    hilt.getWorldPosition(bridgePosition);actor.worldToLocal(bridgePosition);
    actor.getWorldQuaternion(actorQ);
    bridgeRotation.copy(actorQ).invert().multiply(hilt.getWorldQuaternion(helperQ));
    for(let i=0;i<4;i++)bridgeBody[i]=body[i];
    mode='attack';attackTime=0;state.combo=count;state.attackId++;
    state.stage='windup';state.quality=quality;state.chainOpen=false;state.striking=false;
    nextQuality=null;ribbon.clear();return true;
  }
  function start(){
    if(!state.equipped||pendingSlot!==null)return false;
    if(mode==='guard'&&!reserve.canStrike(slot)){
      const next=reserve.chooseHilt(slot);exchange(next,next>=0);return next>=0;
    }
    if(!reserve.canStrike(slot))return false;
    if(mode==='transfer') {
      if(openingQueued)return false;
      openingQueued=true;return true;
    }
    if(mode==='guard')return beginStrike(1,'normal');
    if(mode!=='attack'||!state.chainOpen||nextQuality)return false;
    const window=attacks[state.combo-1].window;
    const delta=Math.abs(attackTime-window[1]);
    nextQuality=delta<=.066?'perfect':delta<=.14?'good':'normal';
    state.chainOpen=false;
    return true;
  }
  function rackHilt(){
    rack.add(hilt);hilt.position.set(0,0,0);hilt.quaternion.identity();held=false;
  }
  function returnRifle(){
    hand.add(rifle);rifle.position.copy(originalRiflePos);rifle.quaternion.copy(originalRifleRot);stowed=false;
  }
  function reset(){
    if(held)rackHilt();
    if(stowed)returnRifle();
    plasma.visible=false;ribbon.clear();
    mode='rifle';drawTime=attackTime=0;openingQueued=false;nextQuality=null;pendingSlot=null;pendingAttack=false;state.exchanging=false;
    Object.assign(state,{equipped:false,active:false,stage:'idle',striking:false,combo:0,chainOpen:false,quality:'normal'});
  }

  function poseAt(key,out,q){
    if(key==='natural'){out.copy(naturalGrip);q.copy(naturalQ);return;}
    if(key==='holster'){
      if(stowed){rifle.getWorldPosition(out);rifle.getWorldQuaternion(q);}
      else {out.copy(holsterPosition);hip.localToWorld(out);hip.getWorldQuaternion(q).multiply(holsterQ);}
      return;
    }
    if(key==='rack'||key==='pull'){
      out.copy(rackAt);q.copy(rackWorld).multiply(unmount);
      if(key==='pull')out.addScaledVector(axis,.93);
      return;
    }
    if(key==='bridge'){
      out.copy(bridgePosition);actor.localToWorld(out);
      q.copy(actorQ).multiply(bridgeRotation).multiply(unmount);return;
    }
    out.set(...poses[key][0]);
    if(key==='guard'){
      // Keep the guard connected to the live idle, run and flight cycles.
      out.y+=.065*Math.sin(clock*2.5);
      out.x+=.043*Math.sin(clock*1.38);
    }
    actor.localToWorld(out);
    q.setFromUnitVectors(up,dir.set(...poses[key][1]).normalize()).premultiply(actorQ).multiply(unmount);
  }

  function update(dt){
    const step=clamp(dt,0,.1);
    reserve.updateCells(step,held?slot:-1,plasma.visible?plasma.scale.y:0);
    if(mode==='rifle'){
      if(state.equipped&&reserve.chooseHilt(slot)>=0)equip(true);
      if(mode==='rifle')return state;
    }
    if(mode==='guard'&&reserve.state.cells[slot]===0)exchange(reserve.chooseHilt(slot),false);
    clock+=step;
    let track=slot===0?transfer:crossTransfer,t=drawTime,k=0,keyA='guard',keyB='guard',u=0;
    if(mode==='transfer'){
      drawTime=clamp(drawTime+(state.equipped?step:-step),0,maxDraw);t=drawTime;
      state.stage=state.equipped?'draw':'sheath';
    }else if(mode==='attack'){
      track=attacks[state.combo-1];
      attackTime=Math.min(track.times.at(-1),attackTime+step);t=attackTime;
      state.striking=t>=track.times[1] && t<=track.times[3];
      state.stage=state.striking?'strike':t<track.times[1]?'windup':'follow';
      state.chainOpen=Boolean(state.equipped&&reserve.canStrike(slot)&&!nextQuality&&track.window && t>=track.window[0]&&t<=track.window[2]);
    }
    if(mode!=='guard'){
      while(k<track.times.length-2&&t>=track.times[k+1])k++;
      const p=interval(t,track.times[k],track.times[k+1]);
      u=mode==='attack'&&k===1 ? p*p*(2-p) : mode==='attack'&&k===2 ? p+p*p*(1-p) : smooth(p);
      keyA=track.keys[k];keyB=track.keys[k+1];
    }
    actor.getWorldQuaternion(actorQ);
    hand.getWorldQuaternion(naturalQ);naturalGrip.copy(gripOffset);hand.localToWorld(naturalGrip);
    legs.forEach(l=>{l.foot.getWorldPosition(l.at);l.foot.getWorldQuaternion(l.rot);});
    for(let j=0;j<4;j++){
      const a=keyA==='bridge'?bridgeBody[j]:poses[keyA][j+2];
      const b=keyB==='bridge'?bridgeBody[j]:poses[keyB][j+2];
      body[j]=a+(b-a)*u;
    }
    const [turn,tilt,shift,lead]=body;
    hip.position.x+=shift;hip.position.z+=.53*lead;hip.position.y-=.32*lead;
    chest.rotation.y+=turn;chest.rotation.x+=tilt;chest.rotation.z+=.054*lead;
    head.rotation.y-=turn*.52;
    leftArm.rotation.x-=.14*lead;leftElbow.rotation.x-=.25*lead;
    actor.updateWorldMatrix(true,true);
    for(const l of legs){
      const footstep=l.sign===1?lead:0;
      l.at.add(pole.set(0,.12*Math.sin(Math.PI*Math.min(1,footstep)),.75*footstep).applyQuaternion(actorQ));
      l.solve(l.at,pole.set(-l.sign*.16,-.02,1).applyQuaternion(actorQ));
      l.foot.parent.getWorldQuaternion(helperQ).invert();l.foot.quaternion.copy(helperQ.multiply(l.rot));
    }
    rack.getWorldPosition(rackAt);rack.getWorldQuaternion(rackWorld);axis.copy(up).applyQuaternion(rackWorld);
    poseAt(keyA,p0,q0);poseAt(keyB,p1,q1);
    point.lerpVectors(p0,p1,u);handQ.copy(q0).slerp(q1,u);
    wrist.copy(gripOffset).applyQuaternion(handQ).negate().add(point);
    armJoints.forEach((bone,j)=>restArm[j].copy(bone.quaternion));
    arm(wrist,pole.set(-1,.025,mode==='transfer'&&drawTime<.84?-.10:.26).applyQuaternion(actorQ));
    hand.parent.getWorldQuaternion(helperQ).invert();hand.quaternion.copy(helperQ.multiply(handQ));
    if(mode==='transfer' && drawTime<.14){
      const weight=smooth(interval(drawTime,0,.14));
      armJoints.forEach((bone,j)=>bone.quaternion.slerp(restArm[j],1-weight));
    }
    hand.updateWorldMatrix(true,true);
    if(mode==='transfer'){
      if(!stowed && drawTime>=.24){hip.attach(rifle);stowed=true;}
      if(!held && drawTime>=.64){hand.add(hilt);hilt.position.copy(gripOffset);hilt.quaternion.copy(mount);held=true;}
      if(held && drawTime<.64)rackHilt();
      if(stowed && drawTime<.24)returnRifle();
    }
    const charged=reserve.state.cells[slot]>0||mode==='attack';
    const extension=charged?(mode==='transfer'?smooth(interval(drawTime,.79,1.06)):1):0;
    plasma.visible=extension>.001;plasma.scale.y=Math.max(.001,extension);
    state.previousHilt.copy(state.hilt);state.previousTip.copy(state.tip);
    state.hilt.set(0,emitterHeight,0);hilt.localToWorld(state.hilt);
    state.tip.set(0,emitterHeight+extension*bladeLength,0);hilt.localToWorld(state.tip);
    ribbon.update(clock,state.striking,state.hilt,state.tip);
    if(mode==='attack' && nextQuality && t>=track.cancel){
      const quality=nextQuality;nextQuality=null;beginStrike(state.combo+1,quality);
    }else if(mode==='attack' && t>=track.times.at(-1) || mode==='transfer' && drawTime===maxDraw){
      mode=state.equipped?'guard':'transfer';state.stage=state.equipped?'guard':'sheath';
      state.combo=0;state.chainOpen=false;state.striking=false;state.quality='normal';
      if(openingQueued&&state.equipped){openingQueued=false;beginStrike(1,'normal');}
    }else if(mode==='transfer' && drawTime===0 && !state.equipped){
      const next=pendingSlot,queued=pendingAttack;reset();
      if(next!==null){
        if(next>=0)selectHilt(next);
        equip(true);openingQueued=queued&&mode==='transfer';
      }
    }
    return state;
  }
  return {equip,start,update,reset,state};
}
