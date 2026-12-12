import {createWorldTablet} from './world-tablet.js';
import {createInteractionOutline} from './interaction-outline.js';
import {createTrainPassenger,TRAIN_DRIVE} from './train-drive.js';
import {createTablet} from './tablet.js';
import {createTrain,TRAIN} from './train.js';
import {createGrassField,grassLOD} from './grass-field.js';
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
  const grassProfile = scenario.grass,isTrain=scenario.structure==='train',isShort=grassProfile.minHeight<.4;
  const landmark=isTrain?{x:TRAIN.x,z:TRAIN.z,ramp:TRAIN.ramp}:GAZEBO;
  const spawn=isTrain?TRAIN.spawn:{x:FIELD.spawnX,z:FIELD.spawnZ};
  const mapLandmarks={gazebo:isTrain?null:GAZEBO,helipad:isTrain?null:HELIPAD,train:isTrain?{...TRAIN}:null};
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;

  const scene = new THREE.Scene();
  if(isTrain)scene.fog=new THREE.FogExp2('#8fa3b0',.0075);
  const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.08, 12000);
  camera.rotation.order = "YXZ";
  const eyeHeight = 1.66;
  camera.position.set(spawn.x, eyeHeight, spawn.z);
  const sunDirection = new THREE.Vector3(0.42, 0.46, -0.78).normalize();
  const hazeColor = isTrain?new THREE.Color('#8fa3b0'):new THREE.Color(0.40,0.49,0.29);
  const dayHaze = hazeColor.clone();
  const nightHaze = new THREE.Color(0.002, 0.004, 0.009);
  const daylight = new THREE.HemisphereLight(isTrain?0xc1cbd2:0xd6eaff,isTrain?0x444b3d:0x4e542f,isTrain?4:2);
  scene.add(daylight);
  const industrialFill=isTrain?new THREE.AmbientLight(0xb9c4cb,1.2):null;
  if(industrialFill)scene.add(industrialFill);
  const clock=createGameClock(),wind=createWindSystem({automatic:true,now:clock.now}),weather=createWeather({windSystem:wind}),windMotion=createWindMotion(),windAudio=createWindAudio();
  const windVisuals=createWindVisualMotion(),windParticles=createWindParticles(scene);
  const moonDirection=new THREE.Vector3();
  const moonlight=new THREE.DirectionalLight(0xa6c3ee,0);
  moonlight.target.position.set(landmark.x,isTrain?TRAIN.floor:0,landmark.z);
  scene.add(moonlight,moonlight.target);
  const sunlight = new THREE.DirectionalLight(0xffeed0, 2.7);
  sunlight.position.copy(sunDirection).multiplyScalar(120);
  scene.add(sunlight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = isTrain?THREE.PCFShadowMap:THREE.PCFSoftShadowMap;
  sunlight.castShadow = true;
  sunlight.shadow.mapSize.set(isTrain?2048:1024,isTrain?2048:1024);
  Object.assign(sunlight.shadow.camera,{left:isTrain?-32:-16,right:isTrain?32:16,top:isTrain?32:16,bottom:isTrain?-32:-16,near:1,far:220});
  sunlight.shadow.bias=-0.0003;
  sunlight.shadow.normalBias=isTrain?.01:.025;
  sunlight.target.position.set(landmark.x,isTrain?TRAIN.floor:0,landmark.z);
  scene.add(sunlight.target);
  // Preserve the castle builder and collisions for a later stage of the game.
  const castleEnabled = false;
  const castle = castleEnabled ? createCastle(scene) : null;
  if(!isTrain)createHelipad(scene);
  const gazebo = isTrain?createTrain(scene,null,{withComputer:false}):createGazebo(scene);
  const worldColliders = [...(gazebo?.colliders ?? []), ...(castle?.colliders ?? [])];
  const airdrop=createAirdrop(scene,worldColliders,{destination:isTrain?TRAIN.supply:HELIPAD});
  scene.add(camera);
  const handheld = createHandheld(camera,{landmarks:mapLandmarks});
  const tablet=isTrain?createTablet(camera,{landmarks:mapLandmarks,onChange:locked=>{
    document.body.classList.toggle('holding-tablet',locked);
    if(!locked){syncEquipmentButtons();mouse.returnFromTerminal();}
  }}):null;
  const worldTablet=tablet?createWorldTablet(scene,camera,tablet,worldColliders):null;
  const interactionOutline=createInteractionOutline(scene,camera,worldColliders);
  if(tablet)gazebo.apps=tablet.apps;
  const antenna=createAntennaSystem({scene,camera,airdrop,colliders:worldColliders,onCarry:value=>{handheld.setCarryCase(value);if(value)character.cancel();}});
  gazebo.apps.setWindSource({snapshot:()=>wind.sample(clock.now),add:options=>{wind.setAutomatic(false);return options.speedKmh?wind.start(options,clock.now):wind.clear();},clear:()=>{wind.setAutomatic(false);wind.clear();},setAutomatic:value=>wind.setAutomatic(value)});
  gazebo.apps.setClimateSource({snapshot:now=>({...antenna.telemetry,weather:weather.sample(now)})});
  const vegetationOffset = new THREE.Vector2();
  const fieldPosition = new THREE.Vector2();
  const character = createCharacterController(camera.position);
  const trainPassenger=isTrain?createTrainPassenger():null;
  if(isTrain)gazebo.apps.setTrainSource({snapshot:()=>gazebo.telemetry,ramp:action=>gazebo.requestRamp(action,camera.position,character.height),stop:()=>{gazebo.stop();return true;}});
  const mouse = createMouseControl({
    isCaptured:()=>document.pointerLockElement===canvas,
    requestCapture:()=>capturePointer(),releaseCapture:()=>document.exitPointerLock(),
    onMode:active=>document.body.classList.toggle("mouse-released",!active),
  });
  let escapeHandled=false;
  const terminalInteraction = tablet??createTerminalInteraction(camera,gazebo,locked=>{
    document.body.classList.toggle("using-terminal",locked);
    if (!locked) { syncEquipmentButtons(); mouse.returnFromTerminal(); }
  });

  let playerDead=false;
  const watcher=createWatcher({scene,camera,gazebo:landmark,colliders:worldColliders,onDeath(){
    playerDead=true;resetInput();handheld.close();tablet?.exit();mouse.release();
    document.querySelector("#watcher-death").hidden=false;
  }});
  gazebo.apps.setEditorWorld({
    snapshot:()=>({player:{x:camera.position.x,z:camera.position.z},gazebo:{x:landmark.x,z:landmark.z},helipad:mapLandmarks.helipad,train:mapLandmarks.train,creatures:watcher.snapshot()}),
    spawn:(x,z)=>watcher.spawn(x,z),clear:()=>watcher.clear(),
  });
  function restart(){clock.reset();location.reload();}
  document.querySelector("#retry").addEventListener("click",restart);

  const skyMaterial = new THREE.ShaderMaterial({
    uniforms: { industrialSky:{value:isTrain?1:0}, sunDirection: { value: sunDirection }, moonDirection: { value: moonDirection }, night: { value: 0 }, hazeColor: { value: hazeColor } },
    vertexShader: skyVertex,
    fragmentShader: skyFragment,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(10000, 48, 24), skyMaterial);
  sky.frustumCulled = false;
  sky.renderOrder = -3;
  scene.add(sky);

  // One flat, filtered ground surface: no floating canopy crossing the blades.
  const groundMaterial=new THREE.ShaderMaterial({
    uniforms:{shortGrass:{value:isShort?1:0},helipadPosition:{value:new THREE.Vector2(HELIPAD.x,HELIPAD.z)},helipadRadius:{value:isTrain?-1000:HELIPAD.clearingRadius},gazeboPosition:{value:new THREE.Vector2(GAZEBO.x,GAZEBO.z)},gazeboEnabled:{value:isTrain?0:1},fieldOffset:{value:new THREE.Vector2()},windDirection:{value:new THREE.Vector2()},windStrength:{value:.05},windPulse:{value:0},windPhase:{value:0},windWaveAmplitude:{value:.006},windWaveLength:{value:11},windFlutter:{value:.002},hazeColor:{value:hazeColor},night:{value:0}},
    vertexShader:meadowVertex,fragmentShader:meadowFragment,side:THREE.DoubleSide
  });
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(28000,28000),groundMaterial);
  ground.rotation.x=-Math.PI/2;ground.renderOrder=-2;ground.frustumCulled=false;scene.add(ground);
  const lod=grassLOD(grassProfile);
  const grassInteraction = createGrassInteraction();
  const grassMaterial = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },windStrength:{value:.05},windPulse:{value:0},windPhase:{value:0},windWaveAmplitude:{value:.006},windWaveLength:{value:11},windFlutter:{value:.002},windDirection:{value:new THREE.Vector2(0,0)},
      bendScale: { value: grassProfile.bendScale },
      widthScale: { value: grassProfile.widthScale },
      lodDistances:{value:new THREE.Vector4(...lod.ranges)},lodDensities:{value:new THREE.Vector2(...lod.densities)},
      shortGrass: { value: isShort?1:0 },
      sunDirection: { value: sunDirection },
      hazeColor: { value: hazeColor },
      interactionMap: { value: grassInteraction.texture },
      interactionOrigin: { value: grassInteraction.origin },
      interactionSize: { value: grassInteraction.size },
      fieldOffset: { value: vegetationOffset },
      gazeboPosition: { value: new THREE.Vector2(GAZEBO.x, GAZEBO.z) },
      gazeboEnabled: { value: isTrain?0:1 },
      castleClearing: { value: castleEnabled ? 1 : 0 },
      helipadPosition: { value: new THREE.Vector2(HELIPAD.x, HELIPAD.z) },
      helipadRadius: { value: isTrain?-1000:HELIPAD.clearingRadius },
      night: { value: 0 },
    },
    vertexShader: grassVertex,
    fragmentShader: grassFragment,
    side: THREE.DoubleSide,
  });
  for(const material of [grassMaterial,groundMaterial])Object.assign(material.uniforms,{trainEnabled:{value:isTrain?1:0},trainX:{value:TRAIN.x},rampProgress:{value:1},industrialGrass:{value:isTrain?1:0},trainRamp:{value:new THREE.Vector4(TRAIN.entryZ,TRAIN.rampEndX,TRAIN.rampStartX,TRAIN.rampWidth)}});
  const grassField=createGrassField(scene,grassMaterial,grassProfile);

  let yaw = Math.atan2(spawn.x-landmark.x,spawn.z-landmark.z);
  let pitch = -0.025;
  let walkPhase = 0;
  let lookDrag = null;
  let previousTime = null;
  let elapsed = 0;
  let active = true;
  const keys = new Set();
  const velocity = new THREE.Vector2();
  const recentLook=new THREE.Vector2();
  const intended = new THREE.Vector2();
  const gpsButton = document.querySelector("#gps-device");
  function syncEquipmentButtons() {
    gpsButton.setAttribute("aria-pressed", String(isTrain?tablet.locked:handheld.gpsOpen));
    document.querySelector("#aim").hidden = terminalInteraction.locked||handheld.gpsOpen;
    document.querySelector("#deploy-antenna").hidden=!(antenna.carrying||["dropped","deployed","fallen"].includes(antenna.state));
    document.querySelector("#drop-antenna").hidden=!antenna.carrying;
  }
  function toggleGPS() {
    if (terminalInteraction.locked) { leaveTerminal(); return; }
    if(isTrain&&gazebo.lever.locked){gazebo.lever.exit();character.leaveClimb();yaw=camera.rotation.y;pitch=camera.rotation.x;return;}
    if(antenna.carrying||isTrain&&!worldTablet.owned)return;

    if (isTrain || character.grounded) {
     if(terminalInteraction.tryEnter()) {
      if(!isTrain)resetInput();handheld.close();syncEquipmentButtons();
      mouse.resume();
      return;
     }
    }
    if(isTrain)return;
    handheld.toggleGPS();
    syncEquipmentButtons();
  }
  gpsButton.addEventListener("click", toggleGPS);
  if(isTrain)gpsButton.setAttribute("aria-label","Tablet de campo (E)");
  function deployAntenna(){antenna.deploy({feet:character.height,grounded:character.grounded});syncEquipmentButtons();}
  function dropAntenna(){throwHeldItem();}
  document.querySelector("#deploy-antenna").addEventListener("click",deployAntenna);
  document.querySelector("#drop-antenna").addEventListener("click",dropAntenna);

  function inheritedSpeed(){return isTrain&&(gazebo.supports(camera.position,character.height)||gazebo.lever.locked)?gazebo.drive.speed:0;}
  function throwContext(){const sin=Math.sin(yaw),cos=Math.cos(yaw);return {look:{x:recentLook.x,y:recentLook.y},motion:{x:velocity.x*cos-velocity.y*sin,z:-velocity.x*sin-velocity.y*cos}};}
  function throwHeldItem(){if(antenna.carrying){antenna.throw(inheritedSpeed(),throwContext());syncEquipmentButtons();return true;}if(worldTablet&&tablet.locked&&!tablet.typing){const result=worldTablet.throw(inheritedSpeed(),throwContext());syncEquipmentButtons();return result;}return false;}
  function selectableObjects(){
    const candidates=[];
    if(antenna.selectable)candidates.push({id:'antenna',object:antenna.model.root,ownColliders:antenna.ownColliders,range:3.1,act:()=>antenna.interact()});
    if(airdrop.landed&&!airdrop.opened)candidates.push({id:'crate',object:airdrop.lid,act:()=>airdrop.tryOpen(camera)});
    if(worldTablet?.thrown)candidates.push({id:'tablet',object:worldTablet.root,act:()=>worldTablet.pickup()});
    if(isTrain)candidates.push({id:'lever',object:gazebo.lever.root,ownColliders:gazebo.lever.ownColliders,range:2.6,act:()=>{if(!gazebo.lever.enter(camera))return false;tablet.exit();keys.clear();velocity.set(0,0);character.cancel();return true;}});
    else if(gazebo.screenRig)candidates.push({id:'terminal',object:gazebo.screenRig,act:()=>{if(!terminalInteraction.tryEnter())return false;resetInput();handheld.close();mouse.resume();return true;}});
    return candidates;
  }
  function look(dx, dy) {
    if (terminalInteraction.locked&&!isTrain||isTrain&&gazebo.lever.locked) return;
    recentLook.set(recentLook.x*.65+dx*.35,recentLook.y*.65+dy*.35);
    yaw -= dx * 0.0022;
    pitch = THREE.MathUtils.clamp(pitch - dy * 0.0022, -1.35, 1.35);
  }

  function releaseWorldMouse() {
    if(isTrain&&gazebo.lever.locked){gazebo.lever.exit();character.leaveClimb();yaw=camera.rotation.y;pitch=camera.rotation.x;}
    mouse.release();resetInput();handheld.close();syncEquipmentButtons();
  }
  function leaveTerminal() {
    terminalInteraction.exit();
    mouse.returnFromTerminal();
  }
  function requestLookLock() {
    if (!terminalInteraction.locked||isTrain) mouse.resume();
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
    if (terminalInteraction.locked&&!isTrain) {
      if (document.pointerLockElement !== canvas) terminalInteraction.moveCursor(event.clientX,event.clientY,innerWidth,innerHeight);
      if (event.button === 0) {
        try{canvas.setPointerCapture(event.pointerId);}catch{}
        terminalInteraction.pointerDown();
      }
      else if(event.button===2)terminalInteraction.contextMenu();
      return;
    }
    if (event.button !== 0) return;
    if(isTrain&&gazebo.lever.locked){gazebo.lever.down();return;}
    if(mouse.active&&!tablet?.typing){if(!throwHeldItem()){const selected=interactionOutline.update(selectableObjects());if(selected?.act()){syncEquipmentButtons();interactionOutline.clear();}}}
    mouse.resume();
    if(event.pointerType === "touch") {
      lookDrag = { id: event.pointerId, x: event.clientX, y: event.clientY };
      try { canvas.setPointerCapture(event.pointerId); } catch {}
    }
  });
  document.addEventListener("pointermove", (event) => {
    if(isTrain&&gazebo.lever.locked){gazebo.lever.drag(event.movementY||0);return;}
    if (terminalInteraction.locked&&!isTrain) {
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
  document.addEventListener("pointerup", event=>{if(event.button===0){terminalInteraction.pointerUp();if(isTrain)gazebo.lever.up();}});
  document.addEventListener("pointercancel", ()=>terminalInteraction.cancelDrag());
  canvas.addEventListener("pointerup", releaseLook);
  canvas.addEventListener("pointercancel", releaseLook);
  canvas.addEventListener("lostpointercapture", releaseLook);
  canvas.addEventListener("wheel",event=>{if(terminalInteraction.locked&&!isTrain){event.preventDefault();gazebo.apps.wheel(event.deltaY*.45);}},{passive:false});
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());

  const walkSpeed = 3.4;
  const runSpeed = 6.8;
  const movementKeys = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ShiftLeft", "ShiftRight", "Space"]);
  window.addEventListener("keydown", (event) => {
    if(playerDead){if(event.code==="Enter")restart();event.preventDefault();return;}
    watcher?.unlock();windAudio.unlock();
    if(event.code==="Escape")escapeHandled=true;
    if(tablet?.locked&&event.code==='Enter'){
      event.preventDefault();if(!event.repeat&&tablet.beginInput()){keys.clear();velocity.set(0,0);character.cancel();windMotion.reset();}return;
    }
    if(tablet?.locked&&event.code==='Escape'){event.preventDefault();if(!event.repeat)leaveTerminal();return;}
    if (terminalInteraction.locked&&!isTrain) {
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
      if(isTrain&&gazebo.lever.locked)return;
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
  document.addEventListener("focusin",event=>{if(tablet?.locked&&event.target?.matches?.("input,textarea")){keys.clear();velocity.set(0,0);}});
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
    elapsed += seconds;recentLook.multiplyScalar(Math.exp(-seconds*8));
    clock.update(realSeconds);
    const climate=weather.sample(clock.now);
    climate.wind=wind.update(clock.now,{temperatureC:climate.temperatureC,clearDay:climate.cloudCover===0,precipitationActive:climate.precipitation?.active??false});
    const supported=isTrain&&gazebo.supports(camera.position,character.height);
    const tabletSupported=isTrain&&worldTablet.thrown&&worldTablet.grounded&&gazebo.supports(worldTablet.body.position,worldTablet.feet);
    const antennaSupported=isTrain&&antenna.transportable&&gazebo.supports(antenna.model.root.position,antenna.platformFeet);
    const trainDelta=gazebo.update(seconds,camera.position,clock.now,climate.wind);
    if(isTrain){if(antennaSupported)antenna.translateWithPlatform(trainDelta,gazebo.drive.speed);if(tabletSupported)worldTablet.translate(trainDelta,gazebo.drive.speed);camera.position.z+=trainPassenger.step(seconds,{supported:supported||gazebo.lever.locked,grounded:character.grounded||gazebo.lever.locked,speed:gazebo.drive.speed,deltaZ:trainDelta});landmark.z=gazebo.positionZ;mapLandmarks.train.z=mapLandmarks.train.entryZ=gazebo.positionZ;mapLandmarks.train.rampProgress=gazebo.rampProgress;}
    airdrop.update(clock.now,gazebo.apps.session.snapshot.delivery,climate.wind);
    const skyState=clock.sky,darkness=skyState.darkness;
    hazeColor.copy(dayHaze).lerp(nightHaze,darkness);
    if(scene.fog)scene.fog.color.copy(hazeColor);
    sunDirection.set(skyState.sun.x,skyState.sun.y,skyState.sun.z);
    moonDirection.set(skyState.moon.x,skyState.moon.y,skyState.moon.z);
    if(isTrain)sunlight.target.position.set(TRAIN.x,TRAIN.floor,camera.position.z);
    sunlight.position.copy(sunDirection).multiplyScalar(120).add(sunlight.target.position);
    sunlight.intensity=skyState.sunIntensity;
    sunlight.color.setRGB(1,1-.25*(1-skyState.daylight),.82-.25*(1-skyState.daylight));
    moonlight.position.copy(moonDirection).multiplyScalar(120).add(moonlight.target.position);
    moonlight.intensity=skyState.moonIntensity;
    daylight.intensity=THREE.MathUtils.lerp(isTrain?4:2,.018,darkness);
    if(industrialFill)industrialFill.intensity=THREE.MathUtils.lerp(1.2,.008,darkness);

    skyMaterial.uniforms.night.value = darkness;
    grassMaterial.uniforms.night.value = darkness;
    groundMaterial.uniforms.night.value = darkness;
    const forward = Number(keys.has("KeyW")) - Number(keys.has("KeyS"));
    const sideways = Number(keys.has("KeyD")) - Number(keys.has("KeyA"));
    intended.set(sideways, forward);
    if (intended.lengthSq() > 1) intended.normalize();
    const sprinting = (!terminalInteraction.locked||isTrain)&&!tablet?.typing&&(keys.has("ShiftLeft") || keys.has("ShiftRight"));
    const survivalSpeed=watcher?watcher.stamina.update(mouse.active&&!playerDead?seconds:0,sprinting&&!antenna.carrying&&(!terminalInteraction.locked||isTrain),!!(forward||sideways)):sprinting?runSpeed:walkSpeed;
    intended.multiplyScalar(antenna.carrying?ANTENNA_CARRY_SPEED:survivalSpeed);
    const response = 1 - Math.exp(-seconds * (forward || sideways ? (antenna.carrying?7:12) : 16));
    if(tablet?.typing){intended.set(0,0);velocity.set(0,0);}
    velocity.lerp(intended, response);

    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    const dx = (velocity.x * cos - velocity.y * sin) * seconds;
    const dz = (-velocity.x * sin - velocity.y * cos) * seconds;
    const previousX = camera.position.x, previousZ = camera.position.z;
    const exposed=windExposure({x:camera.position.x,y:character.height,z:camera.position.z},climate.wind,worldColliders);
    const windLook=windVisuals.update(seconds,elapsed,climate.wind,{heading:yaw,exposure:exposed,active:(!terminalInteraction.locked||isTrain)&&!playerDead});
    const windMove=windMotion.step(seconds,climate.wind,{exposure:exposed,active:(!terminalInteraction.locked||isTrain)&&!tablet?.typing&&!playerDead&&mouse.active});
    const controlling=isTrain&&gazebo.lever.locked;
    if(controlling){velocity.set(0,0);windMotion.reset();}
    if (!controlling&&(!terminalInteraction.locked||isTrain)&&!playerDead&&(!watcher||mouse.active)) character.update(seconds, dx+windMove.dx, dz+windMove.dz, worldColliders);
    windAudio.update(climate.wind,{active:document.hasFocus()&&!document.hidden&&!playerDead,exposure:exposed,heading:yaw});
    const floorHeight = character.groundHeight;
    const speed = seconds > 0 ? Math.hypot(camera.position.x-previousX, camera.position.z-previousZ)/seconds : 0;
    const strideRate = THREE.MathUtils.mapLinear(
      THREE.MathUtils.clamp(speed, walkSpeed, runSpeed), walkSpeed, runSpeed, 3.4, 2.2
    );
    walkPhase += speed * seconds * strideRate;
    const groundedBlend = Math.exp(-Math.max(0, character.height - floorHeight) * 8);
    const bob = Math.sin(walkPhase * 2) * 0.019 * Math.min(1, speed) * groundedBlend;
    if(!controlling)camera.position.y = eyeHeight + character.height + character.cameraOffset + bob;
    const brakeShake=isTrain?gazebo.brakes.update(seconds,gazebo.drive,gazebo.positionZ,camera.position):{roll:0,y:0};
    if(!supported&&!controlling){brakeShake.y=0;brakeShake.roll=0;}
    if(!controlling)camera.rotation.set(pitch + character.cameraOffset * 0.16, yaw,
      Math.sin(walkPhase) * 0.0015 * Math.min(1, speed) * groundedBlend + windLook.roll);
    if(controlling)gazebo.lever.update(seconds,camera,character);
    camera.position.y+=brakeShake.y;camera.rotateZ(brakeShake.roll);

    watcher?.update(seconds,{x:camera.position.x,z:camera.position.z,feet:character.height},{active:mouse.active&&!playerDead,darkness,observingWorld:!terminalInteraction.locked||isTrain,wind:climate.wind});
    antenna.update(seconds,climate.wind,{speed:antennaSupported?gazebo.drive?.speed??0:0,acceleration:antennaSupported?(gazebo.drive.brakeIntensity>0?-TRAIN_DRIVE.braking:gazebo.drive.state==='ACELERANDO'?TRAIN_DRIVE.acceleration:0):0});
    worldTablet?.update(seconds);
    if(mouse.active&&!tablet?.typing&&!antenna.carrying&&!(tablet?.locked)&&!controlling)interactionOutline.update(selectableObjects());else interactionOutline.clear();
    fieldPosition.set(camera.position.x + vegetationOffset.x, camera.position.z + vegetationOffset.y);
    grassField.update(camera.position,vegetationOffset);
    sky.position.copy(camera.position);
    ground.position.set(camera.position.x,0,camera.position.z);
    groundMaterial.uniforms.fieldOffset.value.copy(vegetationOffset);
    grassInteraction.update(fieldPosition.x, fieldPosition.y, seconds, character.grounded && floorHeight < 0.1,watcher?.trail()??[]);
    for(const material of [grassMaterial,groundMaterial]){
      const u=material.uniforms;if(isTrain)u.rampProgress.value=gazebo.rampProgress;u.windStrength.value=windLook.bend;u.windPulse.value=windLook.pulse;u.windPhase.value=windLook.phase;u.windWaveAmplitude.value=windLook.waveAmplitude;u.windWaveLength.value=windLook.waveLength;u.windFlutter.value=windLook.flutter;
      u.windDirection.value.set(windLook.direction.x,windLook.direction.z);
    }
    windParticles.update(seconds,elapsed,camera.position,climate.wind,{darkness,exposure:exposed,viewportHeight:canvas.height});
    grassMaterial.uniforms.time.value = elapsed;

    handheld.update(seconds, elapsed, camera.aspect, camera.position, yaw,
      { windSway:windLook.hand, night: skyState.isNight, darkness, speed, walkPhase });
    tablet?.update(seconds,elapsed,clock.now,camera.position,yaw,darkness);
    const logicalPosition = camera.position.clone();
    const logicalRotation = camera.rotation.clone();
    terminalInteraction.apply(seconds);
    grassField.cull(camera);
    renderer.render(scene, camera);
    camera.position.copy(logicalPosition);
    camera.rotation.copy(logicalRotation);
    if (!terminalInteraction.locked) handheld.render(renderer);
    tablet?.render(renderer);
  }
  requestAnimationFrame(frame);
}
