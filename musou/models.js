import * as THREE from 'three';
import {loadRxArmor} from './rx-armor.js';
import {loadSupportArmor} from './support-armor.js';
import {loadZeonArmor} from './zeon-armor.js';
import {buildRosterGeometry} from './roster-armor.js';
import {prepareCloseEnemies} from './legacy-amphibious.js';
import {prepareHeavyEnemies} from './legacy-heavy.js';
import {loadOrbitalArmor} from './orbital-armor.js';
import {prepareArchiveJoints} from './archive-rig.js';

const makers = new Map();
let prepared;

async function loadModels() {
  const [rx, support, zeon, close, heavy, orbital] = await Promise.all([
    loadRxArmor(THREE), loadSupportArmor(THREE), loadZeonArmor(THREE),
    prepareCloseEnemies(THREE), prepareHeavyEnemies(THREE), loadOrbitalArmor(), prepareArchiveJoints()
  ]);
  makers.set('gundam', rx);
  for (const id of ['guncannon','guntank']) makers.set(id, support);
  for (const id of ['zaku','captain','commander','char']) makers.set(id, zeon);
  for (const id of ['ball','gm']) makers.set(id, def => buildRosterGeometry(THREE, def, id));
  for (const id of ['gouf','zgok','char-zgok']) makers.set(id, close);
  for (const id of ['dom','rickdom']) makers.set(id, heavy);
  for (const id of ['zeong','gelgoog','char-gelgoog']) makers.set(id, orbital);
}

export function prepareMusouModels() {
  return prepared ??= loadModels();
}

export function armorProvider(def) {
  return makers.get(def.armorId);
}

export function equipmentProvider(id) {
  return makers.get(id)?.equipment;
}
