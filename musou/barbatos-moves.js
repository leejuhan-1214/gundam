import {Clip} from 'dwg-original/src/core/rig.js';

// The long shaft points along the imported right palm. The spare arm leads
// the footwork or counterbalances the head of the mace through each swing.
const ready = {
  torso: [0.1, -0.16, 0.03],
  uArmR: [-0.37, -0.13, -0.33],
  fArmR: [-0.82, 0, 0],
  hand: [1.03, 0.07, 0.04],
  uArmL: [-0.42, 0.1, 0.3],
  fArmL: [-1.03, 0, 0],
  thighR: [-0.23, 0, -0.14],
  shinR: [0.38, 0, 0],
  thighL: [-0.13, 0, 0.15],
  shinL: [0.25, 0, 0],
};
const coil = {
  ...ready,
  torso: [0.03, -0.79, 0.13],
  uArmR: [-0.7, -0.23, -1.08],
  fArmR: [-1.17, 0, 0],
  hand: [1.84, -0.81, -0.24],
};
const across = {
  ...ready,
  torso: [0.24, 0.87, -0.13],
  uArmR: [-0.99, 1.03, -0.82],
  fArmR: [-0.15, 0, 0],
  hand: [0.93, 0.41, 0.42],
  thighL: [-0.62, 0, 0.14],
  shinL: [0.75, 0, 0],
};
const crown = {
  ...ready,
  torso: [-0.22, -0.18, 0.04],
  uArmR: [-2.5, -0.18, -0.37],
  fArmR: [-0.65, 0, 0],
  hand: [0.81, 0.1, 0],
  uArmL: [-1.71, 0.45, 0.42],
  fArmL: [-1.02, 0, 0],
};
const floor = {
  ...ready,
  torso: [0.45, 0.2, -0.1],
  uArmR: [-0.56, 0.37, -0.33],
  fArmR: [-0.16, 0, 0],
  hand: [1.43, 0.24, 0],
  thighR: [-0.63, 0, -0.18],
  shinR: [0.81, 0, 0],
};
const hook = {
  ...ready,
  torso: [-0.12, 0.6, -0.13],
  uArmR: [-1.99, 0.56, -0.88],
  fArmR: [-0.21, 0, 0],
  hand: [0.35, 0.71, 0.44],
  uArmL: [0.26, 0, 0.35],
};
const pull = {
  ...ready,
  torso: [0.02, -0.64, 0.11],
  uArmR: [0.43, -0.32, -0.52],
  fArmR: [-1.32, 0, 0],
  hand: [1.5, -0.18, 0.07],
};
const thrust = {
  ...ready,
  torso: [0.33, 0.47, -0.08],
  uArmR: [-1.42, 0.22, -0.37],
  fArmR: [-0.13, 0, 0],
  hand: [1.92, 0, 0],
  thighL: [-0.82, 0, 0.16],
  shinL: [0.79, 0, 0],
};
const guard = {...coil, uArmL: [-1.14, 0.08, 0.4], fArmL: [-1.66, 0, 0]};
const bash = {
  ...pull,
  torso: [0.38, -0.65, 0.15],
  uArmL: [-1.53, -0.1, 0.22],
  fArmL: [-0.1, 0, 0],
  thighL: [-0.74, 0, 0.17],
  shinL: [0.79, 0, 0],
};
const boot = {...coil, torso: [-0.26, -0.35, 0.18], thighL: [-1.46, -0.05, 0.18], shinL: [1.49, 0, 0]};
const kick = {
  ...across,
  torso: [-0.29, 0.52, 0.18],
  thighL: [-1.39, -0.11, 0.15],
  shinL: [0.11, 0, 0],
  uArmL: [0.28, 0.1, 0.5],
};
const brace = {
  ...ready,
  torso: [0.12, 0.17, -0.09],
  uArmL: [-1.1, -0.36, 0.29],
  fArmL: [-0.78, 0, 0],
  thighR: [-0.46, 0, -0.24],
  shinR: [0.66, 0, 0],
};
const recoil = {...brace, torso: [-0.14, 0.2, -0.12], uArmL: [-1.34, -0.29, 0.36], fArmL: [-1.03, 0, 0]};

// Wind-up and contact poses drive the same time windows used for damage.
const first = [
  [coil, across, 0.42, 0.17, 158, 1.15],
  [guard, bash, 0.4, 0.15, 77, 1.05],
  [floor, hook, 0.53, 0.23, 128, 1.3],
  [across, coil, 0.46, 0.19, 190, 1.02],
  [boot, kick, 0.44, 0.19, 92, 1.12],
  [crown, floor, 0.71, 0.34, 137, 1.58],
];
const fourth = [
  [pull, thrust, 0.44, 0.19, 64, 1.55],
  [across, coil, 0.51, 0.23, 180, 0.96],
  [crown, floor, 0.58, 0.27, 122, 1.2],
  [floor, hook, 0.49, 0.22, 110, 1.28],
  [coil, across, 0.62, 0.3, 255, 1.42],
  [pull, crown, 0.72, 0.32, 140, 1.7],
];
export function barbatosMoves(base, stance, firstForm) {
  const moves = {...base};
  const swing = (spec, i) => {
    const [wind, contact, dur, hit, arc, step] = spec,
      name = 'N' + (i + 1),
      finish = i === 5;
    const damage = base[name].hits.reduce((sum, h) => sum + h.dmg, 0);
    const frames = [
      {t: 0, p: wind},
      {t: hit * 0.58, p: wind},
      {t: hit, p: contact},
      {t: hit + 0.08, p: contact},
    ];
    const second = !firstForm && finish;
    const hits = [
      {
        t: hit - 0.025,
        t1: hit + 0.075,
        shape: 'arc',
        range: wind === boot || contact === bash ? 3.1 : 4.6,
        arc,
        dmg: damage * (second ? 0.4 : 1),
        kb: finish ? 8 : 2.6,
        up: contact === hook ? 5 : finish ? 4 : 0.5,
        big: finish,
      },
    ];
    if (second) {
      frames.push({t: 0.52, p: floor});
      hits.push({...hits[0], t: 0.5, t1: 0.58, dmg: damage * 0.6, kb: 10, up: 3});
    }
    if (!firstForm && i === 4) {
      frames[1] = {...frames[1], p: {...wind, yaw: -0.55}};
      frames[2] = {...frames[2], p: {...contact, yaw: 2.7}};
      frames[3] = {...frames[3], p: {...contact, yaw: 4.9}};
    }
    frames.push({t: dur, p: {...ready, yaw: !firstForm && i === 4 ? Math.PI * 2 : 0}});
    return {
      dur,
      chain: Math.max(hit + 0.1, dur - 0.14),
      rate: 1,
      next: base[name].next,
      charge: base[name].charge,
      wpn: [[0, 'mace']],
      clip: new Clip(frames, stance),
      lunge: [
        [0, 0],
        [hit * 0.55, step * 0.12],
        [hit + 0.065, step],
      ],
      hits,
      barbatosStrike: true,
    };
  };
  (firstForm ? first : fourth).forEach((spec, i) => {
    moves['N' + (i + 1)] = swing(spec, i);
  });
  const kind = firstForm ? 'maceThrow' : 'smoothbore';
  for (const name of ['C1', 'C1R', 'CS', 'JC']) {
    const charged = name === 'CS',
      air = name === 'JC';
    const release = charged ? 0.43 : firstForm ? 0.33 : 0.2,
      dur = release + (firstForm ? 0.69 : 0.45);
    const wind = firstForm ? crown : brace,
      end = firstForm ? thrust : recoil;
    moves[name] = {
      dur,
      chain: dur - 0.1,
      rate: 1,
      shot: !charged && !air,
      charge: charged || air ? null : 'C1R',
      maxRepeat: 4,
      wpn: [[0, firstForm ? 'throw' : 'gun']],
      barbatosRanged: true,
      isAir: air,
      hang: air ? 0.19 : undefined,
      shots: [{t: release, kind, dmg: charged ? 45 : firstForm ? 26 : 23, heavy: charged}],
      clip: new Clip(
        [
          {t: 0, p: ready},
          {t: release * 0.7, p: wind},
          {t: release, p: firstForm ? end : wind},
          {t: release + 0.065, p: end},
          {t: dur, p: ready},
        ],
        stance
      ),
    };
  }
  // Keep the launch/dash hit windows; exchange the spray-gun fan for this
  // suit's actual ordnance in the shooting portion of a mixed combo.
  for (const name of ['C3', 'C5', 'DC']) {
    const move = base[name];
    const schedule = firstForm
      ? [move.shots[0]]
      : move.shots.filter((shot, i, list) => i === 0 || shot.t !== list[i - 1].t);
    moves[name] = {
      ...move,
      barbatosRanged: true,
      shots: schedule.map((shot) => ({
        t: shot.t,
        kind,
        dmg: firstForm ? 34 : 24,
        heavy: false,
      })),
    };
  }
  return moves;
}
