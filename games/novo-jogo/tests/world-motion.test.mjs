import test from "node:test";
import assert from "node:assert/strict";
import { FIELD, moveInParadox, createJump, moveWithCollisions } from "../world-motion.js";

test("outward travel stays inside the horizon indefinitely while vegetation flows", () => {
  for (const angle of [0, 0.7, 2.3, 4.9]) {
    const position = { x: Math.cos(angle) * (FIELD.softRadius - 6), z: Math.sin(angle) * (FIELD.softRadius - 6) };
    const offset = { x: 0, y: 0 };
    for (let frame = 0; frame < 60000; frame++) {
      const radius = Math.hypot(position.x, position.z);
      moveInParadox(position, position.x / radius * 0.34, position.z / radius * 0.34, offset);
      assert.ok(Math.hypot(position.x, position.z) <= FIELD.radius + 1e-8);
    }
    assert.ok(Math.hypot(offset.x, offset.y) > 19000);
    assert.ok(Math.hypot(position.x, position.z) > FIELD.radius - 0.01);
  }
});

test("inward travel is immediate and one-to-one, tangential travel cannot leak out", () => {
  const position = { x: FIELD.radius - 0.5, z: 0 };
  const offset = { x: 0, y: 0 };
  moveInParadox(position, -3.4, 0, offset);
  assert.ok(Math.abs(position.x - (FIELD.radius - 3.9)) < 1e-9);
  assert.equal(offset.x, 0);
  for (let i = 0; i < 20000; i++) {
    const r = Math.hypot(position.x, position.z);
    moveInParadox(position, -position.z / r * 0.2, position.x / r * 0.2, offset);
  }
  assert.ok(Math.abs(Math.hypot(position.x, position.z) - (FIELD.radius - 3.9)) < 1e-7);
});

test("outward slowdown is continuous at the transition and independent of timestep", () => {
  const a = { x: FIELD.softRadius - 1, z: 0 }, b = { ...a };
  const offsetA = { x: 0, y: 0 }, offsetB = { ...offsetA };
  moveInParadox(a, 30, 0, offsetA);
  for (let i = 0; i < 300; i++) moveInParadox(b, 0.1, 0, offsetB);
  assert.ok(Math.abs(a.x - b.x) < 1e-8);
  const edge = { x: FIELD.softRadius, z: 0 };
  moveInParadox(edge, 0.001, 0, { x: 0, y: 0 });
  assert.ok(Math.abs(edge.x - FIELD.softRadius - 0.001) < 1e-7);
});

test("jump has one arc, smooth landing and no held-key autojump", () => {
  for (const dt of [1 / 144, 1 / 60, 0.05]) {
    const jump = createJump();
    jump.request();
    let peak = 0, landed = false, dip = 0;
    for (let t = 0; t < 3; t += dt) {
      jump.update(dt);
      peak = Math.max(peak, jump.height);
      if (t > 0.5 && jump.grounded) landed = true;
      if (landed) dip = Math.min(dip, jump.cameraOffset);
      assert.ok(Number.isFinite(jump.cameraOffset));
      assert.ok(jump.height >= 0);
    }
    assert.ok(peak > 0.88 && peak < 1);
    assert.ok(landed);
    assert.ok(dip < -0.035 && dip > -0.12);
    assert.ok(Math.abs(jump.cameraOffset) < 0.001);
    assert.equal(jump.height, 0);
  }
});

test("swept collision stops running through walls and leaves doorway open", () => {
  const walls = [
    { minX: -8, maxX: -3, minZ: -1, maxZ: 1, bottom: 0, top: 8 },
    { minX: 3, maxX: 8, minZ: -1, maxZ: 1, bottom: 0, top: 8 },
  ];
  const doorway = { x: 0, z: 5 };
  moveWithCollisions(doorway, 0, -10, walls);
  assert.ok(doorway.z < -4);
  const wall = { x: 5, z: 5 };
  moveWithCollisions(wall, 0, -10, walls);
  assert.ok(wall.z >= 1.32 - 1e-8);
  moveWithCollisions(wall, 1, -1, walls, 0.9);
  assert.ok(wall.x > 5.9);
  assert.ok(wall.z >= 1.32 - 1e-8);
});
