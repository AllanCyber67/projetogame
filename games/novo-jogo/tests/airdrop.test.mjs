import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../vendor/three.module.js";
import {GAME_START} from "../game-clock.js";
import {DELIVERY_CODE,HELIPAD} from "../landmarks.js";
import {createCentralSession} from "../central-session.js";
import {createAirdrop} from "../airdrop.js";
import {moveWithCollisions} from "../world-motion.js";
function ready(){let now=GAME_START;const session=createCentralSession({now:()=>now});session.markRead();now+=15*60000;session.update(.01);session.downloadClimar();session.markRead();return {session,setTime(value){now=value;session.update(.01);},get now(){return now;}};}

test("code represents helipad coordinates and is issued only once after download",()=>{
  const f=ready();assert.match(DELIVERY_CODE,/^\d{8}$/);assert.equal(Number(DELIVERY_CODE.slice(0,4)),HELIPAD.x);assert.equal(Number(DELIVERY_CODE.slice(4)),HELIPAD.z);
  assert.equal(f.session.snapshot.messages.filter(m=>m.id==="central:location-code").length,1);assert.equal(f.session.downloadClimar(),false);
  assert.equal(f.session.snapshot.messages.filter(m=>m.id==="central:location-code").length,1);
});

test("correct code schedules an eight-second descent ending thirty real seconds after confirmation",()=>{
  const f=ready();assert.equal(f.session.submitLocation("00000000"),false);assert.equal(f.session.snapshot.delivery,null);
  assert.equal(f.session.submitLocation(DELIVERY_CODE),true);const d=f.session.snapshot.delivery;
  assert.equal(d.dueAt-f.now,30*60000);assert.equal(d.dueAt-d.descentAt,8*60000);
  f.setTime(d.descentAt-1);assert.equal(f.session.snapshot.delivery.phase,"scheduled");
  f.setTime(d.descentAt);assert.equal(f.session.snapshot.delivery.phase,"descending");
  f.setTime(d.dueAt);assert.equal(f.session.snapshot.delivery.phase,"delivered");assert.equal(f.session.snapshot.job,"completed");
  f.setTime(d.dueAt+3600000);assert.equal(f.session.snapshot.messages.filter(m=>m.id.startsWith("delivery:")).length,2);
});

test("3D crate descends with suspension ropes, lands inside circle, collapses parachute and blocks movement",()=>{
  const f=ready();f.session.submitLocation(DELIVERY_CODE);const d=f.session.snapshot.delivery;
  const colliders=[],drop=createAirdrop(new THREE.Scene(),colliders);drop.update(d.descentAt-1,d);assert.equal(drop.root.visible,false);assert.equal(colliders.length,0);
  let previous=Infinity;
  for(let i=0;i<=100;i++){
    drop.update(d.descentAt+(d.dueAt-d.descentAt)*i/100,d);assert.ok(drop.root.position.y<=previous);previous=drop.root.position.y;
    assert.ok(Math.hypot(drop.root.position.x-HELIPAD.x,drop.root.position.z-HELIPAD.z)<HELIPAD.radius-3);
  }
  assert.equal(drop.root.position.y,0);assert.equal(drop.landed,true);assert.equal(colliders.length,1);
  assert.ok(Math.abs(drop.root.position.x-HELIPAD.x)<1e-8);assert.ok(Math.abs(drop.root.position.z-HELIPAD.z)<1e-8);
  const player={x:HELIPAD.x-3,z:HELIPAD.z};moveWithCollisions(player,6,0,colliders,0);assert.ok(player.x<HELIPAD.x-1);
  drop.update(d.dueAt+300000,d);assert.equal(drop.chute.visible,false);assert.equal(drop.root.visible,true);assert.equal(colliders.length,1);
});
