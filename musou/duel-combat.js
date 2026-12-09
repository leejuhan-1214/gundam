import {suitInfo} from './roster.js';

// The campaign weapons share officer hit volumes, tracking and hit-window IDs.
// Give each pilot exactly one such target while their moves or ordnance advance.
const weapons = ['beams', 'rockets', 'missiles', 'shells'];

export class DuelCombat {
  constructor(game) {
    this.game = game;
    this.targets = new WeakMap();
    this.units = new WeakSet();
    const shots = game.projectiles;
    const advance = shots.update.bind(shots);
    shots.update = dt => {
      if (!weapons.some(key => shots[key].length)) return;
      const banks = game.players.map(() => ({}));
      for (const key of weapons) {
        for (const bank of banks) bank[key] = [];
        for (const shot of shots[key]) {
          const slot = game.players.indexOf(shot.owner);
          if (slot >= 0) banks[slot][key].push(shot);
        }
      }
      try {
        for (const [slot, bank] of banks.entries()) {
          if (!weapons.some(key => bank[key].length)) continue;
          Object.assign(shots, bank);
          this.against(game.players[slot], () => advance(dt));
        }
      } finally {
        for (const key of weapons) shots[key] = banks.flatMap(bank => bank[key]);
      }
    };
  }

  target(unit) {
    let target = this.targets.get(unit);
    if (target) return target;
    const hits = new Set();
    target = {
      pos: unit.pos, rig: unit.rig, radius: unit.radius,
      netId: this.game.players.indexOf(unit) + 1,
      cfg: {title: suitInfo(unit.suit.id).unitShort},
      get alive() { return unit.alive; },
      get hp() { return unit.hp; },
      get state() { return unit.state; },
      damage: (amount, push, lift, x, z, id, options = {}) => {
        if (this.game.stage.phase !== 'fight' || hits.has(id)) return false;
        // Repeated checks inside one contact window (and piercing beams) count once.
        // A dodge through the window also consumes it.
        hits.add(id);
        return unit.takeHit(amount, x, z, lift >= 7 || push >= 12,
          options.tap ? 'bullet' : 'melee');
      },
    };
    this.targets.set(unit, target);
    return target;
  }

  opponent(unit) {
    const other = this.game.players.find(p => p !== unit);
    return other && this.target(other);
  }

  against(unit, run) {
    const officers = this.game.commanders;
    const list = officers.list;
    const opponent = this.opponent(unit);
    officers.list = opponent ? [opponent] : [];
    try { return run(); }
    finally { officers.list = list; }
  }

  prepare(unit) {
    this.targets.delete(unit);
    if (this.units.has(unit)) return;
    this.units.add(unit);
    unit.startIntro = (x = 0, z = 0) => unit.deployOnGround(x, z);
    const update = unit.update.bind(unit);
    unit.update = (dt, act, input) => this.against(unit, () => update(dt, act, input));
  }
}
