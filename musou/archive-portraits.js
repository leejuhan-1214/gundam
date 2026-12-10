import {pilotFor} from './pilots.js';
import {portrait as nativePortrait, renderingFor as nativeRendering} from 'dwg-original/src/ui/portraits.js?native';
import {unitSprite} from './insignia.js';
export * from 'dwg-original/src/ui/portraits.js?native';

// For a pilot without a portrait sheet, the radio shows the transmitting suit.
export function portrait(name,...options){
  if(name?.startsWith('pilot-'))return pilotFor(name.slice(6))?.image || unitSprite(name.slice(6));
  return name?.startsWith('comm-') ? unitSprite(name.slice(5)) : nativePortrait(name,...options);
}
export function renderingFor(name){
  return (name?.startsWith('comm-') || name?.startsWith('pilot-')) ? 'auto' : nativeRendering(name);
}
