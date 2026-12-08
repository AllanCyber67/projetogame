import test from "node:test";
import assert from "node:assert/strict";
import { createCharacterController, BODY } from "../character-controller.js";
import { createGazebo, GAZEBO } from "../gazebo.js";

const ctx=new Proxy({}, {get:(target,key)=>target[key]??(()=>{})});
// The collision fixtures come from the actual model, not a second stair layout.
const scene={add(){}};
const {colliders}=createGazebo(scene,{getContext:()=>ctx});

for(const dt of [1/144,1/60,1/30,.1]) {
  test(`leaving the round gazebo has continuous feet, camera and horizontal motion at dt=${dt}`,()=>{
    const angle=Math.PI/4,dir={x:Math.sin(angle),z:Math.cos(angle)};
    const player={x:GAZEBO.x+dir.x*3,z:GAZEBO.z+dir.z*3};
    const body=createCharacterController(player,GAZEBO.height);
    let falling=false,landed=false;
    let oldHeight=body.height,oldCamera=body.height+body.cameraOffset;
    for(let t=0;t<2;t+=dt) {
      const x=player.x,z=player.z;
      body.update(dt,dir.x*3.4*dt,dir.z*3.4*dt,colliders);
      assert.ok(Math.abs(Math.hypot(player.x-x,player.z-z)-3.4*dt)<1e-6,"no sideways depenetration at the ledge");
      if(!body.grounded) {
        falling=true;
        assert.ok(body.height<=oldHeight+1e-8);
        assert.ok(oldHeight-body.height<Math.abs(body.verticalSpeed)*dt+.001,"gravity bounds the fall");
      }
      if(falling && body.grounded)landed=true;
      const camera=body.height+body.cameraOffset;
      assert.ok(Math.abs(camera-oldCamera)<.5,"no one-frame camera teleport");
      assert.ok(body.height>=0);
      oldHeight=body.height;oldCamera=camera;
    }
    assert.ok(falling && landed);assert.equal(body.height,0);
  });
}

for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
  test(`integrated controller climbs, stops, jumps and descends stair ${dx},${dz}`,()=>{
    const player={x:GAZEBO.x+dx*7,z:GAZEBO.z+dz*7};
    const body=createCharacterController(player);
    for(let i=0;i<48;i++)body.update(1/60,-dx*6.8/60,-dz*6.8/60,colliders);
    assert.ok(Math.abs(body.height-GAZEBO.height)<1e-6);
    for(let i=0;i<90;i++)body.update(1/60,0,0,colliders);
    assert.ok(Math.abs(body.cameraOffset)<1e-5);
    body.request();let peak=body.height;
    for(let i=0;i<90;i++){body.update(1/60,0,0,colliders);peak=Math.max(peak,body.height);}
    assert.ok(peak>GAZEBO.height+.9);assert.equal(body.height,GAZEBO.height);
    for(let i=0;i<60;i++)body.update(1/60,dx*6.8/60,dz*6.8/60,colliders);
    assert.equal(body.height,0);assert.equal(body.grounded,true);
  });
}

test("jump arc is stable across frame rates and does not repeat without a fresh press",()=>{
  const peaks=[];
  for(const dt of [1/144,1/60,1/30,.1]) {
    const body=createCharacterController({x:0,z:0});body.request();
    let peak=0,landings=0,wasGrounded=false;
    for(let t=0;t<2;t+=dt) {
      body.update(dt);peak=Math.max(peak,body.height);
      if(body.grounded&&!wasGrounded)landings++;
      wasGrounded=body.grounded;
    }
    peaks.push(peak);assert.equal(landings,1);assert.equal(body.height,0);
    assert.ok(Math.abs(body.cameraOffset)<.001);
  }
  assert.ok(Math.max(...peaks)-Math.min(...peaks)<.02);
});

test("upward sweep stops the head on a low ceiling and downward sweep lands on thin floors",()=>{
  const ceiling={minX:-2,maxX:2,minZ:-2,maxZ:2,bottom:2,top:2.12};
  const body=createCharacterController({x:0,z:0});body.request();
  let peak=0;
  for(let i=0;i<120;i++){body.update(1/60,0,0,[ceiling]);peak=Math.max(peak,body.height);}
  assert.ok(peak<=2-BODY.height+1e-6);assert.equal(body.height,0);
  const floor={minX:-2,maxX:2,minZ:-2,maxZ:2,bottom:.8,top:.82,walkable:true};
  const falling=createCharacterController({x:0,z:0},4);
  falling.update(.8,0,0,[floor]);
  assert.equal(falling.height,.82);assert.equal(falling.grounded,true);
});

test("wall and corner contacts slide without tunneling during a long frame",()=>{
  const walls=[{minX:0,maxX:.06,minZ:-10,maxZ:10,bottom:0,top:4}];
  const player={x:-2,z:0};const body=createCharacterController(player);
  body.update(1,8,5,walls);
  assert.ok(player.x<=-BODY.radius+1e-6);assert.ok(player.z>4.9);
  const corner={minX:0,maxX:1,minZ:0,maxZ:1,bottom:0,top:3};
  const rounded={x:-.3,z:-.3};const cornerBody=createCharacterController(rounded);
  cornerBody.update(1/60,0,0,[corner]);
  assert.equal(rounded.x,-.3);assert.equal(rounded.z,-.3,"round body fits outside a box corner");
});

test("standing partly over the round ledge keeps support until the whole foot disk leaves",()=>{
  const player={x:GAZEBO.x+(GAZEBO.radius+.2)/Math.SQRT2,z:GAZEBO.z+(GAZEBO.radius+.2)/Math.SQRT2};
  const body=createCharacterController(player,GAZEBO.height);
  const original={...player};
  for(let i=0;i<120;i++)body.update(1/60,0,0,colliders);
  assert.equal(body.height,GAZEBO.height);assert.equal(body.grounded,true);
  assert.deepEqual(player,original);
});

test("a low ceiling blocks automatic step-up without pushing the player through either solid",()=>{
  const step={minX:0,maxX:1,minZ:-2,maxZ:2,bottom:0,top:.18,walkable:true};
  const ceiling={minX:-2,maxX:2,minZ:-2,maxZ:2,bottom:1.75,top:2};
  const player={x:-1,z:0},body=createCharacterController(player);
  body.update(1,2,0,[step,ceiling]);
  assert.equal(body.height,0);assert.ok(player.x<=-.32+1e-6);
});
