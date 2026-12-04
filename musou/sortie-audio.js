import {Audio as PositionalAudio} from 'dwg-original/src/audio/audio.js?native';
import {gunfire} from './gun-bank.js';
import {prepareSoundtrack} from './score-player.js';

export class Audio extends PositionalAudio {
  constructor() {
    super();
    prepareSoundtrack();
  }

  init() {
    if (this.ctx) return;
    super.init();
    this.score?.setMuted(this.muted);
  }

  toggleMute() {
    const muted = super.toggleMute();
    this.score?.setMuted(muted);
    return muted;
  }

  play(name, options) {
    if (gunfire.has(name)) super.play(name, options);
  }

  // Only gun discharges use the spatial effects bus.
  initLoops() {}
  loops() {}
  duckMusic() {}

  // The album keeps its place across scene changes and result screens.
  stopMusic() { this.current = null; }
  stinger() { this.current = null; }
}
