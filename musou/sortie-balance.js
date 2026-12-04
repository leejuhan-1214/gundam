// RX-78-2 reference: 1,200 HP, 9.4 run, 23 boost for 1.9 s, 18 sprint.
// At 60 Hz against one target, eight seconds of J/K dealt 488/299 damage.
// A single ground SP plus ordinary attacks in that same window dealt 771.
// The pilots keep the timing, reach, ammo pattern and handling of their own suit.
const specs = {
  guncannon: {hp:1300, defense:.86, run:9.4, boostSpeed:23.1, boostTime:1.96, sprintSpeed:18, power:1.07},
  gm:        {hp:1220, defense:.97, run:9.7, boostSpeed:23.6, boostTime:2.05, sprintSpeed:18.7, power:1.36},
  ball:      {hp:1200, defense:1, run:9.4, boostSpeed:24.8, boostTime:2.18, sprintSpeed:18.2, power:1.34},
  zaku:      {hp:1240, defense:.95, run:9.5, boostSpeed:23.4, boostTime:1.98, sprintSpeed:18.4, power:1.03},
  gouf:      {hp:1240, defense:.94, run:10.1, boostSpeed:25, boostTime:2.05, sprintSpeed:19.8, power:1.08},
  zgok:      {hp:1320, defense:.90, run:9.4, boostSpeed:23.2, boostTime:2.08, sprintSpeed:18.0, power:1.12},
  guntank:   {hp:1500, defense:.90, run:9.4, power:1},
};
const specialPower = {
  gm:   {ground:1.76, air:1.60},
  ball: {air:2.0},
  zaku: {ground:4.04, air:2.65, charge:1.26},
  gouf: {ground:4.8, air:2.3, charge:2.20},
  zgok: {ground:3.0, air:2.0},
};
// Damage dealt to one target before refitting; used to convert the native card
// ratings onto the RX-78-2 scale. The tank's J controls its missile pods.
const damage = {
  guncannon:[479,299], gm:[435.2,215.3], ball:[363.2,192.5], zaku:[558,558],
  gouf:[353.5,551.5], zgok:[578.8,396.4], guntank:[1737.2,1122],
};
const sturdyTank = {id:'guntank', pilot:'hayato', hp:1500, defense:.90, run:8.8, power:1};
const fitted=Symbol('sortie balance');

function tunedMoves(entry){
  const moves=entry.cfg?.moves;
  if(entry.id!=='gouf')return moves;
  // The Gouf's pods already outdamage the beam rifle. Increase the output of
  // the heat sword and rod without applying that increase to its finger guns.
  return Object.fromEntries(Object.entries(moves).map(([name,move])=>[
    name, !move.sp && move.hits ? {...move,hits:move.hits.map(h=>({...h,dmg:h.dmg*1.36}))} : move
  ]));
}

function cardStats(entry,cfg,native){
  const [normal,shot]=damage[entry.id], power=cfg.power/(native.power??1);
  const meleePower=entry.id==='gouf'?power*1.36:power;
  const thrusters=cfg.boostSpeed?cfg.boostSpeed*cfg.boostTime/(23*1.9):1;
  const measured={MELEE:600*normal*meleePower/488, SHOT:600*shot*power/299,
    DEFENSE:485/cfg.defense, ARMOR:10000*cfg.hp/1200,
    MOBILITY:800*cfg.run/9.4, THRUSTER:1000*thrusters};
  return Object.fromEntries(Object.entries(measured).map(([key,value])=>[
    key,Math.max(entry.stats[key],Math.round(value))
  ]));
}

export function withGundamPower(entry){
  const tune=specs[entry.id];
  if(!tune||entry.cls[fitted])return entry;
  const native=entry.cfg??sturdyTank;
  const cfg={...native,...tune};
  const moves=tunedMoves(entry);
  if(moves)cfg.moves=moves;
  const specials=specialPower[entry.id];
  const Native=entry.cls;

  class SortieSuit extends Native {
    static [fitted]=true;
    constructor(...args){
      super(...args);
      // Native constructors supply their own config and cache the model. Keep
      // that instance's model and any subclass-specific fields, then refit it.
      this.suit={...this.suit,...cfg,_def:this.rig.def};
      if(moves)this.moves=moves;
      this.hp=this.maxHp=cfg.hp;
      this.run=cfg.run;
      if(this.gaitSpec)this.gaitSpec={...this.gaitSpec,speed:cfg.run};
    }

    // Keep the native multiplier for stocks independent of the individual
    // SP's rating. Every caller, including delayed projectiles, uses dmgMul().
    set spPower(value){this.stockMultiplier=value;}
    get spPower(){
      return (this.stockMultiplier??1)*(this.state==='musou'?(specials?.[this.spKind]??1):1);
    }
  }
  // The support tank has independent tread steering and a short boost with
  // its own invulnerability window. Refitting the drive and impulse keeps
  // track steering, weapon cooldowns and that window intact.
  const cls=entry.id==='guntank'?class SortieTank extends SortieSuit {
    drive(dt,dir,mul){
      super.drive(dt,dir,mul*cfg.run/native.run);
    }
    dodge(dir){
      super.dodge(dir);
      // Match the Gundam's initial 32-unit impulse (native tank: 26).
      this.dodgeDir.x*=32/26;
      this.dodgeDir.z*=32/26;
    }
  }:SortieSuit;
  return {...entry,cls,...(entry.cfg?{cfg}:{}),stats:cardStats(entry,cfg,native)};
}
