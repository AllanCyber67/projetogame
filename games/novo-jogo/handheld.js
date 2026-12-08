import * as THREE from "./vendor/three.module.js";
import { GPS, paintGPS, paintSkyIcon } from "./gps.js";
import { createPixelHands } from "./pixel-hands.js";
import { createViewmodelFollow } from "./viewmodel-follow.js";

export function createHandheld(camera) {
  const scene = new THREE.Scene();
  const viewCamera = new THREE.PerspectiveCamera(camera.fov, camera.aspect, 0.01, 4);
  scene.add(viewCamera);
  const aimRig = new THREE.Group();
  viewCamera.add(aimRig);
  const follow = createViewmodelFollow();
  const targetRotation = new THREE.Euler(0, 0, 0, "YXZ");
  const targetQuaternion = new THREE.Quaternion();
  const inverseCamera = new THREE.Quaternion();
  const ambient = new THREE.HemisphereLight(0xe7eddf, 0x293027, 1.3);
  const light = new THREE.DirectionalLight(0xfff3de, 1.5);
  light.position.set(-2, 3, 3);
  scene.add(ambient, light);
  const black = new THREE.MeshStandardMaterial({ color: 0x242b27, roughness: 0.75 });
  const pixelHands = createPixelHands();
  const bezel = new THREE.MeshBasicMaterial({ color: 0x090d0c, toneMapped: false });
  const silver = new THREE.MeshBasicMaterial({ color: 0x707970, toneMapped: false });

  function roundedBox(group, w, h, radius, depth, material, x, y, z) {
    const shape = new THREE.Shape();
    const left = -w / 2, bottom = -h / 2;
    shape.moveTo(left + radius, bottom);
    shape.lineTo(left + w - radius, bottom);
    shape.quadraticCurveTo(left + w, bottom, left + w, bottom + radius);
    shape.lineTo(left + w, bottom + h - radius);
    shape.quadraticCurveTo(left + w, bottom + h, left + w - radius, bottom + h);
    shape.lineTo(left + radius, bottom + h);
    shape.quadraticCurveTo(left, bottom + h, left, bottom + h - radius);
    shape.lineTo(left, bottom + radius);
    shape.quadraticCurveTo(left, bottom, left + radius, bottom);
    const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, {
      depth, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2, curveSegments: 6,
    }), material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  }
  function box(group, x, y, z, w, h, d, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    group.add(mesh);
  }
  function limb(group, a, b, r1, r2, material) {
    const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, from.distanceTo(to), 12), material);
    mesh.position.copy(from).add(to).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), from.clone().sub(to).normalize());
    group.add(mesh);
  }
  const alloy = new THREE.MeshStandardMaterial({ color: 0x626c64, roughness: 0.48, metalness: 0.55 });
  const bronze = new THREE.MeshStandardMaterial({ color: 0x897552, roughness: 0.4, metalness: 0.7 });
  const obsidian = new THREE.MeshStandardMaterial({ color: 0x182a30, roughness: 0.3, metalness: 0.7 });
  const cyan = new THREE.MeshBasicMaterial({ color: 0x74d8cf, toneMapped: false });
  const violet = new THREE.MeshBasicMaterial({ color: 0xb0a2db, toneMapped: false });
  function mesh(group, geometry, material, x = 0, y = 0, z = 0) {
    const item = new THREE.Mesh(geometry, material);
    item.position.set(x, y, z);
    group.add(item);
    return item;
  }
  function chassis(group, w, h, chamfer, depth, material, z) {
    const points = [[-w/2+chamfer,-h/2],[w/2-chamfer,-h/2],[w/2,-h/2+chamfer],
      [w/2,h/2-chamfer],[w/2-chamfer,h/2],[-w/2+chamfer,h/2],[-w/2,h/2-chamfer],[-w/2,-h/2+chamfer]];
    const shape = new THREE.Shape(points.map(([x,y]) => new THREE.Vector2(x,y)));
    return mesh(group, new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true,
      bevelSize: 0.004, bevelThickness: 0.003, bevelSegments: 2 }), material, 0, 0, z);
  }
  function makeDisplay(root, w, h, x, y, z, square = false, resolution = GPS.width) {
    const display = document.createElement("canvas");
    display.width = resolution;
    display.height = square ? resolution : GPS.height;
    const texture = new THREE.CanvasTexture(display);
    texture.magFilter = texture.minFilter = THREE.NearestFilter;
    texture.colorSpace = THREE.SRGBColorSpace;
    const screen = mesh(root, square ? new THREE.CircleGeometry(w / 2, 48) : new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }), x, y, z);
    return { display, texture, ctx: display.getContext("2d"), screen };
  }
  function tracker() {
    const root = new THREE.Group();
    root.name = "Radar circular · mão direita";
    aimRig.add(root);
    const grain = document.createElement("canvas");
    grain.width = grain.height = 128;
    const ctx = grain.getContext("2d");
    const pixels = ctx.createImageData(128, 128);
    let seed = 9473;
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      seed = Math.imul(seed, 1664525) + 1013904223 | 0;
      const noise = ((seed >>> 0) / 4294967296 - 0.5) * 18;
      const shade = 190 + noise + Math.sin(x * 0.11 + y * 0.08) * 8;
      const i = (y * 128 + x) * 4;
      pixels.data[i] = shade;pixels.data[i+1] = shade + 1;pixels.data[i+2] = shade - 6;pixels.data[i+3] = 255;
    }
    ctx.putImageData(pixels, 0, 0);
    const texture = new THREE.CanvasTexture(grain);
    texture.colorSpace = THREE.SRGBColorSpace;
    const metal = new THREE.MeshStandardMaterial({ map: texture, color: 0xf3f4e7, roughness: 0.82, metalness: 0.12 });
    const darkRim = new THREE.MeshStandardMaterial({ color: 0x24300d, roughness: 0.8, metalness: 0.15 });
    const casing = chassis(root, 0.42, 0.42, 0.014, 0.07, metal, -0.035);
    const uv = casing.geometry.attributes.uv;
    const position = casing.geometry.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (position.getX(i)+0.21)/0.42, (position.getY(i)+0.21)/0.42);
    const face = chassis(root, 0.408, 0.408, 0.01, 0.016, metal, 0.036);
    const faceUV = face.geometry.attributes.uv, facePosition = face.geometry.attributes.position;
    for (let i = 0; i < faceUV.count; i++) faceUV.setXY(i, (facePosition.getX(i)+0.204)/0.408, (facePosition.getY(i)+0.204)/0.408);
    const well = mesh(root, new THREE.CylinderGeometry(0.198,0.198,0.012,64),darkRim,0,0,0.056);
    well.rotation.x = Math.PI / 2;
    mesh(root,new THREE.TorusGeometry(0.191,0.008,8,80),darkRim,0,0,0.065);
    const panel = makeDisplay(root,0.37,0.37,0,0,0.07,true);
    panel.texture.magFilter = panel.texture.minFilter = THREE.LinearFilter;
    const lug = chassis(root,0.07,0.20,0.009,0.065,metal,-0.015);
    lug.position.x = 0.246;
    box(root,0.215,0,-0.012,0.022,0.17,0.07,black);
    pixelHands.attach(root,1,0,0,"radar");
    root.visible = false;
    return { root,...panel,raise:0,clock:1 };
  }
  function mechanism() {
    const root = new THREE.Group();
    root.name = "Mecanismo alienígena · duas mãos";
    aimRig.add(root);
    const hub=mesh(root,new THREE.CylinderGeometry(0.178,0.178,0.045,6),obsidian,0,0,-0.01);
    hub.rotation.x=Math.PI/2;
    mesh(root,new THREE.TorusGeometry(0.193,0.017,10,64),bronze);
    mesh(root,new THREE.TorusGeometry(0.236,0.007,8,64),obsidian,0,0,-0.01);
    const orbit = new THREE.Group();root.add(orbit);
    const inner = mesh(orbit,new THREE.TorusGeometry(0.16,0.009,8,64),alloy,0,0,0.055);
    inner.rotation.y=0.46;
    const second = mesh(orbit,new THREE.TorusGeometry(0.135,0.006,8,64),bronze,0,0,0.07);
    second.rotation.x=-0.55;
    for (let i=0;i<9;i++) {
      const a=i/9*Math.PI*2;
      const arc=mesh(root,new THREE.TorusGeometry(0.219,0.0025,6,12,0.38),i%3===0?violet:cyan,0,0,0.025);
      arc.rotation.z=a;
      const clasp=mesh(root,new THREE.BoxGeometry(0.035,0.066,0.055),obsidian,
        Math.cos(a)*0.232,Math.sin(a)*0.232,-0.004);
      clasp.rotation.z=a-Math.PI/2;
      mesh(root,new THREE.SphereGeometry(0.004,6,4),cyan,Math.cos(a)*0.235,Math.sin(a)*0.235,0.027);
    }
    for (const a of [Math.PI/2,Math.PI*7/6,Math.PI*11/6]) {
      const horn=mesh(root,new THREE.ConeGeometry(0.025,0.11,5),bronze,
        Math.cos(a)*0.283,Math.sin(a)*0.283,-0.008);
      horn.rotation.z=a-Math.PI/2;
    }
    const crystal=mesh(root,new THREE.IcosahedronGeometry(0.105,1),obsidian,0,0,0.04);
    const panel=makeDisplay(root,0.185,0.185,0,0,0.145,true,144);
    mesh(root,new THREE.TorusGeometry(0.097,0.003,6,48),cyan,0,0,0.146);
    for (const side of [-1,1]) {
      limb(root,[side*0.18,-0.02,-0.01],[side*0.31,-0.06,-0.01],0.018,0.02,alloy);
      roundedBox(root,0.065,0.22,0.018,0.075,black,side*0.31,-0.08,-0.045);
      for (let n=0;n<5;n++) box(root,side*0.31,-0.15+n*0.035,0.033,0.066,0.007,0.007,bronze);
      const cable=new THREE.CatmullRomCurve3([new THREE.Vector3(side*0.12,-0.13,-0.02),
        new THREE.Vector3(side*0.21,-0.23,-0.03),new THREE.Vector3(side*0.30,-0.14,-0.04)]);
      mesh(root,new THREE.TubeGeometry(cable,20,0.008,6,false),bronze);
      pixelHands.attach(root, side, side * 0.31, -0.08);
    }
    root.visible=false;
    return { root,...panel,raise:0,clock:1,orbit,crystal };
  }
  const gps=tracker(), artifact=mechanism();
  let equipped=null,lastNight=false;
  function paint(device, player, heading, elapsed, night) {
    if (device===gps) paintGPS(device.ctx,player,heading,elapsed,night);
    else {
      const ctx=device.ctx;
      ctx.fillStyle=night?"#07131c":"#102329";
      ctx.fillRect(0,0,device.display.width,device.display.height);
      ctx.strokeStyle=night?"#536686":"#517e77";
      for (const radius of [51,60,66]) {
        ctx.beginPath();ctx.arc(device.display.width/2,device.display.height/2,radius,0,Math.PI*2);ctx.stroke();
      }
      for (let i=0;i<16;i++) {
        const a=i/16*Math.PI*2;
        ctx.fillStyle=i%3===0?"#b9c1ac":"#517e77";
        ctx.fillRect(Math.round(device.display.width/2+Math.cos(a)*58),Math.round(device.display.height/2+Math.sin(a)*58),2,3);
      }
      paintSkyIcon(ctx,device.display.width/2,device.display.height/2,night,2.8);
    }
    device.texture.needsUpdate=true;
  }
  paint(gps,camera.position,camera.rotation.y,0,false);
  paint(artifact,camera.position,camera.rotation.y,0,false);
  return {
    handsReady: pixelHands.ready,
    get gpsOpen(){return equipped==="gps";},
    get artifactOpen(){return equipped==="artifact";},
    get movementRestricted(){return equipped==="artifact"||artifact.raise>0.12;},
    gpsDisplay:gps.display,
    artifactDisplay:artifact.display,
    toggleGPS(){equipped=equipped==="gps"?null:"gps";gps.clock=1;},
    toggleArtifact(){equipped=equipped==="artifact"?null:"artifact";artifact.clock=1;},
    close(){equipped=null;},
    update(seconds,elapsed,aspect,player=camera.position,heading=camera.rotation.y,state={}) {
      const pose = follow.update(seconds, heading, camera.rotation.x);
      targetRotation.set(pose.pitch, pose.yaw, 0);
      targetQuaternion.setFromEuler(targetRotation);
      inverseCamera.copy(camera.quaternion).invert();
      aimRig.quaternion.copy(inverseCamera).multiply(targetQuaternion);
      if(viewCamera.aspect!==aspect){viewCamera.aspect=aspect;viewCamera.updateProjectionMatrix();}
      const darkness=state.darkness??0;
      pixelHands.update(darkness);
      ambient.intensity=1.3*(1-darkness*0.85);light.intensity=1.5*(1-darkness*0.9);
      if(lastNight!==!!state.night){gps.clock=artifact.clock=1;lastNight=!!state.night;}
      for(const device of [gps,artifact]) {
        const other=device===gps?artifact:gps;
        const selected=equipped===(device===gps?"gps":"artifact");
        const target=selected&&other.raise<0.12?1:0;
        device.raise+=(target-device.raise)*(1-Math.exp(-seconds*11));
        if(Math.abs(device.raise-target)<0.0005)device.raise=target;
        device.root.visible=device.raise>0;
        const lift=device.raise*device.raise*(3-2*device.raise);
        const scale=device===gps?Math.min(1,Math.max(0.68,aspect/0.92)):Math.min(1,aspect/1.02);
        device.root.scale.setScalar(scale);
        const sway=device===gps?Math.sin((state.walkPhase??0)*2)*0.004*Math.min(1,(state.speed??0)/6.8):0;
        const gpsX=-0.015;
        device.root.position.set(device===gps?gpsX*scale:0,-0.9+lift*(device===gps?0.875:0.75)+sway,-0.62);
        device.root.rotation.set(-0.55*(1-lift)+(device===gps?0.015:0.06),device===gps?-0.025:0,device===gps?-0.005:0);
        if(selected){device.clock+=seconds;if(device.clock>=0.05){paint(device,player,heading,elapsed,lastNight);device.clock%=0.05;}}
      }
      artifact.orbit.rotation.z=elapsed*0.12;
      artifact.orbit.rotation.y=Math.sin(elapsed*0.5)*0.15;
      artifact.crystal.rotation.y=elapsed*0.2;
    },
    render(renderer){
      if(!gps.root.visible&&!artifact.root.visible)return;
      const autoClear=renderer.autoClear;renderer.autoClear=false;renderer.clearDepth();
      renderer.render(scene,viewCamera);renderer.autoClear=autoClear;
    },
  };
}
