import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import {createTrain} from '../train.js';
import {createTrainPassenger} from '../train-drive.js';
import {createCharacterController} from '../character-controller.js';
import {TRAIN_LADDER as L} from '../train-ladder.js';
const near=(a,b,e=1e-5)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`);
const build=()=>createTrain(new THREE.Scene(),null,{withComputer:false});
function aim(camera,train,y){camera.lookAt(4.28,y,train.positionZ+L.z);camera.updateMatrixWorld(true);}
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
 const t=build(),p={x:4.5,z:-4.2},b=createCharacterController(p,11.15);b.request();for(let i=0;i<180;i++)b.update(1/60,i<50?3.4/60:0,0,t.colliders);assert.ok(p.x>5.8);near(b.height,0);
});
test('ladder click requires proximity and actual aim, and opens onto the upper gallery',()=>{
 const t=build(),c=new THREE.PerspectiveCamera(72,1.6,.08,1000),b=createCharacterController(c.position,7.2);
 c.position.set(5,8.85,6.85);c.lookAt(10,8.85,6.85);assert.equal(t.ladder.tryAttach(c,b),false);
 c.position.set(12,8.85,8);aim(c,t,8.9);assert.equal(t.ladder.tryAttach(c,b),false);
 c.position.set(5,8.85,6.85);aim(c,t,8.9);assert.ok(t.ladder.tryAttach(c,b));assert.ok(t.ladder.attached);
 for(let i=0;i<100;i++)t.ladder.update(1/60,0,c.position,b);near(b.height,7.2);
 let old=b.height;for(let i=0;i<120&&t.ladder.attached;i++){t.ladder.update(1/60,1,c.position,b);assert.ok(b.height>=old&&b.height-old<=L.speed/60+1e-6);old=b.height;}
 assert.equal(t.ladder.attached,false);near(b.height,11.15);near(c.position.z,L.topExitZ);b.update(1/60,0,0,t.colliders);near(b.height,11.15);assert.ok(b.grounded);
 // The landing can be used to get back onto the ladder and descend.
 c.position.y=b.height+1.65;aim(c,t,11.45);assert.ok(t.ladder.tryAttach(c,b));
 for(let i=0;i<120&&t.ladder.attached;i++)t.ladder.update(1/60,-1,c.position,b);
 assert.equal(t.ladder.attached,false);near(b.height,7.2);b.update(1/60,0,0,t.colliders);assert.ok(b.grounded);near(b.height,7.2);
});
test('climbing stays aligned with a moving train and Space detaches into a real jump',()=>{
 const t=build(),c=new THREE.PerspectiveCamera(72,1.6,.08,1000),b=createCharacterController(c.position,7.2);t.rampProgress=0;t.start();
 c.position.set(5,8.85,6.85);aim(c,t,8.9);assert.ok(t.ladder.tryAttach(c,b));
 for(let i=0;i<90;i++){t.update(1/30,c.position,0);t.ladder.update(1/30,.35,c.position,b);near(c.position.z-t.positionZ,L.z);near(c.position.x,L.x);assert.equal(b.grounded,false);}
 assert.ok(t.positionZ>2);assert.ok(b.height>9);const feet=b.height;assert.ok(t.ladder.detach(b,true));assert.equal(t.ladder.attached,false);b.update(1/60,0,0,t.colliders);assert.ok(b.height>feet);assert.ok(b.verticalSpeed>0);
});
