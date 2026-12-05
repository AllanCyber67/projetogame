import * as THREE from "./vendor/three.module.js";

export function createGrassInteraction() {
  const resolution = 128;
  const size = 32;
  const cell = size / resolution;
  let data = new Float32Array(resolution * resolution * 4);
  let buffer = new Float32Array(data.length);
  const origin = new THREE.Vector2(-size / 2, -size / 2);
  const texture = new THREE.DataTexture(data, resolution, resolution, THREE.RGBAFormat, THREE.FloatType);
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  let previousX = 0;
  let previousZ = 0;

  function recenter(x, z) {
    const nextX = Math.floor(x / cell) * cell - size / 2;
    const nextZ = Math.floor(z / cell) * cell - size / 2;
    const shiftX = Math.round((nextX - origin.x) / cell);
    const shiftZ = Math.round((nextZ - origin.y) / cell);
    if (shiftX === 0 && shiftZ === 0) return;
    buffer.fill(0);
    for (let row = 0; row < resolution; row++) {
      const oldZ = row + shiftZ;
      if (oldZ < 0 || oldZ >= resolution) continue;
      for (let col = 0; col < resolution; col++) {
        const oldX = col + shiftX;
        if (oldX < 0 || oldX >= resolution) continue;
        const from = (oldZ * resolution + oldX) * 4;
        const to = (row * resolution + col) * 4;
        buffer[to] = data[from];
        buffer[to + 1] = data[from + 1];
        buffer[to + 2] = data[from + 2];
      }
    }
    [data, buffer] = [buffer, data];
    texture.image.data = data;
    origin.set(nextX, nextZ);
  }

  return {
    texture,
    origin,
    size,
    update(x, z, seconds) {
      recenter(x, z);
      const decay = Math.exp(-seconds * 1.9);
      for (let index = 0; index < data.length; index += 4) {
        data[index] *= decay;
        data[index + 1] *= decay;
        data[index + 2] *= decay;
      }

      if (Math.hypot(x - previousX, z - previousZ) > size / 2) {
        previousX = x;
        previousZ = z;
      }
      const dx = x - previousX;
      const dz = z - previousZ;
      const segmentLength = dx * dx + dz * dz;
      const radius = 1.05;
      const startX = Math.max(0, Math.floor((Math.min(x, previousX) - radius - origin.x) / cell));
      const endX = Math.min(resolution - 1, Math.floor((Math.max(x, previousX) + radius - origin.x) / cell));
      const startZ = Math.max(0, Math.floor((Math.min(z, previousZ) - radius - origin.y) / cell));
      const endZ = Math.min(resolution - 1, Math.floor((Math.max(z, previousZ) + radius - origin.y) / cell));
      const response = 1 - Math.exp(-seconds * 30);

      // Stamp the whole movement segment so a running step cannot skip nearby plants.
      for (let row = startZ; row <= endZ; row++) {
        for (let col = startX; col <= endX; col++) {
          const plantX = origin.x + (col + 0.5) * cell;
          const plantZ = origin.y + (row + 0.5) * cell;
          const along = segmentLength > 0
            ? THREE.MathUtils.clamp(((plantX - previousX) * dx + (plantZ - previousZ) * dz) / segmentLength, 0, 1)
            : 0;
          const awayX = plantX - previousX - dx * along;
          const awayZ = plantZ - previousZ - dz * along;
          const distance = Math.hypot(awayX, awayZ);
          if (distance >= radius) continue;
          const falloff = 1 - THREE.MathUtils.smoothstep(distance, 0.15, radius);
          const index = (row * resolution + col) * 4;
          if (falloff <= data[index + 2]) continue;
          const length = Math.max(0.001, distance);
          const pushX = distance > 0.001 ? awayX / length : 1;
          const pushZ = awayZ / length;
          data[index] += (pushX * falloff - data[index]) * response;
          data[index + 1] += (pushZ * falloff - data[index + 1]) * response;
          data[index + 2] += (falloff - data[index + 2]) * response;
        }
      }
      previousX = x;
      previousZ = z;
      texture.needsUpdate = true;
    },
  };
}
