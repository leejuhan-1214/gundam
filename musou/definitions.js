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
import {deltaplusDef as deltaplusSuit, deltaplusWeapons as deltaplusGear} from 'dwg-original/src/models/deltaplus.js?native';
export * from 'dwg-original/src/models/deltaplus.js?native';
import {f91Def as f91Suit, f91Weapons as f91Gear} from 'dwg-original/src/models/f91.js?native';
export * from 'dwg-original/src/models/f91.js?native';
import {x1kaiDef as x1kaiSuit, x1kaiWeapons as x1kaiGear} from 'dwg-original/src/models/x1kai.js?native';
export * from 'dwg-original/src/models/x1kai.js?native';
import {sazabiDef as sazabiSuit, sazabiWeapons as sazabiGear} from 'dwg-original/src/models/sazabi.js?native';
export * from 'dwg-original/src/models/sazabi.js?native';
import {zakuDef as zakuSuit, charDef as redSuit, commanderDef as officerSuit, captainDef as leaderSuit} from 'dwg-original/src/models/zaku.js?native';
export * from 'dwg-original/src/models/zaku.js?native';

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
export const deltaplusDef = armor(deltaplusSuit, 'deltaplus');
export const f91Def = armor(f91Suit, 'f91');
export const x1kaiDef = armor(x1kaiSuit, 'x1kai');
export const sazabiDef = armor(sazabiSuit, 'sazabi');
export const zakuDef = armor(zakuSuit, 'zaku');
export const charDef = armor(redSuit, 'char');
export const commanderDef = armor(officerSuit, 'commander');
export const captainDef = armor(leaderSuit, 'captain');

export const gundamWeapons = equipment(gundamGear, 'gundam');
export const guncannonWeapons = equipment(guncannonGear, 'guncannon');
export const deltaplusWeapons = equipment(deltaplusGear, 'deltaplus');
export const f91Weapons = equipment(f91Gear, 'f91');
export const x1kaiWeapons = equipment(x1kaiGear, 'x1kai');
export const sazabiWeapons = equipment(sazabiGear, 'sazabi');
