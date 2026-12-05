import * as THREE from "./vendor/three.module.js";
import { GPS } from "./gps.js";

export function createAltar(scene) {
  const group = new THREE.Group();
  group.name = "Altar limpo";
  group.position.set(GPS.target.x, 0, GPS.target.z);
  const stone = new THREE.MeshStandardMaterial({ color: 0xbab9b1, roughness: 0.75 });
  const base = new THREE.MeshStandardMaterial({ color: 0x898c81, roughness: 0.95 });
  function block(x, y, z, w, h, d, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    group.add(mesh);
  }
  const earth = new THREE.Mesh(new THREE.CircleGeometry(2.8, 40),
    new THREE.MeshStandardMaterial({ color: 0x424329, roughness: 1 }));
  earth.rotation.x = -Math.PI / 2;
  earth.position.y = 0.008;
  group.add(earth);
  block(0, 0.07, 0, 3.4, 0.14, 2.2, base);
  for (const side of [-1, 1]) {
    block(side * 1.02, 0.23, 0, 0.75, 0.18, 1.35, base);
    block(side * 1.02, 0.635, 0, 0.48, 0.63, 1.05, stone);
    block(side * 1.02, 0.97, 0, 0.72, 0.12, 1.3, base);
  }
  // A bare, clean slab reserved for future rituals.
  block(0, 1.13, 0, 3, 0.28, 1.7, stone);
  block(0, 1.285, 0, 2.9, 0.03, 1.6, stone);
  scene.add(group);
  return { group, colliders: [{ minX: GPS.target.x - 1.7, maxX: GPS.target.x + 1.7,
    minZ: GPS.target.z - 1.1, maxZ: GPS.target.z + 1.1, bottom: 0, top: 1.3 }] };
}
