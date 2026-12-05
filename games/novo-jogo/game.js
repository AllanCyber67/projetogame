import * as THREE from "./vendor/three.module.js";
import { createGrassInteraction } from "./grass-interaction.js";
import { createCastle } from "./castle.js";
import { FIELD, createJump, moveWithCollisions } from "./world-motion.js";
import { createHandheld } from "./handheld.js";
import { createPillar } from "./pillar.js";
import { GPS } from "./gps.js";
import {
  grassVertex, grassFragment, skyVertex, skyFragment, meadowVertex, meadowFragment,
} from "./shaders.js";

const canvas = document.querySelector("#game");
const error = document.querySelector("#error");

try {
  startField();
} catch (cause) {
  error.textContent = "Não foi possível iniciar a cena 3D neste navegador. Ative a aceleração gráfica e recarregue a página.";
  error.hidden = false;
  document.querySelector("#aim").hidden = true;
  console.error(cause);
}

function startField() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.08, 12000);
  camera.rotation.order = "YXZ";
  const eyeHeight = 1.66;
  camera.position.set(FIELD.spawnX, eyeHeight, FIELD.spawnZ);
  const sunDirection = new THREE.Vector3(0.42, 0.46, -0.78).normalize();
  const hazeColor = new THREE.Color(0.40, 0.49, 0.29);
  scene.add(new THREE.HemisphereLight(0xd6eaff, 0x4e542f, 2));
  const sunlight = new THREE.DirectionalLight(0xffeed0, 2.7);
  sunlight.position.copy(sunDirection).multiplyScalar(120);
  scene.add(sunlight);
  // Preserve the castle builder and collisions for a later stage of the game.
  const castleEnabled = false;
  const castle = castleEnabled ? createCastle(scene) : null;
  const pillar = createPillar(scene);
  const worldColliders = [...pillar.colliders, ...(castle?.colliders ?? [])];
  scene.add(camera);
  const handheld = createHandheld(camera);
  const vegetationOffset = new THREE.Vector2();
  const fieldPosition = new THREE.Vector2();
  const jump = createJump();

  const skyMaterial = new THREE.ShaderMaterial({
    uniforms: { sunDirection: { value: sunDirection } },
    vertexShader: skyVertex,
    fragmentShader: skyFragment,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(10000, 48, 24), skyMaterial);
  sky.frustumCulled = false;
  sky.renderOrder = -1;
  scene.add(sky);

  const groundMaterial = new THREE.MeshBasicMaterial({ color: 0x303d1c });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(28000, 28000), groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // A continuous, textured canopy covers the space beyond individual blades.
  // Both its distant color and the sky converge to the same atmospheric haze.
  const meadowMaterial = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, hazeColor: { value: hazeColor } },
    vertexShader: meadowVertex, fragmentShader: meadowFragment,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const meadow = new THREE.Mesh(new THREE.PlaneGeometry(28000, 28000, 256, 256), meadowMaterial);
  meadow.rotation.x = -Math.PI / 2;
  meadow.frustumCulled = false;
  scene.add(meadow);

  const patchSize = 14;
  const grassGeometry = createGrassGeometry(patchSize, 3800);
  const distantGrassGeometry = createGrassGeometry(patchSize, 900);
  const grassInteraction = createGrassInteraction();
  const grassMaterial = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      sunDirection: { value: sunDirection },
      hazeColor: { value: hazeColor },
      interactionMap: { value: grassInteraction.texture },
      interactionOrigin: { value: grassInteraction.origin },
      interactionSize: { value: grassInteraction.size },
      fieldOffset: { value: vegetationOffset },
      castleClearing: { value: castleEnabled ? 1 : 0 },
      pillarPosition: { value: new THREE.Vector2(GPS.target.x, GPS.target.z) },
    },
    vertexShader: grassVertex,
    fragmentShader: grassFragment,
    side: THREE.DoubleSide,
  });
  const patches = [];
  for (let z = -3; z <= 3; z++) {
    for (let x = -3; x <= 3; x++) {
      const close = Math.abs(x) <= 1 && Math.abs(z) <= 1;
      const grass = new THREE.Mesh(close ? grassGeometry : distantGrassGeometry, grassMaterial);
      grass.frustumCulled = true;
      scene.add(grass);
      patches.push({ mesh: grass, x, z });
    }
  }

  let yaw = Math.atan2(FIELD.spawnX - GPS.target.x, FIELD.spawnZ - GPS.target.z);
  let pitch = -0.025;
  let glanceRemaining = 0;
  let walkPhase = 0;
  let lookDrag = null;
  let previousTime = null;
  let elapsed = 0;
  let active = true;
  const keys = new Set();
  const velocity = new THREE.Vector2();
  const intended = new THREE.Vector2();
  const jumpButton = document.querySelector("#jump");
  jumpButton.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!handheld.open) jump.request();
  });
  jumpButton.addEventListener("click", (event) => {
    if (event.detail === 0 && !handheld.open) jump.request();
  });

  const deviceButton = document.querySelector("#device");
  function toggleHandheld() {
    handheld.toggle();
    if (handheld.open) {
      velocity.clampLength(0, handheldWalkSpeed);
      jump.cancel();
      glanceRemaining = -0.2;
    } else {
      glanceRemaining = 0;
    }
    jumpButton.hidden = handheld.open;
    document.querySelector("#aim").hidden = handheld.open;
    deviceButton.setAttribute("aria-pressed", String(handheld.open));
    deviceButton.setAttribute("aria-label", handheld.open ? "Guardar portátil" : "Abrir portátil");
  }
  deviceButton.addEventListener("click", toggleHandheld);

  function look(dx, dy) {
    // A deliberate mouse movement takes precedence over the opening glance.
    if (dx || dy) glanceRemaining = 0;
    yaw -= dx * 0.0022;
    pitch = THREE.MathUtils.clamp(pitch - dy * 0.0022, -1.35, 1.35);
  }

  canvas.addEventListener("click", () => {
    if (document.pointerLockElement === canvas || !canvas.requestPointerLock) return;
    // Dragging also works when the embedding client does not permit pointer lock.
    try {
      const request = canvas.requestPointerLock();
      if (request?.catch) request.catch(() => {});
    } catch {
      // The pointer-drag listener remains available.
    }
  });

  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    lookDrag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  document.addEventListener("pointermove", (event) => {
    if (document.pointerLockElement === canvas) {
      look(event.movementX, event.movementY);
    } else if (lookDrag?.id === event.pointerId) {
      look(event.clientX - lookDrag.x, event.clientY - lookDrag.y);
      lookDrag.x = event.clientX;
      lookDrag.y = event.clientY;
    }
  });
  function releaseLook(event) {
    if (lookDrag?.id === event.pointerId) lookDrag = null;
  }
  canvas.addEventListener("pointerup", releaseLook);
  canvas.addEventListener("pointercancel", releaseLook);
  canvas.addEventListener("lostpointercapture", releaseLook);

  const walkSpeed = 3.4;
  const runSpeed = 6.8;
  const handheldWalkSpeed = 1.55;
  const movementKeys = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ShiftLeft", "ShiftRight", "Space"]);
  window.addEventListener("keydown", (event) => {
    if (event.code === "KeyE" || (event.code === "Escape" && handheld.open)) {
      event.preventDefault();
      if (!event.repeat) toggleHandheld();
      return;
    }
    if (!movementKeys.has(event.code)) return;
    event.preventDefault();
    keys.add(event.code);
    if (event.code === "Space" && !event.repeat && !handheld.open) jump.request();
  });
  window.addEventListener("keyup", (event) => keys.delete(event.code));
  function resetInput() {
    keys.clear();
    velocity.set(0, 0);
    lookDrag = null;
    jump.cancel();
    glanceRemaining = 0;
  }
  window.addEventListener("blur", resetInput);
  document.addEventListener("pointerlockchange", () => {
    if (!document.pointerLockElement) resetInput();
  });
  document.addEventListener("visibilitychange", () => {
    resetInput();
    previousTime = null;
  });

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    active = false;
    resetInput();
    error.textContent = "A cena 3D perdeu a conexão com a placa gráfica. Recarregue a página.";
    error.hidden = false;
  });

  function frame(now) {
    if (!active) return;
    requestAnimationFrame(frame);
    if (document.hidden) return;
    const seconds = previousTime === null ? 0 : Math.min((now - previousTime) / 1000, 0.05);
    previousTime = now;
    elapsed += seconds;
    const glanceStep = glanceRemaining * (1 - Math.exp(-seconds * 8));
    pitch = THREE.MathUtils.clamp(pitch + glanceStep, -1.35, 1.35);
    glanceRemaining -= glanceStep;
    const forward = Number(keys.has("KeyW")) - Number(keys.has("KeyS"));
    const sideways = Number(keys.has("KeyD")) - Number(keys.has("KeyA"));
    intended.set(sideways, forward);
    if (intended.lengthSq() > 1) intended.normalize();
    const sprinting = keys.has("ShiftLeft") || keys.has("ShiftRight");
    intended.multiplyScalar(handheld.open ? handheldWalkSpeed : sprinting ? runSpeed : walkSpeed);
    const response = 1 - Math.exp(-seconds * (forward || sideways ? 12 : 16));
    velocity.lerp(intended, response);

    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    const dx = (velocity.x * cos - velocity.y * sin) * seconds;
    const dz = (-velocity.x * sin - velocity.y * cos) * seconds;
    moveWithCollisions(camera.position, dx, dz, worldColliders, jump.height);
    jump.update(seconds);
    const speed = velocity.length();
    const strideRate = THREE.MathUtils.mapLinear(
      THREE.MathUtils.clamp(speed, walkSpeed, runSpeed), walkSpeed, runSpeed, 3.4, 2.2
    );
    walkPhase += speed * seconds * strideRate;
    const groundedBlend = Math.exp(-jump.height * 8);
    const bob = Math.sin(walkPhase * 2) * 0.019 * Math.min(1, speed) * groundedBlend;
    camera.position.y = eyeHeight + jump.height + jump.cameraOffset + bob;
    camera.rotation.set(pitch + jump.cameraOffset * 0.16, yaw,
      Math.sin(walkPhase) * 0.0015 * Math.min(1, speed) * groundedBlend);

    fieldPosition.set(camera.position.x + vegetationOffset.x, camera.position.z + vegetationOffset.y);
    const cellX = Math.floor(fieldPosition.x / patchSize);
    const cellZ = Math.floor(fieldPosition.y / patchSize);
    for (const patch of patches) {
      const x = cellX + patch.x;
      const z = cellZ + patch.z;
      patch.mesh.position.set(x * patchSize - vegetationOffset.x, 0, z * patchSize - vegetationOffset.y);
      patch.mesh.rotation.y = (Math.abs(x * 7 + z * 11) % 4) * Math.PI / 2;
    }
    sky.position.copy(camera.position);
    ground.position.set(camera.position.x, 0, camera.position.z);
    meadow.position.set(camera.position.x, 1.2, camera.position.z);
    grassInteraction.update(fieldPosition.x, fieldPosition.y, seconds);
    grassMaterial.uniforms.time.value = elapsed;
    meadowMaterial.uniforms.time.value = elapsed;
    handheld.update(seconds, elapsed, camera.aspect, camera.position, yaw);
    renderer.render(scene, camera);
    handheld.render(renderer);
  }
  requestAnimationFrame(frame);
}

function createGrassGeometry(size, count) {
  const geometry = new THREE.InstancedBufferGeometry();
  const vertices = [];
  const indices = [];
  const widths = [0.18, 1, 0.85, 0.45, 0];
  for (let level = 0; level < widths.length; level++) {
    const y = level / (widths.length - 1);
    vertices.push(-widths[level] * 0.5, y, 0, widths[level] * 0.5, y, 0);
    if (level < widths.length - 1) {
      const base = level * 2;
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);

  let seed = 32917;
  function random() {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0;
    return (seed >>> 0) / 4294967296;
  }
  const plants = new Float32Array(count * 4);
  const variations = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    plants[i * 4] = (random() - 0.5) * size;
    plants[i * 4 + 1] = (random() - 0.5) * size;
    plants[i * 4 + 2] = 1.05 + random() * 1.13;
    plants[i * 4 + 3] = random() * Math.PI * 2;
    variations[i] = random();
  }
  geometry.setAttribute("plant", new THREE.InstancedBufferAttribute(plants, 4));
  geometry.setAttribute("variation", new THREE.InstancedBufferAttribute(variations, 1));
  geometry.instanceCount = count;
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), size * Math.SQRT2 / 2 + 3);
  return geometry;
}
