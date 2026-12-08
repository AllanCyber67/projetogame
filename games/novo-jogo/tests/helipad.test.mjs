import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../vendor/three.module.js";
import {createHelipad,HELIPAD} from "../helipad.js";
import {GAZEBO} from "../landmarks.js";
import {moveWithCollisions} from "../world-motion.js";

test("large yellow helipad is separate from the gazebo, flush with the ground and unobstructed",()=>{
  const scene=new THREE.Scene(),pad=createHelipad(scene);pad.group.updateMatrixWorld(true);
  assert.equal(pad.group.position.x,HELIPAD.x);assert.equal(pad.group.position.z,HELIPAD.z);
  assert.ok(HELIPAD.radius*2>=20);assert.ok(Math.hypot(HELIPAD.x-GAZEBO.x,HELIPAD.z-GAZEBO.z)>GAZEBO.radius+HELIPAD.clearingRadius+8);
  const ring=pad.group.children.find(child=>child.name==="Círculo amarelo");assert.equal(ring.geometry.parameters.outerRadius,HELIPAD.radius);
  assert.equal(pad.group.children.filter(child=>child.name==="H amarelo").length,3);
  assert.ok(new THREE.Box3().setFromObject(pad.group).max.y<.03);
  const player={x:HELIPAD.x-15,z:HELIPAD.z};moveWithCollisions(player,30,0,pad.colliders,0);
  assert.ok(Math.abs(player.x-(HELIPAD.x+15))<1e-6);
});
