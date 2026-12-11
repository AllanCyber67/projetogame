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

// Signed contact for a round player against either a disk or an axis-aligned
// solid. Box corners are rounded by the player radius instead of square buffers.
export function footprintContact(position, wall, radius = .32) {
  if (wall.radius !== undefined) {
    const dx=position.x-wall.x,dz=position.z-wall.z,distance=Math.hypot(dx,dz);
    return {nx:distance>1e-9?dx/distance:1,nz:distance>1e-9?dz/distance:0,depth:wall.radius+radius-distance};
  }
  const x=Math.max(wall.minX,Math.min(wall.maxX,position.x));
  const z=Math.max(wall.minZ,Math.min(wall.maxZ,position.z));
  const dx=position.x-x,dz=position.z-z,distance=Math.hypot(dx,dz);
  if(distance>1e-9)return {nx:dx/distance,nz:dz/distance,depth:radius-distance};
  const distances=[position.x-wall.minX,wall.maxX-position.x,position.z-wall.minZ,wall.maxZ-position.z];
  const side=distances.indexOf(Math.min(...distances));
  return {nx:side===0?-1:side===1?1:0,nz:side===2?-1:side===3?1:0,depth:radius+distances[side]};
}

// Sloping walkable planes share the same collision footprint as flat floors.
export function surfaceHeightAt(wall,position){
 if(!wall.slope)return wall.top;const s=wall.slope,t=Math.max(0,Math.min(1,(position[s.axis]-s.start)/(s.end-s.start)));return s.from+(s.to-s.from)*t;
}

// Sloped decks are thin slabs, never solid wedges down to the ground.
export function surfaceBottomAt(wall,position){
 return wall.slope&&wall.thickness!==undefined?surfaceHeightAt(wall,position)-wall.thickness:wall.bottom;
}

export function hasHeadroom(position, feet, colliders, height=1.65) {
  return !colliders.some(wall=>surfaceHeightAt(wall,position)>feet+1e-6 && surfaceBottomAt(wall,position)>=feet-1e-6 && surfaceBottomAt(wall,position)<feet+height-1e-6 && footprintContact(position,wall).depth>1e-6);
}

export function moveWithCollisions(position, dx, dz, colliders, feet = 0, stepHeight = 0) {
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.08));
  for(let step=0;step<steps;step++) {
    const previous={x:position.x,z:position.z};
    position.x+=dx/steps;position.z+=dz/steps;
    const maxStep=feet+stepHeight;
    for(let pass=0;pass<5;pass++) {
      let resolved=false;
      for(const wall of colliders) {
        const contact=footprintContact(position,wall);
        if(contact.depth<=1e-8)continue;
        const top=surfaceHeightAt(wall,position);
        // Crossing the deck from its upper side must resolve vertically. A
        // horizontal minimum-translation would eject a jumping player sideways.
        if(wall.slope && wall.walkable && feet>=surfaceHeightAt(wall,previous)-1e-6 && hasHeadroom(position,Math.max(feet,top),colliders)){
          feet=Math.max(feet,top);continue;
        }
        if(wall.walkable && top<=maxStep+1e-6 && top>feet+1e-6 && hasHeadroom(position,top,colliders)) {
          feet=top;continue;
        }
        if(feet>=top-1e-6 || feet+1.65<=surfaceBottomAt(wall,position)+1e-6)continue;
        if(wall.slope && wall.thickness!==undefined){
          const before=surfaceBottomAt(wall,previous),after=surfaceBottomAt(wall,position),head=feet+1.65;
          if(head<=before+1e-6 && head>after+1e-6 && before>after){
            // Meeting a descending underside stops only the uphill component;
            // the nearest outer edge of the entire ramp may be metres away.
            const axis=wall.slope.axis,t=Math.max(0,Math.min(1,(before-head)/(before-after)));
            position[axis]=previous[axis]+(position[axis]-previous[axis])*t;
            resolved=true;continue;
          }
        }
        position.x+=contact.nx*contact.depth;
        position.z+=contact.nz*contact.depth;
        resolved=true;
      }
      if(!resolved)break;
    }
  }
  return feet;
}
