import * as THREE from "./vendor/three.module.js";

// Two authored sprite poses. The PNG stays intact; each atlas region is sampled
// into a small logical canvas at load time, exactly like a 2D game's sprite atlas.
const POSES = {
  grip: { region: [92, 109, 442, 1102], pixels: [64, 160], width: 0.17, anchor: [0.433, 0.165] },
  support: { region: [706, 109, 473, 1102], pixels: [68, 160], width: 0.19, anchor: [0.23, 0.20] },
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
  const image = new Image();
  const ready = new Promise((resolve, reject) => {
    image.onload = () => {
      for (const [name, pose] of Object.entries(POSES)) {
        const { canvas, texture, armTexture, armCanvas } = textures[name];
        const ctx = canvas.getContext("2d");
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(image, ...pose.region, 0, 0, canvas.width, canvas.height);
        texture.needsUpdate = true;
        const arm = armCanvas.getContext("2d");
        arm.imageSmoothingEnabled = false;
        // Continue the final wrist cross-section, rather than tiling veins or
        // silhouette changes: those would create visible bands on tall screens.
        arm.drawImage(canvas, 0, 156, canvas.width, 1, 0, 0, armCanvas.width, 24);
        armTexture.needsUpdate = true;
      }
      resolve();
    };
    image.onerror = () => reject(new Error("Não foi possível carregar os sprites das mãos."));
  });
  ready.catch(console.error);
  image.src = new URL("./assets/hands-pixel-atlas.png", import.meta.url).href;

  return {
    ready,
    attach(root, side, x, y, poseName = "grip") {
      const pose = POSES[poseName];
      const height = pose.width * pose.pixels[1] / pose.pixels[0];
      const geometry = new THREE.PlaneGeometry(pose.width, height);
      const offsetX = side * (0.5 - pose.anchor[0]) * pose.width;
      const offsetY = (pose.anchor[1] - 0.5) * height;
      geometry.translate(offsetX, offsetY, 0);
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
      root.add(arm);
      const sprite = new THREE.Mesh(geometry, material);
      sprite.name = `Mão pixel art · ${side < 0 ? "esquerda" : "direita"} · ${poseName}`;
      sprite.position.set(x, y, poseName === "grip" ? 0.041 : 0.055);
      root.add(sprite);
      return sprite;
    },
    update(darkness) {
      for (const material of materials) {
        material.color.setRGB(1 - darkness * 0.94, 1 - darkness * 0.92, 1 - darkness * 0.88);
      }
    },
  };
}
