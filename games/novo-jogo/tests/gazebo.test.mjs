import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../vendor/three.module.js";
import { GAZEBO, createGazebo, getSupportHeight, createTerminalTracking } from "../gazebo.js";
import { createJump, moveWithCollisions } from "../world-motion.js";

function build() {
  const ctx = new Proxy({}, { get: (target,key) => target[key] ?? (()=>{}) });
  return createGazebo(new THREE.Scene(), { getContext: ()=>ctx });
}

for (const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
  test(`stairs ${dx},${dz} climb and descend the round platform at running speed`, () => {
    const {colliders,group}=build();
    assert.equal(group.children.filter(child=>child.name==="Escada de pedra").length,4);
    const player={x:GAZEBO.x+dx*7,z:GAZEBO.z+dz*7};
    const jump=createJump();
    for(let i=0;i<48;i++) {
      const feet=moveWithCollisions(player,-dx*6.8/60,-dz*6.8/60,colliders,jump.height,.201);
      jump.update(1/60,getSupportHeight(player.x,player.z,feet,colliders));
    }
    assert.ok(Math.hypot(player.x-GAZEBO.x,player.z-GAZEBO.z)<2);
    assert.ok(Math.abs(jump.height-GAZEBO.height)<1e-6);
    for(let i=0;i<60;i++) {
      const feet=moveWithCollisions(player,dx*6.8/60,dz*6.8/60,colliders,jump.height,.201);
      jump.update(1/60,getSupportHeight(player.x,player.z,feet,colliders));
    }
    assert.equal(jump.height,0);
    assert.ok(Math.hypot(player.x-GAZEBO.x,player.z-GAZEBO.z)>7);
  });
}

test("circular deck edge blocks entry between stairs and elevated terminal remains solid",()=>{
  const {colliders,group}=build();
  assert.ok(group.getObjectByName("Cúpula envelhecida"));
  assert.ok(group.getObjectByName("Folhas de hera").count>2000);
  const player={x:GAZEBO.x+5,z:GAZEBO.z+5};
  for(let i=0;i<180;i++)moveWithCollisions(player,-.07,-.07,colliders,0,.201);
  assert.ok(Math.abs(Math.hypot(player.x-GAZEBO.x,player.z-GAZEBO.z)-(GAZEBO.radius+.32))<1e-6);
  assert.equal(getSupportHeight(player.x,player.z,0,colliders),0);
  player.x=GAZEBO.x;player.z=GAZEBO.z+2;
  for(let i=0;i<100;i++)moveWithCollisions(player,0,-.1,colliders,GAZEBO.height,.201);
  assert.ok(player.z>=GAZEBO.z+1.02-1e-6);
  assert.equal(getSupportHeight(GAZEBO.x+2,GAZEBO.z+2,GAZEBO.height,colliders),GAZEBO.height);
  assert.equal(getSupportHeight(GAZEBO.x+3.4,GAZEBO.z+3.4,GAZEBO.height,colliders),0);
});

test("jump still lands on supported surfaces and falls when leaving their edge",()=>{
  const jump=createJump();jump.update(0,.9);jump.request();
  for(let i=0;i<100;i++)jump.update(1/60,.9);
  assert.equal(jump.height,.9);assert.equal(jump.grounded,true);
  jump.update(1/60,0);assert.equal(jump.grounded,false);
  for(let i=0;i<60;i++)jump.update(1/60,0);
  assert.equal(jump.height,0);assert.equal(jump.grounded,true);
});

test("computer turns slowly only nearby, eases into alignment and uses the shortest arc",()=>{
  const tracking=createTerminalTracking();
  const far={x:GAZEBO.x+30,z:GAZEBO.z};
  assert.equal(tracking.update(1,far),0);
  const near={x:GAZEBO.x+5,z:GAZEBO.z};
  let angle=tracking.update(1/60,near);
  assert.ok(angle>0 && angle<=.42/60+1e-10);
  let previous=angle;
  for(let i=0;i<1200;i++) {
    angle=tracking.update(1/60,near);
    assert.ok(angle>=previous && angle-previous<=.42/60+1e-10);
    previous=angle;
  }
  assert.ok(Math.abs(angle-Math.PI/2)<1e-6);
  assert.equal(tracking.update(1,far),angle);
  assert.equal(tracking.update(1,{x:GAZEBO.x,z:GAZEBO.z}),angle);
  const wrapped=createTerminalTracking(Math.PI-.01);
  const next=wrapped.update(.1,{x:GAZEBO.x-.05,z:GAZEBO.z-5});
  assert.ok(next>Math.PI-.01 && next<Math.PI+.02);
});
