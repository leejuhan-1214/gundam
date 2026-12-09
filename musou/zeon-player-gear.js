import * as T from 'three';

// Native bind coordinates, in scene units. The Gouf ports are the five drilled
// apertures in the 0079 left hand, measured relative to its forearm joint.
const fingers = [
  [.282495, -.891596, .031474], [.279350, -.894948, .111794],
  [.275890, -.889417, -.052500], [.281612, -.885813, -.130303],
  [.140463, -.769922, .198838]
];
const machineGun = [0, .055, 1.19];
const hawkEdge = [-.0076, -.4023, .5589];
const swordTip = [.045, 0, 1.85];
const origin = [0, 0, 0];

function contact(node, point, out, mirror = false) {
  node.updateWorldMatrix(true, false);
  out.fromArray(point);
  if (mirror) out.x = -out.x;
  return out.applyMatrix4(node.matrixWorld);
}

// The enemy Gouf carries its integral finger cannon, shield and rod. Its
// additional hand-held heat sword uses one shared, tapered steel blade/hilt mesh.
let swordGeometry;
function heatSword() {
  if (swordGeometry) return swordGeometry;
  const positions = [], colors = [];
  const tint = new T.Color();
  function face(a, b, c, color) {
    positions.push(...a, ...b, ...c);
    tint.setHex(color);
    for (let i=0; i<3; i++) colors.push(tint.r, tint.g, tint.b);
  }
  function ferrule(sections, sides, palette) {
    const rings = sections.map(([z,w,h]) => Array.from({length:sides}, (_,i) => {
      const a = 2*Math.PI*i/sides + Math.PI/sides;
      return [w*Math.cos(a), h*Math.sin(a), z];
    }));
    for (let j=0; j<rings.length-1; j++) {
      const back=rings[j], front=rings[j+1], color=palette[j];
      for (let i=0; i<sides; i++) {
        const k=(i+1)%sides;
        face(back[i], back[k], front[i], color);
        face(back[k], front[k], front[i], color);
      }
    }
  }
  ferrule([[-.23,.004,.004],[-.225,.067,.06],[-.19,.069,.062],[-.181,.048,.042],
    [.10,.048,.042],[.10,.168,.078],[.14,.167,.078],[.178,.094,.052],[.20,.069,.041]],
    10,[0x465560,0x6f8290,0x39434d,0x313942,0x5d6771,0x808c90,0x515d66,0x968566]);
  for (let i=0;i<5;i++) {
    const z=-.16+i*.055;
    ferrule([[z,.049,.043],[z+.008,.053,.046],[z+.020,.049,.043]],10,[0x555a5c,0x41454a]);
  }
  const rings = [[.155,-.058,.068,.037],[.235,-.081,.074,.032],
    [.37,-.109,.066,.029],[1.51,-.092,.052,.022],[1.67,-.045,.056,.018],
    [1.85,.044,.046,.002]].map(([z,l,r,h])=>[[l,0,z],[r*.31,h,z],[r,0,z],[r*.31,-h,z]]);
  const bladeColors = [0xffc069,0xffe6a0,0xe78b3d,0xd27e3b];
  for (let j=0; j<rings.length-1; j++) for (let i=0; i<4; i++) {
    const k=(i+1)%4,a=rings[j],b=rings[j+1];
    face(a[i], b[i], a[k], bladeColors[i]);
    face(a[k], b[i], b[k], bladeColors[i]);
  }
  swordGeometry = new T.BufferGeometry();
  swordGeometry.setAttribute('position', new T.Float32BufferAttribute(positions,3));
  swordGeometry.setAttribute('color', new T.Float32BufferAttribute(colors,3));
  swordGeometry.computeVertexNormals();
  swordGeometry.computeBoundingSphere();
  return swordGeometry;
}

// Original cable centerlines, sampled in each part's bind coordinates. The
// middle part doubles back in a U; projection onto its end-to-end chord would
// stretch the ferrules on opposite sides of that bend into one another.
const rodCenters = [
  [[0,0,0],[-.02819,-.07157,.03964],[-.05204,-.14956,.06835],[-.07487,-.22997,.09253],
    [-.09952,-.30938,.11765],[-.12606,-.38743,.14435],[-.15369,-.46478,.17172],
    [-.18162,-.54207,.19882],[-.20905,-.61994,.22475],[-.23518,-.69905,.24858],[-.25921,-.78004,.26940]],
  [[0,0,0],[-.02391,-.06207,.02353],[-.04942,-.13296,.05037],[-.07634,-.20576,.08268],
    [-.10450,-.27357,.12264],[-.13372,-.32948,.17242],[-.16384,-.36659,.23418],
    [-.19364,-.37888,.30716],[-.21860,-.36332,.38110],[-.23349,-.31743,.44383],[-.23312,-.23876,.48316]],
  [[0,0,0],[.00044,.05202,.03692],[.00375,.10616,.06983],[.00969,.16213,.09888],
    [.01802,.21960,.12427],[.02847,.27827,.14616],[.04082,.33782,.16474],
    [.05442,.39788,.18066],[.06690,.45790,.19668],[.07541,.51724,.21617],[.07708,.57528,.24252]]
];

// Index, UVs, paint and the original mesh attributes remain shared with the
// enemy. Only the two relative shapes are new; their weights live on each player.
const cableForms = new WeakMap();
function cableForm(source, chord, section) {
  let result=cableForms.get(source);
  if (result) return result;
  const pos=source.getAttribute('position'), normals=source.getAttribute('normal');
  const centers=rodCenters[section].map(p=>new T.Vector3(...p));
  const curve = centers.map((p,i)=>centers[Math.min(i+1,centers.length-1)].clone()
    .sub(centers[Math.max(i-1,0)]).normalize());
  const spans=centers.slice(1).map((p,i)=>p.clone().sub(centers[i]));
  const arc=[0];
  for (const span of spans) arc.push(arc.at(-1)+span.length());
  const straighten=new Float32Array(pos.count*3), lengthen=new Float32Array(pos.count*3);
  const turnNormal=new Float32Array(pos.count*3);
  const p=new T.Vector3(), candidate=new T.Vector3(),center=new T.Vector3(),radius=new T.Vector3();
  const tangent=new T.Vector3(),n=new T.Vector3(),axis=chord.clone().normalize(),q=new T.Quaternion();
  for(let i=0;i<pos.count;i++) {
    p.fromBufferAttribute(pos,i);
    let best=Infinity,index=0,along=0;
    for(let j=0;j<spans.length;j++) {
      const span=spans[j];
      const t=T.MathUtils.clamp(candidate.subVectors(p,centers[j]).dot(span)/span.lengthSq(),0,1);
      candidate.copy(centers[j]).addScaledVector(span,t);
      const d=candidate.distanceToSquared(p);
      if(d<best) { best=d; index=j; along=t; center.copy(candidate); }
    }
    const u=T.MathUtils.lerp(arc[index],arc[index+1],along)/arc.at(-1);
    tangent.lerpVectors(curve[index],curve[index+1],along).normalize();
    q.setFromUnitVectors(tangent,axis);
    radius.subVectors(p,center).applyQuaternion(q);
    candidate.copy(chord).multiplyScalar(u).toArray(lengthen,3*i);
    candidate.add(radius).sub(p).toArray(straighten,3*i);
    n.fromBufferAttribute(normals,i);
    candidate.copy(n).applyQuaternion(q).sub(n).toArray(turnNormal,3*i);
  }
  result=new T.BufferGeometry();
  result.name=source.name+' / deployed';
  result.setIndex(source.index);
  for (const [name,attribute] of Object.entries(source.attributes)) result.setAttribute(name,attribute);
  for (const g of source.groups) result.addGroup(g.start,g.count,g.materialIndex);
  result.morphTargetsRelative=true;
  result.morphAttributes.position=[new T.BufferAttribute(straighten,3),new T.BufferAttribute(lengthen,3)];
  // Straightening turns the metal sheath normals; length changes only move the rings apart.
  result.morphAttributes.normal=[new T.BufferAttribute(turnNormal,3),new T.BufferAttribute(new Float32Array(pos.count*3),3)];
  cableForms.set(source,result);
  return result;
}

function makeRod(hero) {
  const {nodes,def}=hero.rig, end=def.enemySockets.melee;
  const segments=[nodes.rodBase,nodes.rodElbow,nodes.rodTip];
  const chords=[nodes.rodElbow.position.clone(),nodes.rodTip.position.clone(),new T.Vector3().fromArray(end.point)];
  const axes=chords.map(chord=>chord.clone().normalize());
  const meshes=segments.map((node,i)=>node.children.filter(child=>child.isMesh).map(mesh=>{
    mesh.geometry=cableForm(mesh.geometry,chords[i],i);
    mesh.updateMorphTargets();
    mesh.frustumCulled=false;
    return mesh;
  }));
  const facing=new T.Vector3(), dir=new T.Vector3(), q=new T.Quaternion(), parentQ=new T.Quaternion();
  let lengthFactor=1;
  function update(track) {
    const extension=T.MathUtils.clamp(track?.[0] || 0,0,1);
    // Let the real U-shaped casting close naturally at the wrist. Stretch only
    // on deployment and straighten the distal sections later than the root.
    lengthFactor=.54+1.89*extension;
    const yaw=(hero.heading || 0)+(track?.[1] || 0), pitch=track?.[2] || 0;
    for(let i=0;i<segments.length;i++) {
      const node=segments[i];
      if(i) node.position.copy(chords[i-1]).multiplyScalar(lengthFactor);
      const align=T.MathUtils.smoothstep(extension, .025+i*.09, .76+i*.09);
      const arc=(1-extension)*Math.sin(extension*Math.PI);
      const bendYaw=yaw+arc*(i-1)*.59, bendPitch=pitch+arc*(1-i)*.51;
      facing.set(Math.sin(bendYaw)*Math.cos(bendPitch), Math.sin(bendPitch), Math.cos(bendYaw)*Math.cos(bendPitch));
      node.parent.getWorldQuaternion(parentQ);
      dir.copy(facing).applyQuaternion(parentQ.invert());
      q.setFromUnitVectors(axes[i],dir);
      node.quaternion.identity().slerp(q,align);
      for (const mesh of meshes[i]) {
        mesh.morphTargetInfluences[0]=align;
        mesh.morphTargetInfluences[1]=lengthFactor-1;
      }
    }
  }
  return {update,tip(out) {
    nodes.rodTip.updateWorldMatrix(true,false);
    return out.copy(chords[2]).multiplyScalar(lengthFactor).applyMatrix4(nodes.rodTip.matrixWorld);
  }};
}

export function createZeonPlayerGear(hero) {
  const rig=hero.rig, nodes=rig.nodes, id=hero.suit?.id ?? rig.def.armorId;
  if (!['zaku','gouf','zgok'].includes(id)) return null;
  let weapon;
  const socket=rig.def.enemySockets;
  const rod=id==='gouf' ? makeRod(hero) : null;
  let blade;
  if (rod) {
    const finish=new T.MeshStandardMaterial({vertexColors:true, metalness:.44, roughness:.47});
    finish.emissive=rig.solidMat.emissive;
    rig.solidMat.addEventListener('dispose',()=>finish.dispose());
    blade=new T.Mesh(heatSword(),finish);
    blade.name='MS-07B heat sword';
    blade.castShadow=blade.receiveShadow=true;
    nodes.hand.add(blade);
  }
  function update(state={}) {
    weapon=state.weapon ?? (state.action ? null : id==='zaku'?'gun':id==='gouf'?'saber':'claw');
    if (id==='zaku') {
      nodes.hawk.visible=weapon==='hawk';
      nodes.gun.visible=weapon==='gun';
      return;
    }
    if (rod) {
      blade.visible=weapon==='saber';
      rod.update(weapon==='rod' ? state.rod : null);
    }
  }
  function muzzle(out,left=false,port=0) {
    if(id==='zaku') return contact(nodes.gun,machineGun,out);
    if(id==='gouf') return contact(nodes.fArmL,fingers[port] ?? fingers[0],out);
    return contact(left ? nodes.palmL : nodes.hand,socket.muzzle.point,out,left);
  }
  function meleeTip(out,left=false) {
    if(id==='zaku') return contact(nodes.hawk,rig.def.heatHawkEdge??hawkEdge,out);
    if(id==='gouf') return weapon==='rod' ? rod.tip(out) : contact(nodes.hand,blade.visible?swordTip:origin,out);
    return contact(left ? nodes.clawL1 : nodes.clawR1,socket.melee.point,out,left);
  }
  const reset=()=>update();
  reset();
  return {update,muzzle,meleeTip,reset};
}
