import * as THREE from "./vendor/three.module.js";
import { GPS } from "./gps.js";

// The GPS and the physical landmark deliberately share one world coordinate.
export function createPillar(scene) {
  const group = new THREE.Group();
  group.name = "Pilar do GPS";
  group.position.set(GPS.target.x, 0, GPS.target.z);
  const stone = new THREE.MeshStandardMaterial({ color: 0xaaa99d, roughness: 0.95 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x87897d, roughness: 1 });
  const earth = new THREE.MeshBasicMaterial({ color: 0x424329 });
  function part(geometry, material, height) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.y = height;
    group.add(mesh);
    return mesh;
  }
  const clearing = part(new THREE.CircleGeometry(2.8, 40), earth, 0.008);
  clearing.rotation.x = -Math.PI / 2;
  part(new THREE.BoxGeometry(2.6, 0.24, 2.6), trim, 0.12);
  part(new THREE.BoxGeometry(2.05, 0.25, 2.05), stone, 0.365);
  part(new THREE.CylinderGeometry(0.9, 0.96, 0.3, 20), trim, 0.64);
  const shaft = new THREE.CylinderGeometry(0.6, 0.72, 7, 20, 7);
  const colors = [];
  const position = shaft.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const grain = Math.sin(position.getY(i) * 12.1 + position.getX(i) * 38.7 + position.getZ(i) * 7.3);
    const shade = 0.88 + grain * 0.07;
    colors.push(shade, shade, shade * 0.98);
  }
  shaft.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  const shaftMaterial = stone.clone();
  shaftMaterial.vertexColors = true;
  part(shaft, shaftMaterial, 4.25);
  part(new THREE.CylinderGeometry(0.94, 0.68, 0.35, 20), trim, 7.83);
  part(new THREE.BoxGeometry(2.05, 0.35, 2.05), stone, 8.13);
  scene.add(group);
  return {
    group,
    // The broad plinth blocks the player even when running or jumping.
    colliders: [{ minX: GPS.target.x - 1.3, maxX: GPS.target.x + 1.3,
      minZ: GPS.target.z - 1.3, maxZ: GPS.target.z + 1.3, bottom: 0, top: 8.31 }],
  };
}
