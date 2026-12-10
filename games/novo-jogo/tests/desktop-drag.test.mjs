import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from '../vendor/three.module.js';
import {createDesktopApps}from'../terminal-apps.js';import {createTaskbar}from'../terminal-desktop.js';import{TASKBAR_HEIGHT,WORKAREA_HEIGHT}from'../desktop-metrics.js';
function fixture(){const ctx=new Proxy({}, {get:(t,k)=>t[k]??(()=>{})});const canvas={getContext:()=>ctx};const apps=createDesktopApps(new THREE.Group(),canvas);return {apps,canvas,ctx};}

test('every application captures its title while windows can overflow the workspace',()=>{
  const {apps}=fixture();const folder=apps.files.fs.create('folder','Pasta'),txt=apps.files.fs.create('txt','Nota');apps.files.open(folder.id);apps.files.open(txt.id);
  const entries=[{id:'central',app:apps.central},{id:'cmd',app:apps.cmd},{id:'macronet',app:apps.macronet},{id:'climar',app:apps.climar},...apps.files.entries()];
  for(const entry of entries){apps.cancel();for(const other of entries)other.app.close();entry.app.open();const s=entry.app.state;apps.down(s.x+150,s.y+18);assert.equal(apps.titleCapture.id,entry.id);apps.move(0,0);assert.equal(entry.app.state.x,-150);assert.equal(entry.app.state.y,-18);apps.move(1024,9999);assert.equal(entry.app.state.x,874);assert.equal(entry.app.state.y,WORKAREA_HEIGHT-.5-18);assert.ok(entry.app.state.x+s.width>1024);assert.ok(entry.app.state.y+s.height>WORKAREA_HEIGHT);apps.up();assert.equal(apps.cursorBounds,null);const stopped=entry.app.state;apps.move(500,500);assert.equal(entry.app.state.x,stopped.x);assert.equal(entry.app.state.y,stopped.y);}
});

test('32-pixel taskbar drawing, geometry and hit areas agree; the system tray cannot grab windows behind it',()=>{
  const {apps,ctx}=fixture(),display=new THREE.Group(),canvas={getContext:()=>ctx};const taskbar=createTaskbar(display,canvas);taskbar.update();assert.equal(TASKBAR_HEIGHT,32);assert.equal(canvas.height,32);assert.equal(WORKAREA_HEIGHT,608);const bar=display.children[0];assert.ok(Math.abs(bar.geometry.parameters.height-.72*32/640)<1e-12);assert.ok(Math.abs(bar.position.y-bar.geometry.parameters.height/2+.36)<1e-12);
  apps.central.open();let s=apps.central.state;apps.down(s.x+120,s.y+18);apps.move(900,607);apps.up();s=apps.central.state;apps.down(900,620);assert.equal(apps.titleCapture,null);apps.move(500,500);apps.up();assert.equal(apps.central.state.x,s.x);assert.equal(apps.central.state.y,s.y);
  apps.down(60,620);apps.up();assert.equal(apps.central.state.minimized,true);apps.down(60,620);apps.up();assert.equal(apps.central.state.minimized,false);apps.context(900,620);assert.equal(apps.files.state.menu,null);
});
