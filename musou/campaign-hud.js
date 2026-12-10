import {archiveSpecials} from './archive-special-patterns.js';
import {HUD as SideSevenHUD} from 'dwg-original/src/ui/hud.js?native';
import {drawOperationZone, showOperationBearing} from './operation-navigation.js';
export * from 'dwg-original/src/ui/hud.js?native';

function diamond(ctx, x, z, size) {
  ctx.beginPath();
  ctx.moveTo(x, z - size);
  ctx.lineTo(x + size, z);
  ctx.lineTo(x, z + size);
  ctx.lineTo(x - size, z);
  ctx.closePath();
  ctx.fill();
}

const triStars = new Map([['gaia','가이아'], ['mash','매시'], ['ortega','오르테가']]);

function createTriStarPanel(objective) {
  const root = document.createElement('div');
  root.className = 'tristar-panel';
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', '검은 삼연성 체력');
  const cells = new Map();
  for (const [id, pilot] of triStars) {
    const cell = document.createElement('div');
    cell.className = 'tristar-pilot';
    const name = document.createElement('span');
    name.textContent = pilot;
    const status = document.createElement('span');
    status.className = 'tristar-status';
    const track = document.createElement('div');
    track.className = 'tristar-track';
    const lag = document.createElement('i'), fill = document.createElement('i');
    track.append(lag, fill);
    cell.append(name, status, track);
    root.append(cell);
    cells.set(id, {cell, status, meter: {root: track, fill, lag}});
  }
  objective.after(root);
  return {root, cells};
}

export class HUD extends SideSevenHUD {
  setPilot(suitId) {
    super.setPilot(suitId);
    this.el.portrait.src = this.portraitFor(this.pilot);
  }

  cutin(pilot) {
    const unit=this.game.local?.suit;
    const special=archiveSpecials[unit?.id];
    const title=this.el.cutin.querySelector('.cutin-en');
    title.textContent=special?.name || 'SP 필살기';
    title.classList.toggle('archive-special-title',!!special);
    super.cutin(pilot);
  }

  reset() {
    super.reset();
    this.triStarPanel?.root.remove();
    this.triStarPanel = null;
  }

  updateBosses() {
    let present = false, fighting = false;
    for (const c of this.game.commanders.list) {
      if (!triStars.has(c.name)) continue;
      present = true;
      this.triStarPanel ??= createTriStarPanel(this.el.objective);
      const {cell, status, meter} = this.triStarPanel.cells.get(c.name);
      const down = !c.alive || c.hp <= 0;
      fighting ||= !down;
      cell.classList.toggle('is-down', down);
      cell.classList.toggle('is-locked', !down && this.game.lock === c);
      const percent = Math.ceil(100 * c.hp / c.maxHp);
      const value = down ? '격파' : Math.min(percent, 100) + '%';
      if (status.textContent !== value) status.textContent = value;
      // Supply the native health renderer with the meter in this pilot's
      // cell. It animates damage and removes the meter when the pilot dies.
      if (c.state !== 'dead' && !this.bossEls.has(c)) {
        cell.append(meter.root);
        this.bossEls.set(c, meter);
      }
    }
    if (this.triStarPanel) {
      if (this.triStarPanel.root.hidden !== !fighting) this.triStarPanel.root.hidden = !fighting;
      if (!present) {
        this.triStarPanel.root.remove();
        this.triStarPanel = null;
      }
    }
    super.updateBosses();
  }

  updateTags() {
    super.updateTags();
    if (!this.triStarPanel) return;
    // Lock-on retains its normal reticle and name on the selected Dom.
    for (const [c, tag] of this.tagEls) {
      if (triStars.has(c.name)) tag.root.classList.toggle('hidden', true);
    }
  }

  show(on) {
    // The host's title packet takes a guest back to the lobby via HUD.show.
    if (this.game.net.role === 'guest') {
      if (on) this.game.war.guestSortiePending = true;
      else this.game.war.setChapter(null);
    }
    super.show(on);
  }

  updateMarker() {
    const point = this.game.war.waypoint;
    if (point && showOperationBearing(this, point)) return;
    super.updateMarker();
  }

  drawMap() {
    const g = this.game;
    if (!g.war.chapter) return super.drawMap();
    const ctx = this.mapCtx, canvas = this.el.map;
    const {width, height} = canvas;
    const scale = width / 190;
    const pilot = g.local, {x, z} = pilot.pos;
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate(g.camera.yaw + Math.PI);
    ctx.scale(scale, scale);
    ctx.translate(-x, -z);

    // The chapter's collision index contains its own cliffs, buildings and piers.
    ctx.fillStyle = 'rgba(160,179,192,.34)';
    for (const box of g.world.near(x, z, 145)) {
      ctx.fillRect(box.x0, box.z0, box.x1 - box.x0, box.z1 - box.z0);
    }
    const edge = g.world.bounds;
    ctx.strokeStyle = 'rgba(255,100,95,.55)';
    ctx.strokeRect(-edge, -edge, edge * 2, edge * 2);

    drawOperationZone(ctx, g.war.waypoint, pilot.pos, g.camera.yaw, width / (2 * scale));

    ctx.fillStyle = '#ff6555';
    for (const e of g.crowd.list) {
      if (e.alive && e.hp > 0) ctx.fillRect(e.x - 1.25, e.z - 1.25, 2.5, 2.5);
    }
    ctx.fillStyle = '#579fff';
    for (const a of g.allies.list) {
      if (a.alive && a.hp > 0) ctx.fillRect(a.x - 1.4, a.z - 1.4, 2.8, 2.8);
    }
    ctx.fillStyle = '#66ef87';
    for (const item of g.items.list) ctx.fillRect(item.x - 2, item.z - 2, 4, 4);

    for (const c of g.commanders.list) {
      if (!c.alive) continue;
      ctx.fillStyle = c.kind === 'char' ? '#ff3856' : '#ffb63f';
      diamond(ctx, c.pos.x, c.pos.z, 5);
      ctx.strokeStyle = '#ffeace';
      ctx.stroke();
    }
    ctx.fillStyle = '#a3ecff';
    for (const p of g.players) {
      if (p.alive && p !== pilot) diamond(ctx, p.pos.x, p.pos.z, 4);
    }
    ctx.restore();

    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.fillStyle = 'rgba(95,208,255,.09)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, width * .45, -Math.PI / 2 - .5, -Math.PI / 2 + .5);
    ctx.fill();
    ctx.rotate(g.camera.yaw - pilot.heading);
    ctx.fillStyle = '#5fd0ff';
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(6, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-6, 6);
    ctx.fill();
    ctx.restore();
  }
}
