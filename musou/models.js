import * as THREE from 'three';
import {buildFederation, federationGear} from './design-federation.js';
import {buildArtillery, artilleryGear} from './design-artillery.js';
import {buildSpecialists, specialistsGear} from './design-specialists.js';
import {buildSazabi, sazabiGear} from './design-sazabi.js';
import {buildZeon} from './design-zeon.js';

const models = new Map(), gear = new Map();

function family(ids, build, equipment) {
  for (const id of ids) {
    models.set(id, def => build(THREE, def, id));
    if (equipment) gear.set(id, part => equipment(THREE, id, part));
  }
}
family(['gundam','gm'], buildFederation, federationGear);
family(['guncannon','guntank','ball'], buildArtillery, artilleryGear);
family(['deltaplus','f91','x1kai'], buildSpecialists, specialistsGear);
family(['sazabi'], buildSazabi, sazabiGear);
family(['zaku','captain','commander','denim','gene','char'], buildZeon);

export function armorProvider(def) { return models.get(def.armorId); }
export function equipmentProvider(id) { return gear.get(id); }
