import * as THREE from "./vendor/three.module.js";
import { GPS, paintGPS, paintSkyIcon } from "./gps.js";

export function createHandheld(camera) {
  const scene = new THREE.Scene();
  const viewCamera = new THREE.PerspectiveCamera(camera.fov, camera.aspect, 0.01, 4);
  scene.add(viewCamera);
  const ambient = new THREE.HemisphereLight(0xe7eddf, 0x293027, 1.3);
  const light = new THREE.DirectionalLight(0xfff3de, 1.5);
  light.position.set(-2, 3, 3);
  scene.add(ambient, light);
  const black = new THREE.MeshStandardMaterial({ color: 0x242b27, roughness: 0.75 });
  const rim = new THREE.MeshStandardMaterial({ color: 0x4d574b, roughness: 0.7 });
  const skin = new THREE.MeshStandardMaterial({ color: 0x9e9681, roughness: 0.94 });
  const sleeve = new THREE.MeshStandardMaterial({ color: 0x202522, roughness: 1 });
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
  function phone(side) {
    const root = new THREE.Group();
    root.name = side < 0 ? "GPS na mão esquerda" : "Celular do sol na mão direita";
    viewCamera.add(root);
    roundedBox(root, 0.247, 0.443, 0.025, 0.025, side < 0 ? rim : black, 0, 0, -0.018);
    roundedBox(root, 0.225, 0.399, 0.018, 0.005, bezel, 0, 0.004, 0.012);
    const display = document.createElement("canvas");
    display.width = GPS.width;
    display.height = GPS.height;
    const ctx = display.getContext("2d");
    const texture = new THREE.CanvasTexture(display);
    texture.magFilter = texture.minFilter = THREE.NearestFilter;
    texture.colorSpace = THREE.SRGBColorSpace;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.204, 0.34),
      new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
    screen.position.set(0, 0.006, 0.023);
    root.add(screen);
    box(root, 0, 0.195, 0.023, 0.033, 0.004, 0.004, silver);
    box(root, 0, -0.184, 0.023, 0.033, 0.003, 0.004, silver);
    // Each phone has one continuous supporting hand and sleeve beneath it.
    roundedBox(root, 0.09, 0.13, 0.025, 0.05, skin, side * 0.05, -0.218, -0.038);
    roundedBox(root, 0.026, 0.09, 0.012, 0.018, skin, side * 0.105, -0.105, 0.022);
    limb(root, [side * 0.05, -0.25, -0.015], [side * 0.065, -0.34, -0.025], 0.033, 0.035, skin);
    limb(root, [side * 0.063, -0.31, -0.025], [side * 0.17, -1.05, 0], 0.039, 0.051, sleeve);
    root.visible = false;
    return { side, root, display, texture, ctx, open: false, raise: 0, clock: 1 };
  }
  const left = phone(-1), right = phone(1);
  let lastNight = false;
  function paint(device, player, heading, elapsed, night) {
    if (device === left) {
      paintGPS(device.ctx, player, heading, elapsed, night);
    } else {
      device.ctx.fillStyle = night ? "#0c1414" : "#26392a";
      device.ctx.fillRect(0, 0, GPS.width, GPS.height);
      paintSkyIcon(device.ctx, GPS.width / 2, GPS.height / 2, night, 2);
    }
    device.texture.needsUpdate = true;
  }
  paint(left, camera.position, camera.rotation.y, 0, false);
  paint(right, camera.position, camera.rotation.y, 0, false);
  return {
    get leftOpen() { return left.open; },
    get rightOpen() { return right.open; },
    leftDisplay: left.display,
    rightDisplay: right.display,
    toggleLeft() { left.open = !left.open; left.clock = 1; },
    toggleRight() { right.open = !right.open; right.clock = 1; },
    update(seconds, elapsed, aspect, player = camera.position, heading = camera.rotation.y, state = {}) {
      if (viewCamera.aspect !== aspect) { viewCamera.aspect = aspect; viewCamera.updateProjectionMatrix(); }
      const darkness = state.darkness ?? 0;
      ambient.intensity = 1.3 * (1 - darkness * 0.85);
      light.intensity = 1.5 * (1 - darkness * 0.9);
      if (lastNight !== !!state.night) { left.clock = right.clock = 1; lastNight = !!state.night; }
      for (const device of [left, right]) {
        const target = device.open ? 1 : 0;
        device.raise += (target - device.raise) * (1 - Math.exp(-seconds * 10));
        if (Math.abs(device.raise - target) < 0.0005) device.raise = target;
        device.root.visible = device.raise > 0;
        const lift = device.raise * device.raise * (3 - 2 * device.raise);
        const scale = Math.min(1, aspect / 1.08);
        const sway = Math.sin((state.walkPhase ?? 0) * 2) * 0.004 * Math.min(1, (state.speed ?? 0) / 6.8);
        device.root.scale.setScalar(scale);
        device.root.position.set(device.side * 0.3 * scale, -0.88 + lift * (0.67 + (1 - scale) * 0.11) + sway, -0.58);
        device.root.rotation.set(-0.55 * (1 - lift) + 0.035, -device.side * 0.08, -device.side * 0.045);
        if (device.open) {
          device.clock += seconds;
          if (device.clock >= 0.05) {
            paint(device, player, heading, elapsed, lastNight);
            device.clock %= 0.05;
          }
        }
      }
    },
    render(renderer) {
      if (!left.root.visible && !right.root.visible) return;
      const autoClear = renderer.autoClear;
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(scene, viewCamera);
      renderer.autoClear = autoClear;
    },
  };
}
