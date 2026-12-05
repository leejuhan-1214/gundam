const aliases = {zaku2:'zaku', zaku2c:'commander', zaku2s:'char'};
const portraits = ['gundam','guncannon','guntank','ball','gm','zaku','captain','commander','denim','gene','char','gouf','zgok','char-zgok','dom','rickdom'];
const cardVersion = 'fd9d84f03d9f';
export const UNITS = [...portraits, ...Object.keys(aliases)];

export function unitSprite(id) {
  const design = aliases[id] ?? id;
  if (!portraits.includes(design)) return '';
  const image = new URL('./cards/' + design + '.webp', import.meta.url);
  image.searchParams.set('v', design === 'gm' ? 'a37051d04f5a' : cardVersion);
  return image.href;
}

export function unitImg(id, cls) {
  const src = unitSprite(id);
  return src ? '<img class="' + cls + '" src="' + src + '" alt="">' : '';
}
