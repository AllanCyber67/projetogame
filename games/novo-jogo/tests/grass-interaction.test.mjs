import test from "node:test";
import assert from "node:assert/strict";
import { createGrassInteraction } from "../grass-interaction.js";

function sample(field, x, z) {
  const { width, data } = field.texture.image;
  const col = Math.floor((x - field.origin.x) / field.size * width);
  const row = Math.floor((z - field.origin.y) / field.size * width);
  const offset = (row * width + col) * 4;
  return Array.from(data.slice(offset, offset + 4));
}

test("footprints hold down, then recover progressively after the player leaves", () => {
  const field = createGrassInteraction();
  field.update(0, 0, 0.1);
  field.update(3, 0, 0.05);
  const initial = sample(field, 0.1875, 0.1875)[3];
  assert.ok(initial > 0.9);
  field.update(3, 0, 2);
  assert.equal(sample(field, 0.1875, 0.1875)[3], initial);
  field.update(3, 0, 2);
  const rising = sample(field, 0.1875, 0.1875)[3];
  assert.ok(rising > 0.6 && rising < initial);
  field.update(3, 0, 3);
  assert.ok(sample(field, 0.1875, 0.1875)[3] < rising);
  field.update(3, 0, 5);
  assert.equal(sample(field, 0.1875, 0.1875)[3], 0);
});

test("running stamps the whole step and moving the cache preserves the old trail", () => {
  const field = createGrassInteraction();
  field.update(0, 0, 0.05);
  field.update(3.4, 0, 0.05);
  assert.ok(sample(field, 1.875, 0.1875)[3] > 0.9);
  const before = sample(field, 0.1875, 0.1875);
  field.update(32, 0, 0, false);
  assert.deepEqual(sample(field, 0.1875, 0.1875), before);
  field.update(32, 0, 3, false);
  assert.ok(sample(field, 0.1875, 0.1875)[3] < before[3]);
});

test("airborne movement parts leaves but only grounded feet make a flattened trail", () => {
  const field = createGrassInteraction();
  field.update(0, 0, 0.1, false);
  field.update(4, 0, 0.1, false);
  assert.equal(sample(field, 1.875, 0.1875)[3], 0);
  field.update(4, 0, 0.1, true);
  assert.ok(sample(field, 4, 0)[3] > 0.9);
  assert.equal(sample(field, 1.875, 0.1875)[3], 0);
});

test("recovery timing is stable across frame rates and retracing renews the trail", () => {
  const fields = [createGrassInteraction(), createGrassInteraction()];
  for (const field of fields) {
    field.update(0, 0, 0.1);
    field.update(3, 0, 0.05);
  }
  fields[0].update(3, 0, 5);
  for (let i = 0; i < 300; i++) fields[1].update(3, 0, 1 / 60);
  const a = sample(fields[0], 0.1875, 0.1875)[3];
  const b = sample(fields[1], 0.1875, 0.1875)[3];
  assert.ok(Math.abs(a - b) < 0.0001);
  fields[0].update(0, 0, 0.05);
  assert.ok(sample(fields[0], 0.1875, 0.1875)[3] > a);
});
