import * as THREE from "./vendor/three.module.js";

// The display is a replaceable canvas, ready for the new game's renderer.
// No mansion code or game state is loaded by the handheld.
export function createHandheld(camera) {
  const viewScene = new THREE.Scene();
  const viewCamera = new THREE.PerspectiveCamera(camera.fov, camera.aspect, 0.01, 4);
  viewScene.add(viewCamera);
  viewScene.add(new THREE.HemisphereLight(0xe7eddf, 0x293027, 1.3));
  const softLight = new THREE.DirectionalLight(0xfff3de, 1.5);
  softLight.position.set(-2, 3, 3);
  viewScene.add(softLight);
  const root = new THREE.Group();
  root.name = "Portátil";
  viewCamera.add(root);
  const plastic = new THREE.MeshStandardMaterial({ color: 0x777e78, roughness: 0.72 });
  const edge = new THREE.MeshStandardMaterial({ color: 0x363c39, roughness: 0.8 });
  const dark = new THREE.MeshBasicMaterial({ color: 0x171d1b, toneMapped: false });
  const rubber = new THREE.MeshBasicMaterial({ color: 0x292e2b, toneMapped: false });
  const buttonMaterial = new THREE.MeshBasicMaterial({ color: 0x606b5e, toneMapped: false });
  const sleeve = new THREE.MeshStandardMaterial({ color: 0x202522, roughness: 1 });
  const handMaterial = new THREE.MeshStandardMaterial({ color: 0x9e9681, roughness: 0.94 });
  const ledMaterial = new THREE.MeshBasicMaterial({ color: 0xb5da84, toneMapped: false });

  function box(x, y, z, w, h, d, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    root.add(mesh);
    return mesh;
  }
  function roundRect(w, h, radius, depth, material, z) {
    const shape = new THREE.Shape();
    const x = -w / 2, y = -h / 2;
    shape.moveTo(x + radius, y);
    shape.lineTo(x + w - radius, y);
    shape.quadraticCurveTo(x + w, y, x + w, y + radius);
    shape.lineTo(x + w, y + h - radius);
    shape.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    shape.lineTo(x + radius, y + h);
    shape.quadraticCurveTo(x, y + h, x, y + h - radius);
    shape.lineTo(x, y + radius);
    shape.quadraticCurveTo(x, y, x + radius, y);
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 6,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.z = z;
    root.add(mesh);
    return mesh;
  }
  function disk(x, y, radius, material, z = 0.075) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.012, 20), material);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(x, y, z);
    root.add(mesh);
  }
  roundRect(0.77, 0.43, 0.055, 0.045, edge, -0.025);
  roundRect(0.76, 0.418, 0.05, 0.025, plastic, 0.014);
  const bezel = roundRect(0.555, 0.335, 0.012, 0.005, dark, 0.044);
  bezel.position.y = 0.02;

  const display = document.createElement("canvas");
  display.width = 240;
  display.height = 144;
  const ctx = display.getContext("2d");
  const texture = new THREE.CanvasTexture(display);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.525, 0.303),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  screen.position.set(0, 0.02, 0.059);
  root.add(screen);
  // Recessed D-pad, two action keys, Start/Select, screws and a speaker grille.
  disk(-0.328, -0.015, 0.042, edge, 0.052);
  box(-0.328, -0.015, 0.068, 0.023, 0.068, 0.015, rubber);
  box(-0.328, -0.015, 0.069, 0.068, 0.023, 0.016, rubber);
  disk(0.315, -0.04, 0.019, buttonMaterial);
  disk(0.343, 0.012, 0.019, buttonMaterial);
  box(-0.044, -0.177, 0.056, 0.041, 0.011, 0.01, rubber).rotation.z = 0.1;
  box(0.03, -0.177, 0.056, 0.041, 0.011, 0.01, rubber).rotation.z = 0.1;
  for (let i = 0; i < 5; i++) box(0.29 + i * 0.012, -0.145, 0.05, 0.004, 0.035, 0.005, dark);
  disk(-0.326, 0.133, 0.0055, ledMaterial, 0.05);
  for (const x of [-0.35, 0.35]) {
    for (const y of [-0.17, 0.17]) disk(x, y, 0.004, edge, 0.049);
  }
  // Most of the grip stays behind the shell, leaving only a hint of fingertips.
  for (const side of [-1, 1]) {
    const cuff = box(side * 0.35, -0.235, -0.045, 0.06, 0.065, 0.06, sleeve);
    cuff.rotation.z = side * 0.15;
    const hand = roundRect(0.055, 0.085, 0.02, 0.03, handMaterial, -0.04);
    hand.position.set(side * 0.35, -0.185, -0.04);
    hand.rotation.z = side * -0.12;
    const thumb = box(side * 0.35, -0.18, 0.065, 0.023, 0.043, 0.018, handMaterial);
    thumb.rotation.z = side * -0.4;
  }

  let open = false;
  let raise = 0;
  let lastBlink = -1;
  root.visible = false;
  function paintWaiting(blink) {
    ctx.fillStyle = "#17251e";
    ctx.fillRect(0, 0, display.width, display.height);
    ctx.strokeStyle = "#41563c";
    ctx.strokeRect(9.5, 9.5, 221, 125);
    // A cartridge silhouette is a deliberate empty slot, not a mock playable game.
    ctx.fillStyle = "#789362";
    ctx.fillRect(107, 35, 26, 32);
    ctx.fillStyle = "#17251e";
    ctx.fillRect(112, 40, 16, 12);
    ctx.fillStyle = "#a4bc83";
    ctx.textAlign = "center";
    ctx.font = "10px monospace";
    ctx.fillText("SEM CARTUCHO", 120, 88);
    if (blink) {
      ctx.fillStyle = "#647e53";
      ctx.fillRect(116, 105, 8, 2);
    }
    // Subtle LCD rows are part of the screen, never a filter on the outside world.
    ctx.fillStyle = "#00000012";
    for (let y = 0; y < 144; y += 2) ctx.fillRect(0, y, 240, 1);
    texture.needsUpdate = true;
  }
  paintWaiting(true);
  return {
    get open() { return open; },
    display,
    texture,
    toggle() { open = !open; },
    update(seconds, elapsed, aspect) {
      if (viewCamera.aspect !== aspect) {
        viewCamera.aspect = aspect;
        viewCamera.updateProjectionMatrix();
      }
      const target = open ? 1 : 0;
      raise += (target - raise) * (1 - Math.exp(-seconds * 9));
      if (Math.abs(raise - target) < 0.0005) raise = target;
      root.visible = raise > 0;
      const smooth = raise * raise * (3 - 2 * raise);
      const scale = Math.min(1.03, aspect / 1.05);
      root.scale.setScalar(scale);
      root.position.set(0, -0.82 + smooth * (0.66 + (1 - scale) * 0.08), -0.59);
      root.rotation.set(-0.65 * (1 - smooth) + 0.045, 0, 0.04 * (1 - smooth));
      if (open) {
        root.position.y += Math.sin(elapsed * 1.7) * 0.0015;
        const blink = Math.floor(elapsed * 1.5) % 2;
        if (blink !== lastBlink) { paintWaiting(blink); lastBlink = blink; }
      }
    },
    render(renderer) {
      if (!root.visible) return;
      // A first-person render pass prevents nearby blades piercing the device.
      const autoClear = renderer.autoClear;
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(viewScene, viewCamera);
      renderer.autoClear = autoClear;
    },
  };
}
