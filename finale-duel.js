// The final fencing exchange takes place at human scale, inside the A Baoa Qu command block.
// The miniature set has a separate camera so no world collision, fog or space lighting can leak in.
export function createFinaleDuel(T, mainScene) {
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(37,1,.025,55);
  scene.background=new T.Color(0x101a20);scene.fog=new T.Fog(0x26383f,8,26);
  const geo={
    box:new T.BoxGeometry(1,1,1),ball:new T.SphereGeometry(.5,18,13),tube:new T.CylinderGeometry(.5,.5,1,14),
    taper:new T.CylinderGeometry(.40,.5,1,12),ring:new T.TorusGeometry(.5,.055,7,36),
    shoulder:new T.SphereGeometry(.5,16,10),blade:new T.ConeGeometry(.5,1,4),
    visor:new T.SphereGeometry(.5,28,14,.17*Math.PI,.66*Math.PI,.32*Math.PI,.39*Math.PI),
    glove:new T.SphereGeometry(.5,14,9)
  };
  const mat=(color,roughness=.69,metalness=.10)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const glow=color=>new T.MeshBasicMaterial({color,toneMapped:false});
  const paint={
    wall:mat(0x54656b),rib:mat(0x35454b,.64,.43),edge:mat(0x809398,.60,.44),floor:mat(0x697477,.81),
    black:mat(0x202a30),caution:mat(0xba9b5b),copper:mat(0xa77e62,.57,.43),light:glow(0xffd89a),
    cool:glow(0xc5ecf0),alarm:glow(0xef824c), joint:mat(0x3f4a50),dark:mat(0x25323b),
    white:mat(0xdadbd2,.65),bright:mat(0xf1ece0,.58),blue:mat(0x547084),red:mat(0xb6534e),
    char:mat(0xa53f42),charLight:mat(0xd56960),maroon:mat(0x663238),gold:mat(0xc09c5a,.48,.32),
    pink:mat(0xca877f),blond:mat(0xccaa67),skin:mat(0xcc9d80),skinLight:mat(0xddaf94),
    visorFrame:mat(0x304450,.46,.28),metal:mat(0xaab8bf,.32,.72),blade:mat(0xddded0,.23,.64),
    reflect:glow(0xabc7cb),optic:glow(0xd6deb9),darkLine:mat(0x2b3337)
  };
  const eyeGlass=new T.MeshPhysicalMaterial({color:0x77999e,roughness:.18,metalness:.12,transparent:true,opacity:.28,depthWrite:false});
  const worldUp=new T.Vector3(0,1,0),v=new T.Vector3(),q=new T.Quaternion();
  function group(parent){const g=new T.Group();parent.add(g);return g}
  function part(parent,geometry,material,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    const o=new T.Mesh(geometry,material);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz);parent.add(o);return o
  }
  function box(parent,m,x,y,z,w,h,d,rx=0,ry=0,rz=0){return part(parent,geo.box,m,x,y,z,w,h,d,rx,ry,rz)}
  function segment(o,a,b,width,depth=width){
    v.subVectors(b,a);const len=v.length();
    o.position.copy(a).addScaledVector(v,.5);o.quaternion.setFromUnitVectors(worldUp,v.normalize());o.scale.set(width,len,depth)
  }
  function beam(parent,m,a,b,w,d=w){
    const o=part(parent,geo.box,m,0,0,0,1,1,1);segment(o,new T.Vector3(...a),new T.Vector3(...b),w,d);return o
  }
  const hall=group(scene);
  // Floor tie bars, lit door seals, smoke-stained bulkheads and broken ceiling sections.
  for(let i=0;i<9;i++){
    const z=6-i*2.4;
    for(let j=-2;j<=2;j++){
      box(hall,paint.floor,j*2,-.10,z,1.987,.19,2.385);
      if((j===-2||j===2)&&i%2===0){
        for(let k=-1;k<2;k++)box(hall,paint.dark,j*2+k*.36,.002,z, .15,.01,1.88)
      }
    }
    for(const side of [-1,1]){
      const x=side*5.03;
      box(hall,paint.wall,x,2,z,.17,4.25,2.36);
      box(hall,paint.edge,x-side*.12,.64,z,.13,.12,2.39);
      box(hall,paint.rib,x-side*.12,2,z-1.08,.29,4.10,.19);
      beam(hall,paint.rib,[x,3.38,z-1.08],[side*4.37,4.26,z-1.08],.25,.19);
      if(i%2===0){
        box(hall,paint.rib,x-side*.15,2.94,z,.27,.59,1.68);
        box(hall,i%4===0?paint.cool:paint.light,x-side*.31,2.94,z,.043,.104,1.37)
      }
    }
    if(i!==3&&i!==5)box(hall,paint.rib,0,4.31,z,10.0,.22,2.39)
  }
  box(hall,paint.wall,0,2,-14.3,10.3,4.25,.36);
  box(hall,paint.black,.25,1.55,-13.98,2.75,3.08,.28);
  for(const s of [-1,1]){
    box(hall,paint.rib,.25+s*1.04,1.48,-13.68,.55,2.96,.32);
    box(hall,paint.cool,.25+s*.77,1.45,-13.52,.046,2.73,.17);
  }
  box(hall,paint.cool,.25,2.96,-13.52,1.65,.055,.15);
  for(const z of [-6.5,-8,-9.5]){
    box(hall,paint.rib,3.96,.67,z,1.24,1.34,.90);
    box(hall,paint.wall,3.94,.69,z+.466,1.05,1.06,.055);
    box(hall,paint.alarm,4.27,1.05,z+.51,.095,.066,.04)
  }
  // Bent floor struts and exposed copper conduits stay to the sides of the action.
  for(const [x,z,l,a] of [[-3.7,-3.8,2.6,.31],[-4.05,-4.6,1.7,-.42],[3.4,-2.9,2.04,.23],[-4.1,-.8,1.16,-.18],[3.6,-7.2,2.4,.62]]){
    box(hall,paint.rib,x,.14,z,.27,.23,l,.10,a);box(hall,paint.edge,x+.25,.10,z+.22,.08,.13,l*.60,0,a+.16)
  }
  for(const s of [-1,1])beam(hall,paint.copper,[-3.85+s*.11,3.75,-4.5],[-3.46+s*.11,2.68,-3.21],.065);
  const hemi=new T.HemisphereLight(0xd2e8ed,0x8b7765,1.5);scene.add(hemi);
  const key=new T.DirectionalLight(0xffe4ba,2.45);key.position.set(-3.5,5.1,4.1);scene.add(key);
  const rim=new T.DirectionalLight(0x9bc6e7,2.1);rim.position.set(2.4,3.3,-4.2);scene.add(rim);
  const amber=new T.PointLight(0xffa35b,6.1,8.7,2);amber.position.set(-3.9,2.7,-3.4);scene.add(amber);
  const contact=(()=>{
    const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,4,32,32,32);
    g.addColorStop(0,'rgba(18,23,27,.65)');g.addColorStop(.46,'rgba(18,23,27,.34)');g.addColorStop(1,'rgba(18,23,27,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
    const tex=new T.CanvasTexture(c);return new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false})
  })();
  const shadowGeo=new T.PlaneGeometry(1,1),tip0=new T.Vector3(),tip1=new T.Vector3();
  function pilot(who){
    const char=who==='char',sayla=who==='sayla',suit=char?paint.char:paint.white;
    const panels=char?paint.charLight:sayla?paint.pink:paint.bright,trim=char?paint.gold:sayla?paint.pink:paint.red;
    const root=group(scene),body=group(root),head=group(body),weapon=group(root);
    const shadow=part(root,shadowGeo,contact,0,.012,0,1.12,1.03,1,-Math.PI/2);
    const profile=[[.0,.12],[.06,.148],[.17,.151],[.31,.196],[.4,.193],[.46,.145],[.48,.105]];
    const torsoGeom=new T.LatheGeometry(profile.map(([y,r])=>new T.Vector2(r,y)),20);
    part(body,torsoGeom,suit,0,.95,0,1.34,1,.87);
    part(body,geo.ball,suit,0,.95,0,.38,.29,.265);
    part(body,geo.tube,paint.joint,0,1.004,0,.386,.065,.275);
    box(body,char?paint.gold:paint.joint,0,1.006,.14,.098,.065,.018);
    part(body,geo.ball,panels,0,1.30,.074,.42,.228,.18);
    for(const side of [-1,1]){
      box(body,trim,side*.155,1.33,.132,.067,.041,.025,0,side*.28,-side*.25);
      box(body,char?paint.maroon:paint.blue,side*.105,1.178,.145,.075,.104,.036,0,side*.17);
      box(body,paint.bright,side*.103,1.190,.166,.04,.024,.013);
      part(body,geo.ball,paint.joint,side*.166,1.016,.061,.096,.09,.086)
    }
    part(body,geo.tube,paint.joint,0,1.437,.002,.272,.075,.229);
    part(body,geo.tube,panels,0,1.456,.002,.30,.043,.25);
    box(body,char?paint.maroon:paint.joint,0,1.24,-.16,.30,.32,.113);
    head.position.set(0,1.589,.004);
    // Separate cheeks, brow, open visor and helmet fittings keep faces legible from both sides.
    part(head,geo.ball,char?paint.bright:panels,0,.025,-.022,.321,.349,.308);
    part(head,geo.ball,paint.skin,0,-.008,.045,.226,.255,.207);
    part(head,geo.ball,paint.skinLight,0,-.001,.144,.045,.058,.042);
    for(const s of [-1,1]){
      part(head,geo.ball,paint.skinLight,s*.087,-.021,.100,.055,.081,.052);
      box(head,paint.darkLine,s*.053,.034,.141,.051,.009,.009,0,s*.21,s*.105);
      box(head,paint.darkLine,s*.052,.051,.137,.059,.011,.011,0,s*.22,s*.085);
      part(head,geo.ball,char?paint.bright:panels,s*.133,-.046,.045,.073,.165,.106,0,0,-s*.12);
      part(head,geo.tube,paint.visorFrame,s*.151,.006,-.010,.100,.028,.105,0,0,Math.PI/2);
      part(head,geo.tube,char?paint.red:trim,s*.169,.005,-.011,.066,.014,.066,0,0,Math.PI/2);
    }
    box(head,paint.maroon,0,-.070,.136,.047,.008,.006);
    if(char){
      for(const s of [-1,1]){
        box(head,paint.bright,s*.067,.052,.142,.119,.035,.026,0,s*.17,s*.19);
        box(head,paint.visorFrame,s*.060,.030,.149,.073,.019,.018,0,s*.17,s*.17);
        part(head,geo.blade,paint.bright,s*.104,.170,-.014,.039,.117,.033,-.21,0,-s*.16)
      }
      box(head,paint.bright,0,.027,.16,.030,.070,.018);
    }else if(sayla){
      for(const s of [-1,1])part(head,geo.ball,paint.blond,s*.098,.010,.050,.056,.172,.085,0,0,-s*.12);
    }
    part(head,geo.visor,eyeGlass,0,.014,-.007,.312,.290,.348);
    box(head,paint.visorFrame,0,.096,.109,.20,.017,.027,-.16);
    box(head,paint.reflect,-.061,.079,.139,.064,.009,.009,0,-.25,-.10);
    // Rigid suit panels follow a two-segment arm/leg chain; boots and gloves keep their contact poses.
    const limbs=[];
    for(const side of [-1,1]){
      for(const arm of [true,false]){
        const base=new T.Vector3(side*(arm?.224:.115),arm?1.36:.944,arm?.001:0);
        const upper=part(root,geo.taper,suit,0,0,0,1,1,1),lower=part(root,geo.taper,panels,0,0,0,1,1,1);
        const joint=part(root,geo.shoulder,arm?paint.joint:suit,0,0,0,1,1,1);
        const start=part(root,geo.shoulder,arm?panels:suit,0,0,0,1,1,1);
        const end=part(root,arm?geo.glove:geo.ball,arm?(char?paint.maroon:paint.joint):paint.dark,0,0,0,1,1,1);
        const cuff=part(root,geo.tube,arm?trim:paint.joint,0,0,0,1,1,1);
        limbs.push({side,arm,base,upper,lower,joint,start,end,cuff,tip:new T.Vector3(),elbow:new T.Vector3()})
      }
    }
    if(!sayla){
      // Steel fencing blade with a bell guard, dark grip, pommel and curved knuckle guard.
      part(weapon,geo.tube,paint.dark,0,-.063,0,.031,.145,.033);
      part(weapon,geo.ball,paint.metal,0,-.148,0,.049,.058,.050);
      part(weapon,geo.ball,paint.metal,0,.025,0,.141,.070,.138);
      part(weapon,geo.ring,paint.metal,.027,-.055,0,.112,.170,.05,0,.60,-.34);
      part(weapon,geo.blade,paint.blade,0,.503,0,.024,.916,.015);
    }
    return {root,body,head,weapon,limbs,who,shadow}
  }
  // Batch the rigid panels by finish. All articulated sockets remain independently posed.
  function batchRigid(parent){
    const sets=new Map(),normalMatrix=new T.Matrix3(),pos=new T.Vector3(),nrm=new T.Vector3();
    for(const o of parent.children.slice()){
      if(!o.isMesh||o.material.transparent)continue;
      const m=o.material,key=m.isMeshBasicMaterial?'lamp':m.metalness>.32?'metal':'paint';
      if(!sets.has(key))sets.set(key,{pos:[],nr:[],col:[],source:[]});
      const out=sets.get(key),g=o.geometry,pa=g.attributes.position,na=g.attributes.normal,idx=g.index;
      o.updateMatrix();normalMatrix.getNormalMatrix(o.matrix);
      for(let n=0;n<(idx?idx.count:pa.count);n++){
        const i=idx?idx.getX(n):n;pos.fromBufferAttribute(pa,i).applyMatrix4(o.matrix);nrm.fromBufferAttribute(na,i).applyMatrix3(normalMatrix).normalize();
        out.pos.push(pos.x,pos.y,pos.z);out.nr.push(nrm.x,nrm.y,nrm.z);out.col.push(m.color.r,m.color.g,m.color.b);
      }
      out.source.push(o)
    }
    for(const [key,data] of sets){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(data.pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(data.nr,3));g.setAttribute('color',new T.Float32BufferAttribute(data.col,3));
      const m=key==='lamp'?new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}):new T.MeshStandardMaterial({vertexColors:true,roughness:key==='metal'?.38:.68,metalness:key==='metal'?.53:.10});
      parent.remove(...data.source);parent.add(new T.Mesh(g,m))
    }
  }
  batchRigid(hall);
  const amuro=pilot('amuro'),char=pilot('char'),sayla=pilot('sayla');
  for(const actor of [amuro,char,sayla]){batchRigid(actor.body);batchRigid(actor.head);batchRigid(actor.weapon)}
  const a0=new T.Vector3(),b0=new T.Vector3(),dir=new T.Vector3(),bend=new T.Vector3(),local=new T.Vector3(),end=new T.Vector3(),cuffEnd=new T.Vector3();
  const sight=new T.Vector3(),cameraEye=new T.Vector3(),clash=new T.Vector3(),size=new T.Vector2();
  const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b),lerp=T.MathUtils.lerp;
  function solve(limb,body,destination,pole){
    const arm=limb.arm,l1=arm?.285:.448,l2=arm?.272:.440;
    a0.copy(limb.base).applyQuaternion(body.quaternion).add(body.position);
    dir.subVectors(destination,a0);const distance=Math.max(.10,Math.min(l1+l2-.002,dir.length()));
    dir.normalize();end.copy(a0).addScaledVector(dir,distance);
    bend.copy(pole).addScaledVector(dir,-pole.dot(dir)).normalize();
    const alongside=(l1*l1-l2*l2+distance*distance)/(2*distance);
    const off=Math.sqrt(Math.max(.00001,l1*l1-alongside*alongside));
    b0.copy(a0).addScaledVector(dir,alongside).addScaledVector(bend,off);
    limb.elbow.copy(b0);limb.tip.copy(end);
    segment(limb.upper,a0,b0,arm?.142:.184,arm?.139:.181);
    segment(limb.lower,b0,end,arm?.116:.145,arm?.112:.146);
    limb.start.position.copy(a0);limb.start.scale.set(arm?.168:.174,arm?.153:.162,arm?.161:.169);
    limb.joint.position.copy(b0);limb.joint.scale.setScalar(arm?.11:.132);
    limb.end.position.copy(end);
    if(arm){
      limb.end.scale.set(.104,.118,.100);
      limb.end.quaternion.copy(limb.lower.quaternion);
    }else{
      limb.end.position.z+=.052;limb.end.position.y-=.030;limb.end.scale.set(.139,.116,.254)
    }
    cuffEnd.copy(end).lerp(b0,.19);v.copy(end).lerp(b0,.31);
    limb.cuff.position.copy(cuffEnd).add(v).multiplyScalar(.5);limb.cuff.quaternion.copy(limb.lower.quaternion);
    limb.cuff.scale.set(arm?.122:.148,arm?.026:.043,arm?.120:.15);
  }
  const destination=new T.Vector3(),pole=new T.Vector3(),bladeTarget=new T.Vector3();
  function poseOpponent(p,x,z,yaw,thrust,guard,retire,clock,beat){
    const isChar=p===char,sgn=isChar?1:-1;
    p.root.position.set(x,0,z);p.root.rotation.y=yaw;
    const breathe=Math.sin(clock*3+(isChar?.8:0))*.008;
    const shift=-.046-.106*thrust+.041*retire+breathe;
    p.body.rotation.set(.045+.18*thrust,sgn*(.075+.11*thrust),sgn*.045*thrust);
    // Rotate around the pelvis and move the shoulder sockets with the torso.
    p.body.position.set(0,.98,0).applyQuaternion(p.body.quaternion).multiplyScalar(-1);
    p.body.position.y+=.98+shift;
    p.head.rotation.set(-.03-.07*thrust,sgn*.13*(1-retire),sgn*.036);
    p.root.updateWorldMatrix(true,false);
    let grip;
    for(const limb of p.limbs){
      const s=limb.side;
      if(!limb.arm){
        const lead=s===-1;
        destination.set(s*(.14+.10*thrust),.088,lead?.21+.14*thrust:-.19-.055*thrust);
        pole.set(s*.12,.1,1);
      }else if(s===-1){
        destination.set(-.21+.08*thrust,lerp(1.095+.078*guard+.12*thrust,.97,retire)+shift,lerp(.282+.284*thrust,.19,retire));
        pole.set(-.87,-.65,-.08);
      }else{
        destination.set(.34+.13*thrust,1.12+.11*thrust-.18*retire+shift,-.075-.15*thrust);
        pole.set(.78,-.38,-.42);
      }
      solve(limb,p.body,destination,pole);
      if(limb.arm&&s===-1)grip=limb.tip;
    }
    p.weapon.position.copy(grip);
    // The duellists aim their blades at the same point during a parry.
    bladeTarget.copy(clash);
    bladeTarget.y+=guard*(isChar?.26:-.15)*(1-thrust);
    bladeTarget.z+=(isChar?-1:1)*guard*.3*(1-thrust);
    if(retire){bladeTarget.y-=retire*1.31;bladeTarget.z+=retire*(isChar?-.7:.62)}
    p.root.worldToLocal(bladeTarget);dir.subVectors(bladeTarget,grip).normalize();
    p.weapon.quaternion.setFromUnitVectors(worldUp,dir);
    if(isChar)tip1.copy(grip).addScaledVector(dir,.96).applyMatrix4(p.root.matrixWorld);
    else tip0.copy(grip).addScaledVector(dir,.96).applyMatrix4(p.root.matrixWorld);
  }
  function poseSayla(entry,clock){
    sayla.root.visible=entry>.006;if(!sayla.root.visible)return;
    const run=Math.sin(entry*Math.PI*7.4)*(1-entry),shift=-.028+.021*Math.abs(run);
    sayla.root.position.set(.11*(1-entry),0,lerp(-4.5,-.36,entry));sayla.root.rotation.y=-.18;
    sayla.body.position.y=shift;sayla.body.rotation.x=.15*(1-entry);
    sayla.head.rotation.y=.34*Math.sin(entry*4.8);
    for(const limb of sayla.limbs){
      const s=limb.side;
      if(limb.arm){
        destination.set(s*lerp(.27,.71,entry),lerp(1.07+run*s*.13,1.29,entry)+shift,lerp(.20-run*s*.12,.13,entry));
        pole.set(s*.75,-.62,-.22);
      }else{
        destination.set(s*.14,.088+Math.max(0,run*s)*.06,s*(run*.19+.06));pole.set(s*.13,.12,1)
      }
      solve(limb,sayla.body,destination,pole);
    }
  }
  const sparkGeom=new T.BufferGeometry(),rays=20,sparkPoints=new Float32Array(rays*6);
  sparkGeom.setAttribute('position',new T.BufferAttribute(sparkPoints,3));
  const sparks=new T.LineSegments(sparkGeom,new T.LineBasicMaterial({color:0xffd17b,transparent:true,opacity:0,depthWrite:false,toneMapped:false}));scene.add(sparks);sparks.frustumCulled=false;
  const flash=new T.PointLight(0xffd286,0,2.8,2);scene.add(flash);
  const signal=part(scene,geo.ball,glow(0xffe19a),0,0,0,.025,.025,.025);signal.visible=false;
  const bursts=new T.Vector3();let sinceSpark=9,sparkSeed=1;
  function strike(){
    sinceSpark=0;sparkSeed+=.71;bursts.copy(clash);
  }
  function drawSparks(dt){
    sinceSpark+=dt;const age=sinceSpark/.29;sparks.visible=age<1;flash.intensity=age<1?(1-age)**3*1.7:0;flash.position.copy(bursts);
    if(!sparks.visible)return;
    for(let i=0;i<rays;i++){
      const a=i*2.39996+sparkSeed,b=.3+((i*7)%19)/19*2.45;
      const dx=Math.cos(a)*Math.sin(b),dy=Math.cos(b),dz=Math.sin(a)*Math.sin(b),l=(.07+age*.39)*(.46+(i%5)*.15),tail=l*(.30+.56*age);
      for(let j=0;j<2;j++){const n=i*6+j*3,d=j?l:tail;sparkPoints[n]=bursts.x+dx*d;sparkPoints[n+1]=bursts.y+dy*d-.07*age*age;sparkPoints[n+2]=bursts.z+dz*d}
    }
    sparks.geometry.attributes.position.needsUpdate=true;sparks.material.opacity=1-age*age
  }
  let phase='idle',age=0,total=0,beat=0,hit=false,score=0,secondChance=false,wide=false,outcome='',finishTime=0;
  const state={done:false,cue:'',progress:0,window:0};
  function start(){
    phase='entry';age=0;total=0;beat=0;hit=false;score=0;secondChance=false;wide=false;finishTime=0;sinceSpark=9;outcome='';
    Object.assign(state,{done:false,cue:'아 바오아 쿠 · 중앙 통로',progress:0,window:0});update(0,false);return state
  }
  function clear(){phase='idle';signal.visible=false;sparks.visible=false;flash.intensity=0;state.window=0}
  function nextBeat(){beat++;age=0;hit=false;secondChance=false;wide=false;outcome='';if(beat===3)phase='interrupt'}
  function update(delta,pressedAttackEdge,gameCamera){
    if(phase==='idle'||phase==='done')return state;
    const dt=Math.min(.12,Math.max(0,Number(delta)||0));age+=dt;total+=dt;
    if(phase==='entry'&&age>=1.24){phase='exchange';age=0}
    let window=0,lungeA=0,lungeC=0,guard=1,retire=0,entry=0;
    let xa=-.97,xc=.97,za=.027,zc=-.045;
    clash.set(.015,1.32,.21);
    if(phase==='entry'){
      const u=smooth(0,1.24,age);xa=lerp(-1.29,-.97,u);xc=lerp(1.34,.97,u);
      guard=.94;state.progress=.10*u;state.cue='아무로와 샤아 · 마지막 대치';
      cameraEye.set(lerp(-1.76,-.82,u),lerp(1.25,1.35,u),lerp(3.62,3.15,u));sight.set(0,1.03,-.04);camera.fov=37;
    }else if(phase==='exchange'){
      const opening=secondChance?.26:.58+(beat===1?.095:0),closing=opening+(secondChance?1.12:.73);
      const isOpen=age>=opening&&(age<closing||wide);
      if(!hit&&isOpen)window=wide?1:Math.max(.22,Math.sin(Math.PI*Math.min(.96,(age-opening)/(closing-opening))));
      if(pressedAttackEdge&&!hit&&isOpen){hit=true;score++;outcome='막아냈다';finishTime=age+.44;strike()}
      if(!hit&&age>=closing&&!wide){
        if(!secondChance){secondChance=true;age=0;outcome='';}
        else if(beat===2&&score===0){wide=true;}
        else{outcome='칼날이 스친다';hit=true;finishTime=age+.31;strike()}
      }
      const pulse=smooth(.04,opening+.13,age)*(1-smooth(closing,closing+.35,age));
      const response=hit?Math.max(0,1-(finishTime-age-.17)**2*7):pulse*.18;
      lungeC=beat===1?.28+pulse*.40:pulse*.90;lungeA=beat===1?pulse*.54+response*.40:response*.68;
      guard=1-.67*pulse;xa+=lungeA*.20;xc-=lungeC*.21;
      clash.set((beat===1?.06:-.025)+Math.sin(total*8)*.02,beat===1?1.033:beat===2?1.51:1.33,.19+.055*Math.sin(total*5));
      signal.visible=!hit&&isOpen;
      signal.position.copy(clash);signal.scale.setScalar(.028+window*.048);
      state.window=window;state.cue=hit?outcome:isOpen?'지금 · J 또는 클릭':secondChance?'다시, 칼날의 섬광을 기다려라':'상대의 칼끝을 보라';
      state.progress=.10+(beat+Math.min(.92,age/Math.max(1,closing+.4)))*.19;
      if(beat===0){cameraEye.set(-.32,1.34,3.18-.22*pulse);sight.set(-.005,1.16,0);camera.fov=39}
      else if(beat===1){cameraEye.set(1.71,1.55,2.29-.10*pulse);sight.set(-.17,1.23,.03);camera.fov=42}
      else{cameraEye.set(-.81,1.17,2.74-.18*pulse);sight.set(.03,1.22,.07);camera.fov=39}
      if(hit&&age>=finishTime){nextBeat();signal.visible=false}
    }else{
      const stop=smooth(.05,.77,age);
      retire=stop;entry=smooth(.015,1.58,age);
      xa=lerp(-.79,-1.06,stop);xc=lerp(.79,1.08,stop);
      state.cue=age<.92?'세이라 · 두 사람 모두, 그만!':'결투 종료 · 탈출로 확보';state.window=0;
      state.progress=.67+.33*smooth(0,2.75,age);signal.visible=false;
      cameraEye.set(lerp(.18,.43,entry),lerp(1.38,1.46,entry),lerp(3.12,3.44,entry));
      sight.set(.02,1.16,-.11);camera.fov=40;
      if(age>=2.75){phase='done';state.done=true;state.progress=1}
    }
    if(phase!=='exchange')signal.visible=false;
    poseOpponent(amuro,xa,za,1.24-.09*retire,lungeA,guard,retire,total,beat);
    poseOpponent(char,xc,zc,-1.26+.08*retire,lungeC,guard,retire,total,beat);
    poseSayla(entry,total);drawSparks(dt);
    camera.position.copy(cameraEye);camera.lookAt(sight);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    return state
  }
  function render(renderer){
    if(phase==='idle')return;
    renderer.getSize(size);const aspect=size.x/Math.max(1,size.y);
    camera.aspect=aspect;
    // Widen portrait shots enough to retain both fencers and the tell on their blades.
    if(aspect<1.2){camera.position.copy(sight).addScaledVector(v.copy(cameraEye).sub(sight),Math.min(2.17,1.4/aspect));camera.lookAt(sight)}
    camera.updateProjectionMatrix();renderer.render(scene,camera)
  }
  return {start,update,render,clear}
}
