import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../vendor/three.module.js";
import {createWatcherAI,createStamina,hasWatcherSight,WATCHER} from "../watcher-ai.js";
import {createWatcherRig} from "../watcher-rig.js";
import {createWatcherNavigator} from "../watcher-navigation.js";
import {createCharacterController} from "../character-controller.js";
import {createGazebo,GAZEBO,getSupportHeight} from "../gazebo.js";
import {createGrassInteraction} from "../grass-interaction.js";
const player={x:0,z:0,feet:0};
function advance(ai,seconds,options={}){for(let t=0;t<seconds-1e-8;t+=1/120)ai.update(Math.min(1/120,seconds-t),{player,visible:true,aimed:false,...options});}

test("ignoring the watcher leaves it absolutely still, even when the player turns their back",()=>{
  const ai=createWatcherAI({x:0,z:25});const initial={...ai.position};
  advance(ai,60,{gaze:1,facing:-1,zoom:true});
  assert.equal(ai.state,"watching");assert.deepEqual(ai.position,initial);assert.equal(ai.pose,0);
});

test("the small center-dot target area activates crouch and pursuit immediately without a stare timer",()=>{
  const ai=createWatcherAI({x:0,z:25});advance(ai,1/60,{aimed:true});
  assert.equal(ai.state,"warning");assert.ok(ai.pose>0);assert.equal(ai.takeScream(),true);assert.equal(ai.takeScream(),false);
  advance(ai,.45);assert.equal(ai.state,"hunting");assert.ok(ai.pose>.95);assert.ok(WATCHER.speed<6.8);
});

test("a creature behind actual solid cover cannot be activated through the wall",()=>{
  const ai=createWatcherAI({x:0,z:25});advance(ai,5,{aimed:true,visible:false});assert.equal(ai.state,"watching");
  const walls=[{minX:-1,maxX:1,minZ:4,maxZ:5,bottom:0,top:3}];
  assert.equal(hasWatcherSight({x:0,y:2,z:10},{x:0,y:1.6,z:0},walls),false);
  assert.equal(hasWatcherSight({x:3,y:2,z:10},{x:3,y:1.6,z:0},walls),true);
});

test("the gazebo grants no immunity, and flash is no longer a gameplay mechanic",()=>{
  const ai=createWatcherAI({x:0,z:3,gazebo:{x:0,z:0}});const elevated={x:0,z:0,feet:.9};
  advance(ai,1,{player:elevated,aimed:true});assert.equal(ai.dead,true);assert.equal(typeof ai.flash,"undefined");
});

const ctx=new Proxy({}, {get:(object,key)=>object[key]??(()=>{})});
const {colliders}=createGazebo(new THREE.Scene(),{getContext:()=>ctx});
for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[-1,-1]]) {
  test(`the watcher navigates stairs ${dx},${dz} and reaches a player on the gazebo`,()=>{
    let body;const nav=createWatcherNavigator(GAZEBO,colliders);
    const ai=createWatcherAI({x:GAZEBO.x+dx*12,z:GAZEBO.z+dz*12,move:(p,x,z,dt,target)=>{
      const dir=nav.direction(p,target,body.height),length=Math.min(Math.hypot(x,z),dir.distance);
      body.update(dt,dir.x*length,dir.z*length,colliders);
    }});
    body=createCharacterController(ai.position);const target={x:GAZEBO.x,z:GAZEBO.z+1.8,feet:.9};let maxHeight=0;
    for(let i=0;i<30*60&&!ai.dead;i++) {
      ai.update(1/60,{player:target,aimed:i===0,visible:true});
      maxHeight=Math.max(maxHeight,body.height);
    }
    assert.ok(maxHeight>.89,`must actually climb the platform, reached height ${maxHeight}`);
    assert.equal(ai.dead,true,`must reach target instead of stopping at the old refuge boundary: ${JSON.stringify(ai.position)}`);
  });
}

test("new anatomy is taller, limbs stay tucked in observation and spread in a low metachronal gait",()=>{
  const rig=createWatcherRig(new THREE.Scene());const ai={pose:0,speed:0,state:"watching",position:{x:0,z:0,feet:0}};
  rig.update(.1,0,ai,{x:0,z:5});rig.root.updateMatrixWorld(true);const standing=new THREE.Box3().setFromObject(rig.root);
  assert.ok(standing.max.y>3.8);
  ai.pose=1;ai.speed=6;ai.state="hunting";rig.update(.1,1,ai,{x:0,z:5});rig.root.updateMatrixWorld(true);
  const running=new THREE.Box3().setFromObject(rig.root);
  assert.ok(running.max.y<1.25,`crawler height ${running.max.y}`);
  assert.ok(running.max.x-running.min.x>(standing.max.x-standing.min.x)*1.5);
});

test("stamina and independent swept enemy grass trails remain intact",()=>{
  const stamina=createStamina();for(let i=0;i<420;i++)stamina.update(1/60,true);assert.equal(stamina.exhausted,true);
  for(let i=0;i<540;i++)stamina.update(1/60,false);assert.equal(stamina.value,1);
  const grass=createGrassInteraction();grass.update(0,0,1/60,true,[{x:21,z:0,previousX:19,previousZ:0,radius:1.8,strength:1.5}]);
  const pressure=x=>{const col=Math.floor((x-grass.origin.x)/grass.size*256),row=Math.floor(-grass.origin.y/grass.size*256);return grass.texture.image.data[(row*256+col)*4+3];};
  assert.ok(pressure(20)>.5);assert.equal(pressure(10),0);
});
