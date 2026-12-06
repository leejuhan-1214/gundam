// The host runs these battles. The existing game replicates the troops, pilots,
// damage and HUD, and War carries the battlefield ID in each snapshot.
import {operationRoutes, operationIntercepts} from './operation-routes.js';
import {rememberChapter} from './campaign-select.js';

export const earthOperations = {
  desert: {
    name: '사막의 추격전', next: 'odessa',
    bosses: [['ral', 0, 22]], bossGoal: '람바 랄의 구프 격파',
    contact: '푸른 구프가 접근한다. 핑거 발칸의 사선을 벗어나!',
    clear: '랄 특공대 돌파', transfer: '화이트 베이스, 오데사 방면으로 이동',
  },
  odessa: {
    name: '오데사 전선', next: 'jaburo',
    bosses: [['gaia', 0, 18], ['mash', -7, 23], ['ortega', 7, 28]],
    bossGoal: '검은 삼연성 격파', contact: '돔 세 기가 종대로 접근한다. 선두가 비키면 그 뒤를 경계해!',
    clear: '오데사 돌파', transfer: '화이트 베이스, 자브로 기지로 진입',
  },
  jaburo: {
    name: '자브로 방어전', next: 'blockade',
    bosses: [['char-zgok', 0, 19]], bossGoal: '샤아 전용 즈고크 격퇴',
    contact: '수로에서 붉은 기체가 올라온다. 클로와 양팔의 메가 입자포를 조심해!',
    clear: '자브로 방어 성공', transfer: '화이트 베이스, 궤도 조선소로 이동',
  },
  blockade: {
    name: '궤도 조선소 봉쇄선', next: null,
    bosses: [['zeong', 0, 95]], bossGoal: '지옹 격파',
    contact: '지옹의 팔이 본체에서 분리된다. 양옆 사격선을 보고 빈 틈으로 들어가!',
    clear: '궤도 조선소 봉쇄 돌파', ending: '지옹 격파 · 퇴로 확보',
    closingLine: '지옹의 신호가 사라졌다. 조선소를 통과해 함대로 복귀하라.',
  },
};

export const campaignOfficers = {
  'yard-gelgoog': {chassis:'gelgoog', title:'겔구그 · 조선소 경비대', jp:'MS-14A',
    hp:970, speed:9.5, dmg:40, strafe:1, trail:0xffcc73},
  'yard-char-gelgoog': {chassis:'char-gelgoog', title:'겔구그 · 붉은 지휘관기', jp:'MS-14S',
    hp:2350, speed:11.3, dmg:48, strafe:-1, trail:0xffd780},
  zeong: {chassis:'zeong', title:'샤아 아즈나블 · 지옹', jp:'MSN-02',
    hp:5600, speed:8.5, dmg:53, strafe:-1, trail:0xffa3d9},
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
    this.route = operationRoutes[id];
    this.sectorIndex = -1;
    this.stage.char = null;
    this.stage.dropMeter = 0;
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
    g.audio.playMusic('battle');
    this.startSector(0);
    g.hud.announce(this.operation.name, this.sector.name);
  }

  startSector(index) {
    this.sectorIndex = index;
    this.sector = this.route[index];
    this.waveIndex = 0;
    this.kills = 0;
    this.hold = 0;
    this.total = this.sector.waves.flat().reduce((n, group) => n + group[2], 0);
    this.fieldOfficers = [];
    this.stage.squads = [];
    this.stage.phase = 'sortie-march';
    this.objective = '';
    const {center:[x, z], name, radius, order} = this.sector;
    this.point = {x, z, label:name, radius};
    this.game.war.setWaypoint(this.point);
    this.game.hud.say('bright', '브라이트 노아', order, 3.6);
    this.deployWave();
    this.fieldObjective(name + ' 진입');
  }

  deployWave() {
    const groups = this.sector.waves[this.waveIndex++];
    for (const [x, z, size, airborne] of groups) {
      // The first line guards the objective. Reserves enter the battle from
      // the two mapped approaches as the front thins out.
      const squad = this.stage.garrison(x, z, size, null, airborne);
      squad.rally = squad.engaged = this.stage.phase === 'sortie-wave';
      this.total -= size - squad.n;
    }
    if (this.waveIndex > 1) this.game.hud.toast(this.sector.name + ' · 적 증원', '#ffc58a');
    if (this.waveIndex === this.sector.waves.length) {
      this.fieldOfficers = this.sector.officers.map(args => this.spawnOfficer(...args));
    }
  }

  fieldObjective(order) {
    const text = (this.sectorIndex + 1) + '/' + this.route.length + ' · ' + order;
    if (text === this.objective) return;
    this.objective = text;
    this.game.hud.setObjective(text);
  }

  onGruntDown(enemy) {
    if (enemy?.squad && this.stage.squads.includes(enemy.squad)) this.kills++;
  }

  inside(point) {
    return this.game.players.some(p => p.alive && p.pos.y < 8 &&
      Math.hypot(p.pos.x - point.x, p.pos.z - point.z) <= point.radius);
  }

  lastHoldout(point, officers) {
    // The team shares a waypoint. Choose the survivor nearest to a living
    // pilot, even if a pilot has already crossed the sector boundary.
    const pilots = this.game.players.filter(p => p.alive);
    let closest = Infinity, target = null;
    const consider = (x, z, label) => {
      for (const pilot of pilots) {
        const distance = Math.hypot(pilot.pos.x - x, pilot.pos.z - z);
        if (distance >= closest) continue;
        closest = distance;
        target = {x, z, radius:6, label};
      }
    };
    for (const officer of officers) consider(officer.pos.x, officer.pos.z, '잔여 지휘관');
    for (const e of this.game.crowd.list) {
      if (e.alive && e.hp > 0 && this.stage.squads.includes(e.squad)) consider(e.x, e.z, '잔여 수비대');
    }
    return target && Math.hypot(target.x - point.x, target.z - point.z) > point.radius ? target : null;
  }

  checkSector(dt) {
    const {game:g, sector, point} = this;
    const present = this.inside(point);
    if (this.stage.phase === 'sortie-march') {
      if (!present) return;
      this.stage.phase = 'sortie-wave';
      for (const squad of this.stage.squads) squad.rally = squad.engaged = true;
    }

    const defending = sector.kind === 'defend', capturing = sector.kind === 'capture';
    const securedAt = capturing ? 8 : 25;
    let contested = false;
    if (capturing || defending) {
      const inner = point.radius * .76;
      const insideRing = (x,z) => Math.hypot(x - point.x, z - point.z) < inner;
      contested = g.crowd.list.some(e => e.alive && e.hp > 0 && insideRing(e.x, e.z)) ||
        this.fieldOfficers.some(c => c.alive && insideRing(c.pos.x, c.pos.z));
      if (present && (defending || !contested)) this.hold = Math.min(securedAt, this.hold + dt);
      else if (defending && contested && !present) this.hold = Math.max(0, this.hold - dt);
    }

    const remaining = this.stage.squads.reduce((n, sq) => n + sq.n, 0);
    const reserves = this.waveIndex < sector.waves.length;
    if (reserves && (remaining <= 4 || (defending && remaining <= 10 && this.hold >= this.waveIndex * 9))) {
      this.deployWave();
      return;
    }

    const officers = this.fieldOfficers.filter(c => c.alive);
    const repelled = !reserves && !remaining && !officers.length;
    const ready = sector.kind === 'assault' ||
      (present && (this.hold >= securedAt || (defending && repelled)));
    if (repelled && ready) {
      this.finishSector();
      return;
    }

    const holdout = !reserves && !repelled && remaining + officers.length <= 3
      ? this.lastHoldout(point, officers) : null;
    let goal = sector.name + ' · ' + (holdout ? holdout.label + ' 추격' : sector.action);
    if (this.kills < this.total) goal += ' ' + this.kills + '/' + this.total;
    if (officers.length) goal += ' · 지휘관 ' + officers.length + '기';
    if (!holdout && (capturing || defending)) {
      if (!present) goal += ' · 거점 복귀';
      else if (capturing && contested && this.hold < securedAt) goal += ' · 점령 경합';
      else goal += ' · ' + (capturing ? '점령 ' : '방어 ') + Math.floor(100 * this.hold / securedAt) + '%';
    }
    this.fieldObjective(goal);
    g.war.setWaypoint(holdout || point);
  }

  finishSector() {
    const g = this.game;
    g.hud.toast(this.sector.name + ' 확보', '#a6e2cf');
    if (this.sectorIndex + 1 < this.route.length) {
      this.startSector(this.sectorIndex + 1);
      return;
    }
    this.stage.phase = 'sortie-rally';
    this.intercept = operationIntercepts[g.war.chapter];
    const [, x, z] = this.operation.bosses[0];
    // Meet the enemy short of its line. Co-op pilots can approach from either side.
    const [px,pz] = g.world.resolve(x, z - 17, 1.8, [x, z - 17]);
    this.point = {x:px, z:pz, radius:9, label:'결전 지점'};
    g.war.setWaypoint(this.point);
    g.hud.setObjective(this.intercept.name + ' · 결전 지점으로 이동');
  }

  deployIntercept(index) {
    this.stage.phase = 'sortie-intercept';
    this.interceptIndex = index;
    this.kills = 0;
    this.stage.squads = [];
    const wave = this.intercept.waves[index];
    for (const [x, z, size] of wave.groups) {
      const squad = this.stage.garrison(x, z, size, null, !!wave.airborne);
      squad.engaged = squad.rally = true;
    }
    this.fieldOfficers = wave.officers.map(args => this.spawnOfficer(...args));
    this.game.war.setWaypoint(null);
    this.game.hud.say('bright', '브라이트 노아', wave.order, 3.6);
    this.updateIntercept();
  }

  updateIntercept() {
    const waves = this.intercept.waves;
    const troops = this.stage.squads.reduce((n, squad) => n + squad.n, 0);
    const officers = this.fieldOfficers.filter(c => c.alive);
    const remaining = troops + officers.length;
    if (!remaining) {
      if (this.interceptIndex + 1 < waves.length) this.deployIntercept(this.interceptIndex + 1);
      else this.startBossFight();
      return;
    }
    const wing = waves[this.interceptIndex];
    const goal = this.intercept.name + ' ' + (this.interceptIndex + 1) + '/' + waves.length +
      ' · ' + wing.name + ' · ' + (troops ? '잔여 ' + remaining : '지휘관 ' + officers.length) + '기';
    if (this.objective !== goal) {
      this.objective = goal;
      this.game.hud.setObjective(goal);
    }
    this.game.war.setWaypoint(remaining <= 3 ? this.lastHoldout(this.point, officers) || this.point : null);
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
    g.war.setWaypoint(null);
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
    this.game.war.setWaypoint(null);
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
    if (phase === 'sortie-march' || phase === 'sortie-wave') {
      this.checkSector(dt);
    } else if (phase === 'sortie-rally') {
      if (this.inside(this.point)) this.deployIntercept(0);
    } else if (phase === 'sortie-intercept') {
      this.updateIntercept();
    } else if (phase === 'sortie-boss') {
      this.jetStream(dt);
      if (!this.supplied && this.bosses.some(c => c.alive && c.hp < c.maxHp * .48)) {
        this.supplied = true;
        g.items.drop('hpL', g.hero.pos.x + 2, g.hero.pos.z + 2);
      }
    }
  }
}
