import {pilotFor} from './pilots.js';
import {campaignReinforcements} from './reinforcement-hero.js';
import {Hero} from 'dwg-original/src/game/hero.js';
// Side 7 roster data from jonathanjtan/dwg at bd050412ab1c276a142debcecf94aa99f0251bfe.
// The Federation suits use the published move lists. Playable Zeon suits share
// their field models and supply their own moves and Korean command guides.
import { Gundam, GUNDAM } from 'dwg-original/src/game/gundam.js';
import { Guncannon, GUNCANNON } from 'dwg-original/src/game/guncannon.js';
import { Ball, BALL } from 'dwg-original/src/game/ball.js';
import { GM, GM_SUIT } from 'dwg-original/src/game/gm.js';
import { Tank } from 'dwg-original/src/game/tank.js';
import { Zaku, ZAKU, Gouf, GOUF, ZGok, ZGOK } from './zeon-hero.js';
import { PROFILE as zakuGuide } from './zaku-moves.js';
import { PROFILE as goufGuide } from './gouf-moves.js';
import { PROFILE as zgokGuide } from './zgok-moves.js';
import { withGundamPower } from './sortie-balance.js';
import { withGroundSortie } from './sortie.js';
import {archiveUnits} from './archive-index.js';
import {archiveEntry} from './archive-hero.js';

const suits = [
  {
    id: 'gundam', cls: Gundam, cfg: GUNDAM, pilot: 'amuro',
    unit: 'RX-78-2 GUNDAM', unitShort: 'GUNDAM', unitJp: 'ガンダム', pilotName: 'AMURO RAY', pilotJp: 'アムロ・レイ',
    stats: { MELEE: 600, SHOT: 600, DEFENSE: 485, ARMOR: 10000, MOBILITY: 800, THRUSTER: 1000 },
    equipment: ['Beam Saber ×2', 'Beam Rifle', 'Beam Javelin', 'Hyper Bazooka', 'Shield', 'Gundam Hammer'],
    role: 'All-rounder. Long beam saber reach, a rifle for range, and a weapon for every charge attack.',
    moves: [
      ['J ×6', 'Beam saber string, ending in a launching spin', 'reborn'],
      ['K', 'Beam rifle: mash it, or hold for a charge shot', 'reborn'],
      ['J K (K)', 'Launcher, the beam javelin thrust up · K: shield bash', 'reborn'],
      ['J J K', 'Hyper bazooka, five rounds', 'reborn'],
      ['J×5 K', 'Last Shooting: rifle fired skyward, shockwave', 'reborn'],
      ['SP (hold)', 'Gundam hammer, longer per stock held', 'reborn'],
    ],
    // in-game combo guide: [inputs, what it does, move it starts, source]. J attack, K charge, B boost, U jump, S SP.
    // source: 'reborn' (in Reborn's move footage), 'dwg' (DWG1-3 move lists only) or 'new' (made up here); an array
    // for a row that mixes them, in the text's order. The select screen's `moves` take the same as a third field.
    guide: [
      ['J J J J J J', 'Saber string, launching spin', 'N', 'reborn'],
      ['K', 'Beam rifle · mash, or hold for charge shot', 'C1', 'reborn'],
      ['J K', 'Launcher, javelin thrust up · K: shield bash', 'C2', 'reborn'],
      ['J J K', 'Hyper bazooka, five rounds', 'C3', 'reborn'],
      ['J J J K', 'Twin sabers, then dash through', 'C4', 'reborn'],
      ['J J J J K', 'Rising crescent', 'C5', 'reborn'],
      ['J J J J J K', 'Last Shooting: rifle skyward, shockwave', 'C6', 'reborn'],
      ['B J', 'Dash rush · keep pressing J', 'DA', 'reborn'],
      ['B K', 'Dash cuts, point-blank bazooka', 'DC', 'reborn'],
      ['U J', 'Air slash', 'JA', 'new'],
      ['U K', 'Plunging stab', 'JC', 'new'],
      ['S', 'Javelin storm and slam · hold: hammer', 'SP', 'reborn'],
      ['U S', 'Bazooka barrage', 'SPA', 'reborn'],
    ],
  },
  {
    id: 'guncannon', cls: Guncannon, cfg: GUNCANNON, pilot: 'kai',
    unit: 'RX-77-2 GUNCANNON', unitShort: 'GUNCANNON', unitJp: 'ガンキャノン', pilotName: 'KAI SHIDEN', pilotJp: 'カイ・シデン',
    stats: { MELEE: 600, SHOT: 600, DEFENSE: 567, ARMOR: 8429, MOBILITY: 667, THRUSTER: 790 },
    equipment: ['Beam Rifle', '240mm Cannons'],
    role: 'Artillery brawler. Fists, feet and a giant swing up close, twin shoulder cannons that level anything in front of it.',
    moves: [
      ['J ×6', 'Rifle bash, right hook, straight, two kicks and a launching spin', 'reborn'],
      ['K', 'Beam rifle: mash it, or hold for a twin-cannon salvo', 'reborn'],
      ['J J K', 'Body slam; K again to shell what it bounces up', 'reborn'],
      ['J J J K', 'Three point-blank cannon salvos', 'reborn'],
      ['J×5 K', 'Giant swing: tap K to spin longer', 'reborn'],
      ['SP (hold)', 'Shells in every direction, longer per stock held', 'reborn'],
    ],
    guide: [
      ['J J J J J J', 'Rifle bash, hook, straight, kicks, launching spin', 'N', 'reborn'],
      ['K', 'Beam rifle · mash, or hold for cannon salvo', 'C1', 'reborn'],
      ['J K', 'Flying knee · breaks guard', 'C2', 'reborn'],
      ['J J K', 'Body slam · K again: cannons', 'C3', 'reborn'],
      ['J J J K', 'Point-blank cannon salvos ×3', 'C4', 'reborn'],
      ['J J J J K', 'Juggling shell string', 'C5', 'reborn'],
      ['J J J J J K', 'Giant swing · tap K to spin longer', 'C6', 'reborn'],
      ['B J J J', 'Flying kick, air punch, heel drop', 'DA', 'reborn'],
      ['B K', 'Launch and anti-air blast', 'DC', 'reborn'],
      ['U J', 'Air punch', 'JA', 'new'],
      ['U K', 'Cannons at the ground', 'JC', 'new'],
      ['S', 'Punch storm · hold: shells all around', 'SP', 'reborn'],
      ['U S', 'Hover and shell', 'SPA', 'reborn'],
    ],
  },
  {
    id: 'ball', cls: Ball, cfg: BALL, pilot: 'ball',
    unit: 'RB-79 BALL', unitShort: 'BALL', unitJp: 'ボール', pilotName: 'BALL LEADER', pilotJp: 'ボール隊長',
    stats: { MELEE: 600, SHOT: 600, DEFENSE: 506, ARMOR: 9087, MOBILITY: 240, THRUSTER: 904 },
    equipment: ['180mm Recoilless Cannon', 'Manipulator Arms'],
    role: 'Pride of mass production. A space pod that tumbles in claws first, shells everything else, and calls in its squadron.',
    moves: [
      ['J ×6', 'Tumbling claw swipes, ending in a launching backflip', 'reborn'],
      ['K', '180mm cannon: mash it, or hold for a heavy shell', 'reborn'],
      ['J K', 'Claw flurry into a rising launcher', 'reborn'],
      ['J J K', 'Tuck in and roll like a bowling ball', 'new'],
      ['J×5 K', 'Meteor drop', 'new'],
      ['SP (hold)', 'Call in the Ball squadron, six volleys a stock', 'new'],
    ],
    guide: [
      ['J J J J J J', 'Claw swipes, somersault, launching flip', 'N', 'reborn'],
      ['K', '180mm cannon · mash, or hold for heavy shell', 'C1', 'reborn'],
      ['J K', 'Claw flurry, rising launcher', 'C2', 'reborn'],
      ['J J K', 'Bowling-ball roll', 'C3', 'new'],
      ['J J J K', 'Spinning top', 'C4', 'new'],
      ['J J J J K', 'Launch and shell it ×3', 'C5', 'new'],
      ['J J J J J K', 'Meteor drop', 'C6', 'new'],
      ['B J', 'Spinning dash · keep pressing J', 'DA', 'reborn'],
      ['B K', 'Spin, then point-blank shell', 'DC', 'reborn'],
      ['U J', 'Air tumble', 'JA', 'new'],
      ['U K', 'Cannon at the ground', 'JC', 'new'],
      ['S', 'Claw frenzy, point-blank shell · hold: squadron', 'SP', ['reborn', 'new']],
      ['U S', 'Ram and blast', 'SPA', 'reborn'],
    ],
  },
  {
    id: 'gm', cls: GM, cfg: GM_SUIT, pilot: 'gm',
    unit: 'RGM-79 GM', unitShort: 'GM', unitJp: 'ジム', pilotName: 'GM TEAM LEADER', pilotJp: 'ジム小隊長',
    stats: { MELEE: 600, SHOT: 600, DEFENSE: 115, ARMOR: 9746, MOBILITY: 465, THRUSTER: 820 },
    equipment: ['Beam Saber', 'Beam Spray Gun'],
    role: '방패로 파고들어 빔 사벨 연격을 잇고, 물러나는 적은 빔 스프레이 건으로 추격하는 연방 양산기.',
    moves: [
      ['J ×6', 'Quick paired saber cuts, ending in a launching swipe', 'reborn'],
      ['K', 'Beam spray gun: mash for five shots, or hold for a hopping three-shot burst', 'reborn'],
      ['J K', 'Saber flurry, a gold-lit shield bash, a spinning launch', 'reborn'],
      ['B K', 'Dashing flurry and launch, a shot up, then the saber thrust up into it', 'reborn'],
      ['J J K', 'Spray gun fanned across the front, three volleys', 'new'],
      ['SP (hold)', 'Rising strike and spray fire · hold: braced spray sweep, longer per stock', ['reborn', 'new']],
    ],
    guide: [
      ['J J J J J J', 'Paired cuts, launching swipe', 'N', 'reborn'],
      ['K', 'Spray gun · mash (five), or hold for charge burst', 'C1', 'reborn'],
      ['J K', 'Flurry, shield bash, spinning launch', 'C2', 'reborn'],
      ['J J K', 'Spray gun fan, three volleys', 'C3', 'new'],
      ['J J J K', 'Shield rush into a thrust', 'C4', 'new'],
      ['J J J J K', 'Launch, then shoot it down', 'C5', 'new'],
      ['J J J J J K', 'Thruster thrust charge', 'C6', 'new'],
      ['B J', 'Dash rush · keep pressing J', 'DA', 'reborn'],
      ['B K', 'Dash cuts, launch, shot up, rising thrust', 'DC', 'reborn'],
      ['U J', 'Air slash', 'JA', 'new'],
      ['U K', 'Spray gun at the ground', 'JC', 'new'],
      ['S', 'Rising strike, spray fire, swirl · hold: spray sweep', 'SP', ['reborn', 'new']],
      ['U S', 'Shield ram along the ground', 'SPA', 'reborn'],
    ],
  },
  {
    id: 'zaku', cls: Zaku, cfg: ZAKU, pilot: 'gm',
    unit: 'MS-06F ZAKU II', unitShort: 'ZAKU II', unitJp: 'ザクII', pilotName: 'GM TEAM LEADER', pilotJp: 'ジム小隊長',
    stats: { MELEE: 560, SHOT: 570, DEFENSE: 410, ARMOR: 8800, MOBILITY: 465, THRUSTER: 790 },
    ...zakuGuide,
  },
  {
    id: 'gouf', cls: Gouf, cfg: GOUF, pilot: 'gm',
    unit: 'MS-07B GOUF', unitShort: 'GOUF', unitJp: 'グフ', pilotName: 'GM TEAM LEADER', pilotJp: 'ジム小隊長',
    stats: { MELEE: 730, SHOT: 440, DEFENSE: 475, ARMOR: 9500, MOBILITY: 680, THRUSTER: 850 },
    ...goufGuide,
  },
  {
    id: 'zgok', cls: ZGok, cfg: ZGOK, pilot: 'gm',
    unit: "MSM-07 Z'GOK", unitShort: "Z'GOK", unitJp: 'ズゴック', pilotName: 'GM TEAM LEADER', pilotJp: 'ジム小隊長',
    stats: { MELEE: 710, SHOT: 650, DEFENSE: 510, ARMOR: 9800, MOBILITY: 410, THRUSTER: 750 },
    ...zgokGuide,
  },
  {
    id: 'guntank', cls: Tank, pilot: 'hayato', coop: true,
    unit: 'RX-75 GUNTANK', unitShort: 'GUNTANK', unitJp: 'ガンタンク', pilotName: 'HAYATO KOBAYASHI', pilotJp: 'ハヤト・コバヤシ',
    stats: { MELEE: 300, SHOT: 700, DEFENSE: 600, ARMOR: 10000, MOBILITY: 450, THRUSTER: 500 },
    equipment: ['4-tube Missile Launchers', '120mm Cannons'],
    role: 'Co-op support. Missiles that find their own targets and cannon shells lobbed from the back line.',
    moves: [
      ['J', 'Four-missile burst (4th press: eight)'],
      ['K', 'Twin 120mm cannons'],
      ['J J K', 'Six-shell barrage'],
      ['Jump', 'Thruster hop'],
      ['Boost', 'Tread boost'],
      ['SP', 'Full burst: missiles and shells all round'],
    ],
  },
];

// The native title, training, room and network puppet paths share this lookup.
// An unavailable saved or network ID uses the RX-78-2.
const originalRoster = [...suits, ...archiveUnits.map(archiveEntry)].map(entry => {
  const playable = withGundamPower(entry);
  return {...playable, cls: withGroundSortie(playable.cls)};
});
const tank=originalRoster.find(s=>s.id==='guntank');
class CampaignTank extends tank.cls {
  constructor(game){super(game);this.boost=1;this.reset();}
  reset(){this.queue.length=0;this.hp=this.maxHp;this.sp=30;this.cool=this.combo=this.comboT=this.flash=0;this.deployOnGround(0,0);}
  locomotion(dt){this.computePose(dt);}
  spReady(){return this.sp>=100;}
  update(dt,act,input){
    if(this===this.game.hero&&input&&input.dir===undefined){
      const dir=Hero.prototype.inputDir.call(this,input,this.game.camera.forward());
      super.update(dt,act,{dir,key:action=>input.key(action)});
    }else super.update(dt,act,input);
  }
}
Object.assign(tank,{cls:CampaignTank,coop:false});
export const ROSTER=[...originalRoster,...campaignReinforcements(originalRoster)].map(entry=>{
  const pilot=pilotFor(entry.id);
  class PilotedSuit extends entry.cls {
    constructor(game){super(game);this.suit={...this.suit,pilot:pilot.key};}
  }
  return {...entry,cls:PilotedSuit,pilot:pilot.key,pilotName:pilot.name,pilotJp:pilot.name};
});
export const SOLO_ROSTER = ROSTER.filter(suit => !suit.coop);
export const suitInfo = id => ROSTER.find(suit => suit.id === id) ?? SOLO_ROSTER[0];
