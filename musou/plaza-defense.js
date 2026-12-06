import {War as SideSevenWar} from 'dwg-original/src/game/war.js?native';
import {setBattlefield} from './campaign-battlefields.js';
export * from 'dwg-original/src/game/war.js?native';

const chapterNames = {
  desert: ['중앙아시아 사막', '람바 랄 추격전'],
  odessa: ['오데사', '검은 삼연성 요격전'],
  jaburo: ['자브로', '지하 기지 방어전'],
  blockade: ['궤도 조선소', '지온 봉쇄선 돌파'],
};

function clearBattleEffects(fx) {
  fx.later.length = 0;
  for (const pool of [fx.glow, fx.fire, fx.solid, fx.smoke]) {
    pool.n = pool.mesh.count = 0;
  }
  for (const group of [fx.rings, fx.discs, fx.domes, fx.aims]) {
    for (const effect of group) {
      effect.active = false;
      effect.m.visible = false;
    }
  }
  for (const light of fx.lights) {
    light.t = light.dur;
    light.l.intensity = 0;
  }
  fx.scorches.age.fill(1);
  fx.scorches.mesh.geometry.attributes.aAge.needsUpdate = true;
  fx.scorches.live = 0;
}

function placeGuestPilots(game) {
  // applySnapshot has already stored the new positions. The old battlefield
  // and the new one do not share a path between those positions.
  for (const p of game.players) {
    const n = p.net;
    if (!n) continue;
    n.px = n.nx;
    n.py = n.ny;
    n.pz = n.nz;
    n.ph = n.h;
    n.pose.set(n.npose);
    p.pos.set(n.nx, n.ny, n.nz);
  }
  if (game.local?.net) {
    const p = game.local;
    game.camera.yaw = p.net.h;
    game.camera.target.set(p.pos.x, p.pos.y + 2.4, p.pos.z);
  }
}

export class War extends SideSevenWar {
  reset() {
    super.reset();
    this.guestSortiePending = false;
    this.waypoint = null;
    this.setChapter(null);
  }

  setChapter(id) {
    const chapter = Object.hasOwn(chapterNames, id) ? id : null;
    // The War constructor resets before the HUD and net are constructed.
    if ((this.chapter ?? null) === chapter) {
      this.chapter = chapter;
      return;
    }
    const g = this.game;
    this.chapter = chapter;
    this.waypoint = null;
    this._nav = null;
    setBattlefield(g, chapter);
    g.lock = null;
    g.camera.show = null;
    g.projectiles.clear();
    clearBattleEffects(g.fx);
    g.hud.reset();
    if (g.net.role === 'host') g.net.ev.length = 0;

    const [title, subtitle] = chapterNames[chapter] || ['사이드 7', '사이드 7 · 우주세기 0079'];
    document.querySelector('#stage-info .stage-jp').textContent = title;
    document.querySelector('#stage-info .stage-name').textContent = subtitle;
  }

  setWaypoint(point) {
    this.waypoint = this.chapter && point && Number.isFinite(point.x) && Number.isFinite(point.z) &&
      Number.isFinite(point.radius) && point.radius > 0 && typeof point.label === 'string' ? point : null;
  }

  update(dt) {
    super.update(dt);
    if (this.waypoint && this.game.stage.phase === 'lose') this.waypoint = null;
  }

  begin(config) {
    const plaza = config?.fields?.PLAZA;
    if (plaza?.owner !== 'fed') return super.begin(config);
    // Leave the launch bay to the players. Federation patrols and their
    // reinforcements assemble outside its eastern wall throughout the mission.
    const fields = {...config.fields, PLAZA: {...plaza, post: [28, -35]}};
    return super.begin({...config, fields});
  }

  onSoldierDown(crowd, soldier) {
    super.onSoldierDown(crowd, soldier);
    if (this.chapter && crowd.team === 'zeon' && soldier.byNpc) {
      this.game.stage.onSupportKill?.(soldier);
    }
  }

  netState() {
    const fields = super.netState();
    return this.chapter ? {chapter: this.chapter, waypoint: this.waypoint, fields} : fields;
  }

  applyNet(state) {
    const chapter = this.chapter;
    this.setChapter(state?.chapter);
    this.setWaypoint(state?.waypoint);
    super.applyNet(Array.isArray(state) ? state : state?.fields);
    if (this.guestSortiePending && this.chapter === chapter) {
      // A host can retry the same chapter without returning to the lobby.
      this.game.projectiles.clear();
      clearBattleEffects(this.game.fx);
    }
    if (this.chapter !== chapter || this.guestSortiePending) placeGuestPilots(this.game);
    this.guestSortiePending = false;
  }
}
