// The minimap and screen guide use the same camera-relative ground bearing.
// Screen right is local -X when the camera faces world +Z.
function mapBearing(dx, dz, yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return {right: -dx*c + dz*s, down: -dx*s - dz*c};
}

export function drawOperationZone(ctx, point, pilot, yaw, mapRadius) {
  if (!point) return;
  ctx.save();
  ctx.strokeStyle = '#ffdb77';
  ctx.fillStyle = 'rgba(255,207,97,.13)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(point.x, point.z, point.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const dx = point.x - pilot.x, dz = point.z - pilot.z;
  const {right, down} = mapBearing(dx, dz, yaw);
  const furthest = Math.max(Math.abs(right), Math.abs(down));
  if (furthest > mapRadius) {
    // Keep the bearing visible even after a pilot leaves the mission area.
    const k = (mapRadius - 4) / furthest;
    ctx.translate(pilot.x + dx*k, pilot.z + dz*k);
    ctx.rotate(Math.atan2(dz, dx));
    ctx.fillStyle = ctx.strokeStyle;
    ctx.beginPath();
    ctx.moveTo(3.5, 0);
    ctx.lineTo(-4, -3.5);
    ctx.lineTo(-4, 3.5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// A compass cue on the edge leaves the centre free even when travelling
// directly towards the objective. The normal lock and officer markers take
// over during combat inside the zone.
export function showOperationBearing(hud, point) {
  const game = hud.game, pos = game.local.pos;
  const dx = point.x - pos.x, dz = point.z - pos.z;
  const distance = Math.hypot(dx, dz);
  if (distance <= point.radius) return false;

  const marker = hud.el.marker;
  if (game.lock?.alive || !game.local.alive || hud.cineT > 0 ||
      (game.mode !== 'play' && game.mode !== 'guest')) {
    marker.classList.add('hidden');
    return true;
  }
  const {right, down} = mapBearing(dx, dz, game.camera.yaw);
  const halfWidth = innerWidth / 2, halfHeight = innerHeight / 2;
  const xLimit = Math.max(1, halfWidth - Math.min(84, halfWidth * .35));
  const yLimit = halfHeight * .75;
  const k = 1 / Math.max(Math.abs(right) / xLimit, Math.abs(down) / yLimit);
  marker.style.left = Math.round(halfWidth + k*right) + 'px';
  marker.style.top = Math.round(halfHeight + k*down) + 'px';
  marker.classList.add('edge');
  marker.classList.remove('hidden');
  const arrow = marker.firstElementChild;
  arrow.style.transform = 'rotate(' + Math.atan2(down, right) + 'rad)';
  arrow.style.animation = 'none';
  if (hud.el.omLabel.textContent !== point.label) hud.el.omLabel.textContent = point.label;
  const metres = Math.round(distance) + 'm';
  if (hud.el.omDist.textContent !== metres) hud.el.omDist.textContent = metres;
  return true;
}
