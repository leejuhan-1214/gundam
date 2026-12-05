import * as THREE from 'three';
import {loadRxArmor} from './rx-armor.js';
import {loadSupportArmor} from './support-armor.js';
import {loadZeonArmor} from './zeon-armor.js';
import {buildRosterGeometry} from './roster-armor.js';
import {prepareCloseEnemies} from './legacy-amphibious.js';
import {prepareHeavyEnemies} from './legacy-heavy.js';
import {prepareArchiveJoints} from './archive-rig.js';
import {archiveUCIds, buildArchiveUC, updateArchiveUCEquipment} from './archive-uc-frames.js';
import {AU_FRAME_IDS, buildAUFrame, updateAUEquipment} from './archive-au-frames.js';

const makers = new Map();
let prepared;

async function loadModels() {
  const [rx, support, zeon, close, heavy] = await Promise.all([
    loadRxArmor(THREE), loadSupportArmor(THREE), loadZeonArmor(THREE),
    prepareCloseEnemies(THREE), prepareHeavyEnemies(THREE), prepareArchiveJoints()
  ]);
  makers.set('gundam', rx);
  for (const id of ['guncannon','guntank']) makers.set(id, support);
  for (const id of ['zaku','captain','commander','char']) makers.set(id, zeon);
  for (const id of ['ball','gm']) makers.set(id, def => buildRosterGeometry(THREE, def, id));
  for (const id of ['gouf','zgok','char-zgok']) makers.set(id, close);
  for (const id of ['dom','rickdom']) makers.set(id, heavy);
  for (const id of archiveUCIds) makers.set(id, def => buildArchiveUC(THREE,def,id));
  for (const id of AU_FRAME_IDS) makers.set(id, def => buildAUFrame(THREE,def,id));
}


export function archiveKitAnimation(id) {
  if (archiveUCIds.includes(id)) return updateArchiveUCEquipment;
  if (AU_FRAME_IDS.has(id)) return updateAUEquipment;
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
