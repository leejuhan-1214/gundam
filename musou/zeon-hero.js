// The three captured suits run the original pilot controller, combos, hit
// windows, boosts, stock spending, and co-op pose stream on their field rigs.
import * as T from 'three';
import {Hero} from 'dwg-original/src/game/hero.js';
import {sightPoint} from './arm-motion.js';
import {Trail} from 'dwg-original/src/fx/fx.js';
import {P} from 'dwg-original/src/core/rig.js';
import {assaultDef, zakuDef} from './definitions.js';
import {MOVES as zakuMoves, STANCE as zakuStance} from './zaku-moves.js';
import {MOVES as goufMoves, STANCE as goufStance, sampleGoufRod} from './gouf-moves.js';
import {MOVES as zgokMoves, STANCE as zgokStance} from './zgok-moves.js';
import {createZeonPlayerGear} from './zeon-player-gear.js';
import {ZeonTracers} from './zeon-tracers.js';

export const ZAKU = {
  id:'zaku',pilot:'gm',def:()=>zakuDef(),moves:zakuMoves,stance:zakuStance,guns:['gun'],
  hp:1060,run:8.1,boostSpeed:20.4,boostTime:1.65,sprintSpeed:16.2,defense:1,power:.93,
  debris:[0x626d45,0x394735,0x38403d],hitColor:0xffb556,impactColor:0xffb556,ringColor:0xffdc9b,spColor:0xffad5e,spAura:0xffb372,
  spDome:0xffdea2,spAirY:4.5,stepPitch:.90,
};
export const GOUF = {
  id:'gouf',pilot:'gm',def:()=>assaultDef('gouf'),moves:goufMoves,stance:goufStance,guns:['finger'],
  hp:1140,run:9,boostSpeed:22.6,boostTime:1.8,sprintSpeed:17.4,defense:.98,power:1.01,
  debris:[0x266991,0x244870,0x353e46],hitColor:0xffc268,impactColor:0xffc268,ringColor:0xffe4af,spColor:0x8acfff,spAura:0x99ddff,
  spDome:0xceefff,spAirY:4.3,
};
export const ZGOK = {
  id:'zgok',pilot:'gm',def:()=>assaultDef('zgok'),moves:zgokMoves,stance:zgokStance,guns:['palm'],
  hp:1230,run:7.3,boostSpeed:20,boostTime:1.6,sprintSpeed:15.6,defense:.96,power:1.06,
  debris:[0x486b85,0x2a4355,0x577d91],hitColor:0x9adfff,impactColor:0x9adfff,ringColor:0xc1efff,spColor:0x85dfff,spAura:0x65ccea,
  spDome:0xc4ffff,spAirY:4.8,stepPitch:.77,stepVol:1.12,
  gait:{stride:1.40,roll:.065,sway:.060,lean:.23,crouch:.09},
};

// Six individual launch wells sculpted into the top of the Z'Gok's torso.
// The small upward offset clears the rim while the missile unfolds.
const wells = [[.001,.986,.233],[-.214,.962,.152],[.215,.964,.151],[-.221,1.007,-.111],[.222,1.007,-.111],[.001,.978,-.221]];
const yAxis = new T.Vector3(0,1,0);
const gunAxis = new T.Vector3(), aimAxis = new T.Vector3();
const turn = new T.Quaternion(), current = new T.Quaternion(), parent = new T.Quaternion();
const identity = new T.Quaternion();
const beam = {dmg:17,kb:2,up:.5,w:.70,r:.52,speed:120,max:.37,pierce:1};
const condensed = {dmg:34,kb:7,up:4,w:1.65,r:.85,speed:120,max:.40,pierce:3,big:true};

export class ZeonHero extends Hero {
  // Native Hero increments hitSerial for every contact window. A shared combat
  // serial prevents simultaneous first blows by two pilots from looking like
  // repeated hits of the same swing to a crowd actor or officer.
  get hitSerial() { return this.game.projectiles?.serial ?? 0; }
  set hitSerial(value) {
    if (value > 0) this.game.projectiles.serial=value;
  }

  buildWeapons() {
    this.gear=createZeonPlayerGear(this);
    this.bullets=(this.suit.combatId||this.suit.id)==='zgok' ? null : new ZeonTracers(this);
    this.from=new T.Vector3();
    this.line=new T.Vector3();
    this.point=new T.Vector3();
    this.base=new T.Vector3();
    this.tip=new T.Vector3();
    this.rod=[0,0,0];
    this.gearFrame={action:null,move:null,progress:0,time:0,weapon:null,rod:this.rod,target:null};
    this.artState={time:0,melee:0,aimYaw:0};
    this.shootingLeft=(this.suit.combatId||this.suit.id)==='gouf';
    this.barrel=0;
    const colors=(this.suit.combatId||this.suit.id)==='zgok' ? [0x9bdee8,0x9bdee8] : [this.suit.hitColor];
    this.trails=colors.map(c=>{
      const t=new Trail(this.scene,c,10);
      this.scene.remove(t.mesh);
      this.own(t.mesh);
      t.mesh.visible=false;
      return t;
    });
    this.showGear(false,0);
  }

  reset() {
    super.reset();
    this.bullets?.reset();
    this.showGear(false,0);
  }

  update(dt,act,input) {
    // Machine-gun rounds continue to fly during their pilot's personal hit-stop.
    this.bullets?.update(dt);
    super.update(dt,act,input);
  }

  onInterrupt() {
    this.gear.reset();
    for (const t of this.trails) {
      t.hist.length=0;
      t.intensity=0;
      t.mesh.visible=false;
    }
  }

  onMoveStart(m) {
    this.shootingLeft=(this.suit.combatId||this.suit.id)==='gouf' || m.shots?.[0]?.side==='L';
    this.barrel=0;
  }

  showGear(active,time) {
    const frame=this.gearFrame;
    frame.action=active ? this.moveName : null;
    frame.move=active ? this.move : null;
    frame.progress=active && this.move?.dur ? Math.min(1,time/this.move.dur) : 0;
    frame.time=active ? time : 0;
    frame.weapon=active ? this.wpn : (this.suit.combatId||this.suit.id)==='zaku' ? 'gun' : null;
    frame.target=this.aimTgt;
    if ((this.suit.combatId||this.suit.id)==='gouf') sampleGoufRod(frame.move,frame.time,this.rod);
    this.gear.update(frame);
  }

  muzzle(out) {
    return this.gear.muzzle(out,this.shootingLeft,this.barrel);
  }

  // The original hand-held solver assumes a right-hand +Z gun. The Gouf shoots
  // down its left forearm, and either Z'Gok palm can fire down its local -Y.
  aimGun(shot=false) {
    if ((this.suit.combatId||this.suit.id)==='zaku') return super.aimGun(shot);
    if (!this.gunOut()) return;
    if (shot) this.gunW=1;
    if (!(this.gunW>.001)) return;
    const rig=this.rig, nodes=rig.nodes;
    const finger=(this.suit.combatId||this.suit.id)==='gouf';
    const part=finger ? 'fArmL' : this.shootingLeft ? 'palmL' : 'hand';
    const arm=this.shootingLeft ? 'uArmL' : 'uArmR';
    const shoulder=nodes[arm];
    nodes[part].updateWorldMatrix(true,false);
    if (finger) gunAxis.fromArray(rig.def.enemySockets.muzzle.axis);
    else gunAxis.set(0,-1,0);
    gunAxis.transformDirection(nodes[part].matrixWorld);
    if (this.gunAim) aimAxis.copy(this.gunAim);
    else aimAxis.set(Math.sin(this.aimYaw),0,Math.cos(this.aimYaw));
    turn.setFromUnitVectors(gunAxis,aimAxis.normalize());
    if (this.gunW<1) turn.slerp(identity,1-this.gunW);
    shoulder.getWorldQuaternion(current);
    shoulder.parent.getWorldQuaternion(parent).invert();
    shoulder.quaternion.copy(parent.multiply(turn).multiply(current)).normalize();
    const i=P[arm]*3;
    this.pose[i]=shoulder.rotation.x;
    this.pose[i+1]=shoulder.rotation.y;
    this.pose[i+2]=shoulder.rotation.z;
    shoulder.updateWorldMatrix(false,true);
  }

  fire(shot) {
    const g=this.game;
    this.shootingLeft=(this.suit.combatId||this.suit.id)==='gouf' || shot.side==='L';
    this.barrel=shot.barrel ?? 0;
    this.rig.root.position.copy(this.pos);
    this.rig.root.rotation.y=this.heading;
    this.showGear(true,this.moveT);
    const isMissile=shot.kind==='headMissile';
    const target=this.aimAt(this.aimYaw,isMissile ? 44 : 34,isMissile ? 1.55 : .75);
    if (isMissile) {
      const port=wells[shot.port ?? 0];
      this.rig.nodes.torso.localToWorld(this.from.fromArray(port));
      const bearing=target ? Math.atan2(target.x-this.pos.x,target.z-this.pos.z) : this.heading;
      this.line.set(Math.sin(bearing)*.65 + port[0]*.8,.90,Math.cos(bearing)*.65 + port[2]*.6).normalize();
      // Native soft aim sometimes returns only a commander's coordinates. The
      // missile needs the living actor itself to track its movement after launch.
      const homing=target && (target.alive !== undefined ? target : g.commanders.list.find(c=>
        c.alive && Math.abs(c.pos.x-target.x)<.005 && Math.abs(c.pos.z-target.z)<.005));
      g.projectiles.tankMissile(this,this.from,this.line,homing);
      g.fx.muzzle(this.from,this.line,0xffb96e,.62);
      g.audio.play('mg',{at:this.from,vol:.62,pitch:1.55});
      return;
    }

    this.muzzle(this.from);
    const p=target?.pos || target;
    if (p) this.point.set(p.x,(p.y || 0)+1.65,p.z);
    else {
      const reach=shot.down ? 8 : 35;
      this.point.set(this.pos.x+Math.sin(this.aimYaw)*reach,shot.down ? .2 : this.from.y,this.pos.z+Math.cos(this.aimYaw)*reach);
    }
    if (shot.ang) this.point.sub(this.from).applyAxisAngle(yAxis,shot.ang).add(this.from);
    this.gunAim ||= new T.Vector3();
    // Re-read the articulated muzzle after each turn, including close targets
    // for which moving the shoulder changes the line of sight appreciably.
    const sight=this.armMotion ? sightPoint(this,this.armMotion.point,this.point.x,this.point.y,this.point.z) : this.point;
    for (let i=0;i<3;i++) {
      this.gunAim.subVectors(sight,this.from).normalize();
      this.aimGun(true);
      this.muzzle(this.from);
    }
    this.line.subVectors(this.point,this.from).normalize();
    const heavy=shot.kind==='palmHeavy' || shot.heavy;
    if (this.bullets) this.bullets.fire(this.from,this.line,shot);
    else {
      const base=heavy ? condensed : beam;
      g.projectiles.heroBeam(this,this.from,this.line,{...base,dmg:shot.dmg ?? base.dmg,sp:!!shot.sp || this.state==='musou'});
    }
    const color=this.bullets ? 0xffac53 : 0xfc93dd;
    g.fx.muzzle(this.from,this.line,color,heavy ? .93 : this.bullets ? .42 : .65);
    g.audio.play(this.bullets ? 'mg' : heavy ? 'spray_cs' : 'spray',{vol:heavy ? .78 : .48,at:this.from});
    if (g.local===this) g.camera.kick(heavy ? 2.5 : .7);
  }

  preVisuals(dt,active) {
    const art=this.artState;
    art.time=this.game.time;
    art.aimYaw=Math.atan2(Math.sin(this.aimYaw-this.heading),Math.cos(this.aimYaw-this.heading));
    art.melee=active && this.wpn==='claw' ? Math.sin(Math.PI*Math.min(1,this.moveT/this.move.dur)) : 0;
    this.rig.def.animateEnemyArmor?.(this.rig,art);
    this.showGear(active,this.moveT);
  }

  postVisuals(dt,active) {
    const move=active ? this.move : null;
    const weapon=this.gearFrame.weapon, time=this.moveT;
    const window=move?.hits?.find(h=>h.onLand ? this.landed && time<=(move.plunge?.land ?? .36)+.16 : time>=h.t-.075 && time<=h.t1+.07);
    const side=window?.side || move?.trailSide || 'R';
    const swing=window && ['claw','saber','rod','hawk'].includes(weapon);
    for (let i=0;i<this.trails.length;i++) {
      const t=this.trails[i], left=i===1;
      const on=swing && (side==='both' || side===(left ? 'L' : 'R'));
      if (!on && t.intensity<.011) {
        t.hist.length=0;
        t.mesh.visible=false;
        continue;
      }
      this.gear.meleeTip(this.tip,left);
      const node=left ? this.rig.nodes.palmL : this.rig.nodes.hand;
      node.getWorldPosition(this.base);
      this.base.lerp(this.tip,weapon==='rod' ? .91 : .48);
      t.push(this.base,this.tip,on);
    }
  }

  netExtras() {
    return {zw:this.gearFrame.weapon,zt:this.moveT,za:this.artState.aimYaw,zl:this.landed,
      ...(this.bullets ? {zb:this.bullets.snapshot()} : {})};
  }

  applyNetExtras(s,dt) {
    this.wpn=s.zw;
    this.moveT=s.zt || 0;
    this.aimYaw=this.heading+(s.za || 0);
    this.landed=!!s.zl;
    const active=this.state==='attack' || this.state==='musou';
    this.preVisuals(dt,active);
    this.rig.root.updateMatrixWorld(true);
    this.postVisuals(dt,active);
    this.bullets?.replay(s.zb,Math.min(.05,this.game.netAge || 0));
  }
}

export class Zaku extends ZeonHero {constructor(game){super(game,ZAKU);}}
export class Gouf extends ZeonHero {constructor(game){super(game,GOUF);}}
export class ZGok extends ZeonHero {constructor(game){super(game,ZGOK);}}
