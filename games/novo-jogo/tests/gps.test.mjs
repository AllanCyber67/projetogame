import test from "node:test";
import assert from "node:assert/strict";
import { GPS, projectGPS } from "../gps.js";

test("heading-up map rotates the world while the player stays centered", () => {
  const player = { x: 100, z: 200 };
  const north = { x: 100, z: 164 };
  const cx = GPS.width / 2, cy = GPS.height / 2;
  for (const [heading, dx, dy] of [[0, 0, -20], [Math.PI / 2, 20, 0], [Math.PI, 0, 20], [-Math.PI / 2, -20, 0]]) {
    const point = projectGPS(north, player, heading);
    assert.ok(Math.abs(point.x - cx - dx) < 1e-8);
    assert.ok(Math.abs(point.y - cy - dy) < 1e-8);
    const self = projectGPS(player, player, heading);
    assert.equal(self.x, cx);
    assert.equal(self.y, cy);
  }
});

test("offscreen destinations stay on the correct edge without changing bearing", () => {
  for (let angle = -Math.PI; angle < Math.PI; angle += 0.07) {
    const target = { x: Math.cos(angle) * 4000, z: Math.sin(angle) * 4000 };
    const player = { x: 0, z: 0 };
    const point = projectGPS(target, player, 0.7);
    const raw = projectGPS(target, player, 0.7, false);
    assert.equal(point.offscreen, true);
    assert.ok(point.x >= GPS.padding - 1e-8 && point.x <= GPS.width - GPS.padding + 1e-8);
    assert.ok(point.y >= GPS.padding - 1e-8 && point.y <= GPS.height - GPS.padding + 1e-8);
    const edgeDistance = Math.min(point.x - GPS.padding, GPS.width - GPS.padding - point.x,
      point.y - GPS.padding, GPS.height - GPS.padding - point.y);
    assert.ok(Math.abs(edgeDistance) < 1e-8);
    const px = point.x - GPS.width / 2, py = point.y - GPS.height / 2;
    const rx = raw.x - GPS.width / 2, ry = raw.y - GPS.height / 2;
    assert.ok(Math.abs(px * ry - py * rx) < 1e-6);
  }
});

test("a fixed world target enters the map, reaches the player, then passes behind", () => {
  const target = { ...GPS.target };
  const start = projectGPS(target, { x: 490, z: 640 }, 0);
  assert.equal(start.offscreen, true);
  const near = projectGPS(target, { x: target.x, z: target.z + 50 }, 0);
  assert.equal(near.offscreen, false);
  assert.ok(near.y < GPS.height / 2);
  const arrived = projectGPS(target, target, 0);
  assert.equal(arrived.distance, 0);
  assert.equal(arrived.x, GPS.width / 2);
  assert.equal(arrived.y, GPS.height / 2);
  const past = projectGPS(target, { x: target.x, z: target.z - 10 }, 0);
  assert.ok(past.y > GPS.height / 2);
  assert.deepEqual(target, GPS.target);
});
