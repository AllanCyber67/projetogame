import test from "node:test";
import assert from "node:assert/strict";
import {createMouseControl} from "../mouse-control.js";

function fixture(captured=false) {
  let requests=0,releases=0;const modes=[];
  const mouse=createMouseControl({isCaptured:()=>captured,requestCapture:()=>requests++,releaseCapture:()=>{captured=false;releases++;},onMode:mode=>modes.push(mode)});
  return {mouse,modes,setCaptured:value=>captured=value,get requests(){return requests;},get releases(){return releases;}};
}

test("return from terminal keeps camera input alive when browser capture is denied",()=>{
  const f=fixture();f.mouse.returnFromTerminal();f.mouse.lost();
  assert.equal(f.mouse.active,true);assert.equal(f.requests,1);
  assert.deepEqual(f.mouse.movement({clientX:100,clientY:100,movementX:12,movementY:-7}),{x:12,y:-7});
  assert.deepEqual(f.mouse.movement({clientX:130,clientY:120}),{x:30,y:20});
  f.mouse.retry();assert.equal(f.requests,2);
  f.setCaptured(true);f.mouse.captured();
  assert.deepEqual(f.mouse.movement({movementX:40,movementY:-10}),{x:40,y:-10});
});

test("explicit Escape outside terminal releases input until the player clicks back into the world",()=>{
  const f=fixture(true);f.mouse.returnFromTerminal();
  assert.equal(f.releases,0);assert.equal(f.requests,0);
  f.mouse.release();assert.equal(f.releases,1);assert.equal(f.mouse.active,false);
  assert.equal(f.mouse.movement({movementX:50,movementY:10}),null);
  f.mouse.retry();assert.equal(f.requests,0);
  f.mouse.resume();assert.equal(f.mouse.active,true);assert.equal(f.requests,1);
});

test("native capture loss during regular play releases the mouse without immediately trapping it again",()=>{
  const f=fixture(true);f.mouse.captured();f.setCaptured(false);f.mouse.lost();
  assert.equal(f.mouse.active,false);assert.equal(f.modes.at(-1),false);
  f.mouse.retry();assert.equal(f.requests,0);
});

test("resuming after focus loss resets absolute mouse deltas and leaves touch movement separate",()=>{
  const f=fixture();f.mouse.resume();
  f.mouse.movement({clientX:100,clientY:100});f.mouse.resetMotion();
  assert.deepEqual(f.mouse.movement({clientX:500,clientY:500}),{x:0,y:0});
  assert.equal(f.mouse.movement({pointerType:"touch",movementX:20,movementY:10}),null);
});

test("a late capture response cannot override an explicit outside Escape",()=>{
  const f=fixture();f.mouse.returnFromTerminal();f.mouse.release();
  f.setCaptured(true);f.mouse.captured();
  assert.equal(f.mouse.active,false);assert.equal(f.releases,1);
  f.mouse.resume();assert.equal(f.mouse.active,true);
});
