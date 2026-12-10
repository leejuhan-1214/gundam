import * as T from 'three';
import {units, guns, hoverSuits, height, closeKits} from './reinforcements/roster.js';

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
  const gun = guns[unit.kit][0],
    melee = close ? gun : unit.kit === 'claw' ? '클로 연격' : '근접 연격';
  class CampaignPilot extends donor.cls {
    constructor(game) {
      super(game);
      this.suit = {...this.suit, id: unit.id, combatId: donor.id, pilot: donor.pilot, hover: hoverSuits.has(unit.id)};
      this.rig.body.visible = false;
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
            this.drawModel(0);
            return model;
          })
          .catch((e) => {
            this.modelReady = null;
            throw e;
          });
      return this.modelReady;
    }
    muzzle(out, ...args) {
      if (this.externalModel && out?.isVector3) {
        if (remote && this.state === 'musou' && this.externalModel.remoteMuzzle)
          return this.externalModel.remoteMuzzle(out, (this.remoteShot = (this.remoteShot || 0) + 1));
        return this.externalModel.muzzle(out);
      }
      return super.muzzle(out, ...args);
    }
    fire(shot) {
      if (!this.externalModel) return super.fire(shot);
      this.firePulse = 0.18;
      if (close) {
        const g = this.game,
          dir = new T.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading));
        const from = this.externalModel.muzzle(new T.Vector3());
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
        swing = inMove && (close || !!move?.hits?.length || !!move?.cuts?.length);
      this.firePulse = Math.max(0, (this.firePulse || 0) - dt);
      Object.assign(s, {
        vx: this.remoteVisualVelocity?.[0] ?? this.vel.x,
        vz: this.remoteVisualVelocity?.[1] ?? this.vel.z,
        y: this.pos.y,
        yaw: this.heading,
        guard: this.state === 'braced',
        pitch: Math.asin(T.MathUtils.clamp(this.gunAim?.y || 0, -1, 1)),
        aimYaw: this.gunAim ? Math.atan2(this.gunAim.x, this.gunAim.z) : (this.aimYaw ?? this.heading),
        aiming: this.gunOut(),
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
      } else if (unit.id === 'zeong') {
        root.position.y = 0.26 + 0.05 * Math.sin((this.game.time || 0) * 2.2);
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
        this.modelGuard.scale.multiplyScalar(height(unit.id) / 4.1);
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
      this.remoteVisualVelocity = s.rv;
      this.firePulse = s.rs || 0;
      this.moveT = s.moveTime || 0;
      this.move = this.moves[s.mv] || null;
      this.drawModel(dt);
    }
    netState() {
      const s = super.netState();
      s.rs = this.firePulse || 0;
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
      ['J ×6', melee],
      ['K', gun],
      ['I', '지상 필살기'],
      ['Space + I', '공중 필살기'],
    ],
    guide: [
      ['J J J J J J', melee, 'N'],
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
