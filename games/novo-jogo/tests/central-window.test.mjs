import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../vendor/three.module.js";
import {createCentralWindow,centralLayout} from "../central-window.js";
import {createDesktopApps} from "../terminal-apps.js";

function click(window,x,y){assert.equal(window.down(x,y),true);window.up(x,y);}
function appsFixture(){const ctx=new Proxy({}, {get:(target,key)=>target[key]??(()=>{})});return createDesktopApps(new THREE.Group(),{getContext:()=>ctx});}

test("central sidebar changes all three tabs and window controls minimize, restore and close",()=>{
  const app=createCentralWindow();app.open();
  for(let tab=0;tab<3;tab++){const r=centralLayout(app.state).tabs[tab];click(app,r.x+30,r.y+18);assert.equal(app.state.tab,tab);}
  let s=app.state;click(app,s.x+s.width-65,s.y+20);
  assert.equal(app.state.open,true);assert.equal(app.state.minimized,true);
  app.toggleTask();assert.equal(app.state.minimized,false);assert.equal(app.state.tab,2);
  s=app.state;click(app,s.x+s.width-22,s.y+20);
  assert.equal(app.state.open,false);
});

test("title dragging keeps the exact grab point outside all four desktop edges and cancel restores it",()=>{
  const app=createCentralWindow();app.open();let s=app.state;
  app.down(s.x+100,s.y+20);app.move(0,0);
  assert.equal(app.state.x,-100);assert.equal(app.state.y,-20);
  app.move(1,1);assert.equal(app.state.x+100,1);assert.equal(app.state.y+20,1);app.up(1,1);
  s=app.state;app.down(s.x+100,s.y+20);app.move(1024,608);app.up(1024,608);
  assert.equal(app.state.x+100,1024);assert.equal(app.state.y+20,608);
  assert.ok(app.state.x+app.state.width>1024);assert.ok(app.state.y+app.state.height>608);
  s=app.state;app.down(s.x+100,s.y+20);app.move(-1000,-1000);app.cancel();
  assert.equal(app.state.x,s.x);assert.equal(app.state.y,s.y);
});

test("close and minimize require releasing over the same button",()=>{
  const app=createCentralWindow();app.open();const s=app.state;
  app.down(s.x+s.width-22,s.y+20);app.move(s.x+100,s.y+80);app.up(s.x+100,s.y+80);
  assert.equal(app.state.open,true);assert.equal(app.state.minimized,false);
});

test("desktop double-click opens a single CENTRAL window while dragging its icon does not",()=>{
  const apps=appsFixture();apps.down(45,230);apps.up(100);
  assert.equal(apps.central.state.open,false);
  apps.down(45,230);apps.up(300);assert.equal(apps.central.state.open,true);
  apps.central.close();
  apps.down(45,230);apps.move(145,330);apps.up(400);
  assert.equal(apps.central.state.open,false);
});

test("taskbar restores minimized CENTRAL, visible window captures clicks and closing removes the running app",()=>{
  const apps=appsFixture();apps.central.open();const before=apps.layout.snapshot();
  let s=apps.central.state;
  apps.down(s.x+100,s.y+20);apps.move(100,100);apps.up(1000);
  assert.notDeepEqual(apps.central.state,s);assert.deepEqual(apps.layout.snapshot(),before);
  apps.down(80,615);apps.up(1200);assert.equal(apps.central.state.minimized,true);
  apps.down(80,615);apps.up(1400);assert.equal(apps.central.state.minimized,false);
  s=apps.central.state;apps.down(s.x+s.width-22,s.y+20);apps.up(1600);
  assert.equal(apps.central.state.open,false);apps.update();
});

test('CENTRAL maximize/restore keeps its exact previous rectangle and all tabs adapt to the larger frame',()=>{
  const {central}=appsFixture();central.open();const before=central.state;click(central,before.x+before.width-66,before.y+19);assert.equal(central.state.maximized,true);assert.equal(central.state.width,1024);assert.equal(central.state.height,608);for(let tab=0;tab<3;tab++){const r=centralLayout(central.state).tabs[tab];click(central,r.x+40,r.y+18);assert.equal(central.state.tab,tab);}click(central,central.state.width-66,19);assert.equal(central.state.maximized,false);assert.equal(central.state.x,before.x);assert.equal(central.state.width,before.width);
});
