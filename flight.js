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
  const cue = { camera:eye, target:focus };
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

    // The front-quarter opening frames the prone suit against the colony, then
    // arcs down to an eye-level three-quarter view as the pilot stands up.
    const eased = t*t*(3-2*t);
    focus.set(0,mix(5,10.3,eased),mix(-5,.2,eased));
    const azimuth=mix(-2.12,Math.atan2(15,29.8),eased);
    const radius=mix(28.6,Math.hypot(15,29.8),eased);
    eye.set(Math.sin(azimuth)*radius,mix(16.8,12.5,eased),focus.z+Math.cos(azimuth)*radius);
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
    transparent:true, depthWrite:false, side:THREE.DoubleSide,
    uniforms:{uTime:{value:0},uHot:{value:0},uInner:{value:inner ? 1 : 0}},
    vertexShader:`
      varying vec2 vUV; uniform float uTime;
      void main(){
        vUV=uv;
        vec3 p=position;
        p.xz*=1.+.045*sin(uv.y*46.-uTime*24.)*uv.y;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 vUV; uniform float uTime; uniform float uHot; uniform float uInner;
      void main(){
        float t=vUV.y;
        float waves=.5+.5*cos(t*35.-uTime*19.);
        vec3 outer=mix(vec3(.17,.60,1.),vec3(.24,.20,.94),t);
        vec3 core=mix(vec3(1.,1.,1.),vec3(.29,.94,1.),smoothstep(.05,.85,t));
        vec3 color=mix(outer*(.85+.15*waves),core,uInner);
        float opacity=mix(.48, .98, uInner) * (1.-smoothstep(.32,1.,t)) * uHot;
        gl_FragColor=vec4(color,opacity);
      }`
  });
}

export function createThrusters(THREE,actor,suit) {
  const shared = exhaustGeometry(THREE);
  const joints = ['Chest','Chest','LeftFoot','RightFoot'];
  const units = [];
  const up = new THREE.Vector3(0,1,0), direction = new THREE.Vector3();
  const actorRotation = new THREE.Quaternion(), parentInverse = new THREE.Quaternion();
  const particleCount=13;
  const stroke = new THREE.BufferGeometry();
  stroke.setAttribute('position',new THREE.Float32BufferAttribute(
    Array.from({length:particleCount},(_,i) => {
      const a=i*2.4,r=.07+.12*(i%4);
      return [Math.cos(a)*r,(i+.5)/particleCount,Math.sin(a)*r];
    }).flat(),3));
  for (let i=0;i<4;i++) {
    const pack = i<2;
    const on=suit.getObjectByName(joints[i]);
    const pivot = new THREE.Group();
    pivot.name = pack ? (i?'RightMainExhaust':'LeftMainExhaust') : (i===2?'LeftVernier':'RightVernier');
    if (pack) pivot.position.set((i?-1:1)*.68,.60,-1.82);
    else pivot.position.set(0,-1.62,-.15);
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
    units.push({on,pivot,pack,outerMaterial,coreMaterial,sparksMaterial});
  }
  let clock=0, throttle=0;
  function update(dt,{ power=0, vertical=0, speed=0, forward=0, airborne=false }={}) {
    dt=Math.max(0,Math.min(.12,dt));
    clock+=dt;
    const demand=Math.max(clamp01(power),airborne ? .28 : 0);
    throttle+=(demand-throttle)*(1-Math.exp(-(demand>throttle ? 13 : 8)*dt));
    actor.getWorldQuaternion(actorRotation);
    for (let i=0;i<units.length;i++) {
      const {on,pivot,pack,outerMaterial,coreMaterial,sparksMaterial}=units[i];
      pivot.visible=throttle>.015;
      if (!pivot.visible) continue;
      const intensity=clamp01(throttle*(pack?1:(airborne?.82:.54)) + .22*Math.max(0,vertical)*throttle);
      const flicker=1+.035*Math.sin(clock*56+i*3)+.023*Math.sin(clock*37+i);
      const radius=(pack?.74:.54)*(.56+.50*intensity);
      const length=(pack?8.4:4.5)*intensity*flicker;
      // Nozzles vector aft on a boost; in a vertical hover they push downward.
      const aft=(pack?.62:.18)+(pack?1.3:.72)*Math.max(0,forward)*clamp01(speed);
      direction.set((i%2 ? -.035:.035), -1-.75*Math.max(0,vertical), -aft).normalize().applyQuaternion(actorRotation);
      on.getWorldQuaternion(parentInverse).invert();
      direction.applyQuaternion(parentInverse);
      pivot.quaternion.setFromUnitVectors(up,direction);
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
