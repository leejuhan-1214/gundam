import * as T from 'three';
import {Trail} from 'dwg-original/src/fx/fx.js';
import {ZeonTracers} from './zeon-tracers.js';
import {barbatosMoves} from './barbatos-moves.js';
import {MaceThrow, fireBarbatos} from './barbatos-weapons.js';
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

function pilotEntry(unit, donor) {
  const close = closeKits.has(unit.kit),
    remote = unit.kit === 'remote' || unit.kit === 'wire';
  const gun = gunName(unit.id, guns[unit.kit][0]),
    melee = close
      ? guns[unit.kit][0]
      : unit.id === 'char-zaku'
        ? '히트 호크'
        : unit.kit === 'bazooka'
          ? '히트 사벨'
          : '근접 연격';
  const firstForm = unit.id === 'barbatos-1',
    isBarbatos = unit.kit === 'mace';
  const comboName = firstForm
    ? '메이스 횡타 · 건틀릿 타격 · 올려치기 · 역횡타 · 발차기 · 내려찍기'
    : '메이스 찌르기 · 되치기 · 수직 강타 · 올려치기 · 회전 휩쓸기 · 이단 강타';
  let bazookaMoves, maceMoves;
  class CampaignPilot extends donor.cls {
    constructor(game) {
      super(game);
      this.suit = {...this.suit, id: unit.id, combatId: donor.id, pilot: donor.pilot, hover: hoverSuits.has(unit.id)};
      this.rig.body.visible = false;
      // World-space trails and afterimages from the invisible donor do not
      // share the imported hand's transforms. Drop only those render objects.
      const trails = [this.trail, ...Object.values(this.trails || {})].filter(Boolean);
      const donorEffects = new Set([...trails.map((t) => t.mesh), this.ghosts].filter(Boolean));
      this.owned = this.owned.filter((o) => !donorEffects.has(o));
      for (const mesh of donorEffects) mesh.removeFromParent();
      if (unit.kit === 'bazooka') {
        // Each machine-gun burst in the motion becomes a single barrel discharge.
        bazookaMoves ??= Object.fromEntries(
          Object.entries(this.moves).map(([name, move]) => {
            if (!move.shots?.length) return [name, move];
            const shots = [];
            for (const shot of move.shots) {
              const last = shots.at(-1);
              if (last && shot.t - last.t < 0.22 && !shot.heavy && !last.heavy) last.dmg += shot.dmg ?? 10;
              else shots.push({...shot, dmg: shot.dmg ?? 10});
            }
            return [name, {...move, shots}];
          })
        );
        this.moves = bazookaMoves;
      }
      if (isBarbatos) {
        maceMoves ??= barbatosMoves(this.moves, this.stance, firstForm);
        this.moves = maceMoves;
      }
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
            if (firstForm) this.maceThrow = new MaceThrow(this, model.joints.fieldMace);
            if (model.gear.blade) {
              this.edgeTrail = new Trail(this.scene, ['raiser', 'arios'].includes(unit.id) ? 0xafffad : 0xff83d3, 8);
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
    aimGun(shot = false) {
      super.aimGun(shot);
      if (shot && this.externalModel && this.gunAim) this.externalModel.gear.aim(this.gunAim, 1, this.shotSide);
    }
    muzzle(out, side) {
      if (!this.externalModel || !out?.isVector3) return super.muzzle(out, side);
      return this.externalModel.muzzle(out, typeof side === 'number' ? side : this.shotSide);
    }
    update(dt, act, input) {
      this.vulcan?.update(dt);
      super.update(dt, act, input);
      this.maceThrow?.update(dt);
    }
    reset() {
      super.reset();
      this.vulcan?.reset();
      this.maceThrow?.reset();
      this.remoteMelee = undefined;
      if (this.edgeTrail) {
        this.edgeTrail.hist.length = 0;
        this.edgeTrail.mesh.visible = false;
        this.edgeTrail.intensity = 0;
      }
    }
    fire(shot) {
      if (!this.externalModel) return super.fire(shot);
      this.firePulse = 0.18;
      this.shotSide =
        shot.side === 'L'
          ? 1
          : shot.side === 'R'
            ? 0
            : typeof shot.side === 'number'
              ? shot.side
              : (this.shotSide + 1) % 2;
      if (shot.kind === 'maceThrow' || shot.kind === 'smoothbore') return fireBarbatos(this, shot);
      if (this.vulcan && (this.moveName === 'C1' || this.moveName === 'C1R' || shot.kind === 'rifle')) {
        const from = this.muzzle(new T.Vector3());
        const target = this.aimAt(this.aimYaw, 37, 0.65);
        const at = target?.pos || target;
        const dir = at
          ? new T.Vector3(at.x, (at.y || 0) + 1.45, at.z).sub(from).normalize()
          : new T.Vector3(Math.sin(this.aimYaw), 0, Math.cos(this.aimYaw));
        this.vulcan.fire(from, dir, {kind: 'mg', dmg: 16});
        this.game.fx.muzzle(from, dir, 0xffb053, 0.48);
        this.game.audio.play('mg', {at: from, vol: 0.55});
        return;
      }
      if (unit.kit === 'bazooka') {
        const from = this.muzzle(this.from);
        const target = this.aimAt(this.aimYaw, 40, 0.75),
          at = target?.pos || target;
        const dir = this.line.set(Math.sin(this.aimYaw), 0, Math.cos(this.aimYaw));
        if (at)
          dir
            .set(at.x, (at.y || 0) + 1.6, at.z)
            .sub(from)
            .normalize();
        if (shot.down && !at) dir.set(dir.x, -0.42, dir.z).normalize();
        this.game.projectiles.shell(this, from, dir, {
          dmg: shot.dmg,
          speed: 56,
          fuse: 0.7,
          r: 2.1,
          kb: 4,
          up: 2.8,
          big: !!shot.heavy,
          sp: this.state === 'musou',
          sound: 'cboom',
        });
        this.game.fx.muzzle(from, dir, 0xffbc6b, 0.9);
        this.game.audio.play('bazooka', {at: from, vol: 0.7});
        return;
      }
      if (close) {
        const g = this.game,
          dir = new T.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading));
        const from = this.externalModel.joints.hand.getWorldPosition(new T.Vector3());
        const reach = unit.kit === 'dragon' ? 7 : 4.8;
        const pos = from.clone().addScaledVector(dir, reach * 0.4);
        g.combat.aoe(
          this,
          pos.x,
          pos.y,
          pos.z,
          reach * 0.58,
          shot?.heavy ? 34 : 17,
          3,
          shot?.heavy ? 3 : 0,
          ++g.projectiles.serial,
          false,
          this.state === 'musou'
        );
        g.fx.ring(pos, 0.35, reach * 0.56, unit.kit === 'impact' ? 0xff88ec : 0xffda9a, 0.22, pos.y, [0, 0]);
        return;
      }
      if (remote && this.state === 'musou' && this.externalModel.remoteMuzzle) {
        const from = this.externalModel.remoteMuzzle(new T.Vector3(), (this.remoteShot = (this.remoteShot || 0) + 1));
        const target = this.aimAt(this.heading, 65, Math.PI);
        const at = target?.pos || target;
        const dir = at
          ? new T.Vector3(at.x, (at.y || 0) + 1.3, at.z).sub(from).normalize()
          : new T.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading));
        this.game.projectiles.heroBeam(this, from, dir, {sp: true, dmg: 15, kb: 1, up: 0});
        return;
      }
      return super.fire(shot);
    }
    drawModel(dt) {
      const m = this.externalModel;
      if (!m) return;
      const root = m.root,
        s = this.visualState,
        move = this.move,
        progress = move?.dur ? Math.min(1, Math.max(0, this.moveT / move.dur)) : 0;
      const inMove = this.state === 'attack' || this.state === 'musou',
        hasMeleeWeapon = ['saber', 'dual', 'axe', 'hawk', 'claw', 'mace'].includes(this.wpn),
        gunPhase =
          !hasMeleeWeapon &&
          (this.firePulse > 0 ||
            this.gunOut() ||
            move?.rifle ||
            move?.shot ||
            (!move?.hits?.length && !!move?.shots?.length)),
        melee =
          this.remoteMelee ??
          (inMove && (hasMeleeWeapon || (!gunPhase && (close || !!move?.hits?.length || !!move?.cuts?.length)))),
        swing = melee;
      this.firePulse = Math.max(0, (this.firePulse || 0) - dt);
      const vx = this.remoteVisualVelocity?.[0] ?? this.vel.x,
        vz = this.remoteVisualVelocity?.[1] ?? this.vel.z;
      Object.assign(s, {
        resting: this.state === 'move' && this.pos.y < 0.08 && Math.hypot(vx, vz) < 0.45,
        sourceSwing: !isBarbatos || (!move?.barbatosStrike && (this.moveName === 'JA' || this.moveName === 'DA')),
        barrelRaised: inMove && !!move?.barbatosRanged && !hasMeleeWeapon,
        vx,
        vz,
        y: this.pos.y,
        yaw: this.heading,
        guard: this.state === 'braced',
        pitch: Math.asin(T.MathUtils.clamp(this.gunAim?.y || 0, -1, 1)),
        aimYaw: this.gunAim ? Math.atan2(this.gunAim.x, this.gunAim.z) : (this.aimYaw ?? this.heading),
        aiming: !melee && !!gunPhase,
        melee,
        intro: this.state === 'intro',
        progress,
        boost: this.state === 'boost' || this.flameK > 0.25,
        air: this.pos.y > 0.1,
        shot: this.firePulse,
        swing: swing ? 0.56 * (1 - progress) : 0,
        combo: Math.max(0, Number(this.moveName?.match(/\d+$/)?.[0]) || 0),
        volley: this.state === 'musou' ? 1 : 0,
      });
      root.position.set(0, 0, 0);
      root.quaternion.copy(this.rig.body.quaternion);
      m.pose(dt, this, s);
      if (this.state === 'intro') {
        root.position.y += this.pos.y + (this.sortieDeckHeight || 0) - m.floorY(true);
      } else if (this.pos.y < 0.08) {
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
      this.maceThrow?.replay(s.thrownMace);
      if (unit.id === 'barbatos-4')
        this.gunAim = s.cannonAim ? (this.gunAim || new T.Vector3()).fromArray(s.cannonAim) : null;
      if (this.vulcan) this.vulcan.replay(s.vulcan || [], 0);
      this.remoteVisualVelocity = s.rv;
      this.firePulse = s.rs || 0;
      this.moveT = s.moveTime || 0;
      this.move = this.moves[s.mv] || null;
      this.drawModel(dt);
    }
    netState() {
      const s = super.netState();
      s.rs = this.firePulse || 0;
      s.meleeMode = !!this.visualState.melee;
      if (unit.id === 'barbatos-4' && this.visualState.barrelRaised && this.gunAim) s.cannonAim = this.gunAim.toArray();
      if (this.maceThrow?.flight.visible) s.thrownMace = this.maceThrow.snapshot();
      if (this.vulcan?.rounds.length) s.vulcan = this.vulcan.snapshot();
      s.moveTime = this.moveT;
      s.rv = [this.vel.x, this.vel.z];
      return s;
    }
  }
  return {
    ...donor,
    cfg: {...donor.cfg, id: unit.id},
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
      ['J ×6', isBarbatos ? comboName : melee],
      ['K', gun],
      ['I', '지상 필살기'],
      ['Space + I', '공중 필살기'],
    ],
    guide: [
      ['J J J J J J', isBarbatos ? comboName : melee, 'N'],
      ...(isBarbatos
        ? [
            ['K 길게', firstForm ? '강화 메이스 투척' : '활강포 강사격', 'CS'],
            ['Space K', gun, 'JC'],
          ]
        : []),
      ['K', gun, 'C1'],
      ['J K', '띄우기', 'C2'],
      ['J J K', '연계 공격', 'C3'],
      ['S', '지상 필살기', 'SP'],
      ['U S', '공중 필살기', 'SPA'],
    ],
  };
}
export function campaignReinforcements(existing) {
  const byId = new Map(existing.map((e) => [e.id, e]));
  return units.filter((u) => !byId.has(u.id)).map((u) => pilotEntry(u, byId.get(donors[u.kit] || 'gm')));
}
