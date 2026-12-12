// Ground startup on the original player rigs. The host's collision body stays at
// the spawn. Only the articulated model settles onto its back, knee and boot.
import * as T from 'three';
import {P, RY, makePose} from 'dwg-original/src/core/rig.js';
import {ActionMotion, limitJointTurns} from './action-motion.js';
import {vehicleMotion} from './vehicle-motion.js';
import {sampleSortiePose, sortiePoseTime, SORTIE_DURATION} from './sortie-pose.js';
import {poseGuard, showGuard, blocksHit} from './shield-guard.js';
import {floorHeight, poseBoots} from './footing.js';
import {createSortieBerth} from './sortie-berth.js';
import {installSortieYard} from './sortie-yard.js';

const scratch = new T.Vector3();
const kneeRotation = new T.Quaternion(), parentRotation = new T.Quaternion();
const upright = new T.Quaternion(), forward = new T.Vector3(), up = new T.Vector3(0,1,0);
const hipAxis = new T.Vector3(), upperLeg = new T.Vector3();
const smooth = (a,b,t) => {
  const n=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return n*n*(3-2*n);
};

const occupied = new WeakMap();
const ignition = .68;
const quickBoostCost = .12, emptyBoost = .02, rearmBoost = .18;

// Bounds cover the lowered ramp as well as the head end of the carrier.
function footprint(x,z,heading) {
  const sn=Math.sin(heading), cs=Math.cos(heading);
  const cx=x-1.645*sn, cz=z-1.645*cs;
  const w=Math.abs(cs)*2.29+Math.abs(sn)*3.53, d=Math.abs(sn)*2.29+Math.abs(cs)*3.53;
  return {x0:cx-w,x1:cx+w,z0:cz-d,z1:cz+d};
}
function overlaps(a,b) {
  return a.x0<b.x1 && a.x1>b.x0 && a.z0<b.z1 && a.z1>b.z0;
}
function baySpace(actor,x,z) {
  const b=footprint(x,z,actor.heading), {world,scene}=actor.game, bound=world.bounds;
  if(b.x0 < -bound || b.x1 > bound || b.z0 < -bound || b.z1 > bound) return false;
  if(world.near((b.x0+b.x1)/2,(b.z0+b.z1)/2,Math.max(b.x1-b.x0,b.z1-b.z0)/2).some(c=>overlaps(b,c))) return false;
  for (const other of occupied.get(scene) || []) {
    if (other!==actor && other.sortieBerth?.group.visible && overlaps(b,other.bayFootprint)) return false;
  }
  return true;
}
function chooseBay(actor,x,z) {
  // A late join and slot 3 can request a spot already occupied by another
  // carrier. Keep native spawn points when clear, then look on adjacent lanes.
  for (let ring=0;ring<24;ring++) {
    for (let az=0;az<8;az++) {
      const ox=x+Math.cos(az*Math.PI/4)*ring*2.5, oz=z+Math.sin(az*Math.PI/4)*ring*2.5;
      if (baySpace(actor,ox,oz)) return [ox,oz];
      if (!ring) break;
    }
  }
  return actor.game.world.resolve(x,z,actor.radius,actor._r);
}
function ensureBerth(actor,x,z,heading) {
  let bay=actor.sortieBerth;
  if (!bay) {
    bay=actor.sortieBerth=createSortieBerth(T);
    const scene=actor.game.scene;
    actor.game.scene.add(bay.group);
    if (!occupied.has(scene)) occupied.set(scene,new Set());
    occupied.get(scene).add(actor);
  }
  bay.group.visible=true;
  if(!actor.bayFootprint || bay.group.position.x!==x || bay.group.position.z!==z || bay.group.rotation.y!==heading) {
    bay.group.position.set(x,0,z);
    bay.group.rotation.y=heading;
    actor.bayFootprint=footprint(x,z,heading);
  }
  return bay;
}
function removeBerth(actor) {
  if (!actor.sortieBerth) return;
  occupied.get(actor.game.scene)?.delete(actor);
  actor.sortieBerth.dispose();
  actor.sortieBerth=null;
  actor.bayFootprint=null;
}

function describeGround(actor) {
  const {rig}=actor, parts=[], optics=[];
  let heel=null;
  for (const [name,node] of Object.entries(rig.nodes)) {
    const cast=rig.def._geoms[name];
    if (!cast) continue;
    for (const m of node.children) {
      if (!m.isMesh) continue;
      if (m.geometry===cast.glow && /^(head|scanner)$/.test(name)) optics.push(m);
      if (m.geometry!==cast.solid) continue;
      const geo=m.geometry;
      if (!geo.boundingBox) geo.computeBoundingBox();
      parts.push(m);
      if (name==='footR' || name==='shinR' && !heel) heel=m;
    }
  }
  let stance=actor.stance || null;
  if (actor.suit.id==='ball' && stance) {
    stance=Float32Array.from(stance);
    stance[RY]=.32;
  }
  const s={parts,optics,stance,heel,heelPoint:new T.Vector3(),heelAtRest:new T.Vector3(),sole:[]};
  if (heel) {
    const g=heel.geometry, {min,max}=g.boundingBox, a=g.attributes.position;
    // Midpoint across the back half of the actual sole. Some restored models
    // have an ankle joint, others cast the boot and greave as a single mesh.
    let left=Infinity,right=-Infinity,back=Infinity,front=-Infinity;
    for (let i=0;i<a.count;i++) {
      const x=a.getX(i),y=a.getY(i),z=a.getZ(i);
      if (y>min.y+Math.max(.025,(max.y-min.y)*.07)) continue;
      s.sole.push(i);
      if (z>(min.z+max.z)*.5) continue;
      left=Math.min(x,left);right=Math.max(x,right);back=Math.min(z,back);front=Math.max(z,front);
    }
    s.heelPoint.set(Number.isFinite(left) ? (left+right)/2 : (min.x+max.x)/2,min.y,
      Number.isFinite(front) ? (back+front)/2 : min.z);
    rig.applyPose(stance);
    heel.localToWorld(s.heelAtRest.copy(s.heelPoint));
    rig.root.worldToLocal(s.heelAtRest);
    rig.applyPose(actor.pose);
    s.loadLeg=parts.filter(m=>['thighR','shinR','footR'].includes(m.parent.name));
    s.otherSupports=parts.filter(m=>!s.loadLeg.includes(m));
  }
  return s;
}

// Extend the load-bearing leg until its real sole reaches the same plane as
// the back, bracing arm or trailing leg. Turning the upper leg about the hip
// and keeping the shin's world orientation translates the whole shoe by the
// change in knee height, without stretching a bone or sliding the heel.
function plantBoot(actor,s,t) {
  const weight=smooth(.12,.58,t)*(1-smooth(3.82,4.56,t));
  if (!weight) return floorHeight(s.parts);
  const {thighR:hip,shinR:knee}=actor.rig.nodes;
  knee.getWorldQuaternion(kneeRotation);
  forward.set(0,0,1).applyQuaternion(kneeRotation);
  upright.setFromAxisAngle(up,Math.atan2(forward.x,forward.z));
  const flat=smooth(.80,1.75,t)*weight;
  kneeRotation.slerp(upright,flat);
  const rest=hip.rotation.x, minBend=Math.min(0,knee.rotation.x);
  const sole=s.heel.geometry.attributes.position;
  function soleAt(extension) {
    hip.rotation.x=rest+extension;
    hip.getWorldQuaternion(parentRotation);
    knee.quaternion.copy(parentRotation.invert()).multiply(kneeRotation);
    if (knee.rotation.x<minBend) knee.rotation.x=minBend;
    knee.updateWorldMatrix(false,true);
    const e=s.heel.matrixWorld.elements;
    let y=Infinity;
    for (const i of s.sole) y=Math.min(y,e[13]+sole.getX(i)*e[1]+sole.getY(i)*e[5]+sole.getZ(i)*e[9]);
    return y;
  }

  const bottom=soleAt(0), support=floorHeight(s.otherSupports);
  if (bottom>support+.0001) {
    // Only search the descending arc of the knee about the hip. At full
    // reach the other leg can take the load while this knee stays straight.
    hipAxis.setFromMatrixColumn(hip.parent.matrixWorld,0).normalize();
    upperLeg.setFromMatrixPosition(knee.matrixWorld).sub(scratch.setFromMatrixPosition(hip.matrixWorld));
    const c=upperLeg.y-hipAxis.y*hipAxis.dot(upperLeg);
    const sin=hipAxis.z*upperLeg.x-hipAxis.x*upperLeg.z;
    let lo=0,hi=sin<0 ? Math.min(Math.PI/3,Math.atan2(-sin,-c)) : 0;
    const target=bottom+(support-bottom)*weight;
    if (soleAt(hi)<target) {
      for (let i=0;i<13;i++) {
        const mid=(lo+hi)/2;
        if (soleAt(mid)>target) lo=mid;
        else hi=mid;
      }
    }
    soleAt(hi);
  }
  hip.updateWorldMatrix(false,true);
  return Math.min(support,floorHeight(s.loadLeg));
}

function groundVisual(actor,seconds) {
  const {rig,pos}=actor;
  const progress=seconds/SORTIE_DURATION, t=sortiePoseTime(seconds);
  const deck=actor.sortieBerth.update(progress);
  actor.sortieDeckHeight=deck;
  const s=actor.sortieGround ??= describeGround(actor);
  rig.root.position.copy(pos);
  rig.root.rotation.y=actor.heading;
  rig.root.updateMatrixWorld(true);
  const floor=s.heel ? plantBoot(actor,s,t) : floorHeight(s.parts);
  if (s.heel) {
    const pin=smooth(.35,1.0,t);
    const at=s.heel.localToWorld(scratch.copy(s.heelPoint));
    const x=at.x,z=at.z;
    rig.root.localToWorld(at.copy(s.heelAtRest));
    rig.root.position.x+=(at.x-x)*pin;
    rig.root.position.z+=(at.z-z)*pin;
  }
  // The pod clears the floor on its verniers. Walkers and treads carry their
  // planted standing offset through the moment the player regains control.
  const lift=actor.suit.id==='ball' ? smooth(1.8,4.3,t) : 0;
  rig.root.position.y+=(deck+pos.y-floor)*(1-lift);
  actor.sortieLift=rig.root.position.y-pos.y;
  rig.root.updateMatrixWorld(true);
  for (const eye of s.optics) {
    if(actor.suit.id==='gundam'){
      if(!eye.userData.rxOptic){eye.material=eye.material.clone();eye.userData.rxOptic=true;}
      eye.visible=true;
      eye.material.color.setScalar(.48+.52*smooth(ignition-.15,ignition+.20,t));
    }else eye.visible=t>=ignition;
  }
  actor.game.camera.sortie?.(actor,Math.min(1,progress));
}

function releaseSortie(actor) {
  actor.sortieLift=0;
  if (actor.state==='intro') actor.game.camera.sortie?.(actor,1);
  if (actor.sortieGround) for (const eye of actor.sortieGround.optics) {
    eye.visible=true;
    if(eye.userData.rxOptic)eye.material.color.setScalar(1);
  }
}

export function withGroundSortie(Base) {
  const tank=typeof Base.prototype.spawn==='function' && typeof Base.prototype.startIntro!=='function';
  class GroundSortie extends Base {
    constructor(...args) {
      super(...args);
      if(this.rig.boots.length) this.rig.poseGroundFeet=()=>poseBoots(
        this.rig,this.state==='move',this.footDt??0,this.footDeck??0,this.state==='intro',this.suit.id!=='char-zaku');
    }

    deployOnGround(x,z) {
      this.resetMotion();
      releaseSortie(this);
      if (this.sortieBerth) this.sortieBerth.group.visible=false;
      this.pos.set(x,0,z);
      this.vel.set(0,0,0);
      this.state='move';
      this.stateT=0;
      this.heading=0;
      this.invuln=2;
      this.respawnT=0;
      this.rig.root.visible=true;
      this.rig.root.position.copy(this.pos);
      this.rig.root.rotation.y=this.heading;
      this.footDeck=0;
      this.footDt=0;
      if (tank) {
        this.queue.length=0;
        this.pose.fill(0);
      } else {
        this.pose.set(this.stance);
        this.target.set(this.stance);
        this.blendT=1;
        this.twist=0;
      }
      this.rig.applyPose(this.pose);
    }

    startIntro(x=0,z=-16) {
      this.resetMotion();
      if(this.shieldGuard?.shield)this.shieldGuard.shield.visible=false;
      if (this.game.war?.chapter) {
        this.deployOnGround(x,z);
        return;
      }
      this.state='intro';
      this.stateT=0;
      installSortieYard(this.game);
      const point=chooseBay(this,x,z);
      ensureBerth(this,point[0],point[1],this.heading);
      this.pos.set(point[0],0,point[1]);
      this.vel.set(0,0,0);
      this.flash=0;
      this.thrustAt=-Infinity;
      this.respawnT=0;
      this.rig.root.visible=true;
      if (!tank) {
        this.lie=this.gunW=this.twist=this.flameK=this.armorFlash=0;
        this.gunAim=null;
        this.aimTgt=null;
        this.move=null;
        this.moveName='';
        this.wpn=null;
      }
      this.sortieGround ??= describeGround(this);
      this.poseSortie(0);
    }

    poseSortie(dt) {
      sampleSortiePose(this.suit.id,this.sortieGround.stance,this.stateT,this.pose);
      this.target.set(this.pose);
      if (tank) {
        this.rig.root.position.copy(this.pos);
        this.rig.root.rotation.y=this.heading;
        this.rig.applyPose(this.pose);
        this.rig.setFlash(0);
      } else super.applyVisuals(dt);
      groundVisual(this,this.stateT);
    }

    resetMotion() {
      this.renderPose = this.actionMotion = this.fieldStride = null;
      this.motionDrop = 0;
    }

    applyVisuals(dt) {
      this.footDt=dt;
      this.footDeck=this.sortieLift;
      if (this.state==='intro') return this.poseSortie(dt);
      const id = this.suit.id;
      if (id === 'char-zaku' || this.state === 'down' || this.state === 'dead' || this.state === 'off') {
        this.resetMotion();
        super.applyVisuals(dt);
      } else {
        // The tracked vehicle computes its suspension inside applyVisuals.
        if (tank) super.applyVisuals(dt);
        const base = this.pose, drawn = this.sparePose ?? makePose();
        drawn.set(base);
        if (tank || id === 'ball') {
          if (this.state !== 'braced') vehicleMotion(this, dt, drawn);
        } else {
          this.actionMotion ??= new ActionMotion(this);
          this.actionMotion.sample(this,dt,drawn);
        }
        limitJointTurns(this,drawn,this.renderPose,dt);
        this.sparePose = this.renderPose;
        this.renderPose = drawn;
        if (tank) {
          this.rig.applyPose(drawn);
        } else {
          // The aim solver, trails and equipment all see the same joints.
          // Keep the accents out of the next clip's blend source.
          const twist = this.twist;
          this.pose = drawn;
          try {
            super.applyVisuals(dt);
            base[P.torso*3+1] += this.twist - twist;
          } finally {
            this.pose = base;
          }
        }
      }
      showGuard(this);
      if (this.sortieLift) {
        if (this.state!=='move' || Math.hypot(this.vel.x,this.vel.z)>.04) {
          this.sortieLift*=Math.exp(-9*dt);
          if (Math.abs(this.sortieLift)<.001) this.sortieLift=0;
        }
        this.rig.root.position.y+=this.sortieLift;
        this.rig.root.updateMatrixWorld(true);
      }
    }

    update(dt,act,input) {
      if (this.state!=='intro') {
        const held=input?.key('guard');
        if (held && ['move','air','boost','sprint'].includes(this.state)) {
          this.state='braced';
          this.stateT=0;
          this.vel.set(0,Math.min(0,this.vel.y),0);
          this.aiming=this.hovering=false;
          this.gunW=0;
          if(tank)this.queue.length=0;
        } else if (!held && this.state==='braced') {
          const next=this.pos.y>0 ? 'air' : 'move';
          if(tank){this.state=next;this.stateT=0;}
          else this.setState(next);
        }
        if(this.state==='braced'){
          act={};
          if(this.pos.y>0){
            this.vel.y-=(tank ? 30 : 28)*dt;
            this.pos.y=Math.max(0,this.pos.y+this.vel.y*dt);
            if(this.pos.y===0)this.vel.y=0;
          }
          poseGuard(this,dt);
        }
        if (!tank) {
          if (this.boostDry) {
            if (this.state==='air' || this.pos.y>.05) {
              this.boostWait=Math.max(this.boostWait,dt+.2);
            } else if (this.boost>=rearmBoost && !input?.key('dodge') && !input?.key('jump')) {
              this.boostDry=false;
            }
          }
          if (act.dodge && (this.boostDry || this.boost<quickBoostCost)) act={...act,dodge:false};
        }
        super.update(dt,act,input);
        if (!tank && this.boost<=emptyBoost) {
          this.boost=0;
          this.boostDry=true;
        }
        return;
      }
      this.stateT=Math.min(SORTIE_DURATION,this.stateT+dt);
      this.poseSortie(dt);
      if (this.stateT<SORTIE_DURATION) return;
      if (tank) {
        this.state='move';this.stateT=0;this.invuln=0;
      } else {
        this.setState('move');
        this.blendDur=.16;
      }
      this.game.onHeroLanded(this);
    }

    dodge(dir) {
      if (!tank) {
        this.boost=Math.max(0,this.boost-quickBoostCost);
        this.boostWait=.6;
      }
      return super.dodge(dir);
    }

    startSprint() {
      // The native empty-gauge sprint can hold its thrusters on indefinitely.
      this.setState('move');
      this.blendDur=.18;
      this.vel.x*=.6;
      this.vel.z*=.6;
    }

    updateAir(dt,act,dir,input) {
      // Recharging after landing and releasing the controls re-arms hovering.
      return super.updateAir(dt,act,dir,this.boostDry?undefined:input);
    }

    jump(dir,boosted) {
      return super.jump(dir,boosted && this.boost>emptyBoost && !this.boostDry);
    }

    takeHit(damage,x,z,heavy,kind) {
      if (this.state==='intro') return false;
      const blocked = blocksHit(this,x,z);
      const hit = blocked ? super.takeHit(damage*.6,x,z,false,'bullet') : super.takeHit(damage,x,z,heavy,kind);
      if (hit) this.actionMotion?.impact(this,x,z,blocked ? .56 : kind==='bullet' ? .42 : 1);
      return hit;
    }

    netState() {
      const net=super.netState();
      if (this.renderPose && this.state!=='intro') net.pose=Array.from(this.renderPose);
      const deck=this.sortieBerth?.group;
      if (deck?.visible) net.bay=[deck.position.x,deck.position.z,deck.rotation.y];
      if (this.state==='intro') net.rise=this.stateT;
      else if (this.sortieLift) net.standLift=this.sortieLift;
      return net;
    }

    applyNet(s,dt) {
      this.renderPose=null;
      this.footDt=dt;
      this.footDeck=s.standLift;
      const wasRising=this.state==='intro';
      if (s.bay) {
        if (!this.sortieBerth) installSortieYard(this.game);
        const bay=ensureBerth(this,...s.bay);
        if (s.st==='intro') this.pos.set(s.x,0,s.z);
        else if (wasRising || this.bayPhase!==1) {bay.update(1);this.bayPhase=1;}
      }
      super.applyNet(s,dt);
      showGuard(this);
      if (s.st==='intro') {
        // The core has already interpolated and applied the authoritative pose.
        // Recompute the same support from that pose rather than re-simulating.
        this.stateT=Math.min(SORTIE_DURATION,s.rise ?? 0);
        this.bayPhase=0;
        if (!this.sortieBerth) {
          installSortieYard(this.game);
          ensureBerth(this,s.x,s.z,s.h);
        }
        groundVisual(this,this.stateT);
      } else {
        if (wasRising) {
          releaseSortie(this);
          this.game.camera.sortie?.(this,1);
        }
        if (s.standLift) {
          this.rig.root.position.y+=s.standLift;
          this.rig.root.updateMatrixWorld(true);
        }
      }
    }

    reset() {
      if(this.shieldGuard?.shield)this.shieldGuard.shield.visible=false;
      releaseSortie(this);
      if (this.sortieBerth) this.sortieBerth.group.visible=false;
      this.boostDry=false;
      return super.reset?.();
    }

    attach(on) {
      if (!on) {releaseSortie(this); removeBerth(this);}
      return super.attach(on);
    }
  }
  if (!tank) return GroundSortie;
  // Tank is a separate native class. Both its initial deploy and 60%-health
  // redeploy use spawn(), while all seven Heroes already call startIntro().
  return class GroundTank extends GroundSortie {
    computePose(dt) {
      if(this.state!=='braced')super.computePose(dt);
    }
    spawn(x,z) {
      super.spawn(x,z);
      this.startIntro(x,z);
    }
  };
}
