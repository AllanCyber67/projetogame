import test from "node:test";
import assert from "node:assert/strict";
import { createNightfall } from "../nightfall.js";
test("nightfall starts once, progresses smoothly and settles into darkness", () => {
  const night = createNightfall();
  night.update(20);
  assert.equal(night.progress, 0);
  assert.equal(night.shake, 0);
  assert.equal(night.start(), true);
  let previous = 0;
  for (let i = 0; i < 120; i++) {
    night.update(0.1);
    assert.ok(night.progress >= previous && night.progress <= 1);
    previous = night.progress;
    if (i === 59) {
      assert.ok(Math.abs(night.progress - 0.5) < 1e-8);
      assert.ok(night.shake > 0.039);
      assert.equal(night.start(), false);
    }
  }
  night.update(1);
  assert.equal(night.progress, 1);
  assert.equal(night.shake, 0);
  assert.equal(night.start(), false);
});
