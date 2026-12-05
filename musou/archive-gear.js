import {makeArchiveGun} from './archive-support-guns.js';
// The conversion keeps carried weapons from the original mesh. Only supply
// missing equipment, or the active blade when the pilot changes to melee.
import * as T from 'three';
import {archiveUCPoint} from './archive-uc-frames.js';
import {archiveAUPoint} from './archive-au-frames.js';
import {voxelMesh} from 'dwg-original/src/core/voxel.js';
import {gundamWeapons, GUNDAM_VOXEL} from './definitions.js';

const carriedGuns = new Set(['nu-gundam','rx-78-2','gundam-mk-ii','gundam-f91','freedom','sinanju','dynames-repair-iii','hi-nu']);
const forearmGuns = new Set(['gundam-alex']);
const twoHanded = new Set(['dual']);
const guns = new Set(['rifle','sniper','gatling','launcher','cannon','remote']);
const metals = new Map();
let arsenal;

function alloy(rgb) {
  if (!metals.has(rgb)) metals.set(rgb,new T.MeshStandardMaterial({color:rgb,metalness:.55,roughness:.37}));
  return metals.get(rgb);
}
const gx = new T.BoxGeometry(1,1,1);
const cylinder = new T.CylinderGeometry(1,1,1,12).rotateX(Math.PI/2);
const beamProfile = new T.LatheGeometry([
  new T.Vector2(0,0), new T.Vector2(.055,.025), new T.Vector2(.051,1.55),
  new T.Vector2(.039,1.90), new T.Vector2(.001,2.08)
],12).rotateX(Math.PI/2);

function piece(group, geo, mat, x,y,z,sx,sy,sz) {
  const mesh = new T.Mesh(geo,mat);
  mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);
  group.add(mesh);
  return mesh;
}
function beam(group,tint) {
  piece(group,cylinder,alloy(0x606978),0,0,.02,.07,.07,.42);
  piece(group,cylinder,alloy(0xd2d6d9),0,0,.18,.088,.088,.095);
  const glow=new T.Color(tint).multiplyScalar(1.9);
  const mat=new T.MeshBasicMaterial({color:glow,toneMapped:false});
  piece(group,beamProfile,mat,0,0,.23,1,1,1);
  piece(group,beamProfile,new T.MeshBasicMaterial({color:0xfff4fc,toneMapped:false}),0,0,.23,.47,.47,.99);
}
function physicalBlade(group,token,tint) {
  const grey=alloy(0x6c757b), edge=alloy(0xdfe8e1), dark=alloy(0x343a46);
  const length=1.65;
  piece(group,cylinder,dark,0,0,.35,.062,.062,1.15);
  if (token==='mace') {
    const head=new T.CylinderGeometry(.055,.25, .95,6).rotateX(Math.PI/2);
    piece(group,head,grey,0,0,1.60,1,1,1);
    const point=new T.ConeGeometry(.23,.54,6).rotateX(Math.PI/2);
    for(let k=0;k<4;k++){
      const hook=piece(group,point,edge,0,0,1.53,.72,.8,1);
      hook.position.x=Math.sin(k*Math.PI/2)*.18;
      hook.position.y=Math.cos(k*Math.PI/2)*.18;
    }
  } else if(token==='axe') {
    const path=new T.Shape();path.moveTo(0,0);path.lineTo(.21,.27);path.lineTo(.61,.51);path.quadraticCurveTo(.46,.06,.52,-.14);path.lineTo(.06,-.18);
    const head=new T.ExtrudeGeometry(path,{depth:.055,bevelEnabled:false}).rotateX(Math.PI/2);
    piece(group,head,new T.MeshBasicMaterial({color:tint,toneMapped:false}),0,0,1,1,1,1);
  } else {
    piece(group,gx,grey,0,0,.29,.32,.08,.09);
    const path=new T.Shape();
    path.moveTo(-.075,.24);path.lineTo(.08,.24);path.lineTo(.073,length-.22);path.lineTo(-.024,length);path.lineTo(-.068,length-.27);
    const blade=new T.ExtrudeGeometry(path,{depth:.045,bevelEnabled:false}).rotateX(Math.PI/2);
    piece(group,blade,edge,0,0,0,1,1,1);
  }
}
export function archiveBladeColor(suit) {
  if(['sazabi','sinanju'].includes(suit.id))return 0xffce55;
  if(['deathscythe-hell','wing-zero-ew'].includes(suit.id))return 0x8aed69;
  if(steelBlades.has(suit.id))return 0xd7dfec;
  return 0xff83bc;
}
const steelBlades=new Set(['astray-red-frame','exia-repair-iv','barbatos-lupus-rex-frame','vidar']);

function handheld(id,token,tint) {
  const group=new T.Group();
  if (guns.has(token)) {
    if (carriedGuns.has(id) || forearmGuns.has(id) || ['remote','cannon'].includes(token) && id!=='virtue') return group;
    const custom=makeArchiveGun(id);
    if(custom)return custom;
    arsenal??=gundamWeapons();
    const heavy=token==='launcher'||id==='virtue';
    const gun=voxelMesh(heavy?arsenal.bazooka:arsenal.rifle,{scale:GUNDAM_VOXEL});
    if(token==='sniper' || id==='virtue') gun.scale.z=1.36;
    group.add(gun);
    if(token==='gatling') for(let i=0;i<5;i++){
      const a=i*Math.PI*2/5;
      piece(group,cylinder,alloy(0x48525e),Math.cos(a)*.10,.11+Math.sin(a)*.10,.89,.04,.04,1.16);
    }
  } else if (['saber','dual'].includes(token)) beam(group,tint);
  else if (['katana','axe','mace'].includes(token)) physicalBlade(group,token,tint);
  return group;
}
export function createArchiveGear(hero,profile) {
  const {rig,suit}=hero;
  const nodes=rig.nodes, right=nodes.hand, left=nodes.handL ?? nodes.fArmL;
  const variants=new Map();
  const imported=suit.archive.imported;
  let visible=null, leftItem=null;
  function set(token) {
    if (!imported || token===visible) return;
    if(variants.has(visible)) variants.get(visible).visible=false;
    if(leftItem) leftItem.visible=false;
    visible=token;
    if(!token || token==='kick' || token==='shield' || token==='claw') return;
    if(idleCarried(token)) return;
    if(!variants.has(token)){
      const mesh=handheld(suit.id,token,archiveBladeColor(suit));
      variants.set(token,mesh);
      const grip=token==='saber' && profile.saberHand==='L'?left:right;
      grip.add(mesh);
    }
    variants.get(token).visible=true;
    if(twoHanded.has(token)){
      if(!leftItem){leftItem=variants.get(token).clone();left.add(leftItem);}
      leftItem.visible=true;
    }
  }
  // The GN Sword is already attached to this edition's right forearm.
  function idleCarried(token){return suit.id==='exia-repair-iv' && ['saber','katana'].includes(token);}
  return {
    update(state){
      rig.updateArchiveEquipment?.(state);
      set(state.weapon);
    },
    muzzle(out){
      const active=variants.get(visible);
      if(active?.userData.muzzle)return active.localToWorld(out.copy(active.userData.muzzle));
      return rig.archiveArmor?.muzzle(out)
        || archiveUCPoint(rig,'muzzle','R',out)
        || archiveAUPoint(rig,'muzzle','R',out)
        || right.localToWorld(out.set(0,.06,profile.rangedWeapon==='sniper'?1.83:1.36));
    },
    edge(out,side,tip){
      const node=side==='L'?left:right;
      const kind=tip?'edgeTip':'edgeBase';
      const reach=profile.meleeWeapon==='mace'?1.85:2.18;
      return archiveUCPoint(rig,kind,side,out) || archiveAUPoint(rig,kind,side,out)
        || node.localToWorld(out.set(0,0,tip?reach:.48));
    }
  };
}
