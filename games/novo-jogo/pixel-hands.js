import {paintCaseHand} from "./case-hands.js";
import * as THREE from "./vendor/three.module.js";

// Authored grip and radar-support sprites. The PNGs stay intact; each region is sampled
// into a small logical canvas at load time, exactly like a 2D game's sprite atlas.
const POSES = {
  case: {pixels:[72,128],width:.29,anchor:[.34,.36],procedural:true},
  grip: { region: [74, 51, 551, 2121], pixels: [48, 184], width: 0.125, anchor: [0.43, 0.18], source: "./assets/hand-grip-pixel.png" },
  radar: { region: [0, 0, 1070, 1470], pixels: [128, 176], width: 0.6985, anchor: [487.5 / 1070, 542.5 / 1470], source: "./assets/radar-support-hand.png" },
};

export function createPixelHands() {
  const materials = [];
  const textures = {};
  for (const [name, pose] of Object.entries(POSES)) {
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = pose.pixels;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.magFilter = texture.minFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    const armCanvas = document.createElement("canvas");
    armCanvas.width = canvas.width;
    armCanvas.height = 24;
    const armTexture = new THREE.CanvasTexture(armCanvas);
    armTexture.colorSpace = THREE.SRGBColorSpace;
    armTexture.magFilter = armTexture.minFilter = THREE.NearestFilter;
    armTexture.generateMipmaps = false;
    armTexture.wrapT = THREE.RepeatWrapping;
    armTexture.repeat.y = 0.8 / (pose.width / canvas.width * armCanvas.height);
    textures[name] = { texture, canvas, armTexture, armCanvas };
  }
  const ready = Promise.all(Object.entries(POSES).map(([name, pose]) => new Promise((resolve, reject) => {
    if(pose.procedural){
      const {canvas,texture,armTexture,armCanvas}=textures[name];paintCaseHand(canvas.getContext("2d"));texture.needsUpdate=true;
      const arm=armCanvas.getContext("2d");arm.imageSmoothingEnabled=false;arm.drawImage(canvas,0,canvas.height-2,canvas.width,1,0,0,armCanvas.width,24);armTexture.needsUpdate=true;resolve();return;
    }
    const image = new Image();
    image.onload = () => {
      const { canvas, texture, armTexture, armCanvas } = textures[name];
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(image, ...pose.region, 0, 0, canvas.width, canvas.height);
      texture.needsUpdate = true;
      if (name !== "radar") {
        const arm = armCanvas.getContext("2d");
        arm.imageSmoothingEnabled = false;
        arm.drawImage(canvas, 0, canvas.height - 3, canvas.width, 1, 0, 0, armCanvas.width, 24);
        armTexture.needsUpdate = true;
      }
      resolve();
    };
    image.onerror = () => reject(new Error("Não foi possível carregar os sprites das mãos."));
    image.src = new URL(pose.source, import.meta.url).href;
  })));
  ready.catch(console.error);

  return {
    ready,
    attach(root, side, x, y, poseName = "grip") {
      const pose = POSES[poseName];
      const height = pose.width * pose.pixels[1] / pose.pixels[0];
      const geometry = new THREE.PlaneGeometry(pose.width, height, poseName === "radar" ? 32 : 1, poseName === "radar" ? 48 : 1);
      const offsetX = side * (0.5 - pose.anchor[0]) * pose.width;
      const offsetY = (pose.anchor[1] - 0.5) * height;
      geometry.translate(offsetX, offsetY, 0);
      if (poseName === "radar") {
        const positions = geometry.attributes.position;
        const edge = 0.204;
        for (let i = 0; i < positions.count; i++) {
          const px = positions.getX(i), py = positions.getY(i);
          // Keep the inner contact contour pinned to the unchanged radar case.
          // Narrow only the flesh outside it, instead of shrinking the entire
          // cutout and pulling the fingers away from their grip.
          const narrowedX = Math.abs(px) > edge
            ? Math.sign(px) * (edge + (Math.abs(px) - edge) * 0.76) : px;
          const wristBlend = THREE.MathUtils.smoothstep(py, -0.5, -0.3);
          const narrowedY = py < -edge ? -edge + (py + edge) * 0.78 : py;
          positions.setXYZ(i, narrowedX, THREE.MathUtils.lerp(py, narrowedY, wristBlend), 0);
        }
        geometry.computeBoundingSphere();
      }
      if (side < 0) {
        const uv = geometry.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
      }
      const material = new THREE.MeshBasicMaterial({
        map: textures[poseName].texture,
        transparent: true,
        alphaTest: 0.5,
        depthWrite: true,
        side: THREE.DoubleSide,
        toneMapped: false,
      });
      materials.push(material);
      // Continue the forearm below the screen using the same pixel grid and skin
      // palette. Its overlap stays beneath the wrist, so portrait views never
      // reveal a cut-off arm or a disconnected hand.
      const armGeometry = new THREE.PlaneGeometry(pose.width, 0.8);
      armGeometry.translate(offsetX, offsetY - height / 2 + 0.05 - 0.4, 0);
      if (side < 0) {
        const uv = armGeometry.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
      }
      const armMaterial = material.clone();
      armMaterial.map = textures[poseName].armTexture;
      materials.push(armMaterial);
      const arm = new THREE.Mesh(armGeometry, armMaterial);
      arm.name = `Antebraço pixel art · ${side < 0 ? "esquerdo" : "direito"}`;
      arm.position.set(x, y, 0.04);
      if (poseName !== "radar") root.add(arm);
      const sprite = new THREE.Mesh(geometry, material);
      sprite.name = `Mão pixel art · ${side < 0 ? "esquerda" : "direita"} · ${poseName}`;
      sprite.position.set(x, y, poseName === "radar" ? 0.059 : 0.041);
      root.add(sprite);
      return sprite;
    },
    update(darkness) {
      for (const material of materials) {
        material.color.setRGB(1 - darkness * 0.96, 1 - darkness * 0.95, 1 - darkness * 0.93);
      }
    },
  };
}
