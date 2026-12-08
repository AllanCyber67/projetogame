import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../vendor/three.module.js";
import {DELIVERY_CODE} from "../landmarks.js";
import {GAME_START} from "../game-clock.js";
import {createCentralSession} from "../central-session.js";
import {createDesktopApps} from "../terminal-apps.js";
import {taskbarButton} from "../terminal-desktop.js";
import {centralAttachmentRects} from "../central-window.js";

function fixture(storage=null){const ctx=new Proxy({}, {get:(o,k)=>o[k]??(()=>{})});return createDesktopApps(new THREE.Group(),{getContext:()=>ctx},storage);}
function click(app,x,y){app.down(x,y);app.up();app.update();}
function tab(app,index){const s=app.central.state;click(app,s.x+65,s.y+104+index*52);}

test("fifteen game minutes begin at first read, never before; attachment and package job arrive once",()=>{
  let now=GAME_START;const session=createCentralSession({now:()=>now});now+=12*3600000;session.update(1);assert.equal(session.snapshot.messages.length,1);
  session.markRead();const readAt=now;now=readAt+899999;session.update(1);assert.equal(session.snapshot.packageStatus,"locked");
  now++;session.update(.01);assert.equal(session.snapshot.messages.length,2);assert.equal(session.snapshot.unread,1);assert.equal(session.snapshot.packageStatus,"available");
  assert.equal(session.snapshot.messages[1].attachment.name,"Climar_ar.exe");
  now+=3600000;session.update(1);assert.equal(session.snapshot.messages.length,2);assert.equal(session.snapshot.welcomeReadAt,readAt);
});

test("terminal left on Support cannot read messages while player is outside the PC",()=>{
  const app=fixture();app.setViewed(false);app.central.open();tab(app,2);app.update(GAME_START+5*3600000);
  assert.equal(app.session.snapshot.welcomeReadAt,null);assert.equal(app.session.snapshot.unread,1);
  app.setViewed(true);app.update();assert.equal(app.session.snapshot.welcomeReadAt,GAME_START+5*3600000);
  app.setViewed(false);app.update(GAME_START+5*3600000+15*60000);assert.equal(app.session.snapshot.unread,1);assert.equal(app.session.snapshot.messages.length,2);
});

test("attachment installs aligned desktop icon and opens an empty draggable application",()=>{
  const app=fixture();app.central.open();tab(app,2);tab(app,1);app.update(GAME_START+3600000);
  tab(app,2);app.wheel(9999);app.update();const r=centralAttachmentRects(app.central.state)[0];
  click(app,r.x+50,r.y+20);assert.equal(app.session.snapshot.installed,true);
  const icon=app.layout.icons.find(i=>i.id==="climar");assert.equal(icon.label,"Climar_ar.exe");
  assert.equal(new Set(app.layout.snapshot().map(i=>`${i.column},${i.row}`)).size,5);
  app.down(icon.x+30,icon.y+30);app.up(100);app.down(icon.x+30,icon.y+30);app.up(200);
  assert.equal(app.climar.state.open,true);assert.ok(app.runningApps.some(i=>i.id==="climar"));
  assert.equal(app.session.downloadClimar(),false);app.update();assert.equal(app.layout.icons.filter(i=>i.id==="climar").length,1);
});

test("form requires the code sent after download; correct confirmation completes and closes it",()=>{
  const app=fixture();assert.equal(app.session.submitLocation(DELIVERY_CODE),false);
  app.central.open();tab(app,2);tab(app,0);app.update(GAME_START+3600000);let s=app.central.state;
  click(app,s.x+240,s.y+253);assert.equal(app.macronet.state.open,true);
  app.macronet.edit(DELIVERY_CODE);assert.equal(app.macronet.submit(),false);
  app.session.downloadClimar();assert.equal(app.session.snapshot.locationCode,DELIVERY_CODE);
  assert.ok(app.session.snapshot.messages.at(-1).text.includes(DELIVERY_CODE));
  app.macronet.edit("99999999");assert.equal(app.macronet.submit(),false);assert.equal(app.session.snapshot.delivery,null);
  app.macronet.edit(DELIVERY_CODE);assert.equal(app.macronet.submit(),true);
  assert.equal(app.macronet.state.open,false);assert.equal(app.session.snapshot.packageLocation,DELIVERY_CODE);
  assert.equal(app.session.snapshot.packageStatus,"scheduled");assert.equal(app.session.snapshot.job,"completed");assert.equal(app.session.snapshot.balance,0);
  const due=app.session.snapshot.delivery.dueAt;app.update(GAME_START+3700000);
  assert.equal(app.session.submitLocation(DELIVERY_CODE),false);assert.equal(app.session.snapshot.delivery.dueAt,due);
});

test("four running applications fit before the system tray",()=>{
  for(let index=0;index<4;index++){const rect=taskbarButton(index,4);assert.ok(rect.x+rect.width<766);if(index<3)assert.ok(rect.x+rect.width<taskbarButton(index+1,4).x);}
});

test("installed application survives reload while messages and follow-up timer restart",()=>{
  const values=new Map(),storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
  const app=fixture(storage);app.session.markRead();app.update(GAME_START+3600000);app.session.downloadClimar();app.update();
  const fresh=fixture(storage);assert.equal(fresh.session.snapshot.installed,true);assert.ok(fresh.layout.icons.some(icon=>icon.id==="climar"));
  assert.equal(fresh.session.snapshot.messages.length,1);assert.equal(fresh.session.snapshot.welcomeReadAt,null);assert.equal(fresh.session.snapshot.packageStatus,"locked");
});
