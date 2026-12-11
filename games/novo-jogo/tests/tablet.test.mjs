import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from '../vendor/three.module.js';
import {createTabletDesktop,TABLET_UI} from '../tablet-desktop.js';
import {createDesktopApps} from '../terminal-apps.js';
import {createTrain,TRAIN} from '../train.js';
import {GAME_START} from '../game-clock.js';
import {centralLayout} from '../central-window.js';
const canvasFactory=()=>{const ctx=new Proxy({measureText:t=>({width:t.length*8})},{get:(o,k)=>o[k]??(()=>{})});return {getContext:()=>ctx};};
function build(){return createTabletDesktop(new THREE.Group(),{canvasFactory,landmarks:{gazebo:null,helipad:null,train:TRAIN}});}
function click(apps,x,y){apps.move(x,y);apps.down(x,y);apps.up();}
const screenY=y=>TABLET_UI.header+y*TABLET_UI.contentScale;
test('tablet installs only the three core applications and has no taskbar or wallpaper request',()=>{const t=build();assert.deepEqual(t.apps.layout.icons.map(i=>i.id),['macronet','central','cmd']);assert.equal(t.apps.getMode(),'home');assert.equal(t.layer.material.toneMapped,false);assert.equal(t.apps.context(500,400),false);assert.equal(t.taskbar,undefined);});
test('tablet hardware menu launches, minimizes and reopens apps with one click',()=>{const t=build(),a=t.apps;a.setViewed(true);click(a,420,20);assert.equal(a.getMode(),'apps');assert.ok(a.central.state.open);a.central.minimize();click(a,420,20);assert.equal(a.central.state.minimized,false);click(a,590,20);assert.ok(a.cmd.state.open);click(a,230,20);assert.ok(a.macronet.state.open);click(a,70,20);assert.equal(a.getMode(),'home');a.update(GAME_START,0,{player:{x:25,z:8},heading:0,elapsed:1});});
test('tablet scales clicks into the actual CENTRAL layout and preserves Clara reports and installation',()=>{
 const t=build(),a=t.apps;a.setViewed(true);a.launch('central');a.update();const l=centralLayout(a.central.state),tab=l.tabs[2];click(a,tab.x+20,screenY(tab.y+15));assert.equal(a.central.state.tab,2);a.update();assert.ok(a.central.chooseReply(a.session.snapshot.replyOptions[0].id));a.update();assert.ok(a.central.chooseReply(a.session.snapshot.replyOptions[0].id));assert.equal(a.session.snapshot.job,'available');assert.ok(a.session.downloadClimar());a.update();assert.ok(a.layout.icons.some(i=>i.id==='climar'));a.launch('climar');assert.ok(a.climar.state.open);a.launch('cmd');a.cmd.editBalance('125,50');assert.ok(a.cmd.applyBalance());assert.equal(a.session.snapshot.balance,12550);
});
test('tablet transforms title dragging without consuming the bottom area as a taskbar',()=>{const t=build(),a=t.apps;a.launch('cmd');const s=a.cmd.state;a.down(s.x+100,screenY(s.y+15));a.move(s.x+140,screenY(s.y+35));a.up();assert.equal(a.cmd.state.x,s.x+40);assert.ok(Math.abs(a.cmd.state.y-s.y-20)<1e-6);assert.ok(a.cmd.state.open);});
test('a portable train contains no fixed monitor, console, desktop or taskbar',()=>{const t=createTrain(new THREE.Scene(),null,{withComputer:false});assert.equal(t.display,undefined);assert.equal(t.apps,undefined);assert.equal(t.cabin.getObjectByName('Console de comando'),undefined);assert.equal(t.cabin.getObjectByName('Computador'),undefined);t.update(.1,TRAIN.spawn,GAME_START);});
test('original desktops retain their wallpaper-independent apps and trash',()=>{const a=createDesktopApps(new THREE.Group(),canvasFactory());assert.ok(a.layout.icons.some(i=>i.id==='trash'));assert.equal(a.layout.icons.length,4);});
test('the manual E shortcut is absent from the tablet panel',()=>{let closed=false;const t=createTabletDesktop(new THREE.Group(),{canvasFactory,onClose:()=>{closed=true;}});t.apps.setViewed(true);click(t.apps,974,20);assert.equal(closed,false);assert.equal(t.apps.getMode(),'home');});
