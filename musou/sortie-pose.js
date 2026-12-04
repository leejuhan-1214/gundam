// Ground sortie for the native 13-joint rig. All authored angles below are degrees.
// The actor wrapper fits the posed armor to the terrain in WORLD Y; native RY
// translates the hips along a pitching local axis and cannot plant a supine suit.
import {makePose, poseFrom, P, RY, RPITCH, RROLL, RYAW} from 'dwg-original/src/core/rig.js';

export const SORTIE_DURATION = 8.4;
const KEY_END = 4.8;
export function sortiePoseTime(seconds) {
  return Math.max(0, Math.min(SORTIE_DURATION, seconds))/SORTIE_DURATION*KEY_END;
}
const rad = Math.PI / 180;

function frame(time, channels) {
  const pose = makePose();
  for (const [name, value] of Object.entries(channels)) {
    if (name === 'pitch') pose[RPITCH] = value * rad;
    else if (name === 'roll') pose[RROLL] = value * rad;
    else if (name === 'yaw') pose[RYAW] = value * rad;
    else {
      const start = P[name] * 3;
      value.forEach((angle, axis) => { pose[start + axis] = angle * rad; });
    }
  }
  return {time, pose, tangent:makePose()};
}

// Monotone cubic interpolation carries angular velocity across ordinary poses
// but comes to rest at a mechanical reversal, without overrunning joint limits.
function track(frames) {
  for (let i = 1; i < frames.length - 1; i++) {
    const prev = frames[i-1], here = frames[i], next = frames[i+1];
    const h0 = here.time-prev.time, h1 = next.time-here.time;
    for (let j = 0; j < here.pose.length; j++) {
      const before = (here.pose[j]-prev.pose[j])/h0;
      const after = (next.pose[j]-here.pose[j])/h1;
      if (before*after > 0) {
        const w0 = 2*h1+h0, w1 = h1+2*h0;
        here.tangent[j] = (w0+w1)/(w0/before+w1/after);
      }
    }
  }
  return frames;
}

const rise = track([
  frame(0, {
    pitch:-90, head:[0,0,0], uArmR:[-3,-2,-8], fArmR:[-7], uArmL:[0,2,8], fArmL:[-6],
    thighR:[0,0,-3], shinR:[2], thighL:[0,0,3], shinL:[2]
  }),
  frame(.34, {
    pitch:-90, head:[3,2,0], uArmR:[-3,-2,-8], fArmR:[-7], uArmL:[0,2,8], fArmL:[-6],
    thighR:[0,0,-3], shinR:[2], thighL:[0,0,3], shinL:[2]
  }),
  frame(.76, { // The visor follows the knees before the shoulders leave the deck.
    pitch:-85, torso:[10,-2,0], head:[14,6,-1], uArmR:[-7,1,-12], fArmR:[-15],
    uArmL:[17,-3,15], fArmL:[-17], handL:[-5], thighR:[-11,-3,-5], shinR:[8],
    thighL:[-3,2,4], shinL:[3]
  }),
  frame(1.24, { // Draw the forward heel toward the pelvis; rock onto the left forearm.
    pitch:-64, roll:-4, torso:[22,-6,-4], head:[19,9,2], uArmR:[-19,3,-15], fArmR:[-43],
    uArmL:[59,-10,16], fArmL:[-27], handL:[-14], thighR:[-46,-3,-7], shinR:[45],
    thighL:[-29,7,10], shinL:[16]
  }),
  frame(1.69, { // Sitting up. Left elbow extends against the deck behind the cockpit.
    pitch:-39, roll:-5, torso:[22,-10,-6], head:[11,9,4], uArmR:[-35,4,-17], fArmR:[-48],
    uArmL:[48,-14,17], fArmL:[-11], handL:[-24], thighR:[-88,-3,-8], shinR:[104],
    thighL:[-75,13,16], shinL:[54]
  }),
  frame(2.21, { // The torso passes over the hips; the right sole arrives flat.
    pitch:-15, roll:-4, torso:[28,-10,-5], head:[-8,8,5], uArmR:[-49,3,-13], fArmR:[-36],
    uArmL:[19,-8,15], fArmL:[-8], handL:[-22], thighR:[-109,-4,-9], shinR:[123],
    thighL:[-98,17,19], shinL:[140]
  }),
  frame(2.49, { // Sweep the unloaded left boot behind the seat before lifting that knee.
    pitch:-5,roll:-3,torso:[29,-2,-4],head:[-14,2,4],uArmR:[-46,0,-12],fArmR:[-35],
    uArmL:[0,-3,18],fArmL:[-16],handL:[-15],thighR:[-108,-4,-10],shinR:[112],
    thighL:[-59,16,17],shinL:[138]
  }),
  frame(2.79, { // Half-kneel: right shin vertical, left knee under hip, left foot trailing.
    pitch:4, roll:-3, torso:[25,7,-4], head:[-16,-5,4], uArmR:[-43,-6,-10], fArmR:[-37],
    uArmL:[-17,2,20], fArmL:[-26], handL:[-8], thighR:[-99,-5,-9], shinR:[95],
    thighL:[-10,12,10], shinL:[105]
  }),
  frame(3.16, { // Load the right boot and press out of the kneel, arms counterbalancing.
    pitch:6, roll:2, torso:[23,5,4], head:[-17,-4,-4], uArmR:[-32,-6,-20], fArmR:[-40],
    uArmL:[-38,6,20], fArmL:[-32], thighR:[-83,-4,-8], shinR:[77],
    thighL:[-20,8,9], shinL:[84]
  }),
  frame(3.66, {
    pitch:4, roll:2, torso:[12,3,2], head:[-9,-3,-3], uArmR:[-17,-4,-20], fArmR:[-35],
    uArmL:[-26,5,19], fArmL:[-32], thighR:[-53,-3,-8], shinR:[49],
    thighL:[-34,4,7], shinL:[54]
  }),
  frame(4.12, { // Both boots are down before the suit brings its equipment to the ready.
    pitch:1, torso:[4,1,0], head:[-2,-1,0], uArmR:[-8,-3,-15], fArmR:[-27],
    uArmL:[-11,3,16], fArmL:[-31], thighR:[-17,-2,-6], shinR:[16],
    thighL:[-18,2,6], shinL:[24]
  }),
  frame(KEY_END, {
    uArmR:[-5,0,-12], fArmR:[-22], uArmL:[-8,0,12], fArmL:[-24],
    thighR:[-5,0,-4], shinR:[5], thighL:[-6,0,4], shinL:[7]
  })
]);

// The track modules belong to hips. Only the upper hull erects, searches across
// the nose, and releases the two independently timed Bop missile arm locks.
const tank = track([
  frame(0, {torso:[18,0,0],head:[7],uArmR:[6,0,-7],fArmR:[-21],uArmL:[6,0,7],fArmL:[-21]}),
  frame(.55, {torso:[18,0,0],head:[5,-4,0],uArmR:[6,0,-7],fArmR:[-21],uArmL:[6,0,7],fArmL:[-21]}),
  frame(1.35, {torso:[11,-10,0],head:[-2,-9,0],uArmR:[3,0,-9],fArmR:[-37],uArmL:[5,0,8],fArmL:[-25]}),
  frame(2.25, {torso:[-3,-14,0],head:[2,10,0],uArmR:[-17,0,-12],fArmR:[-75],uArmL:[-4,0,10],fArmL:[-51]}),
  frame(3.14, {torso:[1,9,0],head:[-2,3,0],uArmR:[-24,0,-9],fArmR:[-67],uArmL:[-23,0,11],fArmL:[-77]}),
  frame(4.12, {torso:[3,1,0],head:[0,-1,0],uArmR:[-20,0,-9],fArmR:[-72],uArmL:[-20,0,9],fArmL:[-72]}),
  frame(KEY_END, {torso:[3,0,0],uArmR:[-20,0,-9],fArmR:[-72],uArmL:[-20,0,9],fArmL:[-72]})
]);

// The RB-79 has two manipulators and a cannon turret, with no knee joints.
// Start supported on closed-down claws, then release one and trim the pod level.
const pod = track([
  frame(0, {torso:[9,0,3],head:[71],uArmR:[17,0,-25],fArmR:[-32],hand:[11],uArmL:[14,0,27],fArmL:[-31],handL:[13]}),
  frame(.65, {torso:[9,0,3],head:[65,-5,0],uArmR:[17,0,-25],fArmR:[-32],hand:[11],uArmL:[14,0,27],fArmL:[-31],handL:[13]}),
  frame(1.54, {torso:[5,-6,2],head:[39,-7,0],uArmR:[10,0,-31],fArmR:[-38],hand:[16],uArmL:[4,0,50],fArmL:[-44],handL:[21]}),
  frame(2.37, {torso:[-4,-7,-6],head:[10,6,0],uArmR:[-12,0,-58],fArmR:[-46],hand:[13],uArmL:[-19,0,84],fArmL:[-67],handL:[26]}),
  frame(3.17, {torso:[-1,5,3],head:[18,-2,0],uArmR:[-23,0,-95],fArmR:[-62],hand:[23],uArmL:[-21,0,94],fArmL:[-54],handL:[21]}),
  frame(4.1, {torso:[4,1,0],head:[15],uArmR:[-23,0,-104],fArmR:[-58],hand:[18],uArmL:[-23,0,104],fArmL:[-59],handL:[18]}),
  frame(KEY_END, {torso:[3],head:[14],uArmR:[-23,0,-103],fArmR:[-57],hand:[17],uArmL:[-23,0,103],fArmL:[-57],handL:[17]})
]);

const neutral = makePose();
const tankStance = poseFrom({torso:[.05,0,0],uArmR:[-.35,0,-.15],fArmR:[-1.25,0,0],uArmL:[-.35,0,.15],fArmL:[-1.25,0,0]});
const podStance = poseFrom({y:.32,torso:[.06,0,0],head:[.25,0,0],uArmR:[-.4,0,-1.8],fArmR:[-1,0,0],hand:[.3,0,0],uArmL:[-.4,0,1.8],fArmL:[-1,0,0],handL:[.3,0,0]});

function smooth(from, to, t) {
  const u = Math.max(0, Math.min(1, (t-from)/(to-from)));
  return u*u*(3-2*u);
}

// Time is seconds. 'stance' is the actor's own 43-channel ready pose (including
// the Ball's standing hover). null selects the native tank/pod defaults.
export function sampleSortiePose(suitId, stance, time, out) {
  const tracked = suitId === 'guntank', floating = suitId === 'ball';
  const frames = tracked ? tank : floating ? pod : rise;
  const ready = stance ?? (tracked ? tankStance : floating ? podStance : neutral);
  const t = sortiePoseTime(time);
  if (t === KEY_END) {
    out.set(ready);
    return out;
  }

  let i = 1;
  while (frames[i].time < t) i++;
  const a = frames[i-1], b = frames[i], span = b.time-a.time;
  const u = (t-a.time)/span, u2=u*u, u3=u2*u;
  const h = 3*u2-2*u3, s0=(u3-2*u2+u)*span, s1=(u3-u2)*span;
  for (let j=0; j<out.length; j++) {
    out[j] = a.pose[j]+(b.pose[j]-a.pose[j])*h + a.tangent[j]*s0 + b.tangent[j]*s1;
  }

  if (floating) {
    // Let the pod take its weight off the arms before opening them to full span.
    out[RY] = ready[RY]*smooth(1.48,3.18,t) + .042*(smooth(2.3,2.92,t)-smooth(2.92,3.7,t));
  } else if (!tracked) {
    // Once the kneeling left knee lifts, swing its boot clear of the planted
    // right heel; the native greaves include the soles and have no ankle channel.
    const step = smooth(2.83,3.40,t)*(1-smooth(3.61,4.18,t));
    out[P.thighL*3] -= 18*rad*step;
    out[P.shinL*3] += 31*rad*step;
    // Clear the large cast shoulders and shield rims at deck contact. Leave both
    // shoulder corrections in the frontal plane.
    const spread = suitId === 'zgok' ? 12 : suitId === 'gouf' ? 6 : suitId === 'guncannon' ? 5 : 0;
    const weight = 1-smooth(3.13,4.27,t);
    out[P.uArmL*3+2] += rad*spread*weight;
    out[P.uArmR*3+2] -= rad*spread*weight;
    if (suitId === 'gundam' || suitId === 'gm') {
      // These two carry full-length left shields. Set the rim diagonally
      // behind the pelvis so it can share the load with the forward heel.
      const brace = smooth(.67,1.27,t)*(1-smooth(1.77,2.72,t));
      out[P.uArmL*3] += 26*rad*brace;
      out[P.fArmL*3] += 6*rad*brace;
      out[P.thighR*3] += 16*rad*brace;
      // Pivot the shield toward the deck without propping the whole suit on
      // the tip. The RX-78 and GM both have an independently articulated grip.
      out[P.handL*3] -= 61*rad*smooth(.63,1.04,t)*(1-smooth(2.08,2.65,t));
      const heel = smooth(.58,.97,t)*(1-smooth(1,1.3,t));
      out[P.thighR*3] += 4*rad*heel;
      out[P.shinR*3] += 10*rad*heel;
    } else if (suitId === 'zgok') {
      out[P.thighL*3+2] += 5*rad*weight;
      out[P.thighR*3+2] -= 5*rad*weight;
    }
  }
  const settle = smooth(3.75,KEY_END,t);
  for (let j=0; j<out.length; j++) out[j] += (ready[j]-out[j])*settle;
  return out;
}
