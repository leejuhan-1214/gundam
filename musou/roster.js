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
      ['J J J J J J', '대각선 올려베기 → 횡베기 → 내려베기 → 되베기 → 올려베기 → 회전 띄우기', 'N', 'reborn'],
      ['K', '빔 라이플 사격 · 연타로 최대 5발', 'C1', 'reborn'],
      ['K 길게', '빔 라이플을 충전해 정면의 적을 날린다', 'CS', 'reborn'],
      ['J K', '적을 띄우고 빔 재블린으로 올려 찌른다', 'C2', 'reborn'],
      ['J K K', '재블린으로 띄운 뒤 실드로 앞을 쓸어낸다', 'C2F', 'reborn'],
      ['J J K', '하이퍼 바주카 5연사', 'C3', 'reborn'],
      ['J J J K', '쌍사벨 내려베기 → 교차 베기 → 돌파', 'C4', 'reborn'],
      ['J J J J K', '회전 후 초승달 모양으로 올려베며 상승한다', 'C5', 'reborn'],
      ['J J J J J K', '라스트 슈팅 · 횡베기 후 상공에 빔을 쏴 충격파를 퍼뜨린다', 'C6', 'reborn'],
      ['B J', '돌진하며 좌우 연속 베기', 'DA', 'reborn'],
      ['B J J J J J J J', '돌진 연격을 올려베기로 마무리해 적을 띄운다', 'DAF', 'reborn'],
      ['B K / B J K', '돌진 회전 베기 → 영거리 바주카 · 연격 도중에도 전환 가능', 'DC', 'reborn'],
      ['U J / U J J', '공중 사벨 베기 · 체공 중 한 번 더 벨 수 있다', 'JA', 'new'],
      ['U K', '사벨을 아래로 향해 급강하하며 지면을 찌른다', 'JC', 'new'],
      ['S 길게', '건담 해머를 회전시키며 전진 · SP를 더 쓰면 회전 연장', 'SPC', 'reborn'],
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
      ['J J J J J J', '라이플 타격 → 오른손 훅 → 왼주먹 → 돌려차기 → 뒤차기 → 회전 띄우기', 'N', 'reborn'],
      ['K', '빔 라이플 사격 · 연타로 최대 5발', 'C1', 'reborn'],
      ['K 길게', '자세를 고정하고 어깨의 240mm 캐논 두 문을 일제 발사한다', 'CS', 'reborn'],
      ['J K', '도약해 무릎으로 적의 방어를 무너뜨린다', 'C2', 'reborn'],
      ['J J K', '뛰어올라 몸통으로 땅을 내려찍고 주변 적을 띄운다', 'C3', 'reborn'],
      ['J J K K', '몸통으로 띄운 적을 쌍포로 추격한다', 'C3F', 'reborn'],
      ['J J J K', '영거리 쌍포 사격 3회', 'C4', 'reborn'],
      ['J J J J K', '쌍포를 번갈아 7발 쏘며 적을 계속 띄운다', 'C5', 'reborn'],
      ['J J J J J K', '자이언트 스윙 · 일반 적을 잡아 돌린 뒤 던진다', 'C6', 'reborn'],
      ['J J J J J K K', '적을 잡은 동안 K를 누를 때마다 두 바퀴씩 최대 3회 연장', 'C6X', 'reborn'],
      ['B J', '돌진하며 날아차기로 적을 띄운다', 'DA', 'reborn'],
      ['B J J', '공중에서 왼손 훅으로 추격한다', 'DA2', 'reborn'],
      ['B J J J', '발뒤꿈치로 내리찍어 지면에 꽂는다', 'DAF', 'reborn'],
      ['B K', '적을 띄운 뒤 쌍포로 대공 사격하고 뒤로 빠진다', 'DC', 'reborn'],
      ['U J', '공중 왼손 펀치', 'JA', 'new'],
      ['U K', '어깨의 쌍포로 지상을 포격한다', 'JC', 'new'],
      ['S 길게', '제자리에서 회전하며 쌍포를 난사한다 · SP를 더 쓰면 회전 연장', 'SPC', 'reborn'],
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
      ['J J J J J J', '오른팔 긋기 → 왼팔 되치기 → 앞구르기 → 옆회전 → 수평 회전 → 뒤집어 띄우기', 'N', 'reborn'],
      ['K', '180mm 무반동포 사격 · 연타로 최대 5발', 'C1', 'reborn'],
      ['K 길게', '추진기로 버티며 대형 포탄을 쏴 적을 날린다', 'CS', 'reborn'],
      ['J K', '집게로 난타한 뒤 솟구쳐 적을 띄운다', 'C2', 'reborn'],
      ['J J K', '두 팔을 접고 앞으로 굴러 적을 들이받는다', 'C3', 'new'],
      ['J J J K', '팽이처럼 회전해 주위를 휩쓴다', 'C4', 'new'],
      ['J J J J K', '적을 띄운 뒤 무반동포로 3연사', 'C5', 'new'],
      ['J J J J J K', '상승한 뒤 유성처럼 떨어져 지면을 강타한다', 'C6', 'new'],
      ['B J', '양팔을 벌리고 회전 돌진한다', 'DA', 'reborn'],
      ['B J J J J J J J', '뒤로 공중제비를 돌며 적을 띄운다', 'DAF', 'reborn'],
      ['B K / B J K', '회전 돌진 후 영거리 포격 · 연격 도중에도 전환 가능', 'DC', 'reborn'],
      ['U J', '공중에서 두 팔을 뻗고 앞구르기', 'JA', 'new'],
      ['U K', '공중에서 지상으로 무반동포 사격', 'JC', 'new'],
      ['S 길게', '볼 편대를 불러 SP 한 칸당 여섯 차례 일제 포격한다', 'SPC', 'new'],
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
      ['J J J J J J', '왕복 베기 → 상하 베기 → 횡베기 → 대각선 베기 → 내려베고 찌르기 → 올려베기', 'N', 'reborn'],
      ['K', '빔 스프레이 건 사격 · 연타로 최대 5발', 'C1', 'reborn'],
      ['K 길게', '뒤로 도약하며 빔 스프레이 건 3연사', 'CS', 'reborn'],
      ['J K', '사벨 연격 → 실드 타격 → 회전 띄우기', 'C2', 'reborn'],
      ['J J K', '전방에 빔을 부채꼴로 5발씩 세 차례 흩뿌린다', 'C3', 'new'],
      ['J J J K', '실드를 앞세워 돌진한 뒤 사벨로 찌른다', 'C4', 'new'],
      ['J J J J K', '올려베며 상승한 뒤 아래로 3연사', 'C5', 'new'],
      ['J J J J J K', '추진기로 가속해 일직선으로 관통 찌르기', 'C6', 'new'],
      ['B J', '사벨로 빠르게 두 번씩 베며 돌진한다', 'DA', 'reborn'],
      ['B J J J J J J J', '돌진 연격 끝에 크게 올려베며 적을 날린다', 'DAF', 'reborn'],
      ['B K / B J K', '돌진 베기 → 띄우기 → 대공 사격 → 올려 찌르기', 'DC', 'reborn'],
      ['U J', '공중 사벨 내려베기', 'JA', 'new'],
      ['U K', '체공하며 지상으로 빔 스프레이 건 사격', 'JC', 'new'],
      ['S 길게', '실드를 세우고 좌우로 빔을 쓸어 쏜다 · SP를 더 쓰면 사격 연장', 'SPC', 'new'],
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
    role: '이동 중에도 유도 미사일을 날리고 두 문의 120mm 캐논으로 적 대열을 포격하는 지원기.',
    moves: [
      ['J', 'Four-missile burst (4th press: eight)'],
      ['K', 'Twin 120mm cannons'],
      ['J J K', 'Six-shell barrage'],
      ['Jump', 'Thruster hop'],
      ['Boost', 'Tread boost'],
      ['SP', 'Full burst: missiles and shells all round'],
    ],
    guide: [
      ['J J J J', '유도 미사일을 4발씩 세 번, 네 번째에 8발 발사 · 0.5~0.9초 간격으로 입력', 'N'],
      ['K / J K', '120mm 쌍포로 두 발을 쏜다 · 미사일 한 번 뒤에도 사용 가능', 'C1'],
      ['J J K / J J J K', '미사일을 두세 번 쏜 뒤 쌍포로 여러 표적에 6연사', 'C3'],
      ['U J', '도약 중에도 유도 미사일 연계를 이어간다', 'JA'],
      ['U K', '도약 중 쌍포 사격 · 도약 전 미사일 연계 횟수도 유지된다', 'JC'],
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
  // Tank actions use a queue instead of a Hero move. Save the input before
  // the last missile burst or a cannon volley resets the combo count.
  burst(){
    this.guideMove=this.state==='air'?'JA':'N';
    this.guideHits=this.combo+1;
    super.burst();
  }
  cannon(){
    this.guideMove=this.state==='air'?'JC':this.combo>=2?'C3':'C1';
    this.guideHits=this.combo+1;
    super.cannon();
  }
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
