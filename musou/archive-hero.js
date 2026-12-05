import * as T from 'three';
import {Hero} from 'dwg-original/src/game/hero.js';
import {Trail} from 'dwg-original/src/fx/fx.js';
import {archiveDef} from './definitions.js';
import {archiveAttacks} from './archive-attacks.js';
import {fireArchiveShot} from './archive-fire.js';
import {ZeonTracers} from './zeon-tracers.js';
import {archiveSpecials, createArchiveSpecialMoves, installArchiveSpecialFX, performArchiveSpecial} from './archive-specials.js';
import {archiveBladeColor, createArchiveGear} from './archive-gear.js';

const drives = {
  balanced:{hp:1280,run:10.2,boostSpeed:24.8,sprintSpeed:19.4,boostTime:2.05,defense:.96},
  speed:{hp:1210,run:11.5,boostSpeed:27.4,sprintSpeed:21.4,boostTime:2.18,defense:1.01},
  heavy:{hp:1510,run:9.45,boostSpeed:23.8,sprintSpeed:18.2,boostTime:1.98,defense:.87},
  support:{hp:1320,run:9.8,boostSpeed:24,sprintSpeed:19,boostTime:2.04,defense:.93},
};
const gunTokens=['rifle','sniper','gatling','launcher','cannon'];
const meleeTokens=new Set(['saber','dual','katana','scythe','mace','axe','claw']);

class ArchiveHero extends Hero {
  get hitSerial(){return this.game.projectiles?.serial ?? 0;}
  set hitSerial(value){if(value>0)this.game.projectiles.serial=value;}

  buildWeapons(){
    installArchiveSpecialFX(this.game);
    this.profile=archiveAttacks(this.suit.id);
    this.loadout=createArchiveGear(this,this.profile);
    this.lastWeapon=this.profile.rangedWeapon;
    this.frame={mode:'idle',weapon:this.lastWeapon,progress:0,moving:false,active:false};
    this.edgeBase=new T.Vector3();this.edgeTip=new T.Vector3();
    this.bladeTrails=['R','L'].map(()=>{
      const trail=new Trail(this.scene,archiveBladeColor(this.suit),9);
      this.scene.remove(trail.mesh);this.own(trail.mesh);trail.mesh.visible=false;
      return trail;
    });
    this.loadout.update(this.frame);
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
    for(const trail of this.bladeTrails){
      trail.hist.length=0;trail.intensity=0;trail.mesh.visible=false;
    }
  }
  onMoveStart(m,weapon){if(weapon)this.lastWeapon=weapon;}
  onWeapon(weapon){if(weapon)this.lastWeapon=weapon;}
  fire(shot){fireArchiveShot(this,shot);}
  suitEvent(event,arg){performArchiveSpecial(this,event,arg);}
  muzzle(out){return this.loadout.muzzle(out);}
  preVisuals(dt,active){
    const frame=this.frame;
    const w=active && this.wpn || this.lastWeapon;
    frame.mode=this.state==='musou'?'special':active?(meleeTokens.has(w)||w==='kick'||w==='shield'?'melee':'ranged'):'idle';
    frame.weapon=w;
    frame.active=active;
    frame.moving=Math.hypot(this.vel.x,this.vel.z)>1;
    frame.progress=active && this.move?.dur ? Math.min(1,this.moveT/this.move.dur) : 0;
    this.loadout.update(frame);
  }
  postVisuals(dt,active){
    const hit=active && meleeTokens.has(this.wpn) && this.move?.hits?.find(h=>this.moveT>=h.t-.055&&this.moveT<=h.t1+.055);
    for(let i=0;i<this.bladeTrails.length;i++){
      const trail=this.bladeTrails[i],side=i?'L':'R';
      const tracing=!!hit && (this.wpn==='dual' || (hit.side||'R')===side);
      if(!tracing && trail.intensity<.011){trail.hist.length=0;trail.mesh.visible=false;continue;}
      this.loadout.edge(this.edgeBase,side,false);
      this.loadout.edge(this.edgeTip,side,true);
      trail.push(this.edgeBase,this.edgeTip,tracing);
    }
  }
  netExtras(){
    const state={aw:this.wpn||this.lastWeapon,at:this.moveT};
    if(this.archiveTracers?.rounds.length)state.ab=this.archiveTracers.snapshot();
    return state;
  }
  applyNetExtras(s,dt){
    this.wpn=s.aw||this.profile.rangedWeapon;
    this.lastWeapon=this.wpn;
    this.moveT=s.at||0;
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
  const guide=[...profile.attackGuide,['S',special.name,'SP'],['U S',special.name+' · 공중 전개','SPA']];
  return {
    id:unit.id,cls:class extends ArchiveHero{constructor(game){super(game,cfg);}},cfg,
    archive:unit,pilot:unit.pilot,pilotName:unit.pilotName,pilotJp:unit.pilotName,
    unit:unit.name,unitShort:unit.name,unitJp:unit.code,
    role:special.name+' · '+special.description,
    equipment:[profile.meleeLabel,profile.rangedLabel],
    moves:guide.slice(0,3).map(([key,text])=>[key,text]).concat([['SP',special.name]]),guide,
    stats:{MELEE:Math.round(600/cfg.defense),SHOT:unit.tuning==='support'?810:650,
      DEFENSE:Math.round(485/cfg.defense),ARMOR:Math.round(10000*cfg.hp/1200),
      MOBILITY:Math.round(800*cfg.run/9.4),THRUSTER:Math.round(1000*cfg.boostTime*cfg.boostSpeed/43.7)},
  };
}
