import * as THREE from "./vendor/three.module.js";
import { GPS, paintGPS } from "./gps.js";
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

  function box(group, x, y, z, w, h, d, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    group.add(mesh);
  }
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
  const gps=tracker();
  // One authored cutout preserves the reference grip, hardware and perspective.
  // Do not reconstruct its hands from mirrored pieces or rotate the artwork.
  const carryRig=new THREE.Group();carryRig.name="Maleta da ANTENA · composição de referência";aimRig.add(carryRig);
  let carryTexture;
  const carryReady=new Promise((resolve,reject)=>{
    carryTexture=new THREE.TextureLoader().load(new URL("./assets/antenna-case-held.png",import.meta.url).href,resolve,undefined,()=>reject(new Error("Não foi possível carregar a maleta.")));
  });
  carryTexture.colorSpace=THREE.SRGBColorSpace;carryTexture.minFilter=carryTexture.magFilter=THREE.NearestFilter;carryTexture.generateMipmaps=false;
  const carryMaterial=new THREE.MeshBasicMaterial({map:carryTexture,transparent:true,alphaTest:.05,depthWrite:false,toneMapped:false});
  const carrySprite=new THREE.Mesh(new THREE.PlaneGeometry(1,1),carryMaterial);carrySprite.name="Maleta e duas mãos · sprite completo";carryRig.add(carrySprite);
  carryRig.visible=false;let carrying=false,carryRaise=0;
  let equipped=false,lastNight=false;
  function paint(player,heading,elapsed,night) {
    paintGPS(gps.ctx,player,heading,elapsed,night);
    gps.texture.needsUpdate=true;
  }
  paint(camera.position,camera.rotation.y,0,false);
  return {
    handsReady:Promise.all([pixelHands.ready,carryReady]),
    get gpsOpen(){return equipped;},
    setCarryCase(value){carrying=value;if(value)equipped=false;},
    gpsDisplay:gps.display,
    toggleGPS(){if(carrying)return;equipped=!equipped;gps.clock=1;},
    close(){equipped=false;},
    update(seconds,elapsed,aspect,player=camera.position,heading=camera.rotation.y,state={}) {
      const pose=follow.update(seconds,heading,camera.rotation.x,carrying||carryRaise>.05);
      targetRotation.set(pose.pitch,pose.yaw,0);targetQuaternion.setFromEuler(targetRotation);
      inverseCamera.copy(camera.quaternion).invert();aimRig.quaternion.copy(inverseCamera).multiply(targetQuaternion);
      if(viewCamera.aspect!==aspect){viewCamera.aspect=aspect;viewCamera.updateProjectionMatrix();}
      const darkness=state.darkness??0;
      pixelHands.update(darkness);
      gps.screen.material.color.setScalar(1-darkness*.92);
      ambient.intensity=1.3*(1-darkness*.93);light.intensity=1.5*(1-darkness*.97);
      if(lastNight!==!!state.night){gps.clock=1;lastNight=!!state.night;}
      const carryTarget=carrying?1:0;carryRaise+=(carryTarget-carryRaise)*(1-Math.exp(-seconds*6.5));if(Math.abs(carryRaise-carryTarget)<.0005)carryRaise=carryTarget;
      carryRig.visible=carryRaise>0;
      const carryLift=carryRaise*carryRaise*(3-2*carryRaise);
      const visibleHeight=2*Math.tan(THREE.MathUtils.degToRad(viewCamera.fov/2));
      const spriteWidth=visibleHeight*Math.min(1.15,aspect*(aspect<1?.94:.60));
      const spriteHeight=spriteWidth*(carryTexture.image?.height??865)/(carryTexture.image?.width??1818);
      carrySprite.scale.set(spriteWidth,spriteHeight,1);
      carryMaterial.color.setRGB(1-darkness*.96,1-darkness*.95,1-darkness*.93);
      const carrySway=Math.sin((state.walkPhase??0)*.55)*.006*Math.min(1,(state.speed??0)/2.05);
      carryRig.position.set(0,-visibleHeight*.50+spriteHeight/2-(1-carryLift)*visibleHeight*.65+carrySway,-1);
      carryRig.rotation.set(0,0,Math.sin((state.walkPhase??0)*.35)*.003);
      const target=equipped?1:0;
      gps.raise+=(target-gps.raise)*(1-Math.exp(-seconds*11));
      if(Math.abs(gps.raise-target)<.0005)gps.raise=target;
      gps.root.visible=gps.raise>0;
      const lift=gps.raise*gps.raise*(3-2*gps.raise),scale=Math.min(1,Math.max(.68,aspect/.92));
      gps.root.scale.setScalar(scale);
      const sway=Math.sin((state.walkPhase??0)*2)*.004*Math.min(1,(state.speed??0)/6.8);
      gps.root.position.set(-.015*scale,-.9+lift*.875+sway,-.62);
      gps.root.rotation.set(-.55*(1-lift)+.015,-.025,-.005);
      if(equipped){gps.clock+=seconds;if(gps.clock>=.05){paint(player,heading,elapsed,lastNight);gps.clock%=.05;}}
    },
    render(renderer){
      if(!gps.root.visible&&!carryRig.visible)return;
      const autoClear=renderer.autoClear;renderer.autoClear=false;renderer.clearDepth();
      renderer.render(scene,viewCamera);renderer.autoClear=autoClear;
    },
  };
}
