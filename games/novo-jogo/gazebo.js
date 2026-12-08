import * as THREE from "./vendor/three.module.js";
import { FIELD } from "./world-motion.js";

export const GAZEBO = Object.freeze({ x: FIELD.spawnX + 13, z: FIELD.spawnZ - 21, halfSize: 4, height: 0.9, steps: 6, stepDepth: 0.38, stairWidth: 2.6 });

export function createGazebo(scene, screenCanvas = document.createElement("canvas")) {
  const group = new THREE.Group();
  group.name = "Pavilhão elevado · terminal central";
  group.position.set(GAZEBO.x, 0, GAZEBO.z);
  const colliders = [];
  const concrete = new THREE.MeshStandardMaterial({ color: 0xb8b7a7, roughness: 0.85 });
  const edge = new THREE.MeshStandardMaterial({ color: 0x777f79, roughness: 0.7 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x243b3e, metalness: 0.65, roughness: 0.35 });
  const roof = new THREE.MeshStandardMaterial({ color: 0x354b4c, metalness: 0.5, roughness: 0.48 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x8aada4, metalness: 0.65, roughness: 0.3 });
  const glow = new THREE.MeshStandardMaterial({ color: 0x90e8dd, emissive: 0x4ecbbc, emissiveIntensity: 1.2, roughness: 0.35 });
  function box(name, x, y, z, w, h, d, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
  function solid(x, z, w, d, bottom, top, walkable = false) {
    colliders.push({ minX: GAZEBO.x+x-w/2, maxX: GAZEBO.x+x+w/2,
      minZ: GAZEBO.z+z-d/2, maxZ: GAZEBO.z+z+d/2, bottom, top, walkable });
  }
  const apron = new THREE.Mesh(new THREE.CircleGeometry(7.5, 64),
    new THREE.MeshStandardMaterial({ color: 0x727661, roughness: 1 }));
  apron.rotation.x = -Math.PI/2;
  apron.position.y = 0.012;
  apron.receiveShadow = true;
  group.add(apron);
  box("Fundação",0,.39,0,8,.78,8,edge);
  box("Piso elevado",0,.84,0,8,.12,8,concrete);
  solid(0,0,8,8,0,GAZEBO.height,true);
  // Four identical stair flights, with physical treads matching every mesh.
  for (let direction=0; direction<4; direction++) {
    const horizontal = direction%2===1;
    const sign = direction<2 ? 1 : -1;
    for(let step=0;step<GAZEBO.steps;step++) {
      const height=GAZEBO.height*(step+1)/GAZEBO.steps;
      const distance=4+(GAZEBO.steps-step-.5)*GAZEBO.stepDepth;
      const x=horizontal?sign*distance:0, z=horizontal?0:sign*distance;
      const w=horizontal?GAZEBO.stepDepth:GAZEBO.stairWidth;
      const d=horizontal?GAZEBO.stairWidth:GAZEBO.stepDepth;
      box("Degrau",x,height/2,z,w,height,d,concrete);
      solid(x,z,w,d,0,height,true);
      box("Borda do degrau",x,height+.002,z,horizontal?.035:w,.008,horizontal?d:.035,edge);
    }
  }
  // Corner posts leave all four entrances open.
  for(const x of [-3.55,3.55]) for(const z of [-3.55,3.55]) {
    box("Sapata",x,1.0,z,.62,.2,.62,edge);
    box("Coluna",x,2.42,z,.25,3.04,.25,metal);
    box("Capitel",x,3.86,z,.55,.16,.55,trim);
    solid(x,z,.45,.45,.9,3.94);
    for (const axis of [0,1]) {
      const railX=axis?x:x*.70, railZ=axis?z*.70:z;
      box("Guarda-corpo",railX,1.78,railZ,axis?.09:1.85,.09,axis?1.85:.09,metal);
      solid(railX,railZ,axis?.09:1.85,axis?1.85:.09,.9,1.84);
    }
  }
  for (const sign of [-1,1]) {
    box("Viga",0,3.93,sign*3.55,7.6,.22,.24,metal);
    box("Viga",sign*3.55,3.93,0,.24,.22,7.6,metal);
  }
  box("Forro da cobertura",0,4.02,0,9.7,.12,9.7,edge);
  const canopy=new THREE.Mesh(new THREE.ConeGeometry(7.07,1.2,4),roof);
  canopy.rotation.y=Math.PI/4;
  canopy.position.y=4.65;
  canopy.castShadow=true;
  canopy.name="Cobertura de quatro águas";
  group.add(canopy);
  for(const sign of [-1,1]) {
    box("Friso da cobertura",0,4.09,sign*4.9,9.85,.12,.1,metal);
    box("Friso da cobertura",sign*4.9,4.09,0,.1,.12,9.85,metal);
    box("Iluminação sob a cobertura",sign*2.8,3.945,0,.045,.025,5.8,glow);
  }
  // A freestanding terminal: compact pedestal, angled spine and integrated controls.
  const terminal=new THREE.Group();
  terminal.name="Computador no suporte futurista";
  terminal.position.y=GAZEBO.height;
  group.add(terminal);
  function part(geometry,material,x,y,z) {
    const mesh=new THREE.Mesh(geometry,material);
    mesh.position.set(x,y,z);
    mesh.castShadow=mesh.receiveShadow=true;
    terminal.add(mesh);
    return mesh;
  }
  part(new THREE.CylinderGeometry(.44,.58,.12,6),metal,0,.06,0);
  part(new THREE.CylinderGeometry(.19,.34,.82,6),metal,0,.52,0);
  part(new THREE.CylinderGeometry(.25,.22,.055,6),glow,0,.32,0);
  const spine=part(new THREE.BoxGeometry(.3,.56,.25),trim,0,.95,-.08);
  spine.rotation.x=-.24;
  const screenRig=new THREE.Group();
  screenRig.position.set(0,1.35,0);
  screenRig.rotation.x=-.15;
  terminal.add(screenRig);
  const casing=new THREE.Mesh(new THREE.BoxGeometry(1.32,.88,.16),metal);
  casing.castShadow=true;
  screenRig.add(casing);
  screenCanvas.width=512;screenCanvas.height=320;
  const ctx=screenCanvas.getContext("2d");
  ctx.fillStyle="#081d25";ctx.fillRect(0,0,512,320);
  ctx.strokeStyle="#24515c";ctx.lineWidth=1;
  for(let i=16;i<512;i+=24){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,320);ctx.stroke();}
  for(let i=16;i<320;i+=24){ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(512,i);ctx.stroke();}
  ctx.strokeStyle="#71ded3";ctx.lineWidth=3;
  for(const radius of [45,75,108]) {ctx.beginPath();ctx.arc(256,160,radius,0,Math.PI*2);ctx.stroke();}
  ctx.fillStyle="#b5fff0";ctx.fillRect(251,155,10,10);
  ctx.font="16px monospace";ctx.fillText("FIELD / TERMINAL 01",20,28);
  ctx.fillStyle="#70b9b4";ctx.font="12px monospace";ctx.fillText("SYSTEM ONLINE",20,300);
  const texture=new THREE.CanvasTexture(screenCanvas);texture.colorSpace=THREE.SRGBColorSpace;
  const display=new THREE.Mesh(new THREE.PlaneGeometry(1.16,.72),new THREE.MeshBasicMaterial({map:texture}));
  display.position.z=.081;screenRig.add(display);
  const controls=part(new THREE.BoxGeometry(.68,.08,.26),metal,0,.87,.24);
  controls.rotation.x=.18;
  for(let i=0;i<4;i++)part(new THREE.BoxGeometry(.09,.012,.055),i===0?glow:trim,-.2+i*.13,.92,.28);
  solid(0,0,1.35,.9,.9,2.72);
  // The ceiling prevents jumping through the roof.
  solid(0,0,9.7,9.7,3.96,5.25);
  const lamp=new THREE.PointLight(0x8ce4d9,4,7,2);
  lamp.position.set(0,3.7,0);group.add(lamp);
  scene.add(group);
  return {group,colliders};
}

// Highest reachable tread below the feet, never snapping a player onto the deck
// from the grass beside its vertical edge.
export function getSupportHeight(x,z,feet,colliders) {
  let height=0;
  for(const surface of colliders) {
    if(surface.walkable && surface.top<=feet+.201 && x>=surface.minX && x<=surface.maxX && z>=surface.minZ && z<=surface.maxZ) height=Math.max(height,surface.top);
  }
  return height;
}
