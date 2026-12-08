import test from "node:test";
import assert from "node:assert/strict";
import {GAZEBO} from "../landmarks.js";
import { GPS, projectGPS, compassGPS, paintGPS } from "../gps.js";

test("heading-up map rotates the world while the player stays centered", () => {
  const player = { x: 100, z: 200 };
  const north = { x: 100, z: 200-20*GPS.metersPerPixel };
  const cx = GPS.width / 2, cy = GPS.height / 2;
  for (const [heading, dx, dy] of [[0, 0, -20], [Math.PI / 2, 20, 0], [Math.PI, 0, 20], [-Math.PI / 2, -20, 0]]) {
    const point = projectGPS(north, player, heading);
    assert.ok(Math.abs(point.x - cx - dx) < 1e-8);
    assert.ok(Math.abs(point.y - cy - dy) < 1e-8);
    const self = projectGPS(player, player, heading);
    assert.equal(self.x, cx);
    assert.equal(self.y, cy);
  }
});

test("offscreen destinations stay on the correct edge without changing bearing", () => {
  for (let angle = -Math.PI; angle < Math.PI; angle += 0.07) {
    const target = { x: Math.cos(angle) * 4000, z: Math.sin(angle) * 4000 };
    const player = { x: 0, z: 0 };
    const point = projectGPS(target, player, 0.7);
    const raw = projectGPS(target, player, 0.7, false);
    assert.equal(point.offscreen, true);
    assert.ok(point.x >= GPS.padding - 1e-8 && point.x <= GPS.width - GPS.padding + 1e-8);
    assert.ok(point.y >= GPS.padding - 1e-8 && point.y <= GPS.height - GPS.padding + 1e-8);
    const radius = GPS.width / 2 - GPS.padding;
    assert.ok(Math.abs(Math.hypot(point.x - GPS.width / 2, point.y - GPS.height / 2) - radius) < 1e-8);
    const px = point.x - GPS.width / 2, py = point.y - GPS.height / 2;
    const rx = raw.x - GPS.width / 2, ry = raw.y - GPS.height / 2;
    assert.ok(Math.abs(px * ry - py * rx) < 1e-6);
  }
});

test("a fixed world target enters the map, reaches the player, then passes behind", () => {
  const target = { ...GAZEBO };
  const start = projectGPS(target, { x: target.x, z: target.z+1000 }, 0);
  assert.equal(start.offscreen, true);
  const near = projectGPS(target, { x: target.x, z: target.z + 50 }, 0);
  assert.equal(near.offscreen, false);
  assert.ok(near.y < GPS.height / 2);
  const arrived = projectGPS(target, target, 0);
  assert.equal(arrived.distance, 0);
  assert.equal(arrived.x, GPS.width / 2);
  assert.equal(arrived.y, GPS.height / 2);
  const past = projectGPS(target, { x: target.x, z: target.z - 10 }, 0);
  assert.ok(past.y > GPS.height / 2);
  assert.deepEqual(target, GAZEBO);
});

test("cardinal labels rotate with world bearings, never with a fixed screen north",()=>{
  for(const heading of [0,Math.PI/2,Math.PI,-Math.PI/2,.73]){
    const labels=compassGPS(heading),north=labels.find(point=>point.label==="N");
    assert.ok(Math.abs(north.x-GPS.width/2-Math.sin(heading)*118)<1e-8);
    assert.ok(Math.abs(north.y-GPS.height/2+Math.cos(heading)*118)<1e-8);
    const south=labels.find(point=>point.label==="S");assert.ok(Math.abs(north.x+south.x-GPS.width)<1e-8);
    const east=labels.find(point=>point.label==="L"),west=labels.find(point=>point.label==="O");
    assert.ok(Math.abs(east.x+west.x-GPS.width)<1e-8);assert.ok(Math.abs(east.y+west.y-GPS.height)<1e-8);
  }
});

test("radar draws terrain and structures, blue gazebo center and white player without the old red target",()=>{
  const colors=[],labels=[];const ctx=new Proxy({fillText:text=>labels.push(text)}, {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>{o[k]=v;if(k==="fillStyle")colors.push(v);return true;}});
  const player={x:GAZEBO.x,z:GAZEBO.z+15},result=paintGPS(ctx,player,.3,1);
  assert.equal(result.gazebo.offscreen,false);assert.ok(result.gazebo.distance>0);assert.ok(colors.includes("#63acff"));assert.ok(colors.includes("#fff"));
  assert.ok(colors.includes("#ebcf49"));assert.equal(colors.includes("#e52b1b"),false);assert.deepEqual(labels.sort(),["L","N","O","S"]);
  assert.equal("target" in GPS,false);
});
