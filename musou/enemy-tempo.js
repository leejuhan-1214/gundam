import {Crowd as NativeCrowd} from 'dwg-original/src/game/crowd.js?native';
export * from 'dwg-original/src/game/crowd.js?native';

// Arbitration still limits simultaneous attackers. Once a swing or burst finishes,
// the same soldier is eligible for the next attack on the next simulation tick.
export class Crowd extends NativeCrowd {
  spawn(...args) {
    const soldier = super.spawn(...args);
    if (soldier && this.team === 'zeon') {
      soldier.cd = 0;
      soldier.think = 0;
    }
    return soldier;
  }
  releaseToken(soldier) {
    super.releaseToken(soldier);
    if (this.team === 'zeon' && (soldier.state === 'strike' || soldier.state === 'fire')) {
      (this.finishedAttacks ??= new Set()).add(soldier);
    }
  }
  update(dt) {
    if (this.team === 'zeon') {
      this.nextVolley = this.game.time;
      this.feintUntil = 0;
    }
    super.update(dt);
    for (const soldier of this.finishedAttacks || []) {
      if (soldier.state === 'idle') {
        soldier.cd = 0;
        soldier.think = 0;
      }
    }
    this.finishedAttacks?.clear();
  }
}
