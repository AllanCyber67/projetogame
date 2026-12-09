import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../vendor/three.module.js";
import { createGazebo } from "../gazebo.js";
import { createTerminalInteraction } from "../terminal-interaction.js";

function fixture(aspect=1.6) {
  const scene=new THREE.Scene();
  const ctx=new Proxy({}, {get:(target,key)=>target[key]??(()=>{})});
  const gazebo=createGazebo(scene,{getContext:()=>ctx});
  const camera=new THREE.PerspectiveCamera(72,aspect,.08,12000);
  const center=new THREE.Vector3();scene.updateMatrixWorld(true);
  gazebo.display.getWorldPosition(center);
  const normal=gazebo.display.getWorldDirection(new THREE.Vector3());
  camera.position.copy(center).addScaledVector(normal,1.8);
  camera.quaternion.copy(gazebo.display.getWorldQuaternion(new THREE.Quaternion()));
  camera.updateMatrixWorld(true);
  return {camera,gazebo,center,normal,interaction:createTerminalInteraction(camera,gazebo)};
}

test("terminal requires proximity and aim, and never opens from the back",()=>{
  const {camera,interaction,center,normal}=fixture();
  camera.position.copy(center).addScaledVector(normal,4);
  assert.equal(interaction.tryEnter(),false);
  camera.position.copy(center).addScaledVector(normal,1.8);camera.rotation.y+=.6;
  assert.equal(interaction.tryEnter(),false);
  camera.position.copy(center).addScaledVector(normal,-1.8);camera.lookAt(center);
  assert.equal(interaction.tryEnter(),false);
});

for(const aspect of [1.6,16/9,390/844]) {
  test(`focused view fits the physical monitor at aspect ${aspect} and restores the original view`,()=>{
    const {camera,gazebo,interaction}=fixture(aspect);
    const start=camera.position.clone(),rotation=camera.quaternion.clone();
    assert.equal(interaction.tryEnter(),true);
    for(let i=0;i<40;i++)interaction.apply(1/60);
    assert.equal(interaction.phase,"focused");assert.equal(gazebo.cursor.visible,true);
    const corner=new THREE.Vector3(.58,.36,0);gazebo.display.localToWorld(corner);corner.project(camera);
    assert.ok(corner.x>.7 && corner.x<=.93);assert.ok(corner.y>0 && corner.y<=.91);
    interaction.moveCursor(-10000,10000,1000,600);interaction.apply(1/60);
    assert.ok(gazebo.cursor.position.x>=-.58 && gazebo.cursor.position.y>=-.36);
    interaction.moveCursor(10000,-10000,1000,600);interaction.apply(1/60);
    assert.ok(gazebo.cursor.position.x<=.58 && gazebo.cursor.position.y<=.36);
    interaction.exit();for(let i=0;i<30;i++)interaction.apply(1/60);
    assert.equal(interaction.locked,false);assert.equal(gazebo.cursor.visible,false);
    assert.ok(camera.position.distanceTo(start)<1e-8);
    assert.ok(camera.quaternion.angleTo(rotation)<1e-7);
  });
}

test("cancelling the approach is continuous and pauses the rotating terminal",()=>{
  const {camera,gazebo,interaction}=fixture();
  assert.equal(interaction.tryEnter(),true);interaction.apply(.2);
  const position=camera.position.clone();const rotation=gazebo.terminal.rotation.y;
  gazebo.update(1,{x:1000,z:1000});assert.equal(gazebo.terminal.rotation.y,rotation);
  interaction.exit();interaction.apply(0);
  assert.ok(position.distanceTo(camera.position)<1e-8);
});

test("the pillar and monitor mount do not obscure the desktop's lower edge",()=>{
  const {camera,gazebo,interaction}=fixture();interaction.tryEnter();interaction.apply(1);
  const raycaster=new THREE.Raycaster();
  for(const x of [-.50,0,.50]) {
    const point=gazebo.display.localToWorld(new THREE.Vector3(x,-.345,0));
    raycaster.set(camera.position,point.sub(camera.position).normalize());
    const hits=raycaster.intersectObjects(gazebo.terminal.children,true);
    assert.ok(hits[0]?.object===gazebo.display || hits[0]?.object.name==="Barra de tarefas");
  }
});

test("cursor hotspot reaches the last screen pixel and immediately reverses at every edge",()=>{
  const {gazebo,interaction}=fixture();interaction.tryEnter();interaction.apply(1);
  for(const [dx,dy] of [[1,1],[-1,1],[-1,-1],[1,-1]]) {
    interaction.moveRelative(dx*100000,dy*100000,640);interaction.apply(0);
    const previous=gazebo.cursor.position.clone();
    assert.ok(Math.abs(previous.x-dx*(.58-.72/640/2))<1e-9);
    assert.ok(Math.abs(previous.y+dy*(.36-.72/640/2))<1e-9);
    for(const child of gazebo.cursor.children) {
      child.geometry.computeBoundingBox();
      const bounds=child.geometry.boundingBox.clone().translate(previous);
      if(dx===1)assert.ok(bounds.max.x>.58,"arrow body can extend past the right edge for shader clipping");
      if(dy===1)assert.ok(bounds.min.y<-.36,"arrow body can extend past the bottom edge for shader clipping");
    }
    interaction.moveRelative(-dx,-dy,640);
    assert.ok((gazebo.cursor.position.x-previous.x)*dx<0);
    assert.ok((gazebo.cursor.position.y-previous.y)*dy>0);
  }
});

test('right-click reaches the virtual desktop only in the focused monitor and exit dismisses its menu',()=>{
  const {gazebo,interaction}=fixture();assert.equal(interaction.contextMenu(),false);assert.equal(interaction.tryEnter(),true);assert.equal(interaction.contextMenu(),false);interaction.apply(1);assert.equal(interaction.contextMenu(),true);assert.ok(gazebo.apps.files.state.menu);interaction.exit();assert.equal(gazebo.apps.files.state.menu,null);assert.equal(interaction.contextMenu(),false);
});
