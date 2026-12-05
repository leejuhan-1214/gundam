// The host runs these battles. The existing game replicates the troops, pilots,
// damage and HUD, and War carries the battlefield ID in each snapshot.
import {rememberChapter} from './campaign-select.js';

export const earthOperations = {
  desert: {
    name: '사막의 추격전', next: 'odessa', target: 12,
    order: '화이트 베이스를 따라붙은 랄 특공대를 차단하라.',
    wave: '추격대 저지', groups: [[-11, 3, 7], [13, 10, 7]], flank: [-16, -2, 6],
    bosses: [['ral', 0, 22]], bossGoal: '람바 랄의 구프 격파',
    contact: '푸른 구프가 접근한다. 핑거 발칸의 사선을 벗어나!',
    clear: '랄 특공대 돌파', transfer: '화이트 베이스, 오데사 방면으로 이동',
  },
  odessa: {
    name: '오데사 전선', next: 'jaburo', target: 15,
    order: '광산 진입로 양쪽에 자쿠가 매복했다. 길을 열어라.',
    wave: '진입로 돌파', groups: [[-18, 3, 8], [18, 6, 8]], flank: [0, 21, 7],
    bosses: [['gaia', 0, 18], ['mash', -7, 23], ['ortega', 7, 28]],
    bossGoal: '검은 삼연성 격파', contact: '돔 세 기가 종대로 접근한다. 선두가 비키면 그 뒤를 경계해!',
    clear: '오데사 돌파', transfer: '화이트 베이스, 자브로 기지로 진입',
  },
  jaburo: {
    name: '자브로 방어전', next: null, target: 16,
    order: '지온 상륙 부대가 지하 도크에 진입했다. 격납고 앞에서 저지하라.',
    wave: '도크 방어', groups: [[-13, 13, 9], [17, 8, 8]], flank: [-12, -4, 8],
    bosses: [['char-zgok', 0, 19]], bossGoal: '샤아 전용 즈고크 격퇴',
    contact: '수로에서 붉은 기체가 올라온다. 클로와 양팔의 메가 입자포를 조심해!',
    clear: '자브로 방어 성공',
  },
};

export const campaignOfficers = {
  ral: {chassis:'gouf', title:'람바 랄 · 구프', jp:'MS-07B', hp:1950, speed:9.2, dmg:39, strafe:1,
    tactics:{shots:6, interval:.08, cool:4.2}},
  gaia: {chassis:'dom', title:'가이아 · 돔', jp:'MS-09', hp:1350, speed:9.3, dmg:35, strafe:1},
  mash: {chassis:'dom', title:'매시 · 돔', jp:'MS-09', hp:1120, speed:9.6, dmg:32, strafe:-1,
    tactics:{shots:2, interval:.48, cool:5.6}},
  ortega: {chassis:'dom', title:'오르테가 · 돔', jp:'MS-09', hp:1280, speed:8.9, dmg:40, strafe:1,
    tactics:{near:11, cool:5.3, attacks:[['N3','N4'],['N3']]}},
  'char-zgok': {chassis:'char-zgok', title:'샤아 아즈나블 · 전용 즈고크', jp:'MSM-07S',
    hp:3400, speed:11.5, dmg:48, strafe:-1, trail:0xff8875},
};

export class EarthCampaign {
  constructor(stage, loadout) {
    this.loadout = loadout;
    this.stage = stage;
    this.game = stage.game;
    this.operation = null;
    this.bosses = [];
  }

  enter(id) {
    const g = this.game;
    this.operation = earthOperations[id];
    this.stage.phase = 'sortie-wave';
    this.stage.squads = [];
    this.stage.char = null;
    this.stage.dropMeter = 0;
    this.kills = 0;
    this.flankDeployed = false;
    this.bosses = [];
    this.sweep = null;
    this.sweepTimer = 7;
    this.supplied = false;
    // No timer or targeting reference from the previous encounter can reach
    // a soldier that the crowd pool reuses on the next map.
    g.timers.length = 0;
    g.lock = null;
    g.camera.show = null;
    for (const [i, pilot] of g.players.entries()) {
      const charge = pilot.sp;
      pilot.reset();
      pilot.hp = pilot.maxHp;
      pilot.sp = Math.max(30, charge);
      pilot.deployOnGround(i === 0 ? 0 : i === 1 ? -5 : 5, -13);
    }
    g.projectiles.clear();
    g.items.clear();
    g.lz.clear();
    g.commanders.clear();
    g.crowd.clear();
    g.allies.clear();
    if (g.war.active) g.war.reset();
    g.war.setChapter(id);
    rememberChapter(id);
    g.camera.yaw = 0;
    g.camera.pitch = .24;
    g.camera.target.set(0, 2, -13);
    g.cutsceneT = .65;
    g.hud.whiteFlash(.35);
    g.hud.announce(this.operation.name, this.operation.wave);
    g.hud.say('bright', '브라이트 노아', this.operation.order, 3.2);
    g.audio.playMusic('battle');
    for (const group of this.operation.groups) this.sendSquad(group);
    this.waveObjective();
  }

  sendSquad([x, z, size]) {
    const squad = this.stage.garrison(x, z, size, null);
    squad.engaged = squad.rally = true;
    return squad;
  }

  waveObjective() {
    const {name, wave, target} = this.operation;
    this.game.hud.setObjective(name + ' · ' + wave + ' ' + this.kills + '/' + target);
  }

  onGruntDown() {
    if (this.stage.phase !== 'sortie-wave' || this.kills >= this.operation.target) return;
    this.kills++;
    this.waveObjective();
  }

  spawnOfficer(id, x, z) {
    const g = this.game;
    const [px, pz] = g.world.resolve(x, z, 1.8, [x, z]);
    const hero = g.hero.pos;
    return g.commanders.add({...this.loadout(id), x:px, z:pz,
      yaw:Math.atan2(hero.x - px, hero.z - pz), drop:false});
  }

  startBossFight() {
    const g = this.game, op = this.operation;
    this.stage.phase = 'sortie-boss';
    this.bosses = op.bosses.map(args => this.spawnOfficer(...args));
    g.audio.playMusic('boss');
    g.showcase(this.bosses[0], 1.9);
    g.hud.say('bright', '브라이트 노아', op.contact, 3.2);
    this.bossObjective();
  }

  bossObjective() {
    const count = this.bosses.length;
    const defeated = this.bosses.filter(c => !c.alive).length;
    const goal = this.operation.bossGoal + (count > 1 ? ' ' + defeated + '/' + count : '');
    this.game.hud.setObjective(this.operation.name + ' · ' + goal);
  }

  onOfficerDown(officer) {
    if (this.stage.phase !== 'sortie-boss' || !this.bosses.includes(officer)) return;
    this.bossObjective();
    if (this.bosses.some(c => c.alive)) return;
    if (this.operation.next) this.advance(this.operation.next, this.operation.clear, this.operation.transfer);
    else {
      this.stage.phase = 'win';
      this.delay = 4;
      this.game.hud.setObjective(this.operation.clear);
      this.game.hud.say('char', '샤아 아즈나블', '도크를 내준 건가. 여기서는 물러나겠다.', 2.7);
      this.game.hud.announce(this.operation.clear, '샤아 전용 즈고크 퇴각');
      this.coverRetreat();
    }
  }

  coverRetreat() {
    for (const pilot of this.game.players) pilot.invuln = Math.max(pilot.invuln, 10);
  }

  advance(next, title, destination) {
    this.stage.phase = 'advance';
    this.next = next;
    this.delay = 3.8;
    this.coverRetreat();
    this.game.hud.announce(title, destination);
    this.game.hud.setObjective(destination);
  }

  // The three Doms charge the same pilot in sequence. Breaking up the team
  // or interrupting a pilot before their turn breaks the combination.
  jetStream(dt) {
    if (this.game.war.chapter !== 'odessa' || this.bosses.some(c => !c.alive)) return;
    this.sweepTimer -= dt;
    if (this.sweepTimer > 0) return;
    if (this.sweep === null) {
      const leader = this.bosses[0];
      const target = this.game.players[leader.targetIdx] || this.game.hero;
      if (!target.alive || leader.pos.distanceTo(target.pos) > 35) return;
      this.sweep = {target, index:0};
      this.game.hud.toast('검은 삼연성 · 제트 스트림 어택', '#ffc58a');
      this.sweepTimer = 1.15;
      return;
    }
    const pilot = this.bosses[this.sweep.index++];
    const target = this.sweep.target;
    if (target.alive && ['idle','aim','guard'].includes(pilot.state)) {
      pilot.dash(Math.atan2(target.pos.x - pilot.pos.x, target.pos.z - pilot.pos.z));
    }
    if (this.sweep.index < this.bosses.length) this.sweepTimer = .65;
    else { this.sweep = null; this.sweepTimer = 12; }
  }

  update(dt) {
    const g = this.game, phase = this.stage.phase;
    if (g.mode !== 'play' || !g.hero.alive) return;
    if (phase === 'advance' || phase === 'win') {
      this.delay -= dt;
      if (this.delay <= 0) {
        if (phase === 'advance') this.enter(this.next);
        else g.finish(true);
      }
      return;
    }
    if (phase === 'sortie-wave') {
      if (!this.flankDeployed && this.kills >= Math.floor(this.operation.target / 2)) {
        this.flankDeployed = true;
        this.sendSquad(this.operation.flank);
        if (g.war.chapter === 'jaburo') this.spawnOfficer('zgok', -16, 2);
      }
      if (this.kills >= this.operation.target) this.startBossFight();
    } else if (phase === 'sortie-boss') {
      this.jetStream(dt);
      if (!this.supplied && this.bosses.some(c => c.alive && c.hp < c.maxHp * .48)) {
        this.supplied = true;
        g.items.drop('hpL', g.hero.pos.x + 2, g.hero.pos.z + 2);
      }
    }
  }
}
