// This private copy of the upstream recipe module exclusively serves the gun bank.
// Its renderer enumerates RECIPES, so it only allocates variations of these shots.
import {RECIPES, renderBank} from 'dwg-original/src/audio/sfx.js?gunfire';
export {renderBank};
export const gunfire = new Set(['rifle', 'cshot', 'mg', 'spray', 'spray_cs', 'bazooka', 'cannon', 'bcannon']);
for (const name of Object.keys(RECIPES)) {
  if (!gunfire.has(name)) delete RECIPES[name];
}
