import {createWindRibbon} from './wind-ribbon.js';
import * as THREE from "./vendor/three.module.js";
import { createDesktopApps } from "./terminal-apps.js";
import { createTerminalCursor } from "./terminal-cursor.js";
import { createTaskbar } from "./terminal-desktop.js";
import { footprintContact } from "./world-motion.js";

import {GAZEBO} from "./landmarks.js";
export {GAZEBO};

// Rotation follows the shortest arc, eases into alignment and has a deliberately
// slow top speed. Walking past the center or leaving the garden never snaps it.
export function createTerminalTracking(initialYaw = 0) {
  let yaw = initialYaw;
  return {
    update(seconds, player) {
      const dx = player.x - GAZEBO.x, dz = player.z - GAZEBO.z;
      const distance = Math.hypot(dx, dz);
      if (distance > GAZEBO.trackingRadius || distance < .6) return yaw;
      const target = Math.atan2(dx, dz);
      const delta = Math.atan2(Math.sin(target-yaw), Math.cos(target-yaw));
      const dt = Math.max(0, seconds);
      const turn = delta * (1 - Math.exp(-dt * 1.6));
      yaw += THREE.MathUtils.clamp(turn, -.42*dt, .42*dt);
      return yaw;
    },
  };
}

export function createGazebo(scene, screenCanvas = document.createElement("canvas")) {
  const group = new THREE.Group();
  group.name = "Gazebo antigo · jardim circular";
  group.position.set(GAZEBO.x, GAZEBO.height, GAZEBO.z);
  const colliders = [];
  const stone = new THREE.MeshStandardMaterial({ color: 0xc9bea1, roughness: .94 });
  const worn = new THREE.MeshStandardMaterial({ color: 0xa99f7f, roughness: 1 });
  const lightStone = new THREE.MeshStandardMaterial({ color: 0xd9cdb0, roughness: .88 });
  const moss = new THREE.MeshStandardMaterial({ color: 0x596b35, roughness: 1 });
  const bronze = new THREE.MeshStandardMaterial({ color: 0x555c45, metalness: .45, roughness: .7 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x243c36, metalness: .35, roughness: .55 });
  const vineMaterial = new THREE.MeshStandardMaterial({ color: 0x46502b, roughness: 1 });
  function mesh(parent, name, geometry, material, x=0, y=0, z=0) {
    const object = new THREE.Mesh(geometry,material);
    object.name=name;
    object.position.set(x,y,z);
    object.castShadow=object.receiveShadow=true;
    parent.add(object);
    return object;
  }
  function cylinder(parent,name,top,bottom,height,x,y,z,material=stone,segments=24) {
    return mesh(parent,name,new THREE.CylinderGeometry(top,bottom,height,segments),material,x,y,z);
  }
  function ring(parent,name,radius,tube,y,material=stone) {
    const object=mesh(parent,name,new THREE.TorusGeometry(radius,tube,6,80),material,0,y,0);
    object.rotation.x=Math.PI/2;
    return object;
  }
  function curve(parent,name,points,radius,material=stone,segments=32) {
    return mesh(parent,name,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),segments,radius,5,false),material);
  }
  function solid(x,z,w,d,bottom,top,walkable=false) {
    colliders.push({minX:GAZEBO.x+x-w/2,maxX:GAZEBO.x+x+w/2,
      minZ:GAZEBO.z+z-d/2,maxZ:GAZEBO.z+z+d/2,bottom:bottom+GAZEBO.height,top:top+GAZEBO.height,walkable});
  }
  let seed=48713;
  function random(){seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296;}

  // Only the building has a stone foundation. Its surroundings remain grass.
  cylinder(group,"Fundação circular elevada",4.15,4.18,.78,0,-.51,0,worn,80);
  cylinder(group,"Piso circular de pedra",4.15,4.15,.12,0,-.06,0,stone,80);
  ring(group,"Junta de alvenaria",4.16,.012,-.32,moss);
  ring(group,"Junta de alvenaria",4.17,.012,-.61,moss);
  colliders.push({x:GAZEBO.x,z:GAZEBO.z,radius:GAZEBO.radius,bottom:0,top:GAZEBO.height,walkable:true});
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
    const flight=new THREE.Group();flight.name="Escada de pedra";group.add(flight);
    for(let step=0;step<6;step++) {
      const height=GAZEBO.height*(step+1)/6;
      const distance=3.88+(6-step-.5)*.38;
      const w=dx?.38:2.6,d=dz?.38:2.6;
      mesh(flight,"Degrau",new THREE.BoxGeometry(w,height,d),stone,dx*distance,height/2-GAZEBO.height,dz*distance);
      mesh(flight,"Borda desgastada",new THREE.BoxGeometry(dx?.045:2.6,.012,dz?.045:2.6),worn,dx*distance,height-GAZEBO.height+.003,dz*distance);
      solid(dx*distance,dz*distance,w,d,-GAZEBO.height,height-GAZEBO.height,true);
    }
  }
  // Weathered paving and moss are confined to the raised circular floor.
  const rim=mesh(group,"Vestígio circular de pedra",new THREE.RingGeometry(3.7,4.15,64),worn,0,.018,0);
  rim.rotation.x=-Math.PI/2;rim.material.side=THREE.DoubleSide;
  for(let i=0;i<34;i++) {
    const angle=random()*Math.PI*2, radius=1.35+random()*2.4;
    const paver=mesh(group,"Laje entre a grama",new THREE.CylinderGeometry(.26+random()*.2,.32,.035,5),i%4===0?moss:worn,
      Math.cos(angle)*radius,.012,Math.sin(angle)*radius);
    paver.rotation.y=random()*Math.PI;
  }

  const columns=[],windRibbons=[];let windElapsed=0;
  for(let i=0;i<8;i++) {
    const angle=Math.PI/8+i*Math.PI/4;
    const x=Math.sin(angle)*3.65,z=Math.cos(angle)*3.65;
    columns.push(new THREE.Vector3(x,2.16,z));
    cylinder(group,"Base circular da coluna",.43,.49,.14,x,.07,z,worn);
    cylinder(group,"Plinto moldurado",.35,.40,.12,x,.19,z,lightStone);
    cylinder(group,"Coluna antiga",.205,.25,2.78,x,1.64,z);
    for(let flute=0;flute<12;flute++) {
      const a=flute*Math.PI/6;
      cylinder(group,"Canelura",.025,.03,2.48,x+Math.sin(a)*.222,1.64,z+Math.cos(a)*.222,lightStone,5);
    }
    for(const [y,r] of [[.3,.3],[3.02,.29],[3.12,.35],[3.24,.44]])
      cylinder(group,"Moldura do capitel",r,r,.1,x,y,z,y>3.1?lightStone:worn);
    solid(x,z,.7,.7,0,3.35);
    const tie=ring(group,"Laço de fixação da fita",.245,.012,2.82,bronze);tie.position.x=x;tie.position.z=z;
    const ribbon=createWindRibbon(group,{length:.82,width:.10,phase:i*.73});ribbon.root.position.set(x+Math.sin(angle)*.26,2.82,z+Math.cos(angle)*.26);windRibbons.push(ribbon);
  }
  for(let i=0;i<8;i++) {
    const start=columns[i],end=columns[(i+1)%8];
    const points=[];
    for(let j=0;j<=18;j++) {
      const t=j/18;
      points.push(new THREE.Vector3().lerpVectors(start,end,t).add(new THREE.Vector3(0,Math.sin(t*Math.PI)*1.02,0)));
    }
    curve(group,"Arco de pedra",points,.115,lightStone);
    // Small carved ribs between the arch and the circular cornice.
    for(let j=2;j<17;j+=2) {
      const base=points[j];
      curve(group,"Relevo sobre o arco",[base,new THREE.Vector3(base.x,3.4,base.z)],.025,worn,1);
    }
  }
  // Open center under the dome; the cornice is an annulus, not a solid ceiling.
  const bandMaterial=stone.clone();bandMaterial.side=THREE.DoubleSide;
  mesh(group,"Entablamento circular",new THREE.CylinderGeometry(3.96,3.96,.25,80,1,true),bandMaterial,0,3.43,0);
  ring(group,"Cornija inferior",3.94,.09,3.3,worn);
  ring(group,"Cornija superior",4.03,.10,3.58,lightStone);

  // A patinated domed canopy with exposed pale ribs and climbing foliage.
  const roofMaterial=new THREE.MeshStandardMaterial({color:0x707c59,roughness:.95,side:THREE.DoubleSide});
  const dome=mesh(group,"Cúpula envelhecida",new THREE.SphereGeometry(3.94,48,16,0,Math.PI*2,0,Math.PI/2),roofMaterial,0,3.55,0);
  dome.scale.y=.49;
  for(let i=0;i<16;i++) {
    const a=i*Math.PI/8,points=[];
    for(let j=0;j<=20;j++) {
      const t=j/20*Math.PI/2;
      points.push(new THREE.Vector3(Math.sin(a)*4.02*Math.sin(t),3.56+1.99*Math.cos(t),Math.cos(a)*4.02*Math.sin(t)));
    }
    curve(group,"Nervura da cúpula",points,.044,lightStone);
  }
  for(const t of [.38,.70,1.04,1.34])ring(group,"Treliça da cúpula",4.02*Math.sin(t),.032,3.56+1.99*Math.cos(t),lightStone);
  cylinder(group,"Pinha ornamental",.04,.18,.4,0,5.64,0,lightStone,8);

  // All leaves share one instanced draw call. Clusters follow real stems rather
  // than an evenly scattered green coating, leaving some old stone exposed.
  const leaves=[];
  function foliage(point,count,spread=.22) {
    for(let i=0;i<count;i++)leaves.push({position:point.clone().add(new THREE.Vector3((random()-.5)*spread,(random()-.5)*spread,(random()-.5)*spread)),scale:.09+random()*.14,angle:random()*Math.PI*2});
  }
  for(let i=0;i<8;i++) {
    if(i===2)continue;
    const col=columns[i],points=[];
    const turns=2.2+random();
    for(let j=0;j<=30;j++) {
      const t=j/30,a=t*Math.PI*2*turns+i;
      const point=new THREE.Vector3(col.x+Math.sin(a)*.29,.08+t*3.6,col.z+Math.cos(a)*.29);
      points.push(point);foliage(point,j<8?3:5,.28);
    }
    curve(group,"Trepadeira na coluna",points,.025,vineMaterial);
    // Branches spread from the columns over the roof in irregular meridians.
    for(let branch=0;branch<3;branch++) {
      const points=[],a=Math.atan2(col.x,col.z)+(branch-1)*.28;
      for(let j=0;j<=25;j++) {
        const t=j/25*1.42;
        const radius=4.08*Math.cos(t),angle=a+Math.sin(t*3+i)*.12;
        const point=new THREE.Vector3(Math.sin(angle)*radius,3.61+2.02*Math.sin(t),Math.cos(angle)*radius);
        points.push(point);foliage(point,5,.38);
      }
      curve(group,"Ramo sobre a cúpula",points,.022,vineMaterial);
    }
    const next=columns[(i+1)%8];
    const hanging=[];
    for(let j=0;j<=16;j++) {
      const t=j/16,point=new THREE.Vector3().lerpVectors(col,next,t);
      point.y=3.48-Math.sin(t*Math.PI)*(.4+((i%3)*.25));
      hanging.push(point);foliage(point,4,.25);
    }
    curve(group,"Hera pendente",hanging,.018,vineMaterial);
  }
  const leafGeometry=new THREE.BufferGeometry();
  leafGeometry.setAttribute("position",new THREE.Float32BufferAttribute([0,-.5,0,-.43,-.05,.08,-.3,.32,0,0,.65,0,.3,.32,0,.43,-.05,.08,0,0,.11],3));
  leafGeometry.setIndex([6,0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0]);leafGeometry.computeVertexNormals();
  const leafMaterial=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.92,side:THREE.DoubleSide});
  const ivy=new THREE.InstancedMesh(leafGeometry,leafMaterial,leaves.length);
  ivy.name="Folhas de hera";ivy.castShadow=ivy.receiveShadow=true;
  const dummy=new THREE.Object3D(),color=new THREE.Color();
  leaves.forEach((leaf,index)=>{
    dummy.position.copy(leaf.position);dummy.rotation.set(random()*2,leaf.angle,(random()-.5)*2);
    dummy.scale.set(leaf.scale,leaf.scale*1.3,leaf.scale);dummy.updateMatrix();ivy.setMatrixAt(index,dummy.matrix);
    color.setHSL(.21+random()*.07,.35+random()*.25,.12+random()*.15);ivy.setColorAt(index,color);
  });
  group.add(ivy);

  // The round plinth stays on the ground; pillar and computer rotate above it.
  cylinder(group,"Base redonda do computador",.64,.72,.12,0,.06,0,worn,48);
  ring(group,"Aro da base",.54,.035,.14,bronze);
  const terminal=new THREE.Group();terminal.name="Pilar giratório do computador";terminal.position.y=.14;group.add(terminal);
  cylinder(terminal,"Pé do pilar",.34,.46,.15,0,.075,0,lightStone);
  cylinder(terminal,"Pilar de pedra",.25,.3,.72,0,.51,0,stone);
  for(let i=0;i<12;i++) {
    const a=i*Math.PI/6;
    cylinder(terminal,"Canelura do pilar",.02,.024,.56,Math.sin(a)*.27,.51,Math.cos(a)*.27,lightStone,5);
  }
  cylinder(terminal,"Capitel do suporte",.38,.31,.14,0,.93,0,lightStone);
  cylinder(terminal,"Junta giratória",.22,.22,.08,0,1.04,0,bronze);
  mesh(terminal,"Encaixe do monitor",new THREE.BoxGeometry(.18,.12,.10),bronze,0,1.10,-.03);
  const screenRig=new THREE.Group();screenRig.position.set(0,1.48,0);screenRig.rotation.x=-.10;terminal.add(screenRig);
  mesh(screenRig,"Computador",new THREE.BoxGeometry(1.2,.76,.16),dark);
  screenCanvas.width=1024;screenCanvas.height=640;
  const ctx=screenCanvas.getContext("2d");
  ctx.fillStyle="#397ad6";ctx.fillRect(0,0,1024,640);
  const texture=new THREE.CanvasTexture(screenCanvas);texture.colorSpace=THREE.SRGBColorSpace;
  const display=new THREE.Mesh(new THREE.PlaneGeometry(1.16,.72),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));
  display.name="Área de trabalho do terminal";
  display.position.z=.081;screenRig.add(display);
  if(typeof document!=="undefined") {
    new THREE.TextureLoader().load(new URL("./assets/terminal-wallpaper.png",import.meta.url).href,wallpaper=>{
      wallpaper.colorSpace=THREE.SRGBColorSpace;
      display.material.map=wallpaper;display.material.needsUpdate=true;texture.dispose();
    });
  }
  const apps=createDesktopApps(display,typeof document!=="undefined"?document.createElement("canvas"):screenCanvas);apps.setViewed(false);apps.update();
  const cursor=createTerminalCursor();display.add(cursor);
  const taskbar=createTaskbar(display,typeof document!=="undefined"?document.createElement("canvas"):screenCanvas);
  taskbar.update();
  const tracking=createTerminalTracking();
  solid(0,0,1.4,1.4,0,2.02);
  solid(0,0,8,8,3.4,5.7);
  scene.add(group);
  return {group,colliders,terminal,display,cursor,apps,windRibbons,update(seconds,player,gameTime,wind){windElapsed+=seconds;for(const ribbon of windRibbons)ribbon.update(seconds,windElapsed,wind);apps.update(gameTime,seconds);taskbar.update(gameTime,apps.runningApps,apps.session.snapshot.unread);if(!terminal.userData.focused)terminal.rotation.y=tracking.update(seconds,player);}};
}

export function getSupportHeight(x,z,feet,colliders) {
  let height=0;
  for(const surface of colliders) {
    if(surface.walkable && surface.top<=feet+.201 && footprintContact({x,z},surface).depth>=-1e-6)height=Math.max(height,surface.top);
  }
  return height;
}
