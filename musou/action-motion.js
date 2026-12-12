import {Euler, MathUtils, Quaternion} from 'three';
import {P, RY, RROLL, makePose} from 'dwg-original/src/core/rig.js';

const {clamp, damp} = MathUtils;
const limit = v => clamp(v, -1, 1);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const torso = 3*P.torso, head = 3*P.head;
const arms = [
  [-1, 3*P.uArmR, 3*P.fArmR, 3*P.thighR, 3*P.shinR],
  [ 1, 3*P.uArmL, 3*P.fArmL, 3*P.thighL, 3*P.shinL],
];

// Cap only jumps between sampled poses. Use the shortest turn across the
// +/- pi seam and leave the root free for authored spins and somersaults.
const angles = new Euler(), from = new Quaternion(), to = new Quaternion();
export function limitJointTurns(a, pose, previous, dt) {
  if (!previous || !(dt > 0)) return;
  const attacking = a.state === 'attack' || a.state === 'musou';
  const max = (attacking ? 29.5 : 20)*dt;
  const aiming = a.gunW > .1 || a.gunOut?.();
  for (let i=0; i<RY; i+=3) {
    // The gun solver turns the shoulder after the base pose is applied.
    if (aiming && i === 3*P.uArmR) continue;
    const x=pose[i], y=pose[i+1], z=pose[i+2];
    const px=previous[i], py=previous[i+1], pz=previous[i+2];
    if (Math.abs(px-x)+Math.abs(py-y)+Math.abs(pz-z) <= max) continue;
    from.setFromEuler(angles.set(px,py,pz));
    to.setFromEuler(angles.set(x,y,z));
    const arc = from.angleTo(to);
    if (arc <= max) continue;
    angles.setFromQuaternion(from.slerp(to,max/arc));
    pose[i]=angles.x;
    pose[i+1]=angles.y;
    pose[i+2]=angles.z;
  }
}

// Differences in balance, reach and load show up in the recovery as well
// as in the opening stance. These are animation parameters only.
const balanced = {bank:.22, swing:.20, lift:.17, lean:.15, recoil:1, load:1, recover:22};
const agile = {...balanced, bank:.35, swing:.27, lift:.20, lean:.20, load:.83, recover:27};
const brawler = {...balanced, bank:.27, swing:.33, lift:.19, lean:.23, load:1.13, fists:true};
const heavy = {...balanced, bank:.17, swing:.14, lift:.14, lean:.105, load:1.22, recover:17};
const artillery = {...heavy, recoil:1.36, brace:true};
const hover = {...heavy, bank:.34, swing:0, lean:.22, recoil:1.2, glide:true};
const remote = {...agile, swing:.16, lean:.105, float:true};
const profiles = new Map();
for (const [profile, units] of [
  [agile, ['gundam-f91','sinanju','zeta-gundam','arios','strike','vigna','gerbera-tetra','arch-destiny']],
  [brawler, ['gouf','zgok','titus','barbatos-1','barbatos-4']],
  [heavy, ['sazabi','zaku','banshee','gundam-ground-type']],
  [artillery, ['guncannon','zz-gundam','ex-s-gundam','virtue','flauros']],
  [hover, ['dom','rick-dom']],
  [remote, ['qubeley','hi-nu','phenex']],
]) for (const id of units) profiles.set(id, profile);

function pulse(age, duration) {
  if (age <= 0 || age >= duration) return 0;
  const t = age / duration;
  return 6.75*t*(1-t)*(1-t);
}

// Read contact and discharge times from the move itself. In mixed attacks the
// wind-up for a strike ends before the arms change over to a firing pose.
const cues = new WeakMap();
function moveCues(move) {
  if (cues.has(move)) return cues.get(move);
  const strikes = [], shots = [];
  for (const hit of move.hits || move.cuts || []) {
    const start = hit.onLand ? move.plunge?.land : hit.t;
    if (!Number.isFinite(start)) continue;
    const end = hit.t1 ?? start+.13;
    // Follow the direction of the artist's animated torso, including a
    // left-hand return stroke. A straight thrust uses a smaller twist.
    let wind, finish;
    for (const key of move.clip?.keys || []) {
      if (key.t <= start) wind = key.pose[torso+1];
      if (key.t >= (start+end)*.5) { finish = key.pose[torso+1]; break; }
    }
    const change = wrap((finish ?? 0) - (wind ?? 0));
    const side = Math.abs(change) > .18 ? Math.sign(change) : hit.side === 'L' ? -1 : 1;
    strikes.push({at:(start+end)*.5, side, straight:hit.shape === 'line',
      up:hit.up >= 6 && !hit.onLand, force:hit.big || hit.onLand ? 1.24 : 1});
  }
  function shot(at, spec) {
    const type = spec.archive || spec.kind;
    const distant = type === 'remote' || type === 'bit' || type === 'bits' || spec.from === 'orbit';
    const quick = type === 'mg' || type === 'round' || type === 'burst' || type === 'finger';
    const strong = spec.heavy || ['cshot','shell','heavybeam','rail','bazooka','precision'].includes(type);
    const left = spec.side === 'L' || spec.side === 1;
    shots.push({at, distant, side: left ? 1 : -1, force:strong ? 1.32 : quick ? .53 : .9});
  }
  for (const s of move.shots || []) shot(s.t, s);
  for (const [t, event, data] of move.ev || []) {
    if (event === 'unit-special' && data.action.kind) shot(t, data.action);
  }
  const result = {strikes, shots};
  cues.set(move, result);
  return result;
}

function combat(a, p, style) {
  const {strikes,shots} = moveCues(a.move);
  const t = a.moveT;
  let load = 0;
  for (const hit of strikes) {
    const age = t-hit.at;
    if (age < -.25 || age > .27) continue;
    const coil = pulse(age+.24,.225), through = pulse(age+.075,.32);
    const drive = through - .75*coil;
    const weight = style.load*hit.force;
    const twist = hit.side*weight*(hit.straight ? .075 : .21)*drive;
    const tilt = hit.up ? .19*coil - .15*through : (hit.straight ? .27 : .16)*through - .09*coil;
    p[torso] += weight*tilt;
    p[torso+1] += twist;
    p[torso+2] -= twist*.49;
    p[head] -= tilt*.76;
    p[head+1] -= twist*.7;
    // Counterbalance with the free arm. The striking wrist keeps the
    // authored grip and the blade still crosses at the actual hit window.
    const support = hit.side > 0 ? 3*P.uArmL : 3*P.uArmR;
    p[support] += .24*drive;
    p[support+2] += hit.side*.13*through;
    load = Math.max(load,weight*(.06*coil+.038*through));
  }
  let brace = 0, kick = 0, torque = 0, direct = 0;
  for (const s of shots) {
    const age = t-s.at;
    if (age < -.24 || age > .31) continue;
    if (s.distant) {
      direct = Math.max(direct,pulse(age+.21,.49));
      continue;
    }
    brace = Math.max(brace,pulse(age+.24,.31)*s.force);
    const recoil = pulse(age,.22)*s.force;
    if (recoil > kick) { kick = recoil; torque = s.side*recoil; }
  }
  const tilt = .105*brace - .16*kick*style.recoil;
  p[torso] += tilt;
  p[torso+1] += torque*.098;
  p[torso+2] += torque*.054;
  p[head] -= tilt*.76;
  p[head+1] -= torque*.09;
  for (const [side, upper, elbow] of arms) {
    p[upper] += .09*kick-.11*brace-.22*direct;
    p[upper+2] += side*(.09*kick + .24*direct);
    p[elbow] -= .105*kick;
  }
  return Math.max(load, (style.brace ? .10 : .06)*brace+.03*kick);
}

// The native legs have already solved the stride. Close each knee by the
// extra angle needed for compression, splitting the turn across both links.
// Imported feet have their own world-space solver, which reads motionDrop.
function compress(a, p, drop) {
  if (drop < .001) return;
  p[RY] -= drop;
  if (a.externalModel) return;
  const {lt,ls} = a.gaitSpec;
  for (const [, , , thigh, shin] of arms) {
    const angle = Math.max(0,p[shin]);
    const d = Math.sqrt(lt*lt + ls*ls + 2*lt*ls*Math.cos(angle));
    const bend = Math.acos(limit(((d-drop)**2 - lt*lt - ls*ls)/(2*lt*ls)));
    const delta = clamp(bend-angle,0,.52);
    p[thigh] -= delta*ls/(lt+ls);
    p[shin] += delta;
  }
}

export class ActionMotion {
  constructor(a) {
    this.style = profiles.get(a.suit.id) || balanced;
    this.offset = makePose();
    this.goal = makePose();
    this.x = a.pos.x;
    this.z = a.pos.z;
    this.y = a.pos.y;
    this.heading = a.heading;
    this.turn = this.drive = this.cross = this.speed = this.coast = 0;
    this.impactAge = this.landingAge = 1;
    this.force = this.landing = this.ready = 0;
    this.front = this.side = 0;
    if (a.gaitSpec.legs && !a.suit.hover) {
      a.gaitSpec.lift = [.055,this.style.lift];
    }
  }
  impact(a, x, z, force) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    const dx=x-a.pos.x, dz=z-a.pos.z, d=Math.hypot(dx,dz) || 1;
    this.side = (Math.cos(a.heading)*dx - Math.sin(a.heading)*dz)/d;
    this.front = (Math.sin(a.heading)*dx + Math.cos(a.heading)*dz)/d;
    this.impactAge = 0;
    this.force = force;
  }
  sample(a, dt, pose) {
    const p = this.goal, style = this.style;
    p.fill(0);
    const {x,y,z} = a.pos, h=a.heading, sn=Math.sin(h), cs=Math.cos(h);
    const dx=x-this.x, dz=z-this.z;
    const step = Math.max(.0001,dt*a.run);
    const walking = a.state==='move', flying = a.state==='air';
    const dash = a.state==='boost' || a.state==='dodge' || a.state==='sprint';
    const attack = a.state==='attack' || a.state==='musou';
    const guard = a.state==='braced';
    const travel = walking || flying || dash;
    // A lock-on strafe and a free turn can have the same stick input.
    // Derive lean from actual travel relative to the facing after collision.
    const f = travel ? limit((dx*sn+dz*cs)/step) : 0;
    const lateral = travel ? limit((dx*cs-dz*sn)/step) : 0;
    this.drive = damp(this.drive,f,15,dt);
    this.cross = damp(this.cross,lateral,15,dt);
    this.turn = damp(this.turn,travel ? limit(wrap(h-this.heading)/Math.max(.001,dt*5)) : 0,16,dt);
    this.speed = damp(this.speed,Math.min(1,Math.hypot(f,lateral)),19,dt);
    this.coast = damp(this.coast,this.speed,5,dt);
    const accel = limit(2.5*(this.speed-this.coast));
    const bank = limit(this.turn + this.cross*.82);
    const brake = Math.max(0,-accel);
    if (this.y>.015 && y<=.015 && (walking || attack)) {
      this.landingAge = 0;
      this.landing = clamp((this.y-y)/Math.max(.001,dt*10),.3,1);
    }
    this.x=x; this.z=z; this.y=y; this.heading=h;
    this.impactAge+=dt;
    this.landingAge+=dt;
    this.ready = damp(this.ready,attack || guard || a.state==='hurt' || a.game.lockTarget?.(a) ? 1 : 0,attack ? 12 : 1.1,dt);
    let drop = 0;
    if (walking) {
      const phase = a.fieldStride?.phase ?? a.gs.ph;
      const gait = style.glide ? 0 : (a.fieldStride?.weight ?? a.gs.amp) * this.speed;
      const stride = Math.cos(phase)*gait;
      const wave = Math.sin(phase)*gait;
      const rest = 1-this.speed;
      const breathe = Math.sin(a.game.time*2.55)*rest;
      const drive = this.drive;
      const lean = style.lean*drive + .135*accel + .036*breathe + .09*this.ready;
      const sway = style.bank*bank + .055*wave;
      p[torso] += lean;
      p[torso+1] += .22*this.turn - .105*stride;
      p[torso+2] -= sway;
      p[head] -= lean*.68;
      p[head+1] += .31*this.turn + .075*stride + .13*rest*(1-this.ready)*Math.sin(a.game.time*1.31);
      p[head+2] += sway*.6;
      for (const [side,upper,elbow] of arms) {
        const shield = side===1 && !style.fists && !style.float;
        const pump = -side*stride*style.swing*(shield ? .64 : 1);
        const raise = style.fists ? .32 : shield ? .23 : .13;
        p[upper] += pump + .07*breathe - raise*(this.ready + brake) + .13*accel;
        p[elbow] -= .12*this.speed + .12*this.ready + .1*Math.abs(pump);
        p[upper+2] += side*(.095*this.speed + .12*brake + (style.float ? .22 : .045)) + bank*.17;
      }
      drop = style.load*(.071*brake+.035*Math.max(0,accel));
    } else if (dash) {
      const lead = this.cross > .32 ? 1 : -1;
      p[torso] += .16*this.drive;
      p[torso+2] -= style.bank*bank;
      p[head] -= .12*this.drive;
      p[head+1] += .30*this.turn;
      for (const [side,upper,elbow,thigh,shin] of arms) {
        const forward = side===lead;
        p[upper] += (forward ? -.45 : .26)*this.speed;
        p[upper+2] += side*(.12+.18*Math.abs(bank));
        p[elbow] -= forward ? .28 : .07;
        p[thigh] += forward ? -.47 : .16;
        p[shin] += forward ? .29 : -.17;
      }
    } else if (flying) {
      const up = limit(a.vel.y/12);
      const fall = Math.max(0,-up);
      const float = 1-Math.abs(up);
      p[torso] += .17*this.drive - up*.16;
      p[torso+2] -= style.bank*bank;
      p[head] += up*.14 - .08*this.drive;
      p[head+1] += .21*this.turn;
      p[RROLL] -= .11*bank;
      for (const [side,upper,elbow,thigh,shin] of arms) {
        const lead = side===-1;
        p[upper] += .31*up + .18*this.drive;
        p[upper+2] += side*(.13 + .28*float + .14*fall) + .13*bank;
        p[elbow] += .18*float;
        p[thigh] += lead ? .69*fall - .27*Math.max(0,up) : .38*up;
        p[shin] += lead ? -.92*fall : .29*up;
      }
    } else if (attack && a.move && !a.waveRun) {
      drop = combat(a,p,style);
    } else if (guard) {
      p[torso] += .09;
      p[head] -= .07;
      drop = .06;
    }

    const land = this.landing*pulse(this.landingAge,.31);
    const rebound = this.landing*pulse(this.landingAge-.16,.27);
    const shock = this.force*pulse(this.impactAge,.23);
    p[torso] += .29*land - .105*rebound - this.front*.22*shock;
    p[torso+1] += this.side*.23*shock;
    p[torso+2] += this.side*.26*shock;
    p[head] -= .15*land - .065*rebound - this.front*.09*shock;
    for (const [side,upper,elbow] of arms) {
      p[upper] -= .37*land - .13*rebound;
      p[upper+2] += side*(.15*land + .16*shock);
      p[elbow] -= .18*land + (guard ? .2 : .09)*shock;
    }
    const speed = attack ? 38 : style.recover;
    const blend = 1-Math.exp(-speed*dt);
    for (let i=0; i<pose.length; i++) {
      this.offset[i] += (p[i]-this.offset[i])*blend;
      pose[i] += this.offset[i];
    }
    const grounded = y < .03 && !style.glide && !dash && !flying;
    a.motionDrop = grounded ? damp(a.motionDrop || 0, Math.min(.16,drop+.14*land+.048*shock),speed,dt) : 0;
    compress(a,pose,a.motionDrop);
  }
}
