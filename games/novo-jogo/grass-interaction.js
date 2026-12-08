import * as THREE from "./vendor/three.module.js";

export function createGrassInteraction() {
  // Keep the recent route in world space, including enough room to look back
  // after running. RGB parts the leaves; alpha remembers the opened passage.
  const resolution = 256;
  const size = 96;
  const cell = size / resolution;
  let data = new Float32Array(resolution * resolution * 4);
  let buffer = new Float32Array(data.length);
  let hold = new Float32Array(resolution * resolution);
  let holdBuffer = new Float32Array(hold.length);
  const holdSeconds = 0.06;
  const recoverySeconds = 0.3;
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
    holdBuffer.fill(0);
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
        buffer[to + 3] = data[from + 3];
        holdBuffer[row * resolution + col] = hold[oldZ * resolution + oldX];
      }
    }
    [data, buffer] = [buffer, data];
    [hold, holdBuffer] = [holdBuffer, hold];
    texture.image.data = data;
    origin.set(nextX, nextZ);
  }

  function stamp(x,z,previousX,previousZ,seconds,grounded,radius=1.9,strength=1) {
      const dx = x - previousX;
      const dz = z - previousZ;
      const segmentLength = dx * dx + dz * dz;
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
          const core = 1 - THREE.MathUtils.smoothstep(distance, 0.15, 1.05);
          const shoulder = 1 - THREE.MathUtils.smoothstep(distance, 0.5, radius);
          const falloff = Math.max(core, shoulder * 0.18) * strength;
          const index = (row * resolution + col) * 4;
          // Remember a grounded passage, without leaving a trail in midair.
          if (grounded) {
            // A soft outer band lets more distant leaves bow slightly, while
            // the narrow center keeps the full strength of the opened path.
            const pressure = Math.max(1 - THREE.MathUtils.smoothstep(distance, 0.2, 0.72), shoulder * 0.24);
            data[index + 3] = Math.max(data[index + 3], pressure * strength);
            hold[row * resolution + col] = holdSeconds;
          }
          if (falloff <= data[index + 2]) continue;
          const length = Math.max(0.001, distance);
          let pushX = distance > 0.001 ? awayX / length : 1;
          let pushZ = awayZ / length;
          // Bend perpendicular to travel, away from the center of the path.
          // Reversing direction keeps each bank bent toward the same world side.
          if (segmentLength > 0.000001) {
            const stride = Math.sqrt(segmentLength);
            const side = awayX * -dz + awayZ * dx < 0 ? -1 : 1;
            pushX = -dz / stride * side;
            pushZ = dx / stride * side;
          } else if (data[index + 3] > 0) {
            const stored = Math.hypot(data[index], data[index + 1]);
            if (stored > 0.001) {
              pushX = data[index] / stored;
              pushZ = data[index + 1] / stored;
            }
          }
          data[index] += (pushX * falloff - data[index]) * response;
          data[index + 1] += (pushZ * falloff - data[index + 1]) * response;
          data[index + 2] += (falloff - data[index + 2]) * response;
        }
      }
  }

  return {
    texture,
    origin,
    size,
    update(x, z, seconds, grounded = true, movers = []) {
      recenter(x, z);
      const decay = Math.exp(-seconds * 5.5);
      for (let index = 0; index < data.length; index += 4) {
        data[index + 2] *= decay;
        const cellIndex = index / 4;
        const recovering = Math.max(0, seconds - hold[cellIndex]);
        hold[cellIndex] = Math.max(0, hold[cellIndex] - seconds);
        data[index + 3] *= Math.exp(-recovering / recoverySeconds);
        if (data[index + 3] < 0.001) data[index + 3] = 0;
        if (data[index + 3] === 0 && data[index + 2] < 0.001) {
          data[index] = data[index + 1] = 0;
        }
      }

      if (Math.hypot(x - previousX, z - previousZ) > size / 2) {
        previousX = x;
        previousZ = z;
      }
      stamp(x,z,previousX,previousZ,seconds,grounded);
      for(const mover of movers)stamp(mover.x,mover.z,mover.previousX,mover.previousZ,seconds,true,mover.radius??1.3,mover.strength??1.3);
      previousX = x;
      previousZ = z;
      texture.needsUpdate = true;
    },
  };
}
