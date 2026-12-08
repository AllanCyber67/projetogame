import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../vendor/three.module.js";
import {createCentralSession,WELCOME_MESSAGE,formatTrix,parseTrix} from "../central-session.js";
import {drawCentralWindow} from "../central-window.js";
import {createDesktopApps} from "../terminal-apps.js";
const storage=()=>{const map=new Map();return {getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value)};};
function apps(saved=null){const canvas={getContext:()=>new Proxy({}, {get:(o,k)=>o[k]??(()=>{})})};return createDesktopApps(new THREE.Group(),canvas,saved);}
function tab(app,index){const s=app.central.state;app.down(s.x+65,s.y+104+index*52);app.up();app.update();}

test("welcome is a single unread Central conversation, initial work and zero Trix",()=>{
  const session=createCentralSession();assert.equal(session.snapshot.balance,0);assert.equal(formatTrix(session.snapshot.balance),"0,00 Trix");
  assert.equal(session.snapshot.unread,1);assert.equal(session.snapshot.messages[0].text,WELCOME_MESSAGE);assert.equal(session.snapshot.job,"available");
});

test("money uses cents, accepts Brazilian values and rejects invalid balances",()=>{
  assert.equal(parseTrix("1.234,56"),123456);assert.equal(parseTrix("12.50"),1250);
  for(const value of ["-1","NaN","1,234","1e4",""])assert.equal(parseTrix(value),null);
  const session=createCentralSession();assert.equal(session.setBalance("1234,56"),true);assert.equal(formatTrix(session.snapshot.balance),"1.234,56 Trix");
  assert.equal(session.setBalance("-1"),false);assert.equal(session.snapshot.balance,123456);
});

test("messages increment counts, delivery stages notify once each; reload resets notices while retaining Trix and job",()=>{
  const saved=storage(),session=createCentralSession({storage:saved});session.markRead();
  session.publish({id:"second",text:"Novo comunicado"});session.deliveryStatus("order1","approaching","Ampolas");session.deliveryStatus("order1","arrived","Ampolas");
  assert.equal(session.snapshot.unread,3);assert.equal(session.deliveryStatus("order1","arrived","Ampolas"),false);assert.equal(session.snapshot.unread,3);
  session.setBalance("42,70");session.startJob();
  const other=createCentralSession({storage:saved});assert.equal(other.snapshot.messages.length,1);assert.equal(other.snapshot.messages[0].text,WELCOME_MESSAGE);assert.equal(other.snapshot.unread,1);assert.equal(other.snapshot.balance,4270);assert.equal(other.snapshot.job,"active");
  other.markRead();assert.equal(other.snapshot.unread,0);assert.equal(other.snapshot.toast,null);
  assert.equal(createCentralSession({storage:saved}).snapshot.unread,1);
});

test("Support read receipts require the visible foreground tab, CMD edits update Commerce",()=>{
  const desktop=apps();desktop.central.open();desktop.update();assert.equal(desktop.session.snapshot.unread,1);
  tab(desktop,1);assert.equal(desktop.session.snapshot.unread,1);
  tab(desktop,2);assert.equal(desktop.session.snapshot.unread,0);
  desktop.central.minimize();desktop.session.publish({id:"unread",text:"Não lida"});desktop.update();assert.equal(desktop.session.snapshot.unread,1);
  desktop.cmd.open();let s=desktop.cmd.state;
  desktop.cmd.down(s.x+30,s.y+280);desktop.cmd.up(s.x+30,s.y+280);
  desktop.cmd.editBalance("99,25");assert.equal(desktop.cmd.applyBalance(),true);
  assert.equal(desktop.central.state.data.balance,9925);assert.equal(desktop.cmd.state.balance,9925);
  desktop.cmd.editBalance("-1");assert.equal(desktop.cmd.applyBalance(),false);assert.equal(desktop.session.snapshot.balance,9925);
});

test("Vistoria #01 starts once without granting unearned currency",()=>{
  const desktop=apps();desktop.central.open();tab(desktop,2);tab(desktop,0);let s=desktop.central.state;
  desktop.down(s.x+250,s.y+253);desktop.up();assert.equal(desktop.session.snapshot.job,"active");
  assert.equal(desktop.session.startJob(),false);assert.equal(desktop.session.snapshot.balance,0);
});

test("work is hidden and cannot start until Support welcome is viewed, including after reload",()=>{
  const saved=storage(),desktop=apps(saved);desktop.central.open();desktop.update();
  const labels=[],ctx=new Proxy({fillText:text=>labels.push(text)}, {get:(o,k)=>o[k]??(()=>{})});
  drawCentralWindow(ctx,desktop.central.state);
  assert.equal(desktop.session.snapshot.jobVisible,false);assert.equal(labels.some(text=>String(text).includes("Vistoria")),false);
  const s=desktop.central.state;desktop.down(s.x+250,s.y+253);desktop.up();
  assert.equal(desktop.session.snapshot.job,"available");assert.equal(desktop.session.startJob(),false);
  tab(desktop,2);assert.equal(desktop.session.snapshot.jobVisible,true);tab(desktop,0);
  labels.length=0;drawCentralWindow(ctx,desktop.central.state);assert.ok(labels.includes("Vistoria #01"));
  assert.equal(desktop.session.startJob(),true);
  const fresh=apps(saved);assert.equal(fresh.session.snapshot.jobVisible,false);assert.equal(fresh.session.snapshot.job,"active");
});
