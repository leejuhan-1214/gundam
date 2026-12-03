const clamp01 = value => Math.max(0, Math.min(1, value));
const mix = (a, b, t) => a + (b - a) * t;
const radians = Math.PI / 180;
const deckHeight = 2;

// Each column is an articulated key pose, in degrees. The shoulders brace behind
// the cockpit before the weight is transferred from the backpack to the boots.
const times = [0, .12, .30, .49, .65, .79, .91, 1];
const launchKeys = {
  body: [-90, -90, -73, -45, -14, 6, 3, 0],
  chest: [0, 4, 20, 27, 23, 10, 1.5, 0],
  head: [0, 9, 12, 7, -3, -5, -1, 0],
  thigh: [0, -6, -32, -56, -71, -68, -30, 0],
  shin: [0, 15, 56, 90, 114, 117, 57, 0],
  ankle: [0, -1, -2, 10, -22, -54, -31, 0],
  shoulder: [0, 5, 22, 40, 30, -13, -9, 0],
  elbow: [0, -14, -37, -31, -15, -20, -8, 0],
  rifleLift: [0, 0, 7, 16, 38, 11, 1, 0],
  armOut: [0, 3, 8, 13, 12, 6, 2, 0],
  footAnchor: [3.55, 3.4, 2.55, 2.35, 1.25, .23, .23, .23]
};

// Monotone Hermite interpolation gives continuous angular velocity at a key.
function channel(values, index, u) {
  const span = times[index+1] - times[index];
  const slope = (values[index+1] - values[index]) / span;
  const tangent = i => {
    if (i <= 0 || i >= times.length-1) return 0;
    const a = (values[i] - values[i-1]) / (times[i] - times[i-1]);
    const b = (values[i+1] - values[i]) / (times[i+1] - times[i]);
    return a*b <= 0 ? 0 : 2*a*b/(a+b);
  };
  return mix(values[index], values[index+1], u)
    + u*(1-u)*span*((1-u)*(tangent(index)-slope) + u*(slope-tangent(index+1)));
}

// The imported armor is rigidly weighted. Store the bind vertices per joint so
// the lowest actually posed panel, shield or boot determines contact with deck.
function readSupportGeometry(THREE, suit) {
  const groups = [];
  const v = new THREE.Vector3();
  suit.traverse(mesh => {
    if (!mesh.isSkinnedMesh) return;
    const p = mesh.geometry.getAttribute('position');
    const indices = mesh.geometry.getAttribute('skinIndex');
    const points = mesh.skeleton.bones.map(() => []);
    for (let i=0; i<p.count; i++) {
      const joint = indices.getX(i);
      v.fromBufferAttribute(p,i).applyMatrix4(mesh.bindMatrix)
        .applyMatrix4(mesh.skeleton.boneInverses[joint]);
      points[joint].push(v.x, v.y, v.z);
    }
    points.forEach((p,i) => {
      if (p.length) groups.push({bone:mesh.skeleton.bones[i], positions:new Float32Array(p)});
    });
  });
  return groups;
}

export function createLaunch(THREE, actor, suit) {
  const support = readSupportGeometry(THREE, suit);
  const joint = name => suit.getObjectByName(name);
  const hip = joint('Hip');
  const chest = joint('Chest');
  const head = joint('Head');
  const legs = ['Left','Right'].map(side => ({
    thigh:joint(side+'UpperLeg'), shin:joint(side+'LowerLeg'), foot:joint(side+'Foot'),
    shoulder:joint(side+'UpperArm'), elbow:joint(side+'LowerArm'), wrist:joint(side+'Hand')
  }));
  const hipOrigin = hip.position.clone();
  suit.traverse(mesh => {
    if (!mesh.isSkinnedMesh) return;
    const i = mesh.skeleton.bones.indexOf(hip);
    if (i >= 0) hipOrigin.setFromMatrixPosition(mesh.skeleton.boneInverses[i].clone().invert());
  });
  const eye = new THREE.Vector3(), focus = new THREE.Vector3(), foot = new THREE.Vector3();
  const headPosition=new THREE.Vector3(), torsoPosition=new THREE.Vector3();
  const cue = { camera:eye, target:focus, fov:45, shot:'berth' };
  // These are the two amber optical lenses in the bundled RX-78-2 armor atlas.
  // Use their original triangles so they disappear naturally behind the helmet visor.
  const opticMaterial=new THREE.MeshBasicMaterial({color:0xffda69,transparent:true,opacity:0,
    depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,toneMapped:false});
  suit.traverse(mesh=>{
    if(!mesh.isSkinnedMesh)return;
    const positions=mesh.geometry.attributes.position, headIndex=mesh.skeleton.bones.indexOf(head);
    if(headIndex<0||positions.count<=16997)return;
    const corners=[16976,16977,16978,16979,16980,16977,16980,16978,16977,
      16993,16994,16995,16996,16997,16994,16994,16997,16995];
    const points=[],v=new THREE.Vector3();
    for(const index of corners){
      v.fromBufferAttribute(positions,index).applyMatrix4(mesh.bindMatrix)
        .applyMatrix4(mesh.skeleton.boneInverses[headIndex]);
      points.push(v.x,v.y,v.z+.003);
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    const lenses=new THREE.Mesh(geometry,opticMaterial);lenses.name='Twin optical sensors';head.add(lenses);
  });
  let previous = -1;

  function pose(progress) {
    const t = clamp01(progress);
    if (previous === t) return cue;
    previous = t;
    let k=0;
    while (k < times.length-2 && t > times[k+1]) k++;
    const u = (t-times[k])/(times[k+1]-times[k]);
    const value = key => channel(launchKeys[key],k,u);
    hip.position.copy(hipOrigin);
    hip.rotation.set(0,0,0);
    actor.position.set(0,0,0);
    actor.rotation.set(value('body')*radians,0,0);
    chest.rotation.set(value('chest')*radians,0,0);
    head.rotation.set(value('head')*radians,0,0);
    legs.forEach((limb,i) => {
      const s = i === 0 ? 1 : -1;
      limb.thigh.rotation.set(value('thigh')*radians,0,0);
      limb.shin.rotation.set(value('shin')*radians,0,0);
      limb.foot.rotation.set(value('ankle')*radians,0,0);
      const lift = i === 1 ? value('rifleLift') : 0;
      limb.shoulder.rotation.set((value('shoulder') - lift)*radians,0,s*value('armOut')*radians);
      limb.elbow.rotation.set(value('elbow')*radians,0,0);
      limb.wrist.rotation.set(0,0,0);
    });
    actor.updateWorldMatrix(true,true);
    let bottom = Infinity;
    for (const {bone,positions} of support) {
      const m = bone.matrixWorld.elements;
      for (let i=0; i<positions.length; i+=3) {
        const y = m[1]*positions[i] + m[5]*positions[i+1] + m[9]*positions[i+2] + m[13];
        if (y < bottom) bottom=y;
      }
    }
    actor.position.y = deckHeight - (Number.isFinite(bottom) ? bottom : 0);
    legs[0].foot.getWorldPosition(foot);
    actor.position.z = value('footAnchor') - foot.z;
    if (t === 1) actor.position.set(0, deckHeight, 0);
    actor.updateWorldMatrix(true,true);

    const smooth=(a,b)=>THREE.MathUtils.smoothstep(t,a,b);
    opticMaterial.opacity=t===0?0:.92*smooth(.045,.095)*(1-.16*Math.sin(t*196)*Math.exp(-Math.max(0,t-.05)*39));
    if(t===0){
      cue.shot='berth';cue.fov=45;
      focus.set(0,5,-5);
      eye.set(Math.sin(-2.12)*28.6,16.8,-5+Math.cos(-2.12)*28.6);
    }else if(t<.228){
      cue.shot='optics';cue.fov=37;
      const u=smooth(0,.228);
      head.localToWorld(focus.set(0,.62,.79));
      head.localToWorld(eye.set(mix(.31,.11,u),mix(-.26,-.09,u),mix(4.85,4.16,u)));
    }else if(t<.386){
      cue.shot='grip';cue.fov=41;
      const hand=legs[1].wrist,u=smooth(.228,.386);
      hand.localToWorld(focus.set(0,-.16,.54));
      eye.copy(focus);eye.x-=mix(5.7,4.9,u);eye.y+=mix(3.8,3.35,u);eye.z+=3.6;
    }else if(t<.555){
      cue.shot='contact';cue.fov=43;
      const u=smooth(.386,.555);
      legs[0].foot.getWorldPosition(focus);focus.y+=1.0;focus.z-=.25;
      eye.copy(focus);eye.x+=mix(8.8,7.3,u);eye.y=deckHeight+mix(2.25,2.55,u);eye.z+=mix(4.7,6.15,u);
    }else{
      cue.shot='rise';cue.fov=45;
      const u=smooth(.555,1);
      head.getWorldPosition(headPosition);chest.getWorldPosition(torsoPosition);
      focus.copy(torsoPosition).lerp(headPosition,.22);
      focus.y=mix(focus.y,10.3,u);focus.z=mix(focus.z,.2,u);
      const azimuth=mix(.27,.36,u),radius=mix(24.6,33.34,u);
      eye.set(Math.sin(azimuth)*radius,mix(4.3,11.4,u),focus.z+Math.cos(azimuth)*radius);
    }
    eye.y=Math.max(deckHeight+.58,eye.y);
    return cue;
  }
  function clear() {
    previous = -1;
    pose(1);
    previous = -1;
  }
  return { pose, clear };
}

function exhaustGeometry(THREE) {
  const positions=[],uvs=[],indices=[];
  const segments=20;
  const rings=[[0,.52],[.09,.82],[.20,.72],[.30,.66],[.41,.61],[.56,.46],[.72,.34],[.88,.18],[1,.025]];
  rings.forEach(([y,r],j) => {
    for (let i=0;i<=segments;i++) {
      const f=i/segments, a=f*Math.PI*2;
      positions.push(Math.cos(a)*r,y,Math.sin(a)*r);uvs.push(f,y);
      if (j<rings.length-1 && i<segments) {
        const n=j*(segments+1)+i, next=n+segments+1;
        indices.push(n,n+1,next,n+1,next+1,next);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  g.setIndex(indices); return g;
}

function exhaustMaterial(THREE, inner) {
  return new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, side:THREE.BackSide,
    blending:inner?THREE.NormalBlending:THREE.AdditiveBlending,
    uniforms:{uTime:{value:0},uHot:{value:0},uInner:{value:inner ? 1 : 0}},
    vertexShader:`
      varying vec2 vUV; varying float shell; uniform float uTime;
      void main(){
        vUV=uv;
        vec3 p=position;
        p.xz*=1.+.045*sin(uv.y*46.-uTime*24.)*uv.y;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        vec3 radial=normalize(normalMatrix*vec3(p.x,0.,p.z));
        shell=abs(dot(radial,normalize(-mv.xyz)));
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec2 vUV; varying float shell; uniform float uTime; uniform float uHot; uniform float uInner;
      void main(){
        float t=vUV.y;
        float waves=.5+.5*cos(t*38.+1.15*sin(vUV.x*6.2832+uTime*3.)-uTime*6.);
        float knots=pow(waves,3.5)*(1.-t);
        float depth=smoothstep(.025,.86,shell);
        vec3 outer=mix(vec3(.075,.37,.94),vec3(.15,.16,.75),t)+knots*vec3(.06,.14,.20);
        vec3 core=mix(vec3(.98,.99,1.),vec3(.26,.69,1.),smoothstep(.055,.73,t));
        vec3 color=mix(outer,core,uInner);
        float opacity=mix(.51+.16*knots,.95,uInner)*(.10+.90*depth)*(1.-smoothstep(.18,1.,t))*uHot;
        gl_FragColor=vec4(color,opacity);
      }`
  });
}

export function createThrusters(THREE,actor,suit) {
  const shared = exhaustGeometry(THREE);
  // Mouth centroids and outward normals from the forward-facing triangle rings of
  // the four jet bells in the bundled armor mesh, in chest-bone bind coordinates.
  const sources=[
    [.67385,.59343,-2.64806, -.50000,-.8660254,.31],
    [-.67385,.59343,-2.64806,-.50000,-.8660254,.31],
    [.68225,.24069,-1.49166, -.90782,-.41936,.198],
    [-.68225,.24069,-1.49166,-.90782,-.41936,.198]
  ];
  const units = [];
  const up=new THREE.Vector3(0,1,0),direction=new THREE.Vector3();
  const particleCount=13;
  const stroke = new THREE.BufferGeometry();
  stroke.setAttribute('position',new THREE.Float32BufferAttribute(
    Array.from({length:particleCount},(_,i) => {
      const a=i*2.4,r=.07+.12*(i%4);
      return [Math.cos(a)*r,(i+.5)/particleCount,Math.sin(a)*r];
    }).flat(),3));
  for (let i=0;i<4;i++) {
    const pack = i<2;
    const on=suit.getObjectByName('Chest');
    const [x,y,z,ny,nz,mouthRadius]=sources[i];
    const pivot = new THREE.Group();
    pivot.name = pack ? (i?'RightMainExhaust':'LeftMainExhaust') : (i===2?'LeftVernier':'RightVernier');
    if(!pack)pivot.name=i===2?'LeftAuxiliaryExhaust':'RightAuxiliaryExhaust';
    direction.set(0,ny,nz).normalize();
    pivot.position.set(x,y,z).addScaledVector(direction,-.035);
    pivot.quaternion.setFromUnitVectors(up,direction);
    on.add(pivot);
    const outerMaterial=exhaustMaterial(THREE,false);
    const coreMaterial=exhaustMaterial(THREE,true);
    const outer=new THREE.Mesh(shared,outerMaterial), core=new THREE.Mesh(shared,coreMaterial);
    core.scale.set(.53,.71,.53); outer.renderOrder=4;core.renderOrder=5;
    const sparksMaterial=new THREE.ShaderMaterial({
      transparent:true, depthWrite:false, uniforms:{uTime:{value:0},uHot:{value:0}},
      vertexShader:`
        uniform float uTime; varying float fade;
        void main(){
          float t=fract(position.y+uTime*.95);
          vec3 p=vec3(position.x*(.5+t),.18+t*1.01,position.z*(.5+t));
          vec4 mv=modelViewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*mv;
          gl_PointSize=clamp(48./max(1.,-mv.z),1.,3.5);
          fade=1.-t;
        }`,
      fragmentShader:`
        varying float fade; uniform float uHot;
        void main(){
          float glow=1.-smoothstep(.08,.50,length(gl_PointCoord-.5));
          gl_FragColor=vec4(.48,.89,1.,glow*fade*uHot);
        }`
    });
    const sparks=new THREE.Points(stroke,sparksMaterial); sparks.renderOrder=6;
    pivot.add(outer,core,sparks);pivot.visible=false;
    units.push({pivot,pack,mouthRadius,outerMaterial,coreMaterial,sparksMaterial});
  }
  let clock=0, throttle=0;
  function update(dt,{ power=0, vertical=0, speed=0, forward=0, airborne=false }={}) {
    dt=Math.max(0,Math.min(.12,dt));
    clock+=dt;
    const demand=Math.max(clamp01(power),airborne ? .28 : 0);
    throttle+=(demand-throttle)*(1-Math.exp(-(demand>throttle ? 13 : 8)*dt));
    for (let i=0;i<units.length;i++) {
      const {pivot,pack,mouthRadius,outerMaterial,coreMaterial,sparksMaterial}=units[i];
      pivot.visible=throttle>.015;
      if (!pivot.visible) continue;
      const intensity=clamp01(throttle*(pack?1:(airborne?.82:.54)) + .22*Math.max(0,vertical)*throttle);
      const flicker=1+.035*Math.sin(clock*56+i*3)+.023*Math.sin(clock*37+i);
      const forwardDemand=Math.max(0,forward)*clamp01(speed);
      const liftDemand=Math.max(0,vertical);
      const radius=mouthRadius/.57*(.88+.11*intensity);
      // Fixed bells retain the measured exit vector; axial/lift pairs vary in power.
      const length=(pack?6.8+2.4*forwardDemand:3.6+2.1*liftDemand)*intensity*flicker;
      pivot.scale.set(radius,length,radius);
      const hot=THREE.MathUtils.smoothstep(intensity,.015,.30);
      for (const mat of [outerMaterial,coreMaterial,sparksMaterial]) {
        mat.uniforms.uTime.value=clock + i*.19;
        mat.uniforms.uHot.value=hot;
      }
    }
  }
  return {update};
}
