import {ArmMotion, sightPoint} from './arm-motion.js';
import {nativeSpecialMove,nativeSpecialCue,moveNativeFlier,fireAirTank,specialLabels} from './sortie-specials.js';
import {comboCue} from './combo-effects.js';
import {nativeAirFollowUp,nativeAirLabel,nativeComboMove} from './native-combos.js';
import {P,Clip} from 'dwg-original/src/core/rig.js';
import {BLADE} from 'dwg-original/src/game/moves.js';

// Hull, drive and weapon output are balanced separately. The underlying move lists
// retain their own animation timing, ammo pattern, projectiles and special effects.
const nativeDrives = {
  gundam:{},
  guncannon: {hp:1300, defense:.95, run:9.4, boostSpeed:23.1, boostTime:1.96, sprintSpeed:18, power:1.07},
  gm:        {hp:1220, defense:.98, run:9.7, boostSpeed:23.6, boostTime:2.05, sprintSpeed:18.7, power:1.36},
  ball:      {hp:1200, defense:1, run:9.4, boostSpeed:24.8, boostTime:2.12, sprintSpeed:18.2, power:1.34},
  zaku:      {hp:1240, defense:.98, run:9.5, boostSpeed:23.4, boostTime:1.98, sprintSpeed:18.4, power:1.03},
  gouf:      {hp:1200, defense:.97, run:10.1, boostSpeed:25, boostTime:2.05, sprintSpeed:19.8, power:1.08},
  zgok:      {hp:1290, defense:.96, run:9.4, boostSpeed:23.2, boostTime:2.08, sprintSpeed:18, power:.82},
  guntank:   {hp:1250, defense:.9, run:9.4, power:.30},
};
const archiveDrives = {
  balanced:{hp:1220,defense:.98,run:9.8,boostSpeed:23.8,boostTime:2.00,sprintSpeed:18.7},
  speed:{hp:1180,defense:1.01,run:10.35,boostSpeed:25.1,boostTime:2.07,sprintSpeed:19.8},
  heavy:{hp:1340,defense:.96,run:9.1,boostSpeed:22.8,boostTime:1.93,sprintSpeed:17.8},
  support:{hp:1250,defense:.97,run:9.55,boostSpeed:23.4,boostTime:1.98,sprintSpeed:18.3},
};
// strike scales normal contacts. finish scales contacts on charge branches. Volley
// scales projectiles in combo moves, independently of repeated standing fire (tap).
const weapons = {
  guncannon:{finish:1.63,sp:.84,charge:.89},
  ball:{strike:.76,finish:.52,sp:.82,air:1.7,charge:.43},
  gm:{opening:23,strike:.74,volley:.45,sp:1.55,air:1.5,charge:.59},
  zaku:{opening:25,reach:1.28,strike:.79,finish:1.09,tap:.58,sp:4.04,air:2.65,charge:1.82},
  gouf:{reach:1.28,strike:1.32,tap:.61,sp:3.65,air:2.3,charge:3.15},
  zgok:{opening:32,strike:1.12,finish:1.03,reach:1.32,sp:3.9,air:2.6,charge:1.91},
  guntank:{sp:2.05,air:1.65},
  sazabi:{opening:50,reach:1.14,strike:1.13,tap:.35,sp:1.04},
  'gundam-f91':{opening:47,reach:1.16,tap:.56,sp:1.64},
  sinanju:{tap:.57,sp:1.90},
  'hi-nu':{opening:48,reach:1.16,tap:.59,sp:.91},
  'gundam-mk-ii':{opening:30,reach:1.19,tap:.61,sp:1.80},
  'zeta-gundam':{opening:27,reach:1.11,tap:.57,sp:1.69},
  'gundam-alex':{opening:58,reach:1.24,strike:.87,finish:.86,tap:.55,sp:1.47,air:2.03},
  'gundam-ez8':{opening:48,reach:1.24,finish:1.85,volley:1.72,tap:.70,sp:1.41},
  'gundam-ground-type':{reach:1.10,finish:1.08,tap:.70,sp:2.12},
  'ex-s-gundam':{opening:50,reach:1.22,strike:1.09,finish:.87,volley:.63,tap:.47,sp:1.55},
  virtue:{opening:46,reach:1.22,tap:.75,sp:1.62},
};
// Eight seconds of normal / ranged fire into one target at 60 Hz. Matching the
// RX-78-2 reference card (600 in each column) keeps the select screen comparable.
const cardDamage={
  gundam:[460,195], guncannon:[513,209], ball:[462,226], gm:[476,230], zaku:[488,233],
  gouf:[499,254], zgok:[501,195], guntank:[475,236], sazabi:[479,240],
  'gundam-f91':[515,202], sinanju:[459,205], 'hi-nu':[473,212], 'gundam-mk-ii':[473,205],
  'zeta-gundam':[486,205], 'gundam-alex':[499,246], 'gundam-ez8':[500,251],
  'gundam-ground-type':[470,257], 'ex-s-gundam':[445,244], virtue:[447,264],
};
const tankConfig = {id:'guntank', pilot:'hayato', hp:1500, defense:.90, run:8.8};
const fitted=Symbol('sortie balance');

const meleeWeapons=new Set(['saber','sabers','dual','axe','sword','hawk','kick','shield','claw','javelin','hammer','rod']);
const swingJoints=[[P.torso,.25],[P.uArmR,.21],[P.fArmR,.14],[P.uArmL,.21],[P.fArmL,.14],
  [P.thighR,.12],[P.thighL,.12]];
function isMeleePose(move,t){
  let w=move.saber?'saber':null;
  for(const [when,token] of move.wpn||[]){
    if(when>t)break;
    w=token;
  }
  return meleeWeapons.has(w)||(!w&&!move.shots?.length);
}
function accentMelee(move){
  if(!move.hits?.length || !move.clip?.keys.some(k=>isMeleePose(move,k.t)))return move.clip;
  const clip=Object.create(Clip.prototype),rest=move.clip.keys[0].pose;
  clip.dur=move.clip.dur;
  clip.keys=move.clip.keys.map(key=>{
    if(!isMeleePose(move,key.t))return key;
    const pose=key.pose.slice();
    for(const [part,gain] of swingJoints){
      for(let axis=0;axis<3;axis++){
        const i=part*3+axis;
        pose[i]+=Math.max(-.27,Math.min(.27,(pose[i]-rest[i])*gain));
      }
    }
    // Hold anticipation and follow-through visibly without moving the impact cue.
    return {...key,pose,ease:t=>key.ease(Math.max(0,Math.min(1,(t-.12)/.73)))};
  });
  return clip;
}

function fitMoves(moves,unit,id) {
  if(!moves)return;
  return Object.fromEntries(Object.entries(moves).map(([name,move])=>{
    if(move.sp)return [name,nativeSpecialMove(id,name,move)];
    const tap=move.shot;
    const strike=(/^C[2-6]/.test(name)?unit.finish:unit.strike)??1;
    const shot=(tap?unit.tap:unit.volley)??1;
    const fit={...nativeComboMove(id,name,move),clip:accentMelee(move)};
    if(tap){
      const repeat=name!=='C1';
      const recovery=repeat?.24:.13;
      fit.chain=move.chain+recovery;
      fit.dur=move.dur+recovery;
    }
    const reach=unit.reach??1;
    if(move.hits && (strike!==1 || reach!==1))fit.hits=move.hits.map(hit=>{
      const contact={...hit,dmg:hit.dmg*strike};
      if(hit.range)contact.range=hit.range*reach;
      if(hit.len)contact.len=hit.len*reach;
      if(hit.width)contact.width=hit.width*reach;
      return contact;
    });
    if(shot!==1 && move.shots)fit.shots=move.shots.map(round=>round.dmg!=null
      ? {...round,dmg:round.dmg*shot}
      : {...round,power:(round.power??1)*shot});
    return [name,fit];
  }));
}

function cardStats(entry,cfg) {
  const thrusters=cfg.boostSpeed?cfg.boostSpeed*cfg.boostTime/(23*1.9):1;
  const damage=cardDamage[entry.id]??cardDamage.gundam;
  return {MELEE:Math.round(600*damage[0]/cardDamage.gundam[0]),SHOT:Math.round(600*damage[1]/cardDamage.gundam[1]),
    DEFENSE:Math.round(485/cfg.defense),ARMOR:Math.round(10000*cfg.hp/1200),
    MOBILITY:Math.round(800*cfg.run/9.4),THRUSTER:Math.round(1000*thrusters)};
}

export function withGundamPower(entry) {
  const drive=entry.archive?archiveDrives[entry.archive.tuning]:nativeDrives[entry.id];
  if(!drive||entry.cls[fitted])return entry;
  const native=entry.cfg??tankConfig, unit=weapons[entry.id]??{};
  const cfg={...native,...drive};
  const moves=fitMoves(native.moves,unit,entry.id);
  if(moves){
    const airFollow=nativeAirFollowUp(entry.id,moves.JA,native.stance);
    if(airFollow)moves.JA2=airFollow;
    cfg.moves=moves;
  }
  const Native=entry.cls;
  class SortieSuit extends Native {
    static [fitted]=true;
    constructor(...args){
      super(...args);
      this.suit={...this.suit,...cfg,_def:this.rig.def};
      if(moves)this.moves=moves;
      this.hp=this.maxHp=cfg.hp;
      this.run=cfg.run;
      if(this.gaitSpec)this.gaitSpec={...this.gaitSpec,speed:cfg.run};
    }
    update(dt,act,input){
      if(this.suit.id===entry.id && this.gaitSpec) {
        this.armMotion ??= new ArmMotion(this.rig.nodes);
        this.armMotion.begin(dt,this);
      }
      this.jumpSpecial=!!act.musou && (act.jump||this.state==='air'||(this.state==='attack'&&this.move?.isAir));
      super.update(dt,act,input);
    }
    aimGunTo(x,y,z,out) {
      if(!this.armMotion)return super.aimGunTo(x,y,z,out);
      const p=sightPoint(this,this.armMotion.point,x,y,z);
      return super.aimGunTo(p.x,p.y,p.z,out);
    }
    aimGun(shot=false) {
      const arms=this.armMotion;
      if(!arms)return super.aimGun(shot);
      const raised=this.gunOut();
      if(raised){
        const yaw=this.aimYaw, direction=this.gunAim;
        arms.aim(this);
        super.aimGun(shot);
        this.aimYaw=yaw;
        this.gunAim=direction;
      }
      // A stale gunAim during the return to a walk used to tug the shoulder
      // back towards the previous target, even if a new attack had started.
      if(raised || this.state==='move' || this.state==='air')arms.settle(this,raised);
    }
    spPhase(name,dir,again){
      if(name==='SP_IN'&&this.takeoff!==null&&this.takeoff!==undefined){
        this.spKind='air';this.pos.y=this.takeoff;name='SPA_IN';
      }
      super.spPhase(name,dir,again);
    }
    startMove(name,dir){
      if(name==='JA' && this.airAttacks===1 && this.moves.JA2)name='JA2';
      super.startMove(name,dir);
    }
    moveEvent(name,arg){
      if(name==='combo-cue')comboCue(this,arg);
      else if(name==='sortie-special')nativeSpecialCue(this,arg);
      else super.moveEvent(name,arg);
    }
    updateMusou(dt,...args){
      this.resolvingSpecial=true;
      try { this.advanceSpecial(dt,...args); }
      finally { this.resolvingSpecial=false; }
    }
    advanceSpecial(dt,...args){
      if(entry.id!=='guntank')moveNativeFlier(this,dt);
      super.updateMusou(dt,...args);
    }
    startMusou(){
      this.takeoff=(this.jumpSpecial||this.state==='air'||this.move?.isAir&&this.state==='attack')?this.pos.y:null;
      this.specialBeat=0;this.sortieFlight=null;this.flightTime=0;
      // Native activation already pushes nearby enemies away before the first
      // shot. Focused gun specials deal part of their budget on that same pulse.
      this.openingSpecial=true;
      this.resolvingSpecial=true;
      try { super.startMusou(); }
      finally { this.openingSpecial=false;this.resolvingSpecial=false; }
    }
    set spPower(value){this.stockMultiplier=value;}
    get spPower(){
      const stock=this.stockMultiplier??1;
      if(this.state!=='musou')return stock;
      if(this.openingSpecial && unit.opening)return unit.opening/(5*(cfg.power??1));
      let multiplier=unit.sp;
      if(this.spKind==='air')multiplier=unit.air??unit.sp;
      if(this.spKind==='charge')multiplier=unit.charge??(entry.archive?unit.sp:1);
      return stock*(multiplier??1);
    }
  }
  let cls=SortieSuit;
  if(entry.id==='gm')cls=class SortieGM extends SortieSuit {
    setBlade(amount){
      super.setBlade(amount);
      this.blade.scale.z=Math.max(.001,BLADE*amount);
    }
    fire(round){
      // The native fan uses a fixed beam spec. Set each pellet's damage at launch
      // so all five can still connect point-blank and separate at long range.
      const beams=this.game.projectiles.beams, before=beams.length;
      super.fire(round);
      if(round.kind==='fan' && beams.length>before)beams[before].dmg*=unit.volley;
    }
  };
  if(entry.id==='guntank')cls=class SortieTank extends SortieSuit {
    startMusou(){
      const air=this.jumpSpecial||this.state==='air';
      this.spKind=air?'air':'ground';super.startMusou();
    }
    advanceSpecial(dt,dir){
      if(this.spKind==='air'){fireAirTank(this,dt);return;}
      const elapsed=this.stateT;this.stateT=elapsed*.75;
      const first=this.queue.length;
      super.advanceSpecial(dt,dir);
      // The last ring of SP shells is still queued when the tank regains control.
      for(let i=first;i<this.queue.length;i++)this.queue[i].special=true;
      if(this.state==='musou')this.stateT=elapsed;
    }
    fireQueued(round){
      this.resolvingSpecial=!!round.special;
      try { super.fireQueued(round); }
      finally { this.resolvingSpecial=false; }
    }
    burst(){
      const fullVolley=this.combo===3;
      super.burst();this.cool+=.20;
      if(fullVolley)this.game.fx.ring(this.pos,1.05,2.8,0xffc486,.27,this.pos.y+1.1,[.35,0]);
    }
    cannon(){
      const barrage=this.combo>=2;
      super.cannon();this.cool+=.28;
      if(barrage)this.game.fx.ring(this.pos,.85,3.35,0xffad67,.35,this.pos.y+.62);
    }
    drive(dt,dir,mul){super.drive(dt,dir,mul*cfg.run/native.run);}
    dodge(dir){
      super.dodge(dir);
      this.dodgeDir.x*=32/26;
      this.dodgeDir.z*=32/26;
    }
  };
  const labels=specialLabels[entry.id];
  let guide=entry.guide;
  const airLabel=nativeAirLabel(entry.id);
  if(airLabel)guide=guide?.flatMap(row=>row[2]==='JA'?[row,['U J J / U K J',airLabel,'JA2','new']]:[row]);
  if(labels){
    const attacks=guide.filter(row=>!['SP','SPA','SPC'].includes(row[2]));
    const held=guide.filter(row=>row[2]==='SPC');
    guide=[...attacks,['S',labels[0],'SP','new'],...held,['U S',labels[1],'SPA','new']];
  }
  const listed=labels?[...entry.moves.filter(([key])=>key!=='SP'),['I',labels[0]],['Space + I',labels[1]]]:entry.moves;
  return {...entry,cls,guide,moves:listed,...(entry.cfg?{cfg}:{}),stats:cardStats(entry,cfg)};
}
