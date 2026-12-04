import {MathUtils, Quaternion, Vector3} from 'three';
import {Gundam} from 'dwg-original/src/game/gundam.js';

const up = new Vector3(0, 1, 0);
const localUp = new Vector3(), ankle = new Vector3();
const rotation = new Quaternion(), identity = new Quaternion();

export class WalkingGundam extends Gundam {
  constructor(game) {
    super(game);
    const {footR, footL} = this.rig.nodes;
    this.boots = [footR, footL];
    this.soleDepth = -this.rig.def._geoms.footR.solid.boundingBox.min.y;
    // The native solver plants the end of the lower leg. Solve for the ankle
    // above the contact plane now that the boot is articulated separately.
    const lowerLeg = -footR.position.y;
    this.gaitSpec = {
      ...this.gaitSpec, ls: lowerLeg, len: this.gaitSpec.lt + lowerLeg,
      hy: this.gaitSpec.hy - this.soleDepth,
      duty: [.60, .47], lift: [.075, .17], heel: 0, paw: .035,
      back: .05, sway: .029, roll: .026, turn: .092, lean: .125, pitch: .025,
      impact: .013, bob: .016, arm: [.28, .17], carry: [.07, -.10, .09, .05, -.08],
    };
  }

  poseBoots(dt, deckLift = 0) {
    let lowest = Infinity;
    for (const foot of this.boots) {
      if (this.state === 'intro') {
        foot.quaternion.identity();
      } else if (this.state === 'move') {
        foot.getWorldPosition(ankle);
        const clearance = ankle.y - this.rig.root.position.y - this.soleDepth;
        lowest = Math.min(lowest, clearance);
        // Cancel shin pitch and roll at contact. As the knee lifts, allow the
        // boot to follow the shin partway before leveling it for touchdown.
        foot.parent.getWorldQuaternion(rotation);
        localUp.copy(up).applyQuaternion(rotation.invert());
        foot.quaternion.setFromUnitVectors(up, localUp);
        foot.quaternion.slerp(identity, .45 * MathUtils.smoothstep(clearance, .025, .25));
      } else {
        foot.quaternion.slerp(identity, 1 - Math.exp(-18 * dt));
      }
    }
    // During a start or stop the solver blends with the crouched idle pose.
    // Settle on the lower boot, counting the carrier lift applied after us.
    if (lowest + deckLift < 0) this.rig.nodes.hips.position.y -= lowest + deckLift;
  }

  preVisuals(dt, inMove) {
    super.preVisuals(dt, inMove);
    this.poseBoots(dt, this.sortieLift);
  }

  applyNetExtras(snapshot, dt) {
    this.poseBoots(dt, snapshot.standLift);
    super.applyNetExtras(snapshot, dt);
  }

  reset() {
    super.reset();
    for (const foot of this.boots) foot.quaternion.identity();
  }
}
