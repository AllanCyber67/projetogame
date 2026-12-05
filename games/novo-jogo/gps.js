export const GPS = Object.freeze({ width: 240, height: 144, metersPerPixel: 1.8,
  target: Object.freeze({ x: 670, z: 360 }), padding: 9 });
export const SKY_BUTTON = Object.freeze({ x: 225, y: 15, radius: 12 });
export function hitsSkyButton(point) {
  return !!point && Math.hypot(point.x - SKY_BUTTON.x, point.y - SKY_BUTTON.y) <= SKY_BUTTON.radius;
}

// Heading-up projection: forward is always the top of the display. Destination
// positions belong to the world, not to the player or the viewmodel camera.
export function projectGPS(point, player, heading, clampToEdge = true) {
  const dx = point.x - player.x;
  const dz = point.z - player.z;
  const cos = Math.cos(heading), sin = Math.sin(heading);
  let x = (dx * cos - dz * sin) / GPS.metersPerPixel;
  let y = (dx * sin + dz * cos) / GPS.metersPerPixel;
  const halfWidth = GPS.width / 2 - GPS.padding;
  const halfHeight = GPS.height / 2 - GPS.padding;
  const divisor = Math.max(1, Math.abs(x) / halfWidth, Math.abs(y) / halfHeight);
  const offscreen = divisor > 1;
  if (clampToEdge) { x /= divisor; y /= divisor; }
  return { x: GPS.width / 2 + x, y: GPS.height / 2 + y, offscreen, distance: Math.hypot(dx, dz) };
}

function randomCell(x, z) {
  let hash = Math.imul(x, 374761393) ^ Math.imul(z, 668265263);
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  return (hash >>> 0) / 4294967296;
}

export function paintGPS(ctx, player, heading, elapsed, night = false) {
  ctx.fillStyle = "#4b7035";
  ctx.fillRect(0, 0, GPS.width, GPS.height);
  const span = Math.hypot(GPS.width, GPS.height) * GPS.metersPerPixel / 2 + 16;
  const step = 20;
  const lowX = Math.floor((player.x - span) / step);
  const highX = Math.ceil((player.x + span) / step);
  const lowZ = Math.floor((player.z - span) / step);
  const highZ = Math.ceil((player.z + span) / step);
  for (let z = lowZ; z <= highZ; z++) {
    for (let x = lowX; x <= highX; x++) {
      const noise = randomCell(x, z);
      const point = projectGPS({ x: (x + noise) * step, z: (z + randomCell(z, x + 23)) * step }, player, heading, false);
      if (point.x < -5 || point.y < -5 || point.x > GPS.width + 5 || point.y > GPS.height + 5) continue;
      const px = Math.round(point.x), py = Math.round(point.y);
      ctx.fillStyle = noise > 0.5 ? "#52763b" : "#466a32";
      ctx.fillRect(px, py, 1, 2);
      if (noise > 0.6) ctx.fillRect(px + 1, py + 1, 1, 1);
    }
  }
  // The map scrolls and rotates around the player's fixed center point.
  const cx = GPS.width / 2, cy = GPS.height / 2;
  // A small round pixel pulse, with no square background or border.
  const marker = projectGPS(GPS.target, player, heading);
  if (Math.floor(elapsed * 2.5) % 2 === 0) {
    const mx = Math.round(marker.x), my = Math.round(marker.y);
    ctx.fillStyle = "#ff5347";
    ctx.fillRect(mx - 1, my - 2, 3, 5);
    ctx.fillRect(mx - 2, my - 1, 5, 3);
  }
  // A small white pixel dot, without an outline or background.
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(cx - 1, cy - 2, 3, 5);
  ctx.fillRect(cx - 2, cy - 1, 5, 3);
  if (night) {
    ctx.fillStyle = "#000c18a0";
    ctx.fillRect(0, 0, GPS.width, GPS.height);
  }
  const sx = SKY_BUTTON.x, sy = SKY_BUTTON.y;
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
  return marker;
}
