import * as THREE from "./vendor/three.module.js";

export function createCastle(scene) {
  const castle = new THREE.Group();
  castle.name = "Castelo vazio";
  scene.add(castle);
  const colliders = [];
  const stone = new THREE.MeshStandardMaterial({ color: 0xaaa69a, map: stoneTexture(), roughness: 0.96 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x8e918b, map: stone.map, roughness: 0.93 });
  const roof = new THREE.MeshStandardMaterial({ color: 0x343f49, roughness: 0.88, side: THREE.DoubleSide });
  const paving = new THREE.MeshStandardMaterial({ color: 0x777b71, map: stone.map, roughness: 1 });

  function box(x, y, z, width, height, depth, material = stone, solid = true) {
    const geometry = new THREE.BoxGeometry(width, height, depth);
    const uv = geometry.attributes.uv;
    const pos = geometry.attributes.position;
    const normals = geometry.attributes.normal;
    for (let i = 0; i < uv.count; i++) {
      const nx = Math.abs(normals.getX(i));
      const ny = Math.abs(normals.getY(i));
      uv.setXY(i, (nx > 0.5 ? pos.getZ(i) + z : pos.getX(i) + x) / 3,
        (ny > 0.5 ? pos.getZ(i) + z : pos.getY(i) + y) / 3);
    }
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    castle.add(mesh);
    if (solid) colliders.push({ minX: x - width / 2, maxX: x + width / 2,
      minZ: z - depth / 2, maxZ: z + depth / 2, bottom: y - height / 2, top: y + height / 2 });
    return mesh;
  }

  function arch(x, z, opening, spring, thickness, depth, material = trim, filled = false) {
    const radius = opening / 2;
    const shape = new THREE.Shape();
    shape.absarc(0, spring, radius + thickness, 0, Math.PI, false);
    shape.lineTo(-radius, spring);
    shape.absarc(0, spring, radius, Math.PI, 0, true);
    shape.closePath();
    const shapes = [shape];
    if (filled) {
      const outer = radius + thickness;
      const surround = new THREE.Shape();
      surround.moveTo(-outer, spring);
      surround.lineTo(-outer, spring + outer + 0.1);
      surround.lineTo(outer, spring + outer + 0.1);
      surround.lineTo(outer, spring);
      surround.absarc(0, spring, outer, 0, Math.PI, false);
      surround.closePath();
      shapes.push(surround);
    }
    const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shapes, {
      depth, bevelEnabled: false, curveSegments: 18,
    }), material);
    mesh.position.set(x, 0, z - depth / 2);
    castle.add(mesh);
    box(x - radius - thickness / 2, spring / 2, z, thickness, spring, depth, material);
    box(x + radius + thickness / 2, spring / 2, z, thickness, spring, depth, material);
    // The lintel sits safely above a jumping player's head.
  }

  function crenels(x, z, length, alongX, y) {
    const count = Math.round(length / 1.8);
    for (let i = 0; i < count; i++) {
      const offset = (i + 0.5) * length / count - length / 2;
      box(x + (alongX ? offset : 0), y, z + (alongX ? 0 : offset),
        alongX ? 1 : 1.15, 1.35, alongX ? 1.15 : 1, trim, false);
    }
  }

  // A level threshold lets the player enter without catching on a hidden step.
  box(0, -0.08, 0, 36, 0.2, 31, paving, false);
  box(0, -0.04, 18, 6, 0.12, 7, paving, false);
  // Low enclosing walls, four towers, and a fully open central gate.
  box(-16, 3.65, 0, 1.4, 7.3, 28);
  box(16, 3.65, 0, 1.4, 7.3, 28);
  box(0, 3.65, -14, 32, 7.3, 1.4);
  for (const side of [-1, 1]) box(side * 9.65, 3.65, 14, 12.7, 7.3, 1.6);
  arch(0, 14, 6.6, 3.4, 0.8, 2.0, trim, true);
  box(0, 7.65, 14, 9, 1.8, 2.0);
  box(0, 8.5, 14, 9.5, 0.35, 2.4, trim, false);
  crenels(0, 14, 9, true, 9.25);
  crenels(-16, 0, 26, false, 7.8);
  crenels(16, 0, 26, false, 7.8);
  crenels(0, -14, 29, true, 7.8);
  crenels(-10, 14, 11, true, 7.8);
  crenels(10, 14, 11, true, 7.8);

  function tower(x, z, height, pointed) {
    const radius = 3.25;
    const sides = 20;
    // Individual sides keep the towers hollow rather than using a filled cylinder.
    for (let i = 0; i < sides; i++) {
      const angle = (i + 0.5) / sides * Math.PI * 2;
      const tx = x + Math.sin(angle) * radius;
      const tz = z + Math.cos(angle) * radius;
      const piece = box(tx, height / 2, tz, 1.08, height, 0.7, stone, false);
      piece.rotation.y = angle;
      // Conservative small boxes form a solid ring at ground level.
      colliders.push({ minX: tx - 0.57, maxX: tx + 0.57, minZ: tz - 0.57, maxZ: tz + 0.57, bottom: 0, top: height });
    }
    for (const y of [0.3, 6.1, height - 0.25]) {
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(radius + 0.5, radius + 0.5, 0.4, sides, 1, true), trim);
      belt.position.set(x, y, z);
      castle.add(belt);
    }
    if (pointed) {
      const cap = new THREE.Mesh(new THREE.ConeGeometry(radius + 0.8, 6.5, sides), roof);
      cap.position.set(x, height + 3.2, z);
      castle.add(cap);
    } else {
      const top = new THREE.Mesh(new THREE.CylinderGeometry(radius + 0.25, radius + 0.25, 0.25, sides), trim);
      top.position.set(x, height, z);
      castle.add(top);
      for (let i = 0; i < 12; i++) {
        const angle = i / 12 * Math.PI * 2;
        const merlon = box(x + Math.sin(angle) * radius, height + 0.7,
          z + Math.cos(angle) * radius, 1.05, 1.4, 0.85, trim, false);
        merlon.rotation.y = angle;
      }
    }
    // Dark recessed arrow slits and projecting stone surrounds, above ground level.
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      const slit = box(x + Math.sin(a) * (radius + 0.37), height - 3.4,
        z + Math.cos(a) * (radius + 0.37), 0.24, 1.7, 0.035, roof, false);
      slit.rotation.y = a;
    }
  }
  tower(-16, 14, 12.8, false);
  tower(16, 14, 12.8, false);
  tower(-16, -14, 17, true);
  tower(16, -14, 17, true);

  // Empty great hall. All enclosing walls have thickness and real door openings.
  box(-8, 6.9, -6.5, 1.2, 13.8, 15);
  box(8, 6.9, -6.5, 1.2, 13.8, 15);
  box(0, 6.9, -13.4, 16, 13.8, 1.2);
  for (const side of [-1, 1]) {
    box(side * 5.35, 3.25, 1, 5.3, 6.5, 1.3);
    box(side * 7.35, 8.5, 1, 1.3, 4, 1.3);
    box(side * 3.4, 8.5, 1, 1.4, 4, 1.3);
    box(side * 5.35, 11.9, 1, 5.3, 2.8, 1.3);
    arch(side * 5.35, 1, 2.6, 8.7, 0.25, 1.35, trim, true);
  }
  arch(0, 1, 5.4, 3.6, 0.65, 1.6, trim, true);
  box(0, 10.35, 1, 5.4, 6.9, 1.3);
  box(0, 13.8, -6.5, 17.4, 0.4, 16.4, trim, false);
  // Steep slate roof and the stone gables close the hall without filling its volume.
  const roofGeometry = new THREE.BufferGeometry();
  roofGeometry.setAttribute("position", new THREE.Float32BufferAttribute([
    -9, 14, 2, 9, 14, 2, 0, 20, 2,
    -9, 14, -15, 0, 20, -15, 9, 14, -15,
    -9, 14, 2, 0, 20, 2, -9, 14, -15,
    0, 20, 2, 0, 20, -15, -9, 14, -15,
    0, 20, 2, 9, 14, 2, 9, 14, -15,
    0, 20, 2, 9, 14, -15, 0, 20, -15,
  ], 3));
  roofGeometry.computeVertexNormals();
  castle.add(new THREE.Mesh(roofGeometry, roof));
  // Buttresses, internal columns and transverse stone ribs give the empty space depth.
  for (const z of [-10.5, -5.5, -0.5]) {
    for (const side of [-1, 1]) {
      box(side * 8.8, 4.5, z, 0.8, 9, 1.1, trim);
      box(side * 6.8, 4.6, z, 0.65, 9.2, 0.8, trim);
      box(side * 6.8, 0.25, z, 1, 0.5, 1.1, trim);
      box(side * 6.8, 9.15, z, 1, 0.35, 1.15, trim, false);
    }
    arch(0, z, 13, 7, 0.32, 0.4);
  }
  batchMasonry(castle);
  return { group: castle, colliders };
}

// Static masonry shares four materials. Merge it to avoid hundreds of draw calls.
function batchMasonry(group) {
  group.updateMatrixWorld(true);
  const batches = new Map();
  for (const mesh of [...group.children]) {
    const geometry = mesh.geometry.clone().applyMatrix4(mesh.matrix);
    if (!geometry.attributes.uv) {
      geometry.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(geometry.attributes.position.count * 2), 2));
    }
    const uv = geometry.attributes.uv;
    const position = geometry.attributes.position;
    const normal = geometry.attributes.normal;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (Math.abs(normal.getX(i)) > 0.5 ? position.getZ(i) : position.getX(i)) / 3,
        (Math.abs(normal.getY(i)) > 0.5 ? position.getZ(i) : position.getY(i)) / 3);
    }
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    let batch = batches.get(mesh.material);
    if (!batch) {
      batch = { position: [], normal: [], uv: [] };
      batches.set(mesh.material, batch);
    }
    for (const attribute of ["position", "normal", "uv"]) {
      const values = flat.attributes[attribute].array;
      for (let i = 0; i < values.length; i++) batch[attribute].push(values[i]);
    }
    flat.dispose();
    geometry.dispose();
    mesh.geometry.dispose();
    group.remove(mesh);
  }
  for (const [material, batch] of batches) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(batch.position, 3));
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(batch.normal, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(batch.uv, 2));
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, material);
    group.add(mesh);
  }
}

function stoneTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  let seed = 4218;
  const random = () => { seed = Math.imul(seed, 1664525) + 1013904223 | 0; return (seed >>> 0) / 4294967296; };
  ctx.fillStyle = "#53554f";
  ctx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    for (let col = -1; col < 5; col++) {
      const x = col * 64 + (row % 2) * 32;
      const shade = Math.floor(146 + random() * 36);
      ctx.fillStyle = `rgb(${shade},${shade - 2},${shade - 10})`;
      ctx.fillRect(x + 1, row * 32 + 1, 62, 30);
      ctx.fillStyle = "#ffffff15";
      ctx.fillRect(x + 2, row * 32 + 2, 60, 1);
    }
  }
  const pixels = ctx.getImageData(0, 0, 256, 256);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const noise = (random() - 0.5) * 22;
    pixels.data[i] += noise;
    pixels.data[i + 1] += noise;
    pixels.data[i + 2] += noise;
  }
  ctx.putImageData(pixels, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
