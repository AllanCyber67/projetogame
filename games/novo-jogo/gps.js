export const GPS = Object.freeze({ width: 256, height: 256, metersPerPixel: 1.8,
  target: Object.freeze({ x: 670, z: 360 }), padding: 16 });
// Heading-up projection: forward is always the top of the display. Destination
// positions belong to the world, not to the player or the viewmodel camera.
export function projectGPS(point, player, heading, clampToEdge = true) {
  const dx = point.x - player.x;
  const dz = point.z - player.z;
  const cos = Math.cos(heading), sin = Math.sin(heading);
  let x = (dx * cos - dz * sin) / GPS.metersPerPixel;
  let y = (dx * sin + dz * cos) / GPS.metersPerPixel;
  const radius = GPS.width / 2 - GPS.padding;
  const divisor = Math.max(1, Math.hypot(x, y) / radius);
  const offscreen = divisor > 1;
  if (clampToEdge) { x /= divisor; y /= divisor; }
  return { x: GPS.width / 2 + x, y: GPS.height / 2 + y, offscreen, distance: Math.hypot(dx, dz) };
}

export function paintGPS(ctx, player, heading, elapsed, night = false) {
  const cx = GPS.width / 2, cy = GPS.height / 2;
  ctx.fillStyle = night ? "#8eb91a" : "#b1e91c";
  ctx.fillRect(0, 0, GPS.width, GPS.height);
  ctx.strokeStyle = night ? "#4d7013" : "#688c16";
  ctx.lineWidth = 1;
  for (const radius of [32, 64, 96, 124]) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, cy + 0.5);ctx.lineTo(GPS.width, cy + 0.5);
  ctx.moveTo(cx + 0.5, 0);ctx.lineTo(cx + 0.5, GPS.height);
  ctx.stroke();
  // The map scrolls and rotates around the player's fixed center point.
  // A small round pixel pulse, with no square background or border.
  const marker = projectGPS(GPS.target, player, heading);
  if (Math.floor(elapsed * 2.5) % 2 === 0) {
    const mx = Math.round(marker.x), my = Math.round(marker.y);
    ctx.fillStyle = "#e52b1b";
    ctx.fillRect(mx - 1, my - 2, 3, 5);
    ctx.fillRect(mx - 2, my - 1, 5, 3);
  }
  // A small white pixel dot, without an outline or background.
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(cx - 1, cy - 2, 3, 5);
  ctx.fillRect(cx - 2, cy - 1, 5, 3);
  return marker;
}

export function paintSkyIcon(ctx, x, y, night = false, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const sx = 0, sy = 0;
  if (night) {
    ctx.fillStyle = "#d7e4b6";
    for (let y = -6; y <= 6; y++) {
      for (let x = -6; x <= 6; x++) {
        if (x * x + y * y <= 36 && (x - 3) ** 2 + (y + 2) ** 2 > 30) ctx.fillRect(sx + x, sy + y, 1, 1);
      }
    }
  } else {
    ctx.fillStyle = "#f5df85";
    ctx.fillRect(sx - 3, sy - 4, 7, 9);
    ctx.fillRect(sx - 4, sy - 3, 9, 7);
    for (const [x, y] of [[0, -8], [0, 7], [-8, 0], [7, 0], [-6, -6], [5, -6], [-6, 5], [5, 5]]) {
      ctx.fillRect(sx + x, sy + y, 2, 2);
    }
  }
  ctx.restore();
}
