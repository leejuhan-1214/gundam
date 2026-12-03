// Denim and Gene share one rig in the published game. Assign their individual
// castings when the stage or a co-op snapshot supplies the pilot's identity.
import {Commanders as NativeCommanders} from 'dwg-original/src/game/commander.js?native';
export * from 'dwg-original/src/game/commander.js?native';

const variants = new WeakMap();
function pilotFrame(def, id) {
  let pair = variants.get(def);
  if (!pair) variants.set(def, pair = new Map());
  if (!pair.has(id)) pair.set(id, {...def, armorId:id, _geoms:undefined, _order:undefined});
  return pair.get(id);
}

export class Commanders extends NativeCommanders {
  add(config) {
    if (config.name === 'denim' || config.name === 'gene') {
      return super.add({...config, unit:config.name, def:pilotFrame(config.def, config.name)});
    }
    if (config.name === 'captain') return super.add({...config, unit:'captain'});
    return super.add(config);
  }
}
