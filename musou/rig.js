import {RigObject as NativeRig, InstancedRig as NativeCrowd, partGeoms as nativeParts} from 'dwg-original/src/core/rig.js?native';
import {armorProvider} from './models.js';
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
    applyAtlas(def, this.solidMat);
    armorProvider(def)?.applyPaint?.(this);
  }
}

export class InstancedRig extends NativeCrowd {
  constructor(def, max, scene) {
    partGeoms(def);
    super(def, max, scene);
    applyAtlas(def, this.mat);
  }
}
