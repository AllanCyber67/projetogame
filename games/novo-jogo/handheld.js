import * as THREE from "./vendor/three.module.js";
import { GPS, paintGPS } from "./gps.js";

// The display is a replaceable canvas, ready for the new game's renderer.
// No mansion code or game state is loaded by the handheld.
export function createHandheld(camera) {
  const viewScene = new THREE.Scene();
  const viewCamera = new THREE.PerspectiveCamera(camera.fov, camera.aspect, 0.01, 4);
  viewScene.add(viewCamera);
  const ambient = new THREE.HemisphereLight(0xe7eddf, 0x293027, 1.3);
  viewScene.add(ambient);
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
  display.width = GPS.width;
  display.height = GPS.height;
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
  // Palms cup the underside, with continuous wrists and narrow sleeves extending
  // below the viewport. The grip stays behind the display and never floats.
  for (const side of [-1, 1]) {
    function limb(start, end, topRadius, bottomRadius, material) {
      const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end);
      const geometry = new THREE.CylinderGeometry(topRadius, bottomRadius, a.distanceTo(b), 12);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.copy(a).add(b).multiplyScalar(0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.clone().sub(b).normalize());
      root.add(mesh);
    }
    limb([side * 0.342, -0.255, -0.005], [side * 0.354, -0.33, -0.005], 0.028, 0.031, handMaterial);
    limb([side * 0.35, -0.3, -0.012], [side * 0.46, -1.15, 0.015], 0.035, 0.048, sleeve);
    const hand = roundRect(0.067, 0.115, 0.025, 0.04, handMaterial, -0.033);
    hand.position.set(side * 0.339, -0.224, -0.033);
    hand.rotation.z = side * -0.12;
    const thumb = box(side * 0.35, -0.188, 0.065, 0.023, 0.05, 0.018, handMaterial);
    thumb.rotation.z = side * -0.4;
  }

  let open = false;
  let raise = 0;
  let mapTime = 0;
  let nightMode = false;
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  root.visible = false;
  paintGPS(ctx, camera.position, camera.rotation.y, 0);
  return {
    get open() { return open; },
    display,
    texture,
    toggle() { open = !open; mapTime = 1; },
    hitDisplay(x, y, width, height) {
      if (!open || raise < 0.5) return null;
      viewScene.updateMatrixWorld(true);
      pointer.set(x / width * 2 - 1, 1 - y / height * 2);
      raycaster.setFromCamera(pointer, viewCamera);
      const hit = raycaster.intersectObject(screen)[0];
      return hit ? { x: hit.uv.x * GPS.width, y: (1 - hit.uv.y) * GPS.height } : null;
    },
    displayToClient(x, y, width, height) {
      viewScene.updateMatrixWorld(true);
      const point = new THREE.Vector3((x / GPS.width - 0.5) * 0.525, (0.5 - y / GPS.height) * 0.303, 0);
      screen.localToWorld(point);
      point.project(viewCamera);
      return { x: (point.x + 1) * width / 2, y: (1 - point.y) * height / 2 };
    },
    update(seconds, elapsed, aspect, player = camera.position, heading = camera.rotation.y, state = {}) {
      if (nightMode !== !!state.night) { nightMode = !!state.night; mapTime = 1; }
      ambient.intensity = 1.3 * (1 - (state.darkness ?? 0) * 0.85);
      softLight.intensity = 1.5 * (1 - (state.darkness ?? 0) * 0.9);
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
        if (!state.interactive) root.position.y += Math.sin(elapsed * 1.7) * 0.0015;
        mapTime += seconds;
        // 20 Hz keeps the pixel display responsive without redrawing it while shut.
        if (mapTime >= 0.05) {
          paintGPS(ctx, player, heading, elapsed, nightMode);
          texture.needsUpdate = true;
          mapTime %= 0.05;
        }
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
