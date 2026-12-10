import {createWindVisualMotion,createWindParticles} from './wind-visuals.js';
import {createWindSystem} from "./wind.js";
import {createWindMotion,windExposure} from "./wind-effects.js";
import {createWindAudio} from "./wind-audio.js";
import {createWeather} from "./weather.js";
import {createAntennaSystem,ANTENNA_CARRY_SPEED} from "./antenna-system.js";
import {createAirdrop} from "./airdrop.js";
import { getScenario, populateScenarioLinks } from "./scenarios.js";
import * as THREE from "./vendor/three.module.js";
import { createGrassInteraction } from "./grass-interaction.js";
import { createCastle } from "./castle.js";
import { FIELD } from "./world-motion.js";
import { createHandheld } from "./handheld.js";
import {createHelipad,HELIPAD} from "./helipad.js";
import { createGazebo, GAZEBO } from "./gazebo.js";
import { createMouseControl } from "./mouse-control.js";
import { createTerminalInteraction } from "./terminal-interaction.js";
import { createCharacterController } from "./character-controller.js";
import { createWatcher } from "./watcher.js";
import { createGameClock } from "./game-clock.js";
import {
  grassVertex, grassFragment, skyVertex, skyFragment, meadowVertex, meadowFragment,
} from "./shaders.js";

const canvas = document.querySelector("#game");
const error = document.querySelector("#error");

const scenario = getScenario(new URLSearchParams(location.search).get("cenario"));
if (!scenario) {
  document.body.classList.add("choosing-scenario");
  document.querySelector("#scenario-menu").hidden = false;
  populateScenarioLinks(document.querySelector("#scenario-links"));
} else {
  document.title = `Campo · ${scenario.name}`;
  try {
    startField(scenario);
  } catch (cause) {
    error.textContent = "Não foi possível iniciar a cena 3D neste navegador. Ative a aceleração gráfica e recarregue a página.";
    error.hidden = false;
    document.querySelector("#aim").hidden = true;
    console.error(cause);
  }
}

function startField(scenario) {
  const grassProfile = scenario.grass;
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
  const dayHaze = hazeColor.clone();
  const nightHaze = new THREE.Color(0.002, 0.004, 0.009);
  const daylight = new THREE.HemisphereLight(0xd6eaff, 0x4e542f, 2);
  scene.add(daylight);
  const clock=createGameClock(),wind=createWindSystem({automatic:true,now:clock.now}),weather=createWeather({windSystem:wind}),windMotion=createWindMotion(),windAudio=createWindAudio();
  const windVisuals=createWindVisualMotion(),windParticles=createWindParticles(scene);
  const moonDirection=new THREE.Vector3();
  const moonlight=new THREE.DirectionalLight(0xa6c3ee,0);
  moonlight.target.position.set(GAZEBO.x,0,GAZEBO.z);
  scene.add(moonlight,moonlight.target);
  const sunlight = new THREE.DirectionalLight(0xffeed0, 2.7);
  sunlight.position.copy(sunDirection).multiplyScalar(120);
  scene.add(sunlight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  sunlight.castShadow = true;
  sunlight.shadow.mapSize.set(1024,1024);
  Object.assign(sunlight.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:1,far:220});
  sunlight.shadow.bias=-0.0003;
  sunlight.shadow.normalBias=0.025;
  sunlight.target.position.set(GAZEBO.x,0,GAZEBO.z);
  scene.add(sunlight.target);
  // Preserve the castle builder and collisions for a later stage of the game.
  const castleEnabled = false;
  const castle = castleEnabled ? createCastle(scene) : null;
  createHelipad(scene);
  const gazebo = createGazebo(scene);
  const worldColliders = [...(gazebo?.colliders ?? []), ...(castle?.colliders ?? [])];
  const airdrop=createAirdrop(scene,worldColliders);
  scene.add(camera);
  const handheld = createHandheld(camera);
  const antenna=createAntennaSystem({scene,camera,airdrop,colliders:worldColliders,onCarry:value=>{handheld.setCarryCase(value);if(value)character.cancel();}});
  gazebo.apps.setWindSource({snapshot:()=>wind.sample(clock.now),add:options=>{wind.setAutomatic(false);return options.speedKmh?wind.start(options,clock.now):wind.clear();},clear:()=>{wind.setAutomatic(false);wind.clear();},setAutomatic:value=>wind.setAutomatic(value)});
  gazebo.apps.setClimateSource({snapshot:now=>({...antenna.telemetry,weather:weather.sample(now)})});
  const vegetationOffset = new THREE.Vector2();
  const fieldPosition = new THREE.Vector2();
  const character = createCharacterController(camera.position);
  const mouse = createMouseControl({
    isCaptured:()=>document.pointerLockElement===canvas,
    requestCapture:()=>capturePointer(),releaseCapture:()=>document.exitPointerLock(),
    onMode:active=>document.body.classList.toggle("mouse-released",!active),
  });
  let escapeHandled=false;
  const terminalInteraction = createTerminalInteraction(camera,gazebo,locked=>{
    document.body.classList.toggle("using-terminal",locked);
    if (!locked) { syncEquipmentButtons(); mouse.returnFromTerminal(); }
  });

  let playerDead=false;
  const watcher=createWatcher({scene,camera,gazebo:GAZEBO,colliders:worldColliders,onDeath(){
    playerDead=true;resetInput();handheld.close();mouse.release();
    document.querySelector("#watcher-death").hidden=false;
  }});
  gazebo.apps.setEditorWorld({
    snapshot:()=>({player:{x:camera.position.x,z:camera.position.z},gazebo:{x:GAZEBO.x,z:GAZEBO.z},helipad:HELIPAD,creatures:watcher.snapshot()}),
    spawn:(x,z)=>watcher.spawn(x,z),clear:()=>watcher.clear(),
  });
  function restart(){clock.reset();location.reload();}
  document.querySelector("#retry").addEventListener("click",restart);

  const skyMaterial = new THREE.ShaderMaterial({
    uniforms: { sunDirection: { value: sunDirection }, moonDirection: { value: moonDirection }, night: { value: 0 }, hazeColor: { value: hazeColor } },
    vertexShader: skyVertex,
    fragmentShader: skyFragment,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(10000, 48, 24), skyMaterial);
  sky.frustumCulled = false;
  sky.renderOrder = -3;
  scene.add(sky);

  const groundMaterial = new THREE.MeshBasicMaterial({ color: scenario.id === "2" ? 0x405322 : 0x303d1c });
  const dayGround = groundMaterial.color.clone();
  const nightGround = dayGround.clone().multiply(new THREE.Color(.02,.035,.06));
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(28000, 28000), groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  ground.renderOrder=-2;
  scene.add(ground);

  // A continuous, textured canopy covers the space beyond individual blades.
  // Both its distant color and the sky converge to the same atmospheric haze.
  const meadowMaterial = new THREE.ShaderMaterial({
    uniforms: { helipadPosition: {value:new THREE.Vector2(HELIPAD.x,HELIPAD.z)},helipadRadius:{value:HELIPAD.clearingRadius},time: { value: 0 },windStrength:{value:.05},windPulse:{value:0},windPhase:{value:0},windWaveAmplitude:{value:.006},windWaveLength:{value:11},windFlutter:{value:.002},windDirection:{value:new THREE.Vector2()},fieldOffset:{value:vegetationOffset}, hazeColor: { value: hazeColor }, night: { value: 0 }, gazeboPosition: { value: new THREE.Vector2(GAZEBO.x, GAZEBO.z) }, gazeboEnabled: { value: gazebo ? 1 : 0 }, canopyScale: { value: grassProfile.bendScale }, coverageStart: { value: scenario.id === "2" ? 18 : 25 }, coverageEnd: { value: scenario.id === "2" ? 30 : 40 } },
    vertexShader: meadowVertex, fragmentShader: meadowFragment,
    transparent: false, depthWrite: false, side: THREE.DoubleSide,
  });
  const meadow = new THREE.Mesh(new THREE.PlaneGeometry(28000, 28000, 256, 256), meadowMaterial);
  meadow.rotation.x = -Math.PI / 2;
  // Draw the distant fill after soil and before blades, so it can never paint
  // over the short grass. Dithered coverage keeps the transition gradual.
  meadow.renderOrder=-1;
  meadow.frustumCulled = false;
  scene.add(meadow);

  const patchSize = 14;
  const grassGeometry = createGrassGeometry(patchSize, grassProfile.nearCount, grassProfile);
  const distantGrassGeometry = createGrassGeometry(patchSize, grassProfile.farCount, grassProfile);
  const grassInteraction = createGrassInteraction();
  const grassMaterial = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },windStrength:{value:.05},windPulse:{value:0},windPhase:{value:0},windWaveAmplitude:{value:.006},windWaveLength:{value:11},windFlutter:{value:.002},windDirection:{value:new THREE.Vector2(0,0)},
      bendScale: { value: grassProfile.bendScale },
      widthScale: { value: grassProfile.widthScale },
      shortGrass: { value: scenario.id === "2" ? 1 : 0 },
      sunDirection: { value: sunDirection },
      hazeColor: { value: hazeColor },
      interactionMap: { value: grassInteraction.texture },
      interactionOrigin: { value: grassInteraction.origin },
      interactionSize: { value: grassInteraction.size },
      fieldOffset: { value: vegetationOffset },
      gazeboPosition: { value: new THREE.Vector2(GAZEBO.x, GAZEBO.z) },
      gazeboEnabled: { value: gazebo ? 1 : 0 },
      castleClearing: { value: castleEnabled ? 1 : 0 },
      helipadPosition: { value: new THREE.Vector2(HELIPAD.x, HELIPAD.z) },
      helipadRadius: { value: HELIPAD.clearingRadius },
      night: { value: 0 },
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

  let yaw = Math.atan2(FIELD.spawnX - GAZEBO.x, FIELD.spawnZ - GAZEBO.z);
  let pitch = -0.025;
  let walkPhase = 0;
  let lookDrag = null;
  let previousTime = null;
  let elapsed = 0;
  let active = true;
  const keys = new Set();
  const velocity = new THREE.Vector2();
  const intended = new THREE.Vector2();
  const gpsButton = document.querySelector("#gps-device");
  function syncEquipmentButtons() {
    gpsButton.setAttribute("aria-pressed", String(handheld.gpsOpen));
    document.querySelector("#aim").hidden = handheld.gpsOpen;
    document.querySelector("#deploy-antenna").hidden=!(antenna.carrying||["dropped","deployed","fallen"].includes(antenna.state));
    document.querySelector("#drop-antenna").hidden=!antenna.carrying;
  }
  function toggleGPS() {
    if (terminalInteraction.locked) { leaveTerminal(); return; }
    if(antenna.interact()){syncEquipmentButtons();return;}
    if (character.grounded && terminalInteraction.tryEnter()) {
      resetInput();handheld.close();syncEquipmentButtons();
      mouse.resume();
      return;
    }
    handheld.toggleGPS();
    syncEquipmentButtons();
  }
  gpsButton.addEventListener("click", toggleGPS);
  function deployAntenna(){antenna.deploy({feet:character.height,grounded:character.grounded});syncEquipmentButtons();}
  function dropAntenna(){antenna.drop();syncEquipmentButtons();}
  document.querySelector("#deploy-antenna").addEventListener("click",deployAntenna);
  document.querySelector("#drop-antenna").addEventListener("click",dropAntenna);

  function look(dx, dy) {
    if (terminalInteraction.locked) return;
    yaw -= dx * 0.0022;
    pitch = THREE.MathUtils.clamp(pitch - dy * 0.0022, -1.35, 1.35);
  }

  function releaseWorldMouse() {
    mouse.release();resetInput();handheld.close();syncEquipmentButtons();
  }
  function leaveTerminal() {
    terminalInteraction.exit();
    mouse.returnFromTerminal();
  }
  function requestLookLock() {
    if (!terminalInteraction.locked) mouse.resume();
  }
  function capturePointer() {
    if (document.pointerLockElement === canvas || !canvas.requestPointerLock) return;
    // Dragging also works when the embedding client does not permit pointer lock.
    try {
      const request = canvas.requestPointerLock();
      if (request?.catch) request.catch(() => {});
    } catch {
      // The pointer-drag listener remains available.
    }
  }
  canvas.addEventListener("click", requestLookLock);

  canvas.addEventListener("pointerdown", (event) => {
    if(playerDead)return;
    watcher?.unlock();windAudio.unlock();
    if (terminalInteraction.locked) {
      if (document.pointerLockElement !== canvas) terminalInteraction.moveCursor(event.clientX,event.clientY,innerWidth,innerHeight);
      if (event.button === 0) {
        try{canvas.setPointerCapture(event.pointerId);}catch{}
        terminalInteraction.pointerDown();
      }
      else if(event.button===2)terminalInteraction.contextMenu();
      return;
    }
    if (event.button !== 0) return;
    mouse.resume();
    if(event.pointerType === "touch") {
      lookDrag = { id: event.pointerId, x: event.clientX, y: event.clientY };
      try { canvas.setPointerCapture(event.pointerId); } catch {}
    }
  });
  document.addEventListener("pointermove", (event) => {
    if (terminalInteraction.locked) {
      if (document.pointerLockElement === canvas) terminalInteraction.moveRelative(event.movementX,event.movementY,innerHeight);
      else terminalInteraction.moveCursor(event.clientX,event.clientY,innerWidth,innerHeight);
      return;
    }
    if (lookDrag?.id === event.pointerId && event.pointerType === "touch") {
      look(event.clientX-lookDrag.x,event.clientY-lookDrag.y);
      lookDrag.x=event.clientX;lookDrag.y=event.clientY;
    } else if(document.hasFocus()&&!document.hidden) {
      const delta=mouse.movement(event);if(delta)look(delta.x,delta.y);
    }
  });
  function releaseLook(event) {
    if (lookDrag?.id === event.pointerId) lookDrag = null;
  }
  document.addEventListener("pointerup", event=>{if(event.button===0)terminalInteraction.pointerUp();});
  document.addEventListener("pointercancel", ()=>terminalInteraction.cancelDrag());
  canvas.addEventListener("pointerup", releaseLook);
  canvas.addEventListener("pointercancel", releaseLook);
  canvas.addEventListener("lostpointercapture", releaseLook);
  canvas.addEventListener("wheel",event=>{if(terminalInteraction.locked){event.preventDefault();gazebo.apps.wheel(event.deltaY*.45);}},{passive:false});
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());

  const walkSpeed = 3.4;
  const runSpeed = 6.8;
  const movementKeys = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ShiftLeft", "ShiftRight", "Space"]);
  window.addEventListener("keydown", (event) => {
    if(playerDead){if(event.code==="Enter")restart();event.preventDefault();return;}
    watcher?.unlock();windAudio.unlock();
    if(event.code==="Escape")escapeHandled=true;
    if (terminalInteraction.locked) {
      if (movementKeys.has(event.code) || ["Escape","KeyE"].includes(event.code)) event.preventDefault();
      if (!event.repeat && (event.code === "Escape" || event.code === "KeyE")) leaveTerminal();
      return;
    }
    if(event.code!=="Escape")mouse.retry();
    if(["KeyQ","KeyG"].includes(event.code)){event.preventDefault();if(!event.repeat&&mouse.active){if(event.code==="KeyQ")deployAntenna();else dropAntenna();}return;}
    if (event.code === "KeyE") {
      event.preventDefault();
      if (!event.repeat) {
        toggleGPS();
      }
      return;
    }
    if (event.code === "Escape") {
      if(event.repeat)return;
      releaseWorldMouse();
      return;
    }
    if (!movementKeys.has(event.code) || (watcher&&!mouse.active)) return;
    event.preventDefault();
    keys.add(event.code);
    if (event.code === "Space" && !event.repeat && !antenna.carrying) {
      character.request();if(character.grounded)watcher?.stamina.jump();
    }
  });
  window.addEventListener("keyup", event=>{
    keys.delete(event.code);
    // Browsers can reserve Escape's keydown while pointer lock is active.
    if(event.code==="Escape") {
      if(!escapeHandled){if(terminalInteraction.locked)leaveTerminal();else releaseWorldMouse();}
      escapeHandled=false;
    }
  });
  function resetInput() {
    keys.clear();
    velocity.set(0, 0);
    lookDrag = null;
    mouse.resetMotion();
    character.cancel();windMotion.reset();windAudio.update(wind.sample(clock.now),{active:false});
    terminalInteraction.cancelDrag();
  }
  window.addEventListener("blur", resetInput);
  document.addEventListener("pointerlockchange", () => {
    if(document.pointerLockElement===canvas){mouse.captured();return;}
    resetInput();
    if(terminalInteraction.locked){if(document.hasFocus()&&terminalInteraction.phase!=="leaving")escapeHandled=true;leaveTerminal();}
    else mouse.lost();
  });
  document.addEventListener("visibilitychange", () => {
    resetInput();
    previousTime = null;
  });

  document.addEventListener("visibilitychange",()=>windAudio.update(wind.sample(clock.now),{active:!document.hidden&&document.hasFocus()}));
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
    if (document.hidden) {previousTime=now;return;}
    const realSeconds=previousTime===null?0:Math.max(0,(now-previousTime)/1000);
    const seconds=Math.min(realSeconds,.05);
    previousTime = now;
    elapsed += seconds;
    clock.update(realSeconds);
    const climate=weather.sample(clock.now);
    climate.wind=wind.update(clock.now,{temperatureC:climate.temperatureC,clearDay:climate.cloudCover===0,precipitationActive:climate.precipitation?.active??false});
    gazebo.update(seconds,camera.position,clock.now,climate.wind);
    airdrop.update(clock.now,gazebo.apps.session.snapshot.delivery,climate.wind);
    const skyState=clock.sky,darkness=skyState.darkness;
    hazeColor.copy(dayHaze).lerp(nightHaze,darkness);
    sunDirection.set(skyState.sun.x,skyState.sun.y,skyState.sun.z);
    moonDirection.set(skyState.moon.x,skyState.moon.y,skyState.moon.z);
    sunlight.position.copy(sunDirection).multiplyScalar(120).add(sunlight.target.position);
    sunlight.intensity=skyState.sunIntensity;
    sunlight.color.setRGB(1,1-.25*(1-skyState.daylight),.82-.25*(1-skyState.daylight));
    moonlight.position.copy(moonDirection).multiplyScalar(120).add(moonlight.target.position);
    moonlight.intensity=skyState.moonIntensity;
    daylight.intensity=THREE.MathUtils.lerp(2,.018,darkness);
    groundMaterial.color.copy(dayGround).lerp(nightGround, darkness);
    skyMaterial.uniforms.night.value = darkness;
    grassMaterial.uniforms.night.value = darkness;
    meadowMaterial.uniforms.night.value = darkness;
    const forward = Number(keys.has("KeyW")) - Number(keys.has("KeyS"));
    const sideways = Number(keys.has("KeyD")) - Number(keys.has("KeyA"));
    intended.set(sideways, forward);
    if (intended.lengthSq() > 1) intended.normalize();
    const sprinting = keys.has("ShiftLeft") || keys.has("ShiftRight");
    const survivalSpeed=watcher?watcher.stamina.update(mouse.active&&!playerDead?seconds:0,sprinting&&!antenna.carrying&&!terminalInteraction.locked,!!(forward||sideways)):sprinting?runSpeed:walkSpeed;
    intended.multiplyScalar(antenna.carrying?ANTENNA_CARRY_SPEED:survivalSpeed);
    const response = 1 - Math.exp(-seconds * (forward || sideways ? (antenna.carrying?7:12) : 16));
    velocity.lerp(intended, response);

    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    const dx = (velocity.x * cos - velocity.y * sin) * seconds;
    const dz = (-velocity.x * sin - velocity.y * cos) * seconds;
    const previousX = camera.position.x, previousZ = camera.position.z;
    const exposed=windExposure({x:camera.position.x,y:character.height,z:camera.position.z},climate.wind,worldColliders);
    const windLook=windVisuals.update(seconds,elapsed,climate.wind,{heading:yaw,exposure:exposed,active:!terminalInteraction.locked&&!playerDead});
    const windMove=windMotion.step(seconds,climate.wind,{exposure:exposed,active:!terminalInteraction.locked&&!playerDead&&mouse.active});
    if (!terminalInteraction.locked&&!playerDead&&(!watcher||mouse.active)) character.update(seconds, dx+windMove.dx, dz+windMove.dz, worldColliders);
    windAudio.update(climate.wind,{active:document.hasFocus()&&!document.hidden&&!playerDead,exposure:exposed,heading:yaw});
    const floorHeight = character.groundHeight;
    const speed = seconds > 0 ? Math.hypot(camera.position.x-previousX, camera.position.z-previousZ)/seconds : 0;
    const strideRate = THREE.MathUtils.mapLinear(
      THREE.MathUtils.clamp(speed, walkSpeed, runSpeed), walkSpeed, runSpeed, 3.4, 2.2
    );
    walkPhase += speed * seconds * strideRate;
    const groundedBlend = Math.exp(-Math.max(0, character.height - floorHeight) * 8);
    const bob = Math.sin(walkPhase * 2) * 0.019 * Math.min(1, speed) * groundedBlend;
    camera.position.y = eyeHeight + character.height + character.cameraOffset + bob;
    camera.rotation.set(pitch + character.cameraOffset * 0.16, yaw,
      Math.sin(walkPhase) * 0.0015 * Math.min(1, speed) * groundedBlend + windLook.roll);

    watcher?.update(seconds,{x:camera.position.x,z:camera.position.z,feet:character.height},{active:mouse.active&&!playerDead,darkness,observingWorld:!terminalInteraction.locked,wind:climate.wind});
    antenna.update(seconds,climate.wind);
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
    meadow.position.set(camera.position.x, grassProfile.canopyHeight*Math.cos(windLook.bend*Math.PI/2), camera.position.z);
    grassInteraction.update(fieldPosition.x, fieldPosition.y, seconds, character.grounded && floorHeight < 0.1,watcher?.trail()??[]);
    for(const material of [grassMaterial,meadowMaterial]){
      const u=material.uniforms;u.windStrength.value=windLook.bend;u.windPulse.value=windLook.pulse;u.windPhase.value=windLook.phase;u.windWaveAmplitude.value=windLook.waveAmplitude;u.windWaveLength.value=windLook.waveLength;u.windFlutter.value=windLook.flutter;
      u.windDirection.value.set(windLook.direction.x,windLook.direction.z);
    }
    windParticles.update(seconds,elapsed,camera.position,climate.wind,{darkness,exposure:exposed,viewportHeight:canvas.height});
    grassMaterial.uniforms.time.value = elapsed;
    meadowMaterial.uniforms.time.value = elapsed;
    handheld.update(seconds, elapsed, camera.aspect, camera.position, yaw,
      { windSway:windLook.hand, night: skyState.isNight, darkness, speed, walkPhase });
    const logicalPosition = camera.position.clone();
    const logicalRotation = camera.rotation.clone();
    terminalInteraction.apply(seconds);
    renderer.render(scene, camera);
    camera.position.copy(logicalPosition);
    camera.rotation.copy(logicalRotation);
    if (!terminalInteraction.locked) handheld.render(renderer);
  }
  requestAnimationFrame(frame);
}

function createGrassGeometry(size, count, profile) {
  const geometry = new THREE.InstancedBufferGeometry();
  const vertices = [];
  const indices = [];
  const widths = profile.minHeight < 0.4
    ? [0.4, 1, 0] : [0.18, 1, 0.85, 0.45, 0];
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
    plants[i * 4 + 2] = profile.minHeight + random() * profile.heightRange;
    plants[i * 4 + 3] = random() * Math.PI * 2;
    variations[i] = random();
  }
  geometry.setAttribute("plant", new THREE.InstancedBufferAttribute(plants, 4));
  geometry.setAttribute("variation", new THREE.InstancedBufferAttribute(variations, 1));
  geometry.instanceCount = count;
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), size * Math.SQRT2 / 2 + 3);
  return geometry;
}
