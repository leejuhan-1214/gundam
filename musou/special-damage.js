import { Combat as NativeCombat } from 'dwg-original/src/game/combat.js?native';
import { Projectiles as NativeProjectiles } from 'dwg-original/src/game/projectiles.js?native';

const specialDamage = 0.6;

export function attackDamageScale(owner) {
  return owner.resolvingSpecial ? specialDamage : 1;
}

export class Combat extends NativeCombat {
  dmgMul(owner) {
    return super.dmgMul(owner) * attackDamageScale(owner);
  }
}

export class Projectiles extends NativeProjectiles {
  // The engine passes each projectile's own position object to its explosion.
  // Remember the attack at launch, even if the pilot changes moves before impact.
  specialTankRounds = new WeakSet();

  heroBeam(owner, from, direction, options) {
    super.heroBeam(owner, from, direction, options);
    this.beams.at(-1).dmg *= attackDamageScale(owner);
  }

  shell(owner, from, direction, options) {
    const count = this.rockets.length;
    super.shell(owner, from, direction, options);
    if (owner.resolvingSpecial && this.rockets.length > count) {
      const round = this.rockets[count];
      round.o = {...round.o, dmg: round.o.dmg * specialDamage};
    }
  }

  tankMissile(owner, from, direction, target) {
    const count = this.missiles.length;
    super.tankMissile(owner, from, direction, target);
    if (owner.resolvingSpecial && this.missiles.length > count) {
      this.specialTankRounds.add(this.missiles[count].p);
    }
  }

  tankShell(owner, from, point) {
    super.tankShell(owner, from, point);
    if (owner.resolvingSpecial) this.specialTankRounds.add(this.shells.at(-1).p);
  }

  blast(owner, point, radius, damage, ...impact) {
    const scale = this.specialTankRounds.has(point) ? specialDamage : 1;
    super.blast(owner, point, radius, damage * scale, ...impact);
  }
}
