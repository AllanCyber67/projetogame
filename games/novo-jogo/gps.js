export const GPS = Object.freeze({ width: 240, height: 144, metersPerPixel: 1.8,
  target: Object.freeze({ x: 670, z: 360 }), padding: 9 });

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

export function paintGPS(ctx, player, heading, elapsed) {
  ctx.fillStyle = "#4b7035";
  ctx.fillRect(0, 0, GPS.width, GPS.height);
  const span = Math.hypot(GPS.width, GPS.height) * GPS.metersPerPixel / 2 + 16;
  const step = 12;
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
      ctx.fillStyle = noise > 0.5 ? "#577f3d" : "#426430";
      ctx.fillRect(px - 2, py - 1, 4, 2);
      ctx.fillRect(px, py - 3, 1, 3);
    }
  }
  // The map scrolls and rotates, but this pixel arrow never rotates.
  const cx = GPS.width / 2, cy = GPS.height / 2;
  ctx.fillStyle = "#233a21";
  ctx.fillRect(cx - 6, cy - 6, 13, 15);
  // A square pulse remains fully visible even when the destination is outside.
  const marker = projectGPS(GPS.target, player, heading);
  if (Math.floor(elapsed * 2.5) % 2 === 0) {
    const mx = Math.round(marker.x), my = Math.round(marker.y);
    ctx.fillStyle = "#522b25";
    ctx.fillRect(mx - 4, my - 4, 9, 9);
    ctx.fillStyle = "#ff5347";
    ctx.fillRect(mx - 2, my - 3, 5, 7);
    ctx.fillRect(mx - 3, my - 2, 7, 5);
    ctx.fillStyle = "#ffc077";
    ctx.fillRect(mx - 1, my - 1, 2, 2);
  }
  // Keep the forward arrow readable even when standing directly on the beacon.
  ctx.fillStyle = "#e2efb2";
  for (let row = 0; row < 9; row++) {
    const half = Math.floor(row / 2);
    ctx.fillRect(cx - half, cy - 5 + row, half * 2 + 1, 1);
  }
  ctx.fillRect(cx - 1, cy + 3, 3, 4);
  ctx.strokeStyle = "#294624";
  ctx.strokeRect(1.5, 1.5, GPS.width - 3, GPS.height - 3);
  ctx.fillStyle = "#0000000c";
  for (let row = 0; row < GPS.height; row += 2) ctx.fillRect(0, row, GPS.width, 1);
  return marker;
}
