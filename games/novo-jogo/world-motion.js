export const FIELD = Object.freeze({ softRadius: 4000, radius: 5000, spawnX: 490, spawnZ: 640 });

// Keep inward and tangential movement intact. Outward distance approaches a finite
// horizon continuously, while the refused displacement scrolls the vegetation.
export function moveInParadox(position, dx, dz, vegetationOffset) {
  if (dx === 0 && dz === 0) return;
  const radius = Math.hypot(position.x, position.z);
  if (radius < 0.001 || (radius <= FIELD.softRadius &&
      Math.hypot(position.x + dx, position.z + dz) <= FIELD.softRadius)) {
    position.x += dx;
    position.z += dz;
    return;
  }
  const nx = position.x / radius;
  const nz = position.z / radius;
  const radial = dx * nx + dz * nz;
  const tangent = -dx * nz + dz * nx;
  let nextRadius = radius + radial;
  if (radial > 0 && nextRadius > FIELD.softRadius) {
    const start = Math.max(radius, FIELD.softRadius);
    const distance = nextRadius - start;
    const span = FIELD.radius - FIELD.softRadius;
    nextRadius = FIELD.radius - (FIELD.radius - start) * Math.exp(-distance / span);
  }
  nextRadius = Math.max(0, nextRadius);
  const angle = Math.atan2(position.z, position.x) + tangent / Math.max(radius, 0.001);
  const nextX = Math.cos(angle) * nextRadius;
  const nextZ = Math.sin(angle) * nextRadius;
  // Only rejected radial travel moves the field; no sideways slipping on a circle.
  const refused = Math.max(0, radius + radial - nextRadius);
  vegetationOffset.x += nx * refused;
  vegetationOffset.y += nz * refused;
  position.x = nextX;
  position.z = nextZ;
}

export function createJump() {
  let height = 0;
  let velocity = 0;
  let cameraOffset = 0;
  let cameraVelocity = 0;
  let grounded = true;
  let queued = false;
  return {
    request() { if (grounded) queued = true; },
    cancel() { queued = false; },
    get height() { return height; },
    get grounded() { return grounded; },
    get cameraOffset() { return cameraOffset; },
    update(seconds, floorHeight = 0) {
      if (grounded) {
        if (height > floorHeight + 0.201) { grounded = false; velocity = 0; }
        else height = floorHeight;
      }
      // Substeps keep the landing spring and jump arc stable at low frame rates.
      const steps = Math.max(1, Math.ceil(seconds / (1 / 120)));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        if (queued && grounded) {
          queued = false;
          grounded = false;
          velocity = 5.5;
          cameraVelocity -= 0.65;
        }
        if (!grounded) {
          velocity -= 15.5 * dt;
          height += velocity * dt;
          if (height <= floorHeight && velocity <= 0) {
            height = floorHeight;
            grounded = true;
            cameraVelocity -= Math.min(1.8, Math.abs(velocity) * 0.25);
            velocity = 0;
          }
        }
        cameraVelocity += (-95 * cameraOffset - 17 * cameraVelocity) * dt;
        cameraOffset += cameraVelocity * dt;
      }
    },
  };
}

export function containsFootprint(surface, x, z) {
  if (surface.radius !== undefined) return Math.hypot(x-surface.x,z-surface.z) <= surface.radius;
  return x >= surface.minX && x <= surface.maxX && z >= surface.minZ && z <= surface.maxZ;
}

export function moveWithCollisions(position, dx, dz, colliders, feet = 0, stepHeight = 0) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.15));
  const radius = 0.32;
  for (let step = 0; step < steps; step++) {
    position.x += dx / steps;
    position.z += dz / steps;
    // Repeat to resolve corners shared by more than one piece of masonry.
    for (let pass = 0; pass < 3; pass++) {
      for (const wall of colliders) {
        if (wall.walkable && wall.top <= feet + stepHeight + 1e-6) {
          if (containsFootprint(wall, position.x, position.z)) feet = Math.max(feet, wall.top);
          continue;
        }
        if (feet >= wall.top - 1e-6 || feet + 1.65 <= wall.bottom) continue;
        if (wall.radius !== undefined) {
          const dx = position.x-wall.x, dz = position.z-wall.z;
          const distance = Math.hypot(dx,dz), boundary = wall.radius+radius;
          if (distance < boundary) {
            const nx = distance > 1e-8 ? dx/distance : 1;
            const nz = distance > 1e-8 ? dz/distance : 0;
            position.x = wall.x+nx*boundary;
            position.z = wall.z+nz*boundary;
          }
          continue;
        }
        const minX = wall.minX - radius;
        const maxX = wall.maxX + radius;
        const minZ = wall.minZ - radius;
        const maxZ = wall.maxZ + radius;
        if (position.x <= minX || position.x >= maxX || position.z <= minZ || position.z >= maxZ) continue;
        const distances = [position.x - minX, maxX - position.x, position.z - minZ, maxZ - position.z];
        const side = distances.indexOf(Math.min(...distances));
        if (side === 0) position.x = minX;
        if (side === 1) position.x = maxX;
        if (side === 2) position.z = minZ;
        if (side === 3) position.z = maxZ;
      }
    }
  }
  return feet;
}
