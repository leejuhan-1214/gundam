import * as THREE from 'three';
import {loadRxArmor} from './rx-armor.js';
import {loadSupportArmor} from './support-armor.js';
import {loadZeonArmor} from './zeon-armor.js';
import {buildRosterGeometry} from './roster-armor.js';

const makers = new Map();
let prepared;

export function prepareMusouModels() {
  prepared ??= Promise.all([loadRxArmor(THREE), loadSupportArmor(THREE), loadZeonArmor(THREE)]).then(([rx, support, zeon]) => {
    makers.set('gundam', rx);
    for (const id of ['guncannon', 'guntank']) makers.set(id, support);
    for (const id of ['zaku', 'captain', 'commander', 'char']) makers.set(id, zeon);
    for (const id of ['ball', 'gm', 'deltaplus', 'f91', 'x1kai', 'sazabi']) {
      makers.set(id, def => buildRosterGeometry(THREE, def, id));
    }
  });
  return prepared;
}

export function armorProvider(def) {
  return makers.get(def.armorId);
}

export function equipmentProvider(id) {
  return makers.get(id)?.equipment;
}
