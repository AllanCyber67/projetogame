import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from '../vendor/three.module.js';
import {createTrain,TRAIN} from '../train.js';import {createCharacterController} from '../character-controller.js';import {createTrainPassenger,TRAIN_DRIVE} from '../train-drive.js';import {createLooseItem} from '../loose-item.js';
const near=(a,b,e=.002)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`);
for(const dt of[1/144,1/30,.1])for(const upper of[true,false])test(`moving ${upper?'upper':'lower'} stairs retain their support, guardrails and slope at dt=${dt}`,()=>{
 const t=createTrain(new THREE.Scene(),null,{withComputer:false});t.rampProgress=0;t.start();t.update(65,TRAIN.spawn,0);near(t.drive.speed,TRAIN_DRIVE.maxSpeed);const localZ=upper?10:-10,feet=upper?9.2:5.2,p={x:4.9,z:t.positionZ+localZ},body=createCharacterController(p,feet),passenger=createTrainPassenger();
 const step=(dx=0,dz=0)=>{const supported=t.supports(p,body.height),delta=t.update(dt,p,0);p.z+=passenger.step(dt,{supported,grounded:body.grounded,speed:t.drive.speed,deltaZ:delta});const previous=body.height;body.update(dt,dx*dt,dz*dt,t.colliders);assert.ok(Math.abs(body.height-previous)<.21+1.5*dt,'no snapping or falling through moving treads');};
 for(let time=0;time<.5;time+=dt){step();near(body.height,feet);near(p.z-t.positionZ,localZ);assert.ok(body.grounded);}
 // The guardrail follows the same moving incline, not an old world-space ramp.
 for(let time=0;time<.3;time+=dt)step(3.4,0);assert.ok(p.x<5.4);near(body.height,feet);p.x=4.9;
 const direction=upper?1:-1;for(let time=0;time<3;time+=dt)step(0,direction*3);near(body.height,upper?11.15:1.8);assert.ok(body.grounded);
 const wall=t.colliders.find(c=>c.walkable&&c.slope?.axis==='z'&&Math.abs(c.slope.from-7.2)<.001&&(upper?c.slope.to>7.2:c.slope.to<7.2));near(wall.slope.start-t.positionZ,upper?6:-6);near(wall.slope.end-t.positionZ,upper?13.9:-16.8);
});
test('loose equipment stays supported on stairs travelling at maximum speed',()=>{const t=createTrain(new THREE.Scene(),null,{withComputer:false});t.rampProgress=0;t.start();t.update(80,TRAIN.spawn,0);const p=new THREE.Vector3(4.9,9.2,t.positionZ+10),body=createLooseItem(p);body.settle(9.2);for(let i=0;i<90;i++){const supported=t.supports(p,p.y),delta=t.update(1/60,p,0);assert.ok(supported);body.translate(delta,t.drive.speed);body.update(1/60,t.colliders);near(p.y,9.2);near(p.z-t.positionZ,10);assert.ok(body.grounded);}});
