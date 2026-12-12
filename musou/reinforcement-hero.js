import * as T from 'three';
import {Hero, curve} from 'dwg-original/src/game/hero.js';
import {reinforcementCombos} from './reinforcement-combos.js';
import {reinforcementSpecials, specialTick, specialEvent} from './reinforcement-specials.js';
import {sightPoint} from './arm-motion.js';
import {Trail} from 'dwg-original/src/fx/fx.js';
import {ZeonTracers} from './zeon-tracers.js';
import {gunName} from './reinforcements/equipment.js';
import {units, guns, hoverSuits, closeKits} from './reinforcements/roster.js';

const donors = {
  impact: 'guncannon',
  cannon: 'guncannon',
  mace: 'gm',
  dragon: 'zgok',
  mg: 'zaku',
  wire: 'gm',
  remote: 'gm',
  claw: 'zgok',
  bazooka: 'zaku',
  beam: 'gm',
};

// The original MS-06S uses the Zaku pilot's complete move graph, including
// its firing cadence, repeat windows, stock scaling and aerial strafe.
function combatKit(unit, donor, gun) {
  if (unit.id === 'char-zaku') {
    class RedComet extends donor.cls {
      fire(shot) {
        this.firePulse = .18;
        return super.fire(shot);
      }
    }
    return {Pilot: RedComet, cfg: {...donor.cfg, id: unit.id}, guide: donor.guide, melee: '히트 호크'};
  }
  const combo = reinforcementCombos(unit, donor.cfg, gun);
  const specials = reinforcementSpecials(unit.id, donor.cfg.stance);
  const moves = {...combo.moves, ...specials.moves};
  const cfg = {...donor.cfg, id:unit.id, guns:['gun','rifle'], moves};
  const guide = [...combo.guide, ...specials.guide];
  class UnitPilot extends donor.cls {
    aimGun(shot = false) {
      // Aim the visible arms once per rendered pose. The donor can run this
      // hook several times per shot, which used to overwrite the shoulder
      // before its pose was retargeted onto a different skeleton.
      if (!this.externalModel) super.aimGun(shot);
    }
    // The original pilot still handles input and SP stocks. The new phases
    // supply their own flight and damage, independent of the donor's special.
    set spPower(value) { this.stockMultiplier = value; }
    get spPower() { return this.stockMultiplier ?? 1; }
    advanceSpecial(dt, act, dir, input) {
      Hero.prototype.updateMusou.call(this, dt, act, dir, input);
    }
    moveEvent(name, arg) {
      if (name === 'unit-special') specialEvent(this, arg);
      else super.moveEvent(name, arg);
    }
    onMoveTick(move, t, prev, dt) {
      super.onMoveTick(move, t, prev, dt);
      if (move.sp) specialTick(this, move, t, prev, dt);
      if (move.strafe) {
        const delta = curve(move.strafe, t) - curve(move.strafe, prev);
        const steps = Math.ceil(Math.abs(delta) / .34);
        for (let i = 0; i < steps; i++) {
          const x = this.pos.x + Math.cos(this.heading) * delta / steps;
          const z = this.pos.z - Math.sin(this.heading) * delta / steps;
          if (this.game.world.blocked(x, z, this.radius)) break;
          this.pos.x = x;
          this.pos.z = z;
        }
      }
    }
    fire(shot) {
      const g = this.game;
      this.firePulse = .18;
      this.shotSide = shot.side ?? 0;
      this.rig.root.position.copy(this.pos);
      this.rig.root.rotation.y = this.heading;
      const remote = shot.kind === 'remote';
      const from = remote && this.externalModel?.remoteMuzzle
        ? this.externalModel.remoteMuzzle(this.shotOrigin, shot.port)
        : this.muzzle(this.shotOrigin, this.shotSide);
      const reach = shot.kind === 'rail' ? 70 : 40;
      const enemy = this.aimAt(this.aimYaw, reach, remote ? Math.PI : 1.28);
      const target = enemy?.pos || enemy;
      const point = this.shotTarget;
      if (target) point.set(target.x, (target.y || 0) + 1.65, target.z);
      else {
        const d = this.move.isAir ? 11 : reach;
        point.set(this.pos.x + Math.sin(this.aimYaw)*d, this.move.isAir ? .45 : from.y,
          this.pos.z + Math.cos(this.aimYaw)*d);
      }
      const dir = this.shotLine.subVectors(point, from).normalize();
      if (shot.ang) dir.applyAxisAngle(T.Object3D.DEFAULT_UP, shot.ang);
      if (!remote) {
        this.gunAim ??= new T.Vector3();
        sightPoint(this, this.sight, point.x, point.y, point.z);
        this.gunAim.subVectors(this.sight, from).normalize();
      }
      const shell = shot.kind === 'shell', heavy = shot.heavy;
      const rounds = shot.kind === 'round' || shot.kind === 'mg';
      if (rounds) {
        (this.vulcan || this.bullets).fire(from, dir, {...shot, kind:'mg'});
      } else if (shell) {
        g.projectiles.shell(this, from, dir, {
          speed:60, fuse:.74, r:heavy ? 3.7 : 2.45, dmg:shot.dmg, kb:5, up:3,
          big:!!heavy, lite:!heavy, sound:'cboom',
        });
      } else {
        g.projectiles.heroBeam(this, from, dir, {
          dmg:shot.dmg, kb:heavy ? 6 : 2, up:heavy ? 3 : .5, w:heavy ? 1.42 : .78,
          r:heavy ? .94 : .58, speed:shot.kind === 'rail' ? 158 : 112, max:.5,
          pierce:shot.pierce, big:!!heavy,
        });
      }
      g.fx.muzzle(from, dir, rounds || shell ? 0xffb053 : 0xff99df, heavy || shell ? 1 : .48);
      g.audio.play(rounds ? 'mg' : shell ? 'bazooka' : 'rifle', {at:from, vol:heavy ? .7 : .44});
    }
  }
  return {Pilot: UnitPilot, cfg, guide, melee: combo.melee};
}

function pilotEntry(unit, donor) {
  const close = closeKits.has(unit.kit);
  const gun = gunName(unit.id, guns[unit.kit][0]);
  const {Pilot, cfg, guide, melee} = combatKit(unit, donor, gun);
  class CampaignPilot extends Pilot {
    constructor(game) {
      super(game);
      this.moves = cfg.moves;
      this.suit = {...this.suit, ...cfg, combatId: donor.id, pilot: donor.pilot, hover: hoverSuits.has(unit.id)};
      this.rig.body.visible = false;
      // The donor's skinned joint covers sit beside its body at the root.
      // They follow the hidden skeleton and float outside the replacement.
      const donorFrame = this.rig.root.getObjectByName('articulated-joint-frame');
      if (donorFrame) donorFrame.visible = false;
      // World-space trails and afterimages from the invisible donor do not
      // share the imported hand's transforms. Drop only those render objects.
      const trails = [this.trail, ...Object.values(this.trails || {})].filter(Boolean);
      const donorEffects = new Set([...trails.map((t) => t.mesh), this.ghosts].filter(Boolean));
      this.owned = this.owned.filter((o) => !donorEffects.has(o));
      for (const mesh of donorEffects) mesh.removeFromParent();
      this.shotOrigin = new T.Vector3();
      this.shotLine = new T.Vector3();
      this.shotTarget = new T.Vector3();
      this.sight = new T.Vector3();
      this.shotSide = 0;
      if (unit.id === 'titus') this.vulcan = new ZeonTracers(this);
      this.visualState = {
        id: unit.id,
        vx: 0,
        vz: 0,
        y: 0,
        yaw: 0,
        guard: false,
        shot: 0,
        swing: 0,
        combo: 0,
        volley: 0,
        pitch: 0,
      };
      this.loadModel().catch(() => {});
    }
    loadModel() {
      if (!this.modelReady)
        this.modelReady = import('./reinforcements/models.js')
          .then(({pilotModel}) => pilotModel(unit.id))
          .then((model) => {
            this.externalModel = model;
            const root = model.root;
            root.name = 'campaign-' + unit.id;
            root.traverse((n) => {
              if (n.isMesh) {
                n.castShadow = true;
                n.receiveShadow = true;
              }
            });
            this.rig.root.add(root);
            if (model.gear.blade) {
              this.edgeTrail = new Trail(this.scene, unit.id === 'arios' ? 0xafffad : 0xff83d3, 8);
              this.own(this.edgeTrail.mesh);
              this.edgeTrail.mesh.visible = false;
              if (!this.attached) this.edgeTrail.mesh.removeFromParent();
              this.edgeStart = new T.Vector3();
              this.edgeEnd = new T.Vector3();
            }
            this.drawModel(0);
            return model;
          })
          .catch((e) => {
            this.modelReady = null;
            throw e;
          });
      return this.modelReady;
    }
    muzzle(out, side) {
      if (!this.externalModel || !out?.isVector3) return super.muzzle(out, side);
      return this.externalModel.muzzle(out, typeof side === 'number' ? side : this.shotSide);
    }
    update(dt, act, input) {
      this.vulcan?.update(dt);
      super.update(dt, act, input);
    }
    reset() {
      super.reset();
      this.vulcan?.reset();
      this.remoteMelee = this.remoteAim = undefined;
      this.firePulse = 0;
      if (this.edgeTrail) {
        this.edgeTrail.hist.length = 0;
        this.edgeTrail.mesh.visible = false;
        this.edgeTrail.intensity = 0;
      }
    }
    drawModel(dt) {
      const m = this.externalModel;
      if (!m) return;
      const root = m.root,
        s = this.visualState,
        move = this.move,
        progress = move?.dur ? Math.min(1, Math.max(0, this.moveT / move.dur)) : 0;
      const inMove = this.state === 'attack' || this.state === 'musou',
        weapon = inMove && move ? this.weaponAt(move, this.moveT) : null,
        gunPhase = inMove && (weapon === 'gun' || weapon === 'rifle' ||
          (!weapon && (move?.rifle || move?.shot || (!move?.hits?.length && !!move?.shots?.length)))),
        plan = move?.performance,
        bits = unit.id === 'qubeley' && gunPhase && (plan
          ? plan.beats[Math.floor(this.moveT / plan.step)]?.kind === 'bits'
          : move?.remote && (move.shots.find(shot => shot.t >= this.moveT) || move.shots.at(-1))?.kind === 'remote'),
        melee = this.remoteMelee ?? (inMove && (weapon
          ? ['saber', 'dual', 'axe', 'hawk', 'claw', 'mace'].includes(weapon)
          : !gunPhase && (close || !!move?.hits?.length || !!move?.cuts?.length))),
        swing = unit.id === 'char-zaku' ? inMove && (close || !!move?.hits?.length || !!move?.cuts?.length) : melee;
      this.firePulse = Math.max(0, (this.firePulse || 0) - dt);
      Object.assign(s, {
        vx: this.remoteVisualVelocity?.[0] ?? this.vel.x,
        vz: this.remoteVisualVelocity?.[1] ?? this.vel.z,
        y: this.pos.y,
        yaw: this.heading,
        guard: this.state === 'braced',
        pitch: this.remoteAim?.[1] ?? Math.asin(T.MathUtils.clamp(this.gunAim?.y || 0, -1, 1)),
        aimYaw: this.remoteAim?.[0] ?? (this.gunAim ? Math.atan2(this.gunAim.x, this.gunAim.z) : (this.aimYaw ?? this.heading)),
        aiming: !melee && !!gunPhase && !bits,
        unarmed: weapon === 'claw',
        moving: ['move', 'air', 'sprint', 'boost'].includes(this.state),
        melee,
        intro: this.state === 'intro',
        progress,
        boost: this.state === 'boost' || this.flameK > 0.25,
        air: this.pos.y > 0.1,
        shot: this.firePulse,
        swing: swing ? 0.56 * (1 - progress) : 0,
        volley: this.state === 'musou' || (inMove && move?.remote) ? 1 : 0,
      });
      root.position.set(0, 0, 0);
      root.quaternion.copy(this.rig.body.quaternion);
      const hasFooting = m.pose(dt, this, s);
      if (this.state === 'intro') {
        root.position.y += this.pos.y + (this.sortieDeckHeight || 0) - m.floorY(true);
      } else if (!hasFooting && this.pos.y < 0.08) {
        const deck = this.rig.root.position.y;
        if (hoverSuits.has(unit.id) && this.state === 'move') {
          const clearance = 0.06 + 0.08 * Math.min(1, Math.hypot(s.vx, s.vz) / this.run);
          root.position.y += deck + clearance - m.floorY();
        } else {
          const down = this.state === 'down' || this.state === 'dead';
          root.position.y += Math.max(0, deck - m.floorY(down));
        }
      }
      root.updateWorldMatrix(true, true);
      if (this.edgeTrail) {
        const blade = m.gear.blade,
          t = this.edgeTrail;
        if (blade.visible && s.melee && dt > 0) {
          const base = blade.localToWorld(this.edgeStart.copy(blade.userData.edgeBase));
          const tip = blade.localToWorld(this.edgeEnd.copy(blade.userData.edgeTip));
          t.push(base, tip, true);
          t.mesh.visible = t.hist.length > 1;
        } else {
          t.hist.length = 0;
          t.intensity = 0;
          t.mesh.visible = false;
        }
      }
      const guard = this.shieldGuard?.shield;
      if (s.guard && guard) {
        if (!this.modelGuard) {
          this.modelGuard = guard.clone();
          this.rig.root.add(this.modelGuard);
          this.shieldBasis = new T.Matrix4();
          this.shieldAnchor = new T.Vector3();
          this.armorHand = m.joints.handL;
        }
        guard.updateWorldMatrix(true, false);
        this.shieldBasis
          .copy(this.rig.root.matrixWorld)
          .invert()
          .multiply(guard.matrixWorld)
          .decompose(this.modelGuard.position, this.modelGuard.quaternion, this.modelGuard.scale);
        if (this.armorHand)
          this.modelGuard.position.copy(this.rig.root.worldToLocal(this.armorHand.getWorldPosition(this.shieldAnchor)));
      }
      if (this.modelGuard) this.modelGuard.visible = s.guard;
    }
    applyVisuals(dt) {
      super.applyVisuals(dt);
      if (this.state !== 'intro') this.drawModel(dt);
    }
    poseSortie(dt) {
      super.poseSortie(dt);
      this.drawModel(dt);
    }
    applyNet(s, dt) {
      super.applyNet(s, dt);
      this.remoteMelee = s.meleeMode;
      this.remoteAim = s.ra;
      if (this.vulcan) this.vulcan.replay(s.vulcan || [], 0);
      this.remoteVisualVelocity = s.rv;
      this.motionDrop = s.md ?? 0;
      this.firePulse = s.rs || 0;
      this.moveT = s.moveTime || 0;
      this.move = this.moves[s.mv] || null;
      this.drawModel(dt);
    }
    netState() {
      const s = super.netState();
      s.rs = this.firePulse || 0;
      s.meleeMode = !!this.visualState.melee;
      if (this.visualState.aiming) s.ra = [this.visualState.aimYaw, this.visualState.pitch];
      if (this.vulcan?.rounds.length) s.vulcan = this.vulcan.snapshot();
      s.moveTime = this.moveT;
      s.rv = [this.vel.x, this.vel.z];
      if (this.motionDrop) s.md = this.motionDrop;
      return s;
    }
  }
  return {
    ...donor,
    cfg,
    id: unit.id,
    cls: CampaignPilot,
    reinforcement: unit,
    coop: false,
    unit: unit.name,
    unitShort: unit.name,
    unitJp: unit.code,
    equipment: [...new Set([melee, gun])],
    role: unit.code + ' · ' + gun,
    moves: [
      ['J ×6', melee],
      ['K', guide.find(row => row[2] === 'C1')[1]],
      ['J K', guide.find(row => row[2] === 'C2')[1].split(' · ')[0]],
      ['I', guide.find(row => row[2] === 'SP')[1].split(' · ')[0]],
      ['Space + I', guide.find(row => row[2] === 'SPA')[1].split(' · ')[0]],
    ],
    guide,
  };
}
export function campaignReinforcements(existing) {
  const byId = new Map(existing.map((e) => [e.id, e]));
  return units.filter((u) => !byId.has(u.id)).map((u) => pilotEntry(u, byId.get(donors[u.kit] || 'gm')));
}
