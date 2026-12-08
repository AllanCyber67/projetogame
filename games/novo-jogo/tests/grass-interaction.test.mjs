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

test("grass bends toward opposite banks and keeps its side when walking back", () => {
  const field = createGrassInteraction();
  field.update(0, 0, 0.1);
  field.update(0, -4, 0.1);
  const left = sample(field, -0.1875, -2);
  const right = sample(field, 0.1875, -2);
  assert.ok(left[0] < 0 && right[0] > 0);
  assert.ok(Math.abs(left[1]) < 0.00001 && Math.abs(right[1]) < 0.00001);
  assert.ok(left[3] > 0.9 && right[3] > 0.9);
  field.update(0, 0, 0.1);
  assert.ok(sample(field, -0.1875, -2)[0] < 0);
  assert.ok(sample(field, 0.1875, -2)[0] > 0);

  const diagonal = createGrassInteraction();
  diagonal.update(0, 0, 0.1);
  diagonal.update(4, 4, 0.1);
  const bent = sample(diagonal, 1.5, 2);
  assert.ok(bent[0] < 0 && bent[1] > 0);
  assert.ok(Math.abs(bent[0] + bent[1]) < 0.00001);
});

test("more distant grass bends gently and influence fades across the path edges", () => {
  const field = createGrassInteraction();
  field.update(0, 0, 0.1);
  field.update(0, -4, 0.1);
  const center = sample(field, 0.1875, -2);
  const shoulder = sample(field, 0.9375, -2);
  const outer = sample(field, 1.6875, -2);
  assert.ok(center[3] > shoulder[3] && shoulder[3] > outer[3]);
  assert.ok(shoulder[3] > 0.1 && outer[3] > 0);
  assert.ok(shoulder[0] > 0 && outer[0] > 0);
  assert.equal(sample(field, 2.4375, -2)[3], 0);
});

test("grass yields briefly and springs back rapidly after the player leaves", () => {
  const field = createGrassInteraction();
  field.update(0, 0, 0.1);
  field.update(3, 0, 0.05);
  const initial = sample(field, 0.1875, 0.1875)[3];
  assert.ok(initial > 0.9);
  field.update(3, 0, 0.03);
  assert.equal(sample(field, 0.1875, 0.1875)[3], initial);
  field.update(3, 0, 0.25);
  const rising = sample(field, 0.1875, 0.1875)[3];
  assert.ok(rising > 0.25 && rising < initial);
  field.update(3, 0, 0.8);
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
  field.update(32, 0, 0.3, false);
  assert.ok(sample(field, 0.1875, 0.1875)[3] < before[3]);
});

test("airborne movement parts leaves but only a grounded passage leaves a lasting opening", () => {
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
  fields[0].update(3, 0, 0.6);
  for (let i = 0; i < 36; i++) fields[1].update(3, 0, 1 / 60);
  const a = sample(fields[0], 0.1875, 0.1875)[3];
  const b = sample(fields[1], 0.1875, 0.1875)[3];
  assert.ok(Math.abs(a - b) < 0.0001);
  fields[0].update(0, 0, 0.05);
  assert.ok(sample(fields[0], 0.1875, 0.1875)[3] > a);
});
