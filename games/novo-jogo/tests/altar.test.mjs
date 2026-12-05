import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../vendor/three.module.js";
import { createAltar } from "../altar.js";
import { GPS } from "../gps.js";
import { FIELD, moveWithCollisions } from "../world-motion.js";

test("physical altar and GPS marker share exactly the same destination", () => {
  const scene = new THREE.Scene();
  const altar = createAltar(scene);
  assert.equal(altar.group.position.x, GPS.target.x);
  assert.equal(altar.group.position.z, GPS.target.z);
  assert.equal(scene.children[0], altar.group);
  altar.group.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(altar.group);
  assert.ok(bounds.max.y > 1.2 && bounds.max.y < 1.4 && bounds.min.y >= -0.001);
});

test("walking from spawn reaches the plinth and collision prevents passing through", () => {
  const { colliders } = createAltar(new THREE.Scene());
  const player = { x: FIELD.spawnX, z: FIELD.spawnZ };
  for (let i = 0; i < 100 * 60; i++) {
    const x = GPS.target.x - player.x, z = GPS.target.z - player.z;
    const length = Math.hypot(x, z);
    moveWithCollisions(player, x / length * 3.4 / 60, z / length * 3.4 / 60, colliders);
  }
  const remaining = Math.hypot(GPS.target.x - player.x, GPS.target.z - player.z);
  assert.ok(remaining >= 1.42 - 1e-6 && remaining < 3, String(remaining));
  for (let i = 0; i < 60 * 60; i++) {
    const x = GPS.target.x - player.x, z = GPS.target.z - player.z;
    const length = Math.hypot(x, z);
    moveWithCollisions(player, x / length * 6.8 / 60, z / length * 6.8 / 60, colliders);
  }
  assert.ok(Math.hypot(GPS.target.x - player.x, GPS.target.z - player.z) >= 1.42 - 1e-6);
});
