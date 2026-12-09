import test from "node:test";
import assert from "node:assert/strict";
import { createViewmodelFollow } from "../viewmodel-follow.js";

test("held equipment follows downward aim and stays at the horizon for upward aim", () => {
  const follow = createViewmodelFollow();
  follow.update(0, 0, 0);
  let pose = follow.update(1 / 60, 0, -0.5);
  assert.ok(pose.pitch < 0 && pose.pitch > -0.5);
  for (let i = 0; i < 90; i++) pose = follow.update(1 / 60, 0, -0.5);
  assert.ok(Math.abs(pose.pitch + 0.5) < 1e-6);
  for (let i = 0; i < 90; i++) pose = follow.update(1 / 60, 0, 0.8);
  assert.ok(Math.abs(pose.pitch) < 1e-6);
  assert.equal(follow.update(1 / 60, 0, 1.3).pitch <= 0, true);
});

test("lag is small on fast turns and takes the short path across a yaw wrap", () => {
  const follow = createViewmodelFollow();
  follow.update(0, Math.PI - 0.02, 0);
  const wrapped = follow.update(1 / 60, -Math.PI + 0.02, 0);
  const distance = Math.atan2(Math.sin(wrapped.yaw - (-Math.PI + 0.02)), Math.cos(wrapped.yaw - (-Math.PI + 0.02)));
  assert.ok(Math.abs(distance) < 0.04);
  const fast = follow.update(1 / 60, 0.7, -1);
  assert.ok(Math.abs(fast.yaw - 0.7) < 0.12);
  assert.ok(Math.abs(fast.pitch + 1) < 0.1);
});

test("the easing settles without oscillation and is consistent across frame rates", () => {
  const a = createViewmodelFollow(), b = createViewmodelFollow();
  a.update(0, 0, 0);b.update(0, 0, 0);
  const poseA = a.update(1 / 30, 0.08, -0.06);
  b.update(1 / 60, 0.08, -0.06);
  const poseB = b.update(1 / 60, 0.08, -0.06);
  assert.ok(Math.abs(poseA.yaw - poseB.yaw) < 1e-10);
  assert.ok(Math.abs(poseA.pitch - poseB.pitch) < 1e-10);
  let prior = poseA.yaw;
  for (let i = 0; i < 90; i++) {
    const pose = a.update(1 / 60, 0.08, -0.06);
    assert.ok(pose.yaw >= prior && pose.yaw <= 0.08);
    prior = pose.yaw;
  }
});

test("the heavy case has more damped inertia than the radar without losing its horizon clamp",()=>{
  const light=createViewmodelFollow(),heavy=createViewmodelFollow();light.update(0,0,0);heavy.update(0,0,0,true);
  const a=light.update(1/60,.1,-.08),b=heavy.update(1/60,.1,-.08,true);assert.ok(b.yaw<a.yaw);assert.ok(b.pitch>a.pitch);
  for(let i=0;i<240;i++)heavy.update(1/60,.1,.9,true);assert.ok(Math.abs(heavy.update(1/60,.1,.9,true).pitch)<1e-8);
});
