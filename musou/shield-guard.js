import * as T from 'three';
import {P, poseFrom, lerpPose} from 'dwg-original/src/core/rig.js';

// Face normals in each casting's bind space. The Zaku braces its right
// shoulder plate. The RX and GM shields turn on a separate wrist hinge.
const mounts = {
  gundam:['handL',-1], gm:['handL',-1], zaku:['uArmR',1], gouf:['fArmL',-1],
  'zeta-gundam':['fArmL',-1], 'gundam-ground-type':['fArmL',-1],
  'gundam-mk-ii':['fArmL',-1], sinanju:['fArmL',-1], 'hi-nu':['fArmL',0],
};
const shields = new Map();
const up = new T.Vector3(0,1,0);

function panel(points, depth, material, bevel) {
  const outline = new T.Shape(points.map(([x,y]) => new T.Vector2(x,y)));
  const geometry = new T.ExtrudeGeometry(outline, {depth, bevelEnabled:true,
    bevelSize:bevel, bevelThickness:bevel, bevelSegments:1, steps:1});
  return new T.Mesh(geometry,material);
}

function spareShield(id) {
  const beam = id === 'gundam-f91';
  const trim = ({sazabi:0x903a35,'gundam-alex':0x456799,'gundam-ez8':0xb2aca0,
    guncannon:0xa14b43, zgok:0x647d98})[id] ?? 0x627887;
  const key = beam ? 'beam' : trim;
  if (!shields.has(key)) {
    const group = new T.Group();
    const outline = [[-.44,.89],[-.56,.68],[-.46,-.54],[-.23,-.91],[0,-1.02],
      [.23,-.91],[.46,-.54],[.56,.68],[.44,.89]];
    if (beam) {
      const glow = new T.MeshBasicMaterial({color:0xff65ac, transparent:true, opacity:.68, depthWrite:false});
      group.add(panel(outline,.028,glow,.035));
      const core = panel(outline,.012,new T.MeshBasicMaterial({color:0xffbddc,transparent:true,opacity:.35,depthWrite:false}),.014);
      core.scale.set(.83,.83,1); core.position.z=.048; group.add(core);
    } else {
      const alloy = color => new T.MeshStandardMaterial({color,metalness:.58,roughness:.4});
      group.add(panel(outline,.105,alloy(0x384552),.045));
      const skin = panel(outline,.06,alloy(trim),.025);
      skin.scale.set(.89,.92,1);skin.position.z=.13;group.add(skin);
      const spine = panel([[-.09,.52],[-.065,-.53],[0,-.79],[.065,-.53],[.09,.52]],.045,alloy(0xa9b3b5),.018);
      spine.position.z=.208;group.add(spine);
      const slot = new T.Mesh(new T.BoxGeometry(.46,.074,.035),alloy(0x17252c));
      slot.position.set(0,.62,.213);group.add(slot);
      group.traverse(node=>{if(node.isMesh)node.castShadow=true;});
    }
    group.name = beam ? '전개식 빔 실드' : '전완 방패';
    group.rotation.y=Math.PI/2;
    shields.set(key,group);
  }
  return shields.get(key).clone();
}

function rigGuard(actor) {
  const id=actor.suit.id, nodes=actor.rig.nodes;
  const grip = nodes.handL && id !== 'gundam-f91' ? 'handL' : 'fArmL';
  const [mount, normal]=mounts[id] ?? [grip,-1];
  const right=mount==='uArmR';
  const pose=poseFrom({
    torso:[.09,right ? .79 : -.42,0],head:[-.04,right?-.7:.38,0],
    uArmL:[-.98,-.16,-.48],fArmL:[-.98,.06,-.15],
    uArmR:[-.31,.20,.22],fArmR:[-.92,.04,.03],
    thighL:[-.24,0,.09],shinL:[.38,0,0],thighR:[-.14,0,-.12],shinR:[.25,0,0],y:-.10,
  },actor.stance);
  let shield;
  if (nodes[mount]) {
    // Counter-rotate the socket against the raised arm so the broad face
    // covers the pilot and the long edge remains vertical.
    const parent = new T.Quaternion(), joint = new T.Quaternion(), euler = new T.Euler();
    const chain=[];
    for(let n=nodes[mount].parent;n && n!==actor.rig.body;n=n.parent) if(n.name in P)chain.unshift(n.name);
    for(const n of chain){
      const i=P[n]*3;
      parent.multiply(joint.setFromEuler(euler.set(pose[i],pose[i+1],pose[i+2])));
    }
    joint.setFromAxisAngle(up,normal*Math.PI/2);
    euler.setFromQuaternion(parent.invert().multiply(joint));
    pose.set([euler.x,euler.y,euler.z],P[mount]*3);
    if (!mounts[id]) {
      shield=spareShield(id);
      shield.position.set(.19,mount==='handL' ? .04 : -.38,.03);
      shield.visible=false;
      nodes[mount].add(shield);
    }
  }
  return {pose,shield};
}

export function poseGuard(actor, dt) {
  const guard=actor.shieldGuard ??= rigGuard(actor);
  lerpPose(actor.pose,actor.pose,guard.pose,1-Math.exp(-20*dt));
}

export function showGuard(actor) {
  if(actor.state==='braced' && !actor.shieldGuard)actor.shieldGuard=rigGuard(actor);
  if(actor.shieldGuard?.shield)actor.shieldGuard.shield.visible=actor.state==='braced';
}

export function blocksHit(actor,x,z) {
  if(actor.state!=='braced')return false;
  const dx=x-actor.pos.x, dz=z-actor.pos.z, distance=Math.hypot(dx,dz);
  // 60 degrees on either side of the chest, including bullets' incoming bearing.
  return distance>1e-5 && dx*Math.sin(actor.heading)+dz*Math.cos(actor.heading)>=distance*.5;
}
