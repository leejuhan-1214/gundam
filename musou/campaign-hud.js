import {HUD as SideSevenHUD} from 'dwg-original/src/ui/hud.js?native';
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

export class HUD extends SideSevenHUD {
  show(on) {
    // The host's title packet takes a guest back to the lobby via HUD.show.
    if (this.game.net.role === 'guest') {
      if (on) this.game.war.guestSortiePending = true;
      else this.game.war.setChapter(null);
    }
    super.show(on);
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
