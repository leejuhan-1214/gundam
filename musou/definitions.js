// Wrap the published model factories so all game, training and network spawns keep their native rigs.
import {gundamDef as gundamSuit, gundamWeapons as gundamGear} from 'dwg-original/src/models/gundam.js?native';
export * from 'dwg-original/src/models/gundam.js?native';
import {guncannonDef as guncannonSuit, guncannonWeapons as guncannonGear} from 'dwg-original/src/models/guncannon.js?native';
export * from 'dwg-original/src/models/guncannon.js?native';
import {guntankDef as guntankSuit} from 'dwg-original/src/models/guntank.js?native';
export * from 'dwg-original/src/models/guntank.js?native';
import {ballDef as ballSuit} from 'dwg-original/src/models/ball.js?native';
export * from 'dwg-original/src/models/ball.js?native';
import {gmDef as gmSuit} from 'dwg-original/src/models/gm.js?native';
export * from 'dwg-original/src/models/gm.js?native';
import {zakuDef as zakuSuit, charDef as redSuit, commanderDef as officerSuit, captainDef as leaderSuit} from 'dwg-original/src/models/zaku.js?native';
export * from 'dwg-original/src/models/zaku.js?native';
import {hasArchiveAsset,makeArchiveFrame} from './archive-rig.js';

function armor(factory, id) {
  return (...args) => {
    const def = factory(...args);
    def.armorId = id;
    return def;
  };
}

function equipment(factory, id) {
  return (...args) => {
    const kit = factory(...args);
    for (const [part, model] of Object.entries(kit)) model.armorEquipment = {id, part};
    return kit;
  };
}

export const gundamDef = armor(gundamSuit, 'gundam');
export const guncannonDef = armor(guncannonSuit, 'guncannon');
export const guntankDef = armor(guntankSuit, 'guntank');
export const ballDef = armor(ballSuit, 'ball');
export const gmDef = armor(gmSuit, 'gm');
export const zakuDef = armor(zakuSuit, 'zaku');
export const charDef = armor(redSuit, 'char');
export const commanderDef = armor(officerSuit, 'commander');
export const captainDef = armor(leaderSuit, 'captain');

const assaultFrames = new Map();
let officerFrame;
const archiveFrames = new Map();
let archiveBase;

export function archiveDef(id) {
  if (!archiveFrames.has(id)) {
    if (hasArchiveAsset(id)) archiveFrames.set(id,makeArchiveFrame(id));
    else {
      // Each game-made kit owns its adjusted pivots. The published Gundam's
      // bind pose and the other archive kits keep their own coordinates.
      archiveBase ??= gundamSuit();
      const parts = Object.fromEntries(Object.entries(archiveBase.parts).map(([n,p]) =>
        [n,{...p,pivot:p.pivot.slice()}]));
      archiveFrames.set(id,{...archiveBase,parts,armorId:id,archiveKit:true,_geoms:undefined,_order:undefined});
    }
  }
  return archiveFrames.get(id);
}

// The restored assault suits replace the commander's pivots when their armor
// is first fitted. Each design owns its pivots; each actor owns its pose.
export function assaultDef(id) {
  if (!assaultFrames.has(id)) {
    officerFrame ??= commanderDef();
    const parts = Object.fromEntries(Object.entries(officerFrame.parts).map(([name, part]) =>
      [name, {...part, pivot: part.pivot.slice()}]));
    assaultFrames.set(id, {...officerFrame, parts, armorId: id, _geoms: undefined, _order: undefined});
  }
  return assaultFrames.get(id);
}

export const gundamWeapons = equipment(gundamGear, 'gundam');
export const guncannonWeapons = equipment(guncannonGear, 'guncannon');
