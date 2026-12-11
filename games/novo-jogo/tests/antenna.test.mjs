import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../vendor/three.module.js";
import {createAirdrop} from "../airdrop.js";
import {createAntennaSystem} from "../antenna-system.js";
import {createAntennaModel} from "../antenna-model.js";
import {HELIPAD} from "../landmarks.js";
function fixture(){
  const scene=new THREE.Scene(),colliders=[],airdrop=createAirdrop(scene,colliders),camera=new THREE.PerspectiveCamera(72,1.5,.05,100);camera.rotation.order="YXZ";
  let now=0;const delivery={descentAt:0,dueAt:480000};airdrop.update(delivery.dueAt,delivery);now=delivery.dueAt;
  const carried=[],antenna=createAntennaSystem({scene,camera,airdrop,colliders,onCarry:value=>carried.push(value)});
  function tick(dt=.05){now+=dt*60000;airdrop.update(now,delivery);antenna.update(dt);}
  function look(x,y,z){camera.lookAt(x,y,z);camera.updateMatrixWorld(true);}
  camera.position.set(HELIPAD.x,1.66,HELIPAD.z+1.10);tick();
  function take(){look(HELIPAD.x,1.18,HELIPAD.z);assert.equal(antenna.interact(),true);for(let i=0;i<12;i++)tick();assert.equal(airdrop.opened,true);look(HELIPAD.x,.58,HELIPAD.z);assert.equal(antenna.interact(),true);assert.equal(antenna.carrying,true);}
  return {scene,colliders,airdrop,camera,antenna,carried,tick,look,take};
}

test("crate has an animated real lid, and the case cannot be collected before it opens",()=>{
  const f=fixture();assert.equal(f.antenna.state,"packed");assert.equal(f.airdrop.opened,false);
  f.camera.position.z+=5;f.look(HELIPAD.x,1.18,HELIPAD.z);assert.equal(f.antenna.interact(),false);
  f.camera.position.z-=5;f.take();assert.deepEqual(f.carried,[true]);assert.equal(f.antenna.model.root.visible,false);
  assert.ok(f.airdrop.lid.rotation.x<-1.5);
});

test("G drops the case to the ground, and E can pick it up again",()=>{
  const f=fixture();f.take();f.camera.position.set(HELIPAD.x+6,1.66,HELIPAD.z+6);f.camera.rotation.set(0,0,0);
  assert.equal(f.antenna.drop(),true);assert.equal(f.antenna.state,"dropped");assert.deepEqual(f.carried,[true,false]);
  for(let i=0;i<20;i++)f.tick();assert.equal(f.antenna.model.root.position.y,0);
  const p=f.antenna.model.root.position;f.look(p.x,.18,p.z);assert.equal(f.antenna.interact(),true);assert.equal(f.antenna.carrying,true);
});

test("Q requires ground and clear space, places ahead and unfolds into a collidable weather antenna",()=>{
  const f=fixture();f.take();f.camera.position.set(HELIPAD.x+6,1.66,HELIPAD.z+6);f.camera.rotation.set(0,0,0);
  assert.equal(f.antenna.deploy({feet:.9,grounded:true}),false);assert.equal(f.antenna.deploy({feet:0,grounded:false}),false);
  const obstruction={minX:f.camera.position.x-.5,maxX:f.camera.position.x+.5,minZ:f.camera.position.z-3,maxZ:f.camera.position.z-1.8,bottom:0,top:2};f.colliders.push(obstruction);
  assert.equal(f.antenna.deploy({feet:0,grounded:true}),false);f.colliders.pop();assert.equal(f.antenna.carrying,true);
  assert.equal(f.antenna.deploy({feet:0,grounded:true}),true);assert.equal(f.antenna.state,"placing");
  for(let i=0;i<110;i++)f.tick();assert.equal(f.antenna.state,"deployed");assert.equal(f.antenna.assembly,1);
  assert.ok(Math.abs(f.antenna.model.root.position.z-(f.camera.position.z-2.2))<1e-8);assert.equal(f.antenna.model.root.position.y,0);
  assert.equal(f.colliders.length,16);assert.equal(f.antenna.clearing,null);
});

test("packed components fit a portable case and the deployed mast is over 2.5 metres tall",()=>{
  const model=createAntennaModel();model.update(0);model.root.updateMatrixWorld(true);const packed=new THREE.Box3().setFromObject(model.root);
  assert.ok(packed.max.x-packed.min.x<1.4);assert.ok(packed.max.y-packed.min.y<.6);
  model.update(1,5);model.root.updateMatrixWorld(true);const open=new THREE.Box3().setFromObject(model.root);assert.ok(open.max.y>2.7);assert.ok(open.max.x-open.min.x>1.8);
});

test("G can release the case onto an elevated floor without deploying the antenna",()=>{
  const f=fixture();f.take();f.camera.position.set(HELIPAD.x+9,2.56,HELIPAD.z+9);f.camera.rotation.set(0,0,0);
  f.colliders.push({minX:f.camera.position.x-3,maxX:f.camera.position.x+3,minZ:f.camera.position.z-3,maxZ:f.camera.position.z+3,bottom:0,top:.9,walkable:true});
  assert.equal(f.antenna.drop(),true);for(let i=0;i<30;i++)f.tick();assert.equal(f.antenna.model.root.position.y,.9);assert.equal(f.antenna.state,"dropped");
});

test("Q also assembles an aimed-at case resting on the grass",()=>{
  const f=fixture();f.take();f.camera.position.set(HELIPAD.x+6,1.66,HELIPAD.z+6);f.camera.rotation.set(0,0,0);f.antenna.drop();for(let i=0;i<20;i++)f.tick();
  const p=f.antenna.model.root.position;f.look(p.x,.18,p.z);assert.equal(f.antenna.deploy({feet:0,grounded:true}),true);for(let i=0;i<110;i++)f.tick();assert.equal(f.antenna.state,"deployed");
});

test("Q folds a nearby aimed antenna back into the case and removes every installed collider",()=>{
  const f=fixture();f.take();f.camera.position.set(HELIPAD.x+6,1.66,HELIPAD.z+6);f.camera.rotation.set(0,0,0);f.antenna.deploy({feet:0,grounded:true});for(let i=0;i<110;i++)f.tick();
  const p=f.antenna.model.root.position.clone(),count=f.colliders.length;
  f.look(p.x,p.y+1.4,p.z);f.camera.rotation.y+=Math.PI;assert.equal(f.antenna.deploy(),false);assert.equal(f.colliders.length,count);
  f.look(p.x,p.y+1.4,p.z);assert.equal(f.antenna.deploy(),true);assert.equal(f.antenna.state,"folding");assert.equal(f.colliders.length,5);
  for(let i=0;i<90;i++)f.tick();assert.equal(f.antenna.state,"dropped");assert.equal(f.antenna.assembly,0);assert.equal(f.antenna.model.root.position.y,0);assert.equal(f.antenna.clearing,null);
  f.look(p.x,.18,p.z);assert.equal(f.antenna.interact(),true);assert.equal(f.antenna.carrying,true);
});

test("stable elevated soil is preserved through mounting and folding, without a clearing",()=>{
  const f=fixture();f.take();f.camera.position.set(HELIPAD.x+9,2.56,HELIPAD.z+9);f.camera.rotation.set(0,0,0);
  f.colliders.push({minX:f.camera.position.x-5,maxX:f.camera.position.x+5,minZ:f.camera.position.z-5,maxZ:f.camera.position.z+5,bottom:0,top:.9,walkable:true});
  assert.equal(f.antenna.deploy({feet:.9,grounded:true}),true);for(let i=0;i<110;i++)f.tick();assert.equal(f.antenna.model.root.position.y,.9);assert.equal(f.antenna.clearing,null);
  const p=f.antenna.model.root.position;f.look(p.x,1.9,p.z);assert.equal(f.antenna.deploy(),true);for(let i=0;i<90;i++)f.tick();assert.equal(f.antenna.model.root.position.y,.9);
});

test('antenna telemetry connects only when fully deployed outdoors, and rejects overhead covers and nearby walls',()=>{
 const f=fixture();assert.equal(f.antenna.telemetry.connected,false);f.take();f.camera.position.set(HELIPAD.x+9,1.66,HELIPAD.z+9);f.camera.rotation.set(0,0,0);assert.equal(f.antenna.deploy({feet:0,grounded:true}),true);assert.equal(f.antenna.telemetry.connected,false);for(let i=0;i<110;i++)f.tick();assert.equal(f.antenna.telemetry.connected,true);const p=f.antenna.model.root.position;
 const roof={minX:p.x-2,maxX:p.x+2,minZ:p.z-2,maxZ:p.z+2,bottom:3.4,top:4};f.colliders.push(roof);assert.equal(f.antenna.telemetry.connected,false);f.colliders.pop();const wall={x:p.x+2,z:p.z,radius:.1,bottom:0,top:3};f.colliders.push(wall);assert.equal(f.antenna.telemetry.connected,false);wall.x=p.x+4;assert.equal(f.antenna.telemetry.connected,true);f.colliders.pop();f.look(p.x,1.4,p.z);assert.equal(f.antenna.deploy(),true);assert.equal(f.antenna.telemetry.connected,false);
});

test('the physical anemometer and vane remain still in calm weather',()=>{const model=createAntennaModel();model.update(1,1,{speedKmh:0,directionDegrees:null});const rotor=model.head.children.find(c=>c.type==='Group'&&c.position.x<0),vane=model.head.children.find(c=>c.type==='Group'&&c.position.x>0);const angle=rotor.rotation.y,heading=vane.rotation.y;for(let i=2;i<90;i++)model.update(1,i,{speedKmh:0,directionDegrees:null});assert.equal(rotor.rotation.y,angle);assert.equal(vane.rotation.y,heading);model.update(1,90,{speedKmh:12,directionDegrees:45});assert.notEqual(rotor.rotation.y,angle);});
test('platform transport keeps deployed antenna geometry and its colliders together, excluding packed and carried cases',()=>{const f=fixture(),initial=f.antenna.model.root.position.z;f.antenna.translateWithPlatform(5);assert.equal(f.antenna.model.root.position.z,initial);f.take();f.camera.position.set(HELIPAD.x+6,1.66,HELIPAD.z+6);f.camera.rotation.set(0,0,0);const previous=new Set(f.colliders);assert.ok(f.antenna.deploy({feet:0,grounded:true}));for(let i=0;i<110;i++)f.tick();const parts=f.colliders.filter(p=>!previous.has(p)),z=f.antenna.model.root.position.z,positions=parts.map(p=>p.z);assert.ok(parts.length);f.antenna.translateWithPlatform(3);assert.equal(f.antenna.model.root.position.z,z+3);parts.forEach((p,i)=>assert.equal(p.z,positions[i]+3));});
