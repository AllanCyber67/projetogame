import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../vendor/three.module.js";
import {createEditorWindow} from "../editor-window.js";
import {createDesktopApps} from "../terminal-apps.js";
import {createGazebo,GAZEBO} from "../gazebo.js";
import {createWatcher} from "../watcher.js";
import {SCENARIOS} from "../scenarios.js";

test("CMD is available without editor mode and opens by double click",()=>{
  const canvas=()=>({getContext:()=>new Proxy({}, {get:(obj,key)=>obj[key]??(()=>{})})});
  const editor=createDesktopApps(new THREE.Group(),canvas());const icon=editor.layout.icons.find(icon=>icon.id==="cmd");
  editor.down(icon.x+30,icon.y+30);editor.up(100);editor.down(icon.x+30,icon.y+30);editor.up(200);
  assert.equal(editor.cmd.state.open,true);assert.equal(editor.runningApps.at(-1).id,"cmd");
});

test("editor map transforms a click to world coordinates and spawns immediately",()=>{
  const app=createEditorWindow();const creatures=[];let spawned;
  app.setSource({snapshot:()=>({player:{x:490,z:640},gazebo:{x:503,z:619},creatures}),spawn:(x,z)=>{spawned={x,z};creatures.push({id:1,x,z,state:"watching"});return true;},clear:()=>{creatures.length=0;}});
  app.open();const r=app.state.map;
  app.down(r.x+r.width*.75,r.y+r.height/2);app.up(r.x+r.width*.75,r.y+r.height/2);
  assert.ok(Math.abs(spawned.x-543)<1e-8);assert.ok(Math.abs(spawned.z-619)<1e-8);assert.equal(app.state.data.creatures.length,1);
  const s=app.state;app.down(s.x+70,s.y+s.height-40);app.up(s.x+70,s.y+s.height-40);assert.equal(creatures.length,0);
});

test("dragging on the map does not create a creature accidentally",()=>{
  const app=createEditorWindow();let spawned=0;
  app.setSource({snapshot:()=>({player:{x:0,z:0},gazebo:{x:0,z:0},creatures:[]}),spawn:()=>spawned++,clear(){}});app.open();const r=app.state.map;
  app.down(r.x+10,r.y+10);app.move(r.x+100,r.y+100);app.up(r.x+100,r.y+100);assert.equal(spawned,0);
});

for(const scenario of SCENARIOS) {
  test(`${scenario.name}: terminal CMD spawns creatures into an initially empty world`,()=>{
    const canvas={getContext:()=>new Proxy({}, {get:(obj,key)=>obj[key]??(()=>{})})};
    const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
    const gazebo=createGazebo(scene,canvas);
    const watcher=createWatcher({scene,camera,gazebo:GAZEBO,colliders:gazebo.colliders,onDeath(){}});
    assert.deepEqual(watcher.snapshot(),[]);
    gazebo.apps.setEditorWorld({snapshot:()=>({player:{x:0,z:0},gazebo:GAZEBO,creatures:watcher.snapshot()}),spawn:watcher.spawn,clear:watcher.clear});
    const icon=gazebo.apps.layout.icons.find(icon=>icon.id==="cmd");
    gazebo.apps.down(icon.x+30,icon.y+30);gazebo.apps.up(100);
    gazebo.apps.down(icon.x+30,icon.y+30);gazebo.apps.up(200);
    const app=gazebo.apps.cmd,r=app.state.map;
    app.down(r.x+r.width*.75,r.y+r.height/2);app.up(r.x+r.width*.75,r.y+r.height/2);
    assert.equal(watcher.snapshot().length,1);
    assert.ok(Math.abs(watcher.snapshot()[0].x-(GAZEBO.x+40))<1e-8);
    assert.equal(app.state.data.creatures.length,1);
    watcher.clear();assert.deepEqual(watcher.snapshot(),[]);
  });
}
