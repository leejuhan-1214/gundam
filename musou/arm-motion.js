import {MathUtils, Quaternion, Vector3} from 'three';
import {P} from 'dwg-original/src/core/rig.js';

const angle = a => Math.atan2(Math.sin(a), Math.cos(a));

// At point blank the target can be *behind* the muzzle. Let the pose solver
// sight a little farther down the same bearing. The shot still uses its real
// target, and the same articulated muzzle the player sees.
export function sightPoint(hero, point, x, y, z) {
  const dx = x - hero.pos.x, dz = z - hero.pos.z;
  const range = Math.hypot(dx, dz);
  if (range >= 5 || Math.abs(y - hero.pos.y) > 5) return point.set(x, y, z);
  const bearing = range > .05 ? Math.atan2(dx, dz) : hero.aimYaw;
  return point.set(hero.pos.x + Math.sin(bearing) * 5, y, hero.pos.z + Math.cos(bearing) * 5);
}

// The runner calls aimGun several times per shot, then once for the visible
// pose. Every pass must share a single frame's angular budget. Keep each
// shoulder, elbow and wrist together on the shortest arc back to the gait.
export class ArmMotion {
  constructor(nodes) {
    this.point = new Vector3();
    this.direction = new Vector3();
    this.arms = [['uArmR', 'fArmR', 'hand'], ['uArmL', 'fArmL', 'handL']].map(names =>
      names.filter(name => nodes[name]).map(name => ({
        node: nodes[name], offset: P[name] * 3, previous: new Quaternion(),
      }))
    );
  }

  begin(dt, hero) {
    this.step = dt * 18;
    this.returnTwist = MathUtils.damp(hero.twist, 0, 18, dt);
    for (const arm of this.arms) {
      for (const joint of arm) joint.previous.copy(joint.node.quaternion);
    }
  }

  aim(hero) {
    // The feet are still turning when a target runs behind the player. Do
    // not let that one-frame change of bearing turn a shoulder backwards.
    const off = angle(hero.aimYaw - hero.heading);
    hero.aimYaw = hero.heading + MathUtils.clamp(off, -1.16, 1.16);
    const dir = hero.gunAim;
    if (!dir || hero.state === 'musou') return;
    const yaw = angle(Math.atan2(dir.x, dir.z) - hero.heading);
    if (Math.abs(yaw) <= 1.28) return;
    const len = Math.hypot(dir.x, dir.z);
    hero.gunAim = this.direction.set(Math.sin(hero.aimYaw) * len, dir.y, Math.cos(hero.aimYaw) * len);
  }

  settle(hero, raised) {
    if (!this.step) return;
    if (!raised && Math.abs(this.returnTwist) > .001) {
      // The native blend strips the aim layer from the next stance. Ease
      // out the previous waist twist without tracking the old target.
      const offset = P.torso * 3 + 1;
      hero.pose[offset] += this.returnTwist - hero.twist;
      hero.twist = this.returnTwist;
      hero.rig.nodes.torso.rotation.y = hero.pose[offset];
    }
    for (const arm of this.arms) {
      let largest = 0;
      for (const {node, previous} of arm) largest = Math.max(largest, previous.angleTo(node.quaternion));
      if (largest <= this.step) continue;
      for (const {node, offset, previous} of arm) {
        node.quaternion.slerp(previous, 1 - this.step / largest);
        const {x, y, z} = node.rotation;
        hero.pose[offset] = x;
        hero.pose[offset + 1] = y;
        hero.pose[offset + 2] = z;
      }
      arm[0].node.updateWorldMatrix(true, true);
    }
  }
}
