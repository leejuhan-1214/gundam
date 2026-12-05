import {archiveUnits, archiveUnitById} from './archive-index.js';

const aliases = {zaku2:'zaku', zaku2c:'commander', zaku2s:'char'};
const portraits = ['gundam','guncannon','guntank','ball','gm','zaku','captain','commander','denim','gene','char','gouf','zgok','char-zgok','dom','rickdom'];
const cardVersion = 'fd9d84f03d9f';
export const UNITS = [...portraits, ...Object.keys(aliases), ...archiveUnits.map(unit=>unit.id)];

export function unitSprite(id) {
  if (archiveUnitById.has(id)) return new URL('./cards/archive/' + id + '.webp?v=caeec764e42b', import.meta.url).href;
  const design = aliases[id] ?? id;
  if (!portraits.includes(design)) return '';
  const image = new URL('./cards/' + design + '.webp', import.meta.url);
  image.searchParams.set('v', design === 'gm' ? 'a37051d04f5a' : cardVersion);
  return image.href;
}

export function unitImg(id, cls) {
  if(cls==='sc-suit' && archiveUnitById.has(id)) return '';
  const src = unitSprite(id);
  return src ? '<img class="' + cls + '" src="' + src + '" alt="">' : '';
}
