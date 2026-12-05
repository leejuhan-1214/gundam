// Game-rig adaptations of the eight creator-viewer exhibits, not copies of
// their non-downloadable geometry. The original creator URLs are in archive-index.
import {casting} from './roster-armor.js';
import {AU_FRAME_IDS,paintFor,drawAUShell} from './archive-au-shells.js';
import {drawAUEquipment,bitCount,bitSocket} from './archive-au-equipment.js';
export {AU_FRAME_IDS};

const winged=new Set(['deathscythe-hell','wing-zero-ew','aile-strike','infinite-justice']);
const cache=new WeakMap();
function configure(def,id){
  const r=def.R||1;
  function socket(name,parent,pivot){
    def.parts[name]={parent,pivot:pivot.map(v=>v*r),model:null};
  }
  socket('hand','fArmR',[0,-5.56,0]);
  socket('handL','fArmL',[0,-5.56,0]);
  for(const [side,s] of [['R',-1],['L',1]]){
    socket('foot'+side,'shin'+side,[0,-9.81,0]);
    if(winged.has(id))socket('archiveWing'+side,'torso',[s*1.75,5.55,-3.0]);
    if(id==='wing-zero-ew'||id==='deathscythe-hell')socket('archiveInner'+side,'torso',[s*.88,4.05,-3.5]);
    if(id==='heavyarms-kai-ew'){
      socket('archiveGatling'+side,side==='L'?'handL':'hand',[0,0,0]);
      socket('archiveDoor'+side,'torso',[s*.65,5.42,2.51]);
    }
    if(id==='infinite-justice')socket('archiveHipBlade'+side,'shin'+side,[s*1.11,.35,1.45]);
    if(id==='vidar')socket('archiveMag'+side,'hips',[s*3.73,.12,-.79]);
  }
  if(id!=='heavyarms-kai-ew'){
    socket('archiveBladeR','hand',[0,0,0]);
    if(id!=='deathscythe-hell')socket('archiveGunR','hand',[0,0,0]);
  }
  if(id==='wing-zero-ew')socket('archiveGunL','handL',[0,0,0]);
  if(id==='infinite-justice')socket('archiveBladeL','handL',[0,0,0]);
  if(['aile-strike','infinite-justice','astray-red-frame'].includes(id))socket('archiveShield','fArmL',[1.82,-3.18,0]);
  if(id==='astray-red-frame')socket('archiveScabbard','hips',[3.54,-.27,-1.13]);
  if(id==='aerial'){
    socket('archiveBitMount','fArmL',[1.85,-3.15,0]);
    for(let i=0;i<bitCount;i++)socket('archiveBit'+i,'archiveBitMount',bitSocket(i));
  }
}
export function buildAUFrame(T,def,id=def.armorId){
  if(!AU_FRAME_IDS.has(id))return null;
  const prev=cache.get(def);
  if(prev)return prev;
  configure(def,id);
  const result={},p=paintFor(id),unit=def.scale*(def.R||1);
  for(const name of Object.keys(def.parts)){
    const a=casting(T,unit);
    if(name.startsWith('archive')){
      if(name!=='archiveBitMount')drawAUEquipment(a,name,id,p);
    }else drawAUShell(a,name,id,p);
    result[name]=a.end();
  }
  cache.set(def,result);
  return result;
}

function display(nodes,name,on){if(nodes[name])nodes[name].visible=on;}
function deployBits(rig,progress){
  const n=rig.nodes, mount=n.archiveBitMount, torso=n.torso;
  const unit=rig.def.scale*(rig.def.R||1), amount=Math.sin(Math.PI*progress);
  const team=rig.root.userData;
  if(!team.auBitStarts)team.auBitStarts=Array.from({length:bitCount},(_,i)=>n['archiveBit'+i].position.clone());
  mount.rotation.y=1.23;
  for(let i=0;i<bitCount;i++){
    const bit=n['archiveBit'+i],start=team.auBitStarts[i];
    if(amount<.003){
      if(bit.parent!==mount)mount.add(bit);
      bit.position.copy(start);bit.rotation.set(0,0,0);
      continue;
    }
    if(bit.parent!==torso)torso.add(bit);
    // Between the palm shield and the firing fan, interpolate in the torso's
    // coordinate system so the bits stay in formation as the arms strike.
    bit.position.copy(start);mount.localToWorld(bit.position);torso.worldToLocal(bit.position);
    const bearing=i*2*Math.PI/bitCount+progress*2.7;
    bit.position.x+=(Math.cos(bearing)*12.6*unit-bit.position.x)*amount;
    bit.position.y+=((Math.sin(bearing)*8.5+6)*unit-bit.position.y)*amount;
    bit.position.z+=((Math.sin(bearing*2)*3.8+4.8)*unit-bit.position.z)*amount;
    bit.rotation.set(-.34*amount,1.23*(1-amount),-Math.cos(bearing)*amount*.38);
  }
}
export function updateAUEquipment(rig,state={}){
  const n=rig.nodes,id=rig.def.armorId;
  if(!AU_FRAME_IDS.has(id))return;
  const mode=state.mode||'idle',special=mode==='special',idle=mode==='idle';
  const q=Number.isFinite(state.progress)?Math.max(0,Math.min(1,state.progress)):0;
  const ranged=mode==='ranged'||['rifle','sniper','gatling','cannon','launcher'].includes(state.weapon);
  const gunFirst=id==='aerial'||id==='wing-zero-ew'||id==='aile-strike'||id==='infinite-justice';
  // A weapon persists into neutral. Directly tapping from one attack into
  // another replaces the item on the same wrist on the next rendered pose.
  const memory=rig.root.userData;
  if(special)memory.auGun=['wing-zero-ew','aerial','heavyarms-kai-ew'].includes(id);
  else if(!idle||state.weapon)memory.auGun=ranged;
  const useGun=memory.auGun??gunFirst;
  display(n,'archiveGunR',useGun);display(n,'archiveGunL',useGun);
  display(n,'archiveBladeR',id==='deathscythe-hell'||!useGun);
  display(n,'archiveBladeL',!useGun);
  if(n.archiveShield)n.archiveShield.rotation.y=1.23;
  const open=special?Math.sin(Math.PI*q):0;
  for(const [s,side] of [[1,'L'],[-1,'R']]){
    const wing=n['archiveWing'+side],inner=n['archiveInner'+side],lid=n['archiveDoor'+side],blade=n['archiveHipBlade'+side];
    if(wing){
      const fold=id==='deathscythe-hell' ? .64 : id==='wing-zero-ew' ? .39 : .29;
      wing.rotation.set(-.05-(state.moving ? .15 : 0)-open*.14,s*fold*(1-.90*open),s*(.06+open*.17));
    }
    if(inner)inner.rotation.set(-.31,s*(.76-open*.30),s*(-.38+open*.12));
    if(lid)lid.rotation.x=-1.70*(special?open:ranged ? .88 : .07);
    if(blade)blade.visible=special||state.weapon==='heel';
  }
  if(n.archiveBitMount)deployBits(rig,special?q:0);
}

// Sample the actual blade and barrel castings for trails and projectiles.
// Local values below are the same design units as archive-au-equipment.
export function archiveAUPoint(rig,kind,side,out){
  const n=rig.nodes,id=rig.def.armorId;
  if(!AU_FRAME_IDS.has(id))return null;
  const scale=rig.def.scale*(rig.def.R||1);
  let node, x=0, y=0, z;
  if(kind==='muzzle'){
    if(id==='deathscythe-hell'){
      node=n.head;x=side==='R'?-.99:.99;y=2.77;z=1.30;
    }else if(id==='heavyarms-kai-ew'){
      node=n['archiveGatling'+side];x=(side==='R'?-1:1)*1.54;y=.66;z=13.51;
    }else {
      node=n['archiveGun'+side];
      y=1;z=id==='wing-zero-ew'?18.65:12.05;
    }
  }else if(kind==='edgeTip'||kind==='edgeBase'){
    const tip=kind==='edgeTip';
    node=n['archiveBlade'+side];
    if(id==='deathscythe-hell'){x=tip?-11.52:0;z=tip?4.71:11.35;}
    else if(id==='astray-red-frame'){x=tip?-1.16:0;z=tip?17.16:1.76;}
    else if(id==='vidar')z=tip?15.70:1.50;
    else z=tip?13.70:1.55;
  }
  if(!node||z===undefined)return null;
  return node.localToWorld(out.set(x*scale,y*scale,z*scale));
}
