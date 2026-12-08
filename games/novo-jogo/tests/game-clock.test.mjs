import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../vendor/three.module.js";
import {createGameClock,celestialState,formatGameTime,GAME_START,CLOCK_STORAGE_KEY} from "../game-clock.js";
import {createTaskbar} from "../terminal-desktop.js";

test("starts December 1 at 05:00 and advances one game hour per real minute",()=>{
  const clock=createGameClock();assert.deepEqual(formatGameTime(clock.now),{time:"05:00",date:"01/12/2026"});assert.equal(clock.day,1);
  clock.update(60);assert.equal(formatGameTime(clock.now).time,"06:00");
  clock.update(6*60);assert.equal(formatGameTime(clock.now).time,"12:00");
  clock.update(12*60);assert.deepEqual(formatGameTime(clock.now),{time:"00:00",date:"02/12/2026"});assert.equal(clock.day,2);
});

test("sun travels east to zenith at noon to west; moon rises at night with only subtle light",()=>{
  const at=hour=>celestialState(Date.UTC(2026,11,1,hour));
  assert.ok(at(6).sun.x>.9);assert.ok(Math.abs(at(6).sun.y)<1e-8);
  assert.ok(at(12).sun.y>.999999);assert.ok(at(18).sun.x<-.9);
  assert.ok(at(0).moon.y>.999999);assert.equal(at(0).sunIntensity,0);
  assert.ok(at(0).moonIntensity>0&&at(0).moonIntensity<.3);assert.equal(at(12).moonIntensity,0);
  let day=0,night=0;
  for(let second=0;second<24*60;second++){if(celestialState(GAME_START+second*60000).isNight)night++;else day++;}
  assert.equal(day,720);assert.equal(night,720);
  const before=celestialState(Date.UTC(2026,11,1,6)-100),after=celestialState(Date.UTC(2026,11,1,6)+100);
  assert.ok(Math.abs(before.darkness-after.darkness)<.001);
});

test("independent calendar survives reload/scenario changes, rolls the year and resets to day one",()=>{
  const saved=new Map(),storage={getItem:key=>saved.get(key)??null,setItem:(key,value)=>saved.set(key,value)};
  const clock=createGameClock({storage});clock.update(32*24*60);
  assert.equal(formatGameTime(clock.now).date,"02/01/2027");assert.equal(clock.day,33);
  const restored=createGameClock({storage});assert.equal(restored.now,clock.now);
  restored.reset();assert.equal(restored.now,GAME_START);assert.equal(restored.day,1);
  assert.equal(createGameClock({storage}).now,GAME_START);
  saved.set(CLOCK_STORAGE_KEY,"corrupted");assert.equal(createGameClock({storage}).now,GAME_START);
});

test("day changes are emitted at midnight for future day-specific events",()=>{
  const clock=createGameClock(),events=[];clock.onDayChange(event=>events.push(event));
  clock.update(19*60);assert.equal(events.length,1);assert.equal(events[0].day,2);assert.equal(formatGameTime(events[0].now).time,"00:00");
  clock.update(48*60);assert.deepEqual(events.map(event=>event.day),[2,3,4]);
  const before=clock.now;clock.update(-1);clock.update(NaN);assert.equal(clock.now,before);
});

test("terminal taskbar shows the game calendar and refreshes each game minute",()=>{
  const labels=[];const ctx=new Proxy({fillText:(...args)=>labels.push(args)}, {get:(o,k)=>o[k]??(()=>{})});
  const taskbar=createTaskbar(new THREE.Group(),{getContext:()=>ctx});
  taskbar.update(GAME_START);assert.ok(labels.some(([text,x])=>text==="05:00"&&x===938));assert.ok(labels.some(([text,x])=>text==="01/12/2026"&&x===938));
  labels.length=0;taskbar.update(GAME_START+59000);assert.equal(labels.length,0);
  taskbar.update(GAME_START+60000);assert.ok(labels.some(([text,x])=>text==="05:01"&&x===938));
});
