const aliases = {zaku2:'zaku', zaku2c:'commander', zaku2s:'char'};
const portraits = ['gundam','guncannon','guntank','ball','gm','deltaplus','f91','x1kai','sazabi','zaku','captain','commander','denim','gene','char'];
const cardVersion = '145ece3a5949';
export const UNITS = [...portraits, ...Object.keys(aliases)];

export function unitSprite(id) {
  const design = aliases[id] ?? id;
  if (!portraits.includes(design)) return '';
  const image = new URL('./cards/' + design + '.webp', import.meta.url);
  image.searchParams.set('v', cardVersion);
  return image.href;
}

export function unitImg(id, cls) {
  const src = unitSprite(id);
  return src ? '<img class="' + cls + '" src="' + src + '" alt="">' : '';
}
