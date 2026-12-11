import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import {createTrain} from '../train.js';
import {createTrainPassenger} from '../train-drive.js';
import {createCharacterController} from '../character-controller.js';

const near=(a,b,e=1e-5)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`);
const build=()=>createTrain(new THREE.Scene(),null,{withComputer:false});
for(const dt of[1/144,1/30,.1])test(`jump clears gallery rail and lands on grass beside moving train at dt=${dt}`,()=>{
 const t=build(),p={x:4.9,z:-4.2},b=createCharacterController(p,7.2),passenger=createTrainPassenger();t.rampProgress=0;t.start();
 const step=(x=0)=>{const supported=t.supports(p,b.height),dz=t.update(dt,p,0);p.z+=passenger.step(dt,{supported,grounded:b.grounded,speed:t.drive.speed,deltaZ:dz});b.update(dt,x*dt,0,t.colliders);};
 for(let time=0;time<5;time+=dt)step();
 // Walking remains blocked. Step back to give the jump its proper approach.
 for(let time=0;time<.5;time+=dt)step(3.4);assert.ok(p.x<5.35);p.x=4.9;
 b.request();for(let time=0;time<3;time+=dt)step(time<.8?3.4:0);
 assert.ok(p.x>6.2,`rail blocked jump: ${p.x}`);near(b.height,0);assert.ok(b.grounded);assert.ok(p.z>0,'jump retained train momentum');
});
test('upper maintenance guardrail is also jumpable',()=>{
 const t=build(),p={x:5.4,z:-4.2},b=createCharacterController(p,11.15);b.request();for(let i=0;i<180;i++)b.update(1/60,i<50?3.4/60:0,0,t.colliders);assert.ok(p.x>5.8);near(b.height,0);
});
