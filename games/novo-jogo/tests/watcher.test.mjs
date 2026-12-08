import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../vendor/three.module.js";
import {createWatcherAI,createStamina,hasWatcherSight,WATCHER} from "../watcher-ai.js";
import {createWatcherRig} from "../watcher-rig.js";
import {createGrassInteraction} from "../grass-interaction.js";
const player={x:0,z:0,feet:0},gazebo={x:100,z:100};
function create(){return createWatcherAI({x:0,z:30,gazebo});}
function advance(ai,seconds,options={}){for(let t=0;t<seconds-1e-8;t+=1/120)ai.update(Math.min(1/120,seconds-t),{player,gaze:0,facing:0,visible:true,...options});}
function hunt(ai){advance(ai,9);advance(ai,1.1,{facing:-1});advance(ai,.85,{facing:-1});assert.equal(ai.state,"hunting");}

test("short repeated checks do not trigger the watcher, prolonged direct gaze does",()=>{
  const ai=create();advance(ai,9);
  for(let i=0;i<20;i++){advance(ai,.2,{gaze:1,facing:1});advance(ai,.5,{gaze:0,facing:0});}
  assert.equal(ai.state,"watching");advance(ai,3.3,{gaze:1,facing:1});assert.equal(ai.state,"watching");
  advance(ai,.3,{gaze:1,facing:1});assert.equal(ai.state,"warning");assert.equal(ai.takeScream(),true);assert.equal(ai.takeScream(),false);
});

test("turning fully away starts a crouched pursuit that never exceeds player sprint",()=>{
  const ai=create();hunt(ai);assert.ok(ai.pose>.9);assert.ok(WATCHER.speed<6.8);
  for(let i=0;i<120;i++){const before={...ai.position};advance(ai,1/60,{facing:-1});assert.ok(Math.hypot(ai.position.x-before.x,ai.position.z-before.z)<=6.8/60+1e-8);}
});

test("zoom makes sustained staring provoke the enemy sooner",()=>{
  const normal=create(),zoom=create();advance(normal,9);advance(zoom,9);
  advance(normal,2.2,{gaze:1,facing:1});advance(zoom,2.2,{gaze:1,facing:1,zoom:true});
  assert.equal(normal.state,"watching");assert.equal(zoom.state,"warning");
});

test("gazebo light protects an elevated player and does not bank stare time for an instant attack",()=>{
  const ai=createWatcherAI({x:0,z:28,gazebo:{x:0,z:0}});hunt(ai);
  advance(ai,.1,{player:{x:0,z:0,feet:.9},gaze:1,facing:1});assert.equal(ai.state,"retreating");assert.equal(ai.dead,false);
  advance(ai,20,{player:{x:0,z:0,feet:.9},gaze:1,facing:1});assert.equal(ai.state,"watching");assert.equal(ai.stare,0);
  assert.ok(Math.hypot(ai.position.x,ai.position.z)>=7);
});

test("flash interrupts a hunt, lasts several seconds and cannot be spammed",()=>{
  const ai=create();hunt(ai);assert.equal(ai.flash(player,1,true),true);assert.equal(ai.state,"stunned");assert.equal(ai.flash(player,1,true),false);
  const p={...ai.position};advance(ai,4,{gaze:0,facing:0});assert.equal(ai.state,"stunned");assert.deepEqual(ai.position,p);
  advance(ai,.3);assert.equal(ai.state,"retreating");assert.equal(ai.dead,false);
});

test("solid cover breaks sight and the creature loses a hidden target",()=>{
  const walls=[{minX:-1,maxX:1,minZ:4,maxZ:5,bottom:0,top:3}];
  assert.equal(hasWatcherSight({x:0,y:2,z:10},{x:0,y:1.6,z:0},walls),false);
  assert.equal(hasWatcherSight({x:3,y:2,z:10},{x:3,y:1.6,z:0},walls),true);
  assert.equal(hasWatcherSight({x:0,y:2,z:10},{x:0,y:1.6,z:0},[{x:0,z:5,radius:2,bottom:0,top:3}]),false);
  const ai=create();hunt(ai);advance(ai,4.1,{visible:false,facing:-1});assert.equal(ai.state,"retreating");
});

test("a successful catch ends the encounter and stamina limits sustained sprint",()=>{
  const ai=create();hunt(ai);const target={x:ai.position.x,z:ai.position.z+.4,feet:0};advance(ai,.05,{player:target,facing:-1});assert.equal(ai.dead,true);
  const stamina=createStamina();let speed=0;
  for(let i=0;i<7*60;i++)speed=stamina.update(1/60,true);
  assert.equal(stamina.exhausted,true);assert.equal(speed,3.4);
  for(let i=0;i<9*60;i++)stamina.update(1/60,false);
  assert.equal(stamina.value,1);assert.equal(stamina.exhausted,false);stamina.jump();assert.ok(stamina.value<1);
});

test("articulated rig stands above tall grass but its entire running body fits below it",()=>{
  const rig=createWatcherRig(new THREE.Scene());
  const ai={pose:0,speed:0,state:"watching",position:{x:0,z:0}};
  rig.update(.1,0,ai,{x:0,z:5});rig.root.updateMatrixWorld(true);
  assert.ok(new THREE.Box3().setFromObject(rig.root).max.y>2.5);
  ai.pose=1;ai.speed=6;ai.state="hunting";rig.update(.1,1,ai,{x:0,z:5});rig.root.updateMatrixWorld(true);
  assert.ok(new THREE.Box3().setFromObject(rig.root).max.y<1.05);
});

test("enemy movement opens an independent swept grass trail without connecting it to the player's path",()=>{
  const grass=createGrassInteraction();grass.update(0,0,1/60,true,[{x:21,z:0,previousX:19,previousZ:0,radius:1.55,strength:1.5}]);
  function pressure(x){const col=Math.floor((x-grass.origin.x)/grass.size*256),row=Math.floor((0-grass.origin.y)/grass.size*256);return grass.texture.image.data[(row*256+col)*4+3];}
  assert.ok(pressure(20)>.5);assert.equal(pressure(10),0);
  for(let i=0;i<120;i++)grass.update(0,0,1/60,true);
  assert.ok(pressure(20)<.01);
});
