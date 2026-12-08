import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../vendor/three.module.js";
import { GAZEBO, createGazebo, getSupportHeight } from "../gazebo.js";
import { createJump, moveWithCollisions } from "../world-motion.js";

function build() {
  const ctx = new Proxy({}, { get: (target,key) => target[key] ?? (()=>{}) });
  return createGazebo(new THREE.Scene(), { getContext: ()=>ctx });
}

for (const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
  test(`stairs ${dx},${dz} can be climbed, descended and traversed at running speed`, () => {
    const {colliders}=build();
    const player={x:GAZEBO.x+dx*7,z:GAZEBO.z+dz*7};
    const jump=createJump();
    for(let i=0;i<48;i++) {
      const feet=moveWithCollisions(player,-dx*6.8/60,-dz*6.8/60,colliders,jump.height,.201);
      const floor=getSupportHeight(player.x,player.z,feet,colliders);
      jump.update(1/60,floor);
    }
    assert.ok(Math.abs(jump.height-GAZEBO.height)<1e-6);
    assert.ok(Math.hypot(player.x-GAZEBO.x,player.z-GAZEBO.z)<2);
    for(let i=0;i<60;i++) {
      const feet=moveWithCollisions(player,dx*6.8/60,dz*6.8/60,colliders,jump.height,.201);
      jump.update(1/60,getSupportHeight(player.x,player.z,feet,colliders));
    }
    assert.equal(jump.height,0);
    assert.ok(Math.hypot(player.x-GAZEBO.x,player.z-GAZEBO.z)>7);
  });
}

test("deck edges block entry outside stairs, and terminal blocks walking through its center",()=>{
  const {colliders}=build();
  const player={x:GAZEBO.x+2.2,z:GAZEBO.z+7};
  for(let i=0;i<180;i++)moveWithCollisions(player,0,-.1,colliders,0,.201);
  assert.ok(player.z>=GAZEBO.z+4.32-1e-6);
  player.x=GAZEBO.x;player.z=GAZEBO.z+2;
  for(let i=0;i<100;i++)moveWithCollisions(player,0,-.1,colliders,.9,.201);
  assert.ok(player.z>=GAZEBO.z+.77-1e-6);
});

test("jump lands on the elevated floor and walking off an edge falls instead of teleporting",()=>{
  const jump=createJump();jump.update(0,.9);jump.request();
  let airborne=false;
  for(let i=0;i<100;i++){jump.update(1/60,.9);airborne ||= !jump.grounded;}
  assert.equal(airborne,true);assert.equal(jump.height,.9);assert.equal(jump.grounded,true);
  jump.update(1/60,0);
  assert.equal(jump.grounded,false);assert.ok(jump.height>0 && jump.height<.9);
  for(let i=0;i<60;i++)jump.update(1/60,0);
  assert.equal(jump.height,0);assert.equal(jump.grounded,true);
});
