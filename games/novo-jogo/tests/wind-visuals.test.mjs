import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import {windVisualState,createWindVisualMotion,createWindParticles} from '../wind-visuals.js';
import {createWindRibbon} from '../wind-ribbon.js';
import {createAntennaModel} from '../antenna-model.js';
const calm={level:0,worldVector:{x:0,z:0},forceMultiplier:0};
const breeze={level:1,speedKmh:12,worldVector:{x:1,z:0},forceMultiplier:0};
const peak={level:2,speedKmh:45,worldVector:{x:1,z:0},forceMultiplier:1,gustPhase:'PICO'};
const relief={...peak,forceMultiplier:.15,gustPhase:'ALIVIO'};
const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`);
test('visual profiles distinguish calm, breeze, rise, peak and relief with the resolved vector',()=>{
 near(windVisualState(calm).bend,.05);near(windVisualState(breeze).bend,.25);near(windVisualState({...peak,forceMultiplier:.2,gustPhase:'SUBIDA'}).bend,.65);near(windVisualState(peak).bend,.85);near(windVisualState(relief).bend,.40);
 assert.equal(windVisualState(calm).streakRate,0);assert.equal(windVisualState(breeze).streakRate,0);assert.ok(windVisualState(breeze).pollenRate>0);assert.ok(windVisualState(peak).streakRate>windVisualState(relief).streakRate*5);assert.ok(windVisualState(peak).waveSpeed>windVisualState(relief).waveSpeed*2);assert.ok(windVisualState(peak).particleSpeed>windVisualState(breeze).particleSpeed*10);
 assert.deepEqual(windVisualState({...peak,worldVector:{x:0,z:-1}}).direction,{x:0,z:-1});assert.deepEqual(windVisualState({...peak,visualVector:{x:-1,z:0}}).direction,{x:-1,z:0});
});
test('bend changes smoothly, wave phase never jumps when gust speed changes and sway relaxes without drifting',()=>{
 const visual=createWindVisualMotion();const start=visual.update(1/60,0,peak);assert.ok(start.bend>.05&&start.bend<.25);let sample;
 for(let i=0;i<240;i++)sample=visual.update(1/60,i/60,peak);near(sample.bend,.85);assert.ok(Math.abs(sample.roll)<Math.PI/90);assert.ok(Math.abs(sample.hand.x)<.025);
 const before=sample.phase,next=visual.update(.01,4,relief);assert.ok(next.phase>before&&next.phase-before<.05);
 for(let i=0;i<240;i++)sample=visual.update(1/60,4+i/60,calm);near(sample.roll,0);near(sample.hand.x,0);near(sample.hand.roll,0);near(sample.bend,.05);
});
test('sway follows lateral wind and is suppressed by shelter or terminal focus',()=>{
 const sample=(wind,options)=>{const s=createWindVisualMotion();let out;for(let i=0;i<120;i++)out=s.update(1/60,0,wind,options);return out;};
 const right=sample(peak,{}),left=sample({...peak,worldVector:{x:-1,z:0}},{}),shelter=sample(peak,{exposure:.08}),locked=sample(peak,{active:false});assert.ok(right.roll>0&&left.roll<0);near(left.roll,-right.roll);near(shelter.roll/right.roll,.08);near(locked.roll,0);near(locked.hand.x,0);near(sample(breeze,{}).roll,0);
});
function particles(wind,seconds=3){const scene=new THREE.Scene(),p=createWindParticles(scene,{seed:4}),camera={x:0,y:1.66,z:0};for(let i=0;i<seconds*60;i++)p.update(1/60,i/60,camera,wind);return{p,scene,camera};}
test('bounded atmospheric pools are empty in calm, sparse pollen in breeze and streaks/leaves in strong gusts',()=>{
 const c=particles(calm),b=particles(breeze),s=particles(peak),r=particles(relief);
 assert.equal(c.p.root.visible,false);const count=(p,kind)=>p.groups.find(g=>g.kind===kind).particles.filter(p=>p.age<p.life).length;
 assert.ok(count(b.p,'pollen')>0);assert.equal(count(b.p,'streak'),0);assert.equal(count(b.p,'leaf'),0);assert.ok(count(s.p,'streak')>count(r.p,'streak')*4);assert.ok(count(s.p,'leaf')>0);assert.equal(s.p.groups.reduce((n,g)=>n+g.capacity,0),208);
 for(const g of s.p.groups){assert.ok(g.positions.every(Number.isFinite));assert.ok(g.alpha.every(v=>v>=0&&v<=1));assert.equal(g.material.depthWrite,false);assert.equal(g.material.depthTest,true);}
 for(let i=0;i<600;i++)s.p.update(1/60,i/60,s.camera,calm);assert.equal(s.p.root.visible,false);s.p.dispose();assert.equal(s.scene.children.length,0);
});
test('wind streaks point along the vector and move with it inside a volume following the camera',()=>{
 const{p,camera}=particles(peak,1),g=p.groups.find(g=>g.kind==='streak'),i=g.particles.findIndex(p=>p.age>.5&&p.age<p.life),a=g.particles[i];const before=a.x;
 p.update(.01,1,camera,peak);assert.ok(a.x>before);const offset=i*6;assert.ok(g.positions[offset]>g.positions[offset+3]);near(g.positions[offset+1],g.positions[offset+4]);near(g.positions[offset+2],g.positions[offset+5]);
 camera.x=1000;camera.z=-1000;p.update(.01,1.01,camera,peak,{darkness:1});for(const g of p.groups)for(const q of g.particles)if(q.age<q.life){assert.ok(Math.abs(q.x-camera.x)<=14.0001);assert.ok(Math.abs(q.z-camera.z)<=14.0001);}near(g.material.uniforms.opacityScale.value,.11);
});
test('ribbons hang under gravity in calm, stream downwind in a gust and recover after it ends',()=>{
 const scene=new THREE.Scene(),r=createWindRibbon(scene,{length:1});r.update(0,0,calm);const pos=r.cloth.geometry.attributes.position,tip=()=>new THREE.Vector3().fromBufferAttribute(pos,24).add(new THREE.Vector3().fromBufferAttribute(pos,25)).multiplyScalar(.5);near(tip().y,-1,.002);near(tip().x,0,.002);
 for(let i=0;i<120;i++)r.update(1/60,i/60,peak);assert.ok(tip().x>.95);assert.ok(Math.abs(tip().y)<.08);
 for(let i=0;i<180;i++)r.update(1/60,2+i/60,calm);near(tip().x,0,.002);near(tip().y,-1,.002);r.dispose();assert.equal(scene.children.length,0);
});
test('cloth direction remains in world space when its attachment rotates or topples',()=>{
 const parent=new THREE.Group();parent.rotation.set(.7,1.2,0);const r=createWindRibbon(parent,{length:1});r.root.position.set(0,2,0);for(let i=0;i<200;i++)r.update(1/60,i/60,peak);parent.updateMatrixWorld(true);const a=r.cloth.geometry.attributes.position,p=new THREE.Vector3().fromBufferAttribute(a,24).add(new THREE.Vector3().fromBufferAttribute(a,25)).multiplyScalar(.5).applyMatrix4(r.root.matrixWorld),origin=r.root.getWorldPosition(new THREE.Vector3());assert.ok(p.x-origin.x>.95);assert.ok(Math.abs(p.z-origin.z)<.08);
});
test('antenna cloth only appears after sensor unfolding, and continues to respond when deployed',()=>{const a=createAntennaModel();a.update(0,0,calm);assert.equal(a.windRibbon.root.visible,false);for(let i=0;i<120;i++)a.update(1,i/60,peak);assert.equal(a.windRibbon.root.visible,true);assert.ok(a.windRibbon.cloth.geometry.attributes.position.array.some(v=>Math.abs(v)>.1));a.update(0,3,calm);assert.equal(a.windRibbon.root.visible,false);});
test('leaf rotation advances continuously when a gust changes speed late in a run',()=>{const{p,camera}=particles(peak,1),g=p.groups.find(g=>g.kind==='leaf'),leaf=g.particles.find(q=>q.age<q.life),before=leaf.spin;p.update(.01,10000,camera,relief);assert.ok(leaf.spin>before&&leaf.spin-before<.1);});
