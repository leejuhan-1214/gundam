import * as T from 'three';
import {Hero,curve} from 'dwg-original/src/game/hero.js';
import {RY} from 'dwg-original/src/core/rig.js';
import {Trail} from 'dwg-original/src/fx/fx.js';
import {advanceWaveRider} from './wave-rider.js';
import {archiveDef} from './definitions.js';
import {archiveAttacks} from './archive-attacks.js';
import {fireArchiveShot,updateArchiveGrip,clearArchiveGrip} from './archive-fire.js';
import {ZeonTracers} from './zeon-tracers.js';
import {archiveSpecials,aerialSpecials, createArchiveSpecialMoves, installArchiveSpecialFX, performArchiveSpecial,
  advanceArchiveSpecialMotion} from './archive-specials.js';
import {archiveBladeColor, createArchiveGear} from './archive-gear.js';
import {tomahawkEmitters} from './sazabi-tomahawk.js';

const drives = {
  balanced:{hp:1280,run:10.2,boostSpeed:24.8,sprintSpeed:19.4,boostTime:2.05,defense:.96},
  speed:{hp:1210,run:11.5,boostSpeed:27.4,sprintSpeed:21.4,boostTime:2.18,defense:1.01,
    gait:{stride:1.50,lift:[.11,.29],crouch:.022,turn:.14}},
  heavy:{hp:1510,run:9.45,boostSpeed:23.8,sprintSpeed:18.2,boostTime:1.98,defense:.87,
    gait:{stride:1.37,duty:[.60,.38],lift:[.085,.24],turn:.105,lean:.20,bob:.014}},
  support:{hp:1320,run:9.8,boostSpeed:24,sprintSpeed:19,boostTime:2.04,defense:.93,
    gait:{stride:1.40,turn:.09,roll:.038,arm:[.055,.065],lean:.20}},
};
const gunTokens=['rifle','sniper','gatling','launcher','cannon','machinegun','hypermega','bazooka'];
const trackingMounts=new Set(['remote','vsbr','fullburst','rail','plasma','cannon']);
const meleeTokens=new Set(['saber','dual','katana','scythe','mace','axe']);
const bodyAttacks=new Set(['claw','kick','shield']);

class ArchiveHero extends Hero {
  get hitSerial(){return this.game.projectiles?.serial ?? 0;}
  set hitSerial(value){if(value>0)this.game.projectiles.serial=value;}

  buildWeapons(){
    installArchiveSpecialFX(this.game);
    this.profile=archiveAttacks(this.suit.id);
    this.loadout=createArchiveGear(this,this.profile);
    this.lastWeapon=this.profile.rangedWeapon;
    this.frame={mode:'idle',weapon:this.lastWeapon,progress:0,moving:false,active:false,
      dt:0,elapsed:0,duration:0,moveName:'',target:null};
    this.aimPoint=new T.Vector3();
    this.edgeBase=new T.Vector3();this.edgeTip=new T.Vector3();
    this.bladeTracks=this.suit.id==='sazabi'
      ? tomahawkEmitters.map(emitter=>({side:'R',emitter}))
      : [{side:'R'},{side:'L'}];
    this.bladeTrails=this.bladeTracks.map(({emitter})=>{
      const trail=new Trail(this.scene,archiveBladeColor(this.suit),emitter?7:9);
      this.scene.remove(trail.mesh);this.own(trail.mesh);trail.mesh.visible=false;
      return trail;
    });
    this.loadout.update(this.frame);
  }
  gunOut(){
    return !(this.suit.id==='zeta-gundam'&&this.state==='musou'&&this.moveName!=='SP_FOLLOW')&&super.gunOut();
  }
  rounds(){
    if(!this.archiveTracers){
      this.archiveTracers=new ZeonTracers(this);
      if(this.attached)this.scene.add(this.archiveTracers.mesh);
    }
    return this.archiveTracers;
  }
  update(dt,act,input){
    this.archiveTracers?.update(dt);
    super.update(dt,act,input);
  }
  reset(){
    super.reset();
    this.archiveTracers?.reset();
    this.lastWeapon=this.profile.rangedWeapon;
    this.onInterrupt();
  }
  onInterrupt(){
    clearArchiveGrip(this);
    this.archiveStep=null;
    this.waveRun=null;
    this.aerialFlight=null;
    this.archiveCast=null;
    for(const trail of this.bladeTrails){
      trail.hist.length=0;trail.intensity=0;trail.mesh.visible=false;
    }
  }
  onMoveStart(m,weapon){
    clearArchiveGrip(this);
    this.waveRun=null;
    this.aerialFlight=null;
    this.equipmentTarget=null;
    this.onWeapon(weapon);
  }
  onWeapon(weapon){
    if(!weapon)return;
    if(!bodyAttacks.has(weapon) && weapon!=='belly')this.lastWeapon=weapon;
    if(trackingMounts.has(weapon))this.equipmentTarget=this.aimAt(this.aimYaw,48,Math.PI);
  }
  onMoveTick(m,t,prevT,dt){
    if(m.strafe){
      const delta=curve(m.strafe,t)-curve(m.strafe,prevT);
      const steps=Math.ceil(Math.abs(delta)/.34);
      const x=Math.cos(this.heading)*delta,z=-Math.sin(this.heading)*delta;
      for(let i=0;i<steps;i++){
        const nx=this.pos.x+x/steps,nz=this.pos.z+z/steps;
        if(this.game.world.blocked(nx,nz,this.radius))break;
        this.pos.x=nx;this.pos.z=nz;
      }
    }
    // Projectiles sample the animated barrel before the render pass.
    if(this.suit.id==='zeta-gundam' && this.moveName==='SP_ATTACK')advanceWaveRider(this,t);
    else advanceArchiveSpecialMotion(this,t,dt);
    this.rig.root.position.copy(this.pos);
    this.rig.root.rotation.y=this.heading;
    this.preVisuals(dt,true);
    updateArchiveGrip(this,m,t,prevT);
  }
  fire(shot){fireArchiveShot(this,shot);}
  suitEvent(event,arg){performArchiveSpecial(this,event,arg);}
  muzzle(out){return this.loadout.muzzle(out);}
  preVisuals(dt,active){
    const frame=this.frame;
    const w=active && this.wpn || this.lastWeapon;
    frame.mode=this.state==='musou'?'special':active?(meleeTokens.has(w)||bodyAttacks.has(w)||w==='gun-bash'?'melee':'ranged'):'idle';
    frame.weapon=w;
    frame.active=active;
    frame.dt=active && frame.moveName===this.moveName && frame.elapsed===this.moveT?0:dt;
    frame.moveName=active?this.moveName:'';
    frame.elapsed=active?this.moveT:0;
    frame.duration=active?this.move.dur:0;
    frame.tomahawk=active?this.move.tomahawk:null;
    frame.weaponStart=0;frame.weaponEnd=frame.duration;
    if(active && this.move.wpn){
      for(const [time] of this.move.wpn){
        if(time>frame.elapsed){frame.weaponEnd=time;break;}
        frame.weaponStart=time;
      }
    }
    frame.world=this.game.world;
    if(this.game.net?.role!=='guest'){
      const tracksTarget=active && (trackingMounts.has(w)||this.state==='musou'&&this.equipmentTarget);
      const tracked=tracksTarget && (this.game.lockTarget?.(this) || this.aimTgt || this.equipmentTarget);
      const p=tracked && tracked.alive!==false && (tracked.pos || tracked);
      frame.target=p?this.aimPoint.set(p.x,(p.y??0)+1.65,p.z):null;
    }
    frame.moving=Math.hypot(this.vel.x,this.vel.z)>1;
    frame.progress=active && this.move?.dur ? Math.min(1,this.moveT/this.move.dur) : 0;
    this.loadout.update(frame);
  }
  postVisuals(dt,active){
    const windows=this.move?.hits||this.move?.cuts;
    const hit=active && meleeTokens.has(this.wpn) && windows?.find(h=>this.moveT>=h.t-.055&&this.moveT<=h.t1+.055);
    for(let i=0;i<this.bladeTrails.length;i++){
      const trail=this.bladeTrails[i],{side,emitter}=this.bladeTracks[i];
      const swinging=!!hit && (hit.side==='both' || hit.side===side || !hit.side && (this.wpn==='dual' || side==='R'));
      const tracing=swinging && this.loadout.edge(this.edgeTip,side,true,emitter);
      if(tracing){
        this.loadout.edge(this.edgeBase,side,false,emitter);
        trail.push(this.edgeBase,this.edgeTip,true);
      }else if(trail.intensity>=.011){
        const last=trail.hist[0];
        trail.push(last.b,last.t,false);
      }else{
        trail.hist.length=0;
        trail.mesh.visible=false;
      }
    }
  }
  netExtras(){
    const state={aw:this.wpn||this.lastWeapon,at:this.moveT};
    if(this.frame.target)state.fp=this.frame.target.toArray();
    if(this.archiveTracers?.rounds.length)state.ab=this.archiveTracers.snapshot();
    return state;
  }
  applyNet(s,dt){
    const n=this.net, blend=Math.min(1,(this.game.netAge||0)/.05);
    if(n && blend<1){
      // A completed spinning cut can end at 2π. Blend back to the next
      // stance across the nearest angle, keeping the planted body upright.
      for(let i=0;i<s.pose.length;i++){
        if(i===RY)continue;
        const delta=n.npose[i]-n.pose[i];
        if(Math.abs(delta)>Math.PI)s.pose[i]=n.pose[i]+Math.atan2(Math.sin(delta),Math.cos(delta))*blend;
      }
    }
    super.applyNet(s,dt);
  }
  applyNetExtras(s,dt){
    this.wpn=s.aw||this.profile.rangedWeapon;
    this.lastWeapon=this.wpn;
    const elapsed=s.at||0;
    // The netcode interpolates body poses over a snapshot interval. Use the
    // same clock for equipment, including both halves of a repeated shot.
    if(this.net?.s!==this.equipmentSnapshot || !this.net){
      const continued=this.equipmentMove===s.mv && elapsed>=this.equipmentEnd;
      this.equipmentStart=continued?this.moveT:elapsed;
      this.equipmentEnd=elapsed;
      this.equipmentMove=s.mv;
      this.equipmentSnapshot=this.net?.s;
    }
    this.moveT=T.MathUtils.lerp(this.equipmentStart,this.equipmentEnd,Math.min(1,(this.game.netAge||0)/.05));
    this.frame.target=s.fp?this.aimPoint.fromArray(s.fp):null;
    if(s.ab?.length || this.archiveTracers)this.rounds().replay(s.ab,Math.min(.05,this.game.netAge||0));
    this.preVisuals(dt,!!this.move);
    this.rig.root.updateMatrixWorld(true);
    this.postVisuals(dt,!!this.move);
  }
}

export function archiveEntry(unit) {
  const profile=archiveAttacks(unit.id), special=archiveSpecials[unit.id], tuning=drives[unit.tuning];
  let moveSet;
  const cfg={
    id:unit.id, pilot:unit.pilot, archive:unit, def:()=>archiveDef(unit.id), stance:profile.stance,
    get moves(){return moveSet??={...profile.moves,...createArchiveSpecialMoves(unit.id,profile.stance)};},
    ...tuning, guns:gunTokens, hitColor:unit.tint, ringColor:unit.tint, impactColor:unit.tint,
    spColor:unit.tint,spAura:unit.tint,spDome:unit.tint,spAirY:4.8,spAirReach:7.5,
    debris:[0x424b57,0xa5b0b9,unit.tint],
  };
  const aerial=aerialSpecials[unit.id];
  const guide=[...profile.attackGuide,
    ['S',special.name+' · '+special.description,'SP'],
    ['S 길게',special.name+' 충전 · SP를 더 쓰면 위력 증가','SPC'],
    ['U S',aerial.name+' · '+aerial.description,'SPA'],
  ];
  return {
    id:unit.id,cls:class extends ArchiveHero{constructor(game){super(game,cfg);}},cfg,
    archive:unit,pilot:unit.pilot,pilotName:unit.pilotName,pilotJp:unit.pilotName,
    unit:unit.name,unitShort:unit.name,unitJp:unit.code,
    role:special.name+' · '+special.description,
    equipment:[profile.meleeLabel,profile.rangedLabel],
    moves:guide.slice(0,3).map(([key,text])=>[key,text]).concat([['I',special.name],['Space + I',aerialSpecials[unit.id].name]]),guide,
    stats:{MELEE:Math.round(600/cfg.defense),SHOT:unit.tuning==='support'?810:650,
      DEFENSE:Math.round(485/cfg.defense),ARMOR:Math.round(10000*cfg.hp/1200),
      MOBILITY:Math.round(800*cfg.run/9.4),THRUSTER:Math.round(1000*cfg.boostTime*cfg.boostSpeed/43.7)},
  };
}
