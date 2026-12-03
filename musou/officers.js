// Show the matching unit card in the boss gauge. The stage supplies the original
// shared commander model for Denim and Gene in both solo and co-op play.
import {Commanders as NativeCommanders} from 'dwg-original/src/game/commander.js?native';
export * from 'dwg-original/src/game/commander.js?native';

export class Commanders extends NativeCommanders {
  add(config) {
    if (['denim', 'gene', 'captain'].includes(config.name)) {
      return super.add({...config, unit:config.name});
    }
    return super.add(config);
  }
}
