import {RigObject as NativeRig, InstancedRig as NativeCrowd, partGeoms as nativeParts} from 'dwg-original/src/core/rig.js?native';
import {crowdWalkPoses, levelInstance, soleDepth} from './footing.js';
import {armorProvider, archiveKitAnimation} from './models.js';
import {bindArchiveArmor} from './archive-rig.js';
export * from 'dwg-original/src/core/rig.js?native';

const fitted = new WeakSet();
function applyAtlas(def, material) {
  const part = Object.values(def._geoms).find(section => section.solid?.userData.armorMap);
  if (part) {
    material.map = part.solid.userData.armorMap;
    material.needsUpdate = true;
  }
}

export function partGeoms(def) {
  if (def.archiveModel) return def._geoms;
  const make = armorProvider(def);
  if (!make) return nativeParts(def);
  if (fitted.has(def)) return def._geoms;
  const replacement = make(def, def.armorId);
  if (!replacement) throw new Error('Missing model for ' + def.armorId);
  const ordered = new Set();
  function parentFirst(name) {
    if (ordered.has(name)) return;
    const parent = def.parts[name].parent;
    if (parent) parentFirst(parent);
    ordered.add(name);
  }
  for (const name of Object.keys(def.parts)) {
    parentFirst(name);
    if (!replacement[name]) replacement[name] = {solid: null, glow: null};
  }
  def._order = [...ordered];
  def._geoms = replacement;
  fitted.add(def);
  return replacement;
}

export class RigObject extends NativeRig {
  constructor(def, options) {
    partGeoms(def);
    super(def, options);
    this.boots=[this.nodes.footR,this.nodes.footL].filter(Boolean);
    this.soleDepth=soleDepth(def);
    applyAtlas(def, this.solidMat);
    if (def.archiveModel) this.archiveArmor=bindArchiveArmor(this,options?.shadows ?? true);
    else armorProvider(def)?.applyPaint?.(this);
    if (def.archiveKit) {
      this.animateKit=archiveKitAnimation(def.armorId);
      this.updateArchiveEquipment({mode:'idle',progress:0,moving:false});
    }
  }
  applyPose(pose) {
    super.applyPose(pose);
    this.poseGroundFeet?.();
  }
  updateArchiveEquipment(state) {
    this.animateKit?.(this,state);
    this.archiveArmor?.equipment(state);
  }
  setFlash(value,color=0xffffff) {
    super.setFlash(value,color);
    this.archiveArmor?.flash(value,color);
  }
}

export class InstancedRig extends NativeCrowd {
  constructor(def, max, scene) {
    partGeoms(def);
    super(def, max, scene);
    applyAtlas(def, this.mat);
    this.soleDepth=soleDepth(def);
    this.boots=this.parts.filter(p=>(p.name==='footL'||p.name==='footR')&&p.solid);
  }
  set(i,x,y,z,yaw,scale,pose,hide,cr,cg,cb,fade) {
    super.set(i,x,y,z,yaw,scale,pose,hide,cr,cg,cb,fade);
    if (crowdWalkPoses.delete(pose) && hide!==-1) levelInstance(this,i,y,scale);
  }
}
