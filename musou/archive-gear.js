// Articulated gallery gear uses the source rifle when present. Alternate weapons
// mount to the same animated wrist as that rifle, and expose their own firing tips.
import {waveRiderRig} from './wave-rider.js';
import {Group,MathUtils,Vector3} from 'three';
import {makeArchiveGun} from './archive-support-guns.js';
import {makeArchiveBlade} from './archive-blades.js';
import {setTomahawkShape} from './sazabi-tomahawk.js';
export {archiveBladeColor} from './archive-blades.js';

const original=new Set(['gundam-mk-ii','hi-nu','gundam-f91','sinanju']);
const baseGuns=new Set(['sazabi','gundam-ground-type','virtue','ex-s-gundam','gundam-ez8','zeta-gundam']);
const bare=new Set(['kick','shield','claw']);
const melee=new Set(['saber','axe','dual']);
const forward=new Vector3(0,0,1);
// Wrist-local contact measured across the curled fingers of the Sazabi GLB.
const sazabiGrip=new Vector3(-.047,-.193,.214);
const sazabiHandleAxis=new Vector3(.24,.37,.897).normalize();

function gunFor(id,token) {
  if(token==='bazooka'||token==='launcher'){
    if(['gundam-mk-ii','hi-nu','gundam-f91'].includes(id))return id+'-launcher';
    if(id==='zeta-gundam')return 'zeta-hypermega';
  }
  if(id==='zeta-gundam'&&token==='hypermega')return 'zeta-hypermega';
  if((id==='gundam-ez8'||id==='gundam-ground-type')&&['machinegun','gatling'].includes(token))return 'ground-mg';
  if(id==='gundam-alex')return null;
  if(id==='gundam-f91'&&['vsbr','cannon'].includes(token))return null;
  if(baseGuns.has(id))return id;
  return original.has(id)?'original':null;
}

function wristMount(forearm,palm,side){
  // The three barrels emerge in line with the forearm rather than the freely turning wrist.
  const axis=palm.position.clone().normalize();
  const mount=new Group(),gun=makeArchiveGun('alex-gatling');
  mount.name=side<0?'archiveWristR':'archiveWristL';
  mount.quaternion.setFromUnitVectors(forward,axis);
  mount.position.copy(palm.position).multiplyScalar(.79);
  mount.position.x+=side*.158;
  mount.position.z+=.055;
  mount.add(gun);forearm.add(mount);mount.visible=false;
  return {mount,gun};
}

function mountGrenade(rig,item){
  const gun=rig.archiveArmor?.originalGun?.();
  if(!gun || !gun.userData.axis || !gun.userData.muzzle)return false;
  if(item.parent===gun)return true;
  // Offset downward in the rifle's own firing orientation. The original grip
  // retains its authored diagonal rest pose and rotates onto the aim axis in combat.
  item.quaternion.setFromUnitVectors(forward,gun.userData.axis);
  item.position.set(0,-.156,-.75).applyQuaternion(item.quaternion).add(gun.userData.muzzle);
  gun.add(item);
  return true;
}

export function createArchiveGear(hero,profile) {
  const {rig,suit}=hero,id=suit.id,nodes=rig.nodes;
  const right=nodes.hand,left=nodes.handL??nodes.fArmL,variants=new Map();
  const mounts=id==='gundam-alex'?[wristMount(nodes.fArmR,right,-1),wristMount(nodes.fArmL,left,1)]:null;
  let last=profile.rangedWeapon,choice,active=null,leftItem,leftAxe,grenade,grenadeActive=false;
  const changeForm=id==='zeta-gundam'?waveRiderRig(rig):null;
  const stateForRig={};

  function switchTo(key) {
    if(key===choice)return;
    if(active)active.visible=false;
    if(leftItem)leftItem.visible=false;
    choice=key;active=null;
    if(!key||key==='original')return;
    if(!variants.has(key)){
      const mesh=melee.has(key)?makeArchiveBlade(id,key):makeArchiveGun(key);
      if(!mesh)return;
      if(id==='sazabi'){
        mesh.position.copy(sazabiGrip);
        if(key==='axe')mesh.quaternion.setFromUnitVectors(forward,sazabiHandleAxis);
      }
      variants.set(key,mesh);
      right.add(mesh);
    }
    active=variants.get(key);
    active.visible=true;
    if(key==='dual'){
      if(!leftItem){leftItem=makeArchiveBlade(id,'dual');left.add(leftItem);}
      leftItem.visible=true;
    }
  }

  function update(state) {
    // Keep the selected weapon through a kick or shield bash. A fist strike frees the hand.
    const token=state.weapon || last;
    if(!bare.has(token) && token!=='belly')last=token;
    const held=token==='claw'?null:bare.has(token)?last:token;
    const key=!held||held==='belly'?null:melee.has(held)?held:gunFor(id,held);
    switchTo(key);
    if(id==='sazabi' && key==='axe' && active){
      const phase=state.tomahawk?.find(([start,end])=>state.elapsed>=start && state.elapsed<end);
      if(phase){
        const [start,end,shape]=phase;
        const opening=MathUtils.smoothstep(state.elapsed-start,0,.085);
        const closing=MathUtils.smoothstep(end-state.elapsed,0,.095);
        setTomahawkShape(active,shape,opening*closing);
      }else setTomahawkShape(active,null,0);
    }
    if(id==='sinanju'){
      const paired=key==='axe'&&state.mode==='special';
      if(paired&&!leftAxe){
        leftAxe=makeArchiveBlade(id,'axe');
        leftAxe.rotation.z=Math.PI;
        left.add(leftAxe);
      }
      if(leftAxe)leftAxe.visible=paired;
    }
    Object.assign(stateForRig,state);
    const weaponClock=state.mode==='ranged' && state.weaponEnd>state.weaponStart;
    if(weaponClock){
      stateForRig.elapsed=state.elapsed-state.weaponStart;
      stateForRig.duration=state.weaponEnd-state.weaponStart;
      stateForRig.progress=Math.min(1,stateForRig.elapsed/stateForRig.duration);
    }
    stateForRig.showOriginalRifle=key==='original';
    stateForRig.aimOriginalRifle=key==='original'&&state.mode!=='idle';
    changeForm?.(state,active);
    rig.updateArchiveEquipment?.(stateForRig);

    grenadeActive=id==='sinanju'&&['launcher','grenade'].includes(held);
    if(grenadeActive){
      grenade??=makeArchiveGun('sinanju-grenade');
      // A subsequent frame attaches an accessory whose GLB just finished loading.
      grenade.visible=mountGrenade(rig,grenade);
    }else if(grenade)grenade.visible=false;

    const t=Math.min(1,Math.max(0,stateForRig.progress||0));
    if(mounts){
      const opened=held==='gatling'&&state.mode!=='idle';
      for(const {mount,gun} of mounts){
        mount.visible=opened;
        if(opened){
          gun.position.z=-.18+.26*Math.min(1,t*6);
          gun.rotation.z=t*Math.PI*9;
        }
      }
    }
    const jaws=active?.userData.jaws;
    if(jaws){
      const spread=state.mode==='special' ? Math.min(1,t*5) : state.mode==='ranged' ? Math.sin(Math.PI*t)*.64 : 0;
      jaws[0].position.set(0,-.095+.185*spread,.22*spread);
      jaws[1].position.set(0,.090-.155*spread,.22*spread);
      active.userData.muzzle.z=2.04+.22*spread;
    }
  }

  function heldMuzzle(out) {
    if(grenadeActive&&grenade?.visible)return grenade.localToWorld(out.copy(grenade.userData.muzzle));
    if(active?.userData.muzzle)return active.localToWorld(out.copy(active.userData.muzzle));
    return rig.archiveArmor?.muzzle(out) || null;
  }
  function mount(out,source='hand',side=-1,slot=0) {
    if(source==='hand'||source==='both'&&side<0)return heldMuzzle(out);
    if(source==='forearm'&&mounts) {
      const tip=mounts[side>0?1:0].gun;
      return tip.localToWorld(out.copy(tip.userData.muzzle));
    }
    return rig.archiveArmor?.hardpoint?.(out,source,side,slot) || null;
  }
  return {
    update,mount,
    muzzle(out){
      return heldMuzzle(out) || mount(out,'forearm',-1) || right.localToWorld(out.set(0,.06,1.32));
    },
    edge(out,side,tip,emitter){
      if(emitter){
        const beam=active?.getObjectByName(emitter);
        if(!beam?.visible)return null;
        return beam.getObjectByName(tip?'tip':'base').getWorldPosition(out);
      }
      const node=side==='L'?left:right;
      const item=side==='L'&&leftAxe?.visible?leftAxe:side==='L'&&leftItem?.visible?leftItem:active?.parent===node?active:null;
      const end=item?.userData[tip?'edgeTip':'edgeBase'];
      return end?item.localToWorld(out.copy(end)):node.localToWorld(out.set(0,0,tip?.21:.02));
    },
  };
}
