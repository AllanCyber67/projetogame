import {createAccess} from './access.js?v=51';
import {lobbyAccess} from './lobby-access.js?v=51';
import {climbAudio} from './climb-audio.js';
import {fieldView} from './field-view.js';
import {createSluice} from './sluice.js?v=flow13';
import {doorFocus} from './doors.js';
import {campaignLift} from './campaign-lift.js?v=flow55';
import {createHall} from './hall.js?v=flow55';
import {blueZ,upperDeck,shutterX,blankZ,hallZ,hallCenter,hallStops,arrivalZ,atriumZ,startStep} from './room.js';
import {createEntrance} from './entrance.js?v=flow54';
import {createBar} from "./bar.js";
import {showroom,areca} from "./atelier.js";
import {campaign} from "./campaign.js";
import {createElevator} from "./elevator.js";
import {createWing} from "./wing.js";
import {createWeapon} from './weapon.js';
import {gallery} from "./gallery.js";
import {createWind} from './wind.js';
import {createBody} from "./body.js";
import * as T from '../novo-jogo/vendor/three.module.js';
import {cardStop,shutter,pieces,pieceMeshes,lift,liftStops,landings,ceiling,highRoute,missionHall} from './room.js';
import {Player,tick,smooth} from './motion.js';

const scene=new T.Scene();
const lobby=new T.Group(), missionSet=new T.Group();
scene.add(lobby,missionSet);
const camera=new T.PerspectiveCamera(72,1,.045,145);
const renderField=fieldView();
const renderer=new T.WebGLRenderer({antialias:true});

renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate=false;
renderer.shadowMap.needsUpdate=true;
document.body.append(renderer.domElement);
const ambient=new T.HemisphereLight(0xf6faff,0xd8e0ef,2.22);
scene.add(ambient);
const light=new T.DirectionalLight(0xfff9ed,1.12);
light.position.set(31,96,22);
light.target.position.y=36;
scene.add(light.target);
light.castShadow=true;
Object.assign(light.shadow.camera,{left:-36,right:36,top:54,bottom:-54,far:145});
light.shadow.mapSize.set(2048,2048);
light.shadow.normalBias=.018;
scene.add(light);

const line=new T.LineBasicMaterial({color:0x8293ab,transparent:true,opacity:.55});
import {lobbyPipes} from './pipe-kit.js';
const solids=[];
lobbyPipes(lobby,solids);
const focusDoor=doorFocus(camera,solids);
for (const p of pieces) {
  if(p.bodyOnly) continue;
  const geometry=p.roundRadius ? new T.CylinderGeometry(p.roundRadius,p.roundRadius,p.thickness,40)
    : new T.BoxGeometry(p.width,p.thickness,p.depth);
  geometry.applyMatrix4(new T.Matrix4().makeShear(p.railX||0,0,0,0,0,-p.slope));
  const color=p.shell && p.top===0?0xcbd3dd:0xffffff;
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color:p.color??color}));
  mesh.position.set(p.x,p.top-p.thickness/2+p.depth*p.slope/2,p.front-p.depth/2);
  mesh.castShadow=!p.shell;
  if(p.display) mesh.visible=false;
  if(p.roundRadius) p.proxy=mesh;
  if(p.taper || p.sofa) mesh.raycast=()=>{}; // A malha inclinada visível recebe os tiros.
  // O bloqueio de passagem só vale para o corpo. Os tiros usam a cabine real.
  if(p===cardStop||p===shutter||liftStops.includes(p)||hallStops.includes(p)) mesh.raycast=()=>{};
  mesh.receiveShadow=true;
  if (!p.shell) mesh.add(new T.LineSegments(new T.EdgesGeometry(geometry),line));
  (p.front < -29 ? missionSet : lobby).add(mesh);
  pieceMeshes.set(p,mesh);
  solids.push(mesh);
}
const gridColor=0x9aa9bc;
const grid=new T.GridHelper(48,24,gridColor,gridColor);
grid.position.y=.002;
grid.material.transparent=true;
grid.material.opacity=.4;
lobby.add(grid);
// Mesma malha de 2 m do lobby, recortada na largura do corredor.
const tiles=[];
for(let x=-3;x<=3;x+=2) tiles.push(x,0,-30,x,0,-70.5);
for(let z=-30;z>=-70;z-=2) tiles.push(-3,0,z,3,0,z);
const {front,back,half}=missionHall;
const tileGeometry=new T.BufferGeometry();
tileGeometry.setAttribute("position",new T.Float32BufferAttribute(tiles,3));
const floorLines=grid.material.clone();
floorLines.vertexColors=false;
floorLines.color.set(gridColor);
const corridorGrid=new T.LineSegments(tileGeometry,floorLines);
corridorGrid.position.y=grid.position.y;
missionSet.add(corridorGrid);

// Faixas de luz embutidas e juntas das paredes.
const strips=[];
function strip(x,y,z,w,h,d,color) {
  strips.push({x,y,z,w,h,d,color});
}
for(let x=.6;x<half;x+=1.2) {
  for(const side of [-1,1]) strip(side*x,.002,(front+back)/2,.009,.003,front-back,0xabb1b7);
}
for(let z=front-1.2;z>back;z-=1.2) strip(0,.002,z,2*half,.003,.009,0xabb1b7);
function buildStrips(parent,strips) {
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),strips.length);
  const matrix=new T.Matrix4();
  strips.forEach(({x,y,z,w,h,d,color},i)=>{
    mesh.setMatrixAt(i,matrix.makeScale(w,h,d).setPosition(x,y,z));
    mesh.setColorAt(i,new T.Color(color));
  });
  parent.add(mesh);
}
for (let n=-20;n<=20;n+=4) {
  strip(n,ceiling-.01,0,.55,.02,44,0xffffff);
  for (const s of [-23.99,23.99]) {
    if(s<0 || n!==0) strip(n,ceiling/2,s,.025,ceiling,.02,0xaab7c7);
    strip(s,ceiling/2,n,.02,ceiling,.025,0xaab7c7);
  }
}
for (const s of [-23.97,23.97]) {
  if(s<0) strip(0,.12,s,48,.24,.02,0x7e90a7);
  else for(const side of [-1,1]) strip(side*13.4,.12,s,21.2,.24,.02,0x7e90a7);
  strip(s,.12,0,.02,.24,48,0x7e90a7);
  for (let y=10;y<ceiling;y+=12) {
    strip(0,y,s,48,.25,.02,0xffffff);
    strip(s,y,0,.02,.25,48,0xffffff);
  }
}

// Bordas coloridas ajudam a distinguir os níveis ao olhar para baixo.
for (const p of highRoute) {
  if (p.slope) continue;
  const color=p.top<21 ? 0x238394 : p.top<33 ? 0x455dc1 : 0xce6829;
  for (const z of [p.front,p.back]) strip(p.x,p.top-.06,z,p.width,.10,.012,color);
  for (const x of [p.left,p.right]) strip(x,p.top-.06,p.front-p.depth/2,.012,.10,p.depth,color);
}
// Setas rentes ao piso indicam as mudanças de direção.
function arrow(x,y,z,angle) {
  const shape=new T.Shape();
  shape.moveTo(0,-.46);
  shape.lineTo(.46,.32);
  shape.lineTo(0,.08);
  shape.lineTo(-.46,.32);
  shape.closePath();
  const mesh=new T.Mesh(new T.ShapeGeometry(shape),
    new T.MeshBasicMaterial({color:0x23659a,side:T.DoubleSide}));
  mesh.position.set(x,y+.008,z);
  mesh.rotation.set(Math.PI/2,angle,0,'YXZ');
  lobby.add(mesh);
}
for (const base of [9,21,33]) {
  arrow(9,base+1.92,-16.5,Math.PI);
  arrow(9,base+6.96,.5,Math.PI/2);
  arrow(-11.75,base+6.96,.5,0);
}
arrow(-11.75,45,-16.5,0);
arrow(-11.75,45,-19.5,-Math.PI/2);
arrow(-3.25,45,-19.5,Math.PI);
// Faixa azul indica a extremidade livre de cada patamar.
for (const p of landings) {
  const z=p.front-p.depth/2;
  strip(p.right-.14,p.top+.004,z,.15,.006,p.depth,0x296db0);
  const label=document.createElement('canvas');
  label.width=512;
  label.height=192;
  const ctx=label.getContext('2d');
  ctx.font='bold 124px system-ui';
  ctx.textAlign='center';
  ctx.fillStyle='#23588b';
  ctx.fillText(p.top.toLocaleString('pt-BR')+' m',256,141);
  const map=new T.CanvasTexture(label);
  map.colorSpace=T.SRGBColorSpace;
  const marking=new T.Mesh(new T.PlaneGeometry(2.4,.9),
    new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  marking.rotation.set(-Math.PI/2,-Math.PI/2,0,'YXZ');
  marking.position.set(p.right-1.1,p.top+.01,z);
  lobby.add(marking);
}

gallery(lobby,missionSet,strip);
const lamps=showroom(lobby,missionSet);
arrow(-3.25,45,-8.1,Math.PI);
arrow(-3.25,53,13.5,-Math.PI/2);
arrow(13,61,13.5,0);
arrow(13,69,-11.5,0);
let sluice;
let entrance=createEntrance(scene,solids,areca());
const wind=createWind();
const climbSounds=climbAudio(wind.burst);
const player=new Player();
const groundRoom=entrance;
const shuttle=campaignLift(scene,entrance.site,camera,player,wind.burst,(destination,arrivalSide)=>{
  weapon.checkpoint();
  entrance.site.visible=false;
  scene.remove(entrance.site);
  if(destination===blueZ){
    entrance=createHall(scene,solids,null,'blue');
    shuttle.landing(entrance);
    yaw=-Math.PI/2;pitch=0;
    return;
  }
  if(destination===atriumZ){
    entrance=groundRoom;
    scene.add(entrance.site);
    shuttle.landing(entrance);
    yaw=Math.PI;pitch=0;
    return;
  }
  if(destination===blankZ) {
    yaw=-Math.PI/2; pitch=0;
    wing.station(-arrivalSide);
    weapon.employeeSpare();
    entrance=createHall(scene,solids,null,true,arrivalSide,(event,speed)=>{
      if(event==="caster")wind.burst(event,1,0,false,1,speed);
      else if(event==="deploy") wing.deploy();
      else {
        const distance=Math.hypot(player.x-shutterX+1,player.z-blankZ-4);
        if(event==='detect') wind.burst('dispatch',2);
        wind.burst(event,distance,0,false,1,speed);
      }
    });
    shuttle.landing(entrance);
    return;
  }
  if(destination===hallZ) {
    entrance=createHall(scene,solids,areca(),false,arrivalSide);
    shuttle.landing(entrance);

    shuttle.connect(entrance.lifts);
    return;
  }
  yaw=-Math.PI/2; pitch=0;
  entrance=createEntrance(scene,solids,areca(),1);
  sluice=createSluice(entrance.site,camera,wind.burst);
},solids);
const elevator=createElevator(lobby,solids,camera,player,wind.burst);
const wing=createWing(lobby,camera,solids,player,wind.burst,missionSet);
const bar=createBar(scene,player,camera,solids,lamps);
const weapon=createWeapon(scene,camera,solids,player,wind.burst,wing,lobby,bar);
const access=createAccess(camera,solids,weapon,wind.burst);
shuttle.reader(access);
let lockTests;
function setupLobby(){
  lockTests??=lobbyAccess(lobby,solids,access,camera,weapon,wind.burst);
}
function readPanel(){
  if(wing.dead || player.impact || !access.open())return false;
  if(access.active){lockTests?.focus(true);keys.clear();jump=0;}
  return true;
}

let recline=0,bob=0,flex=0,landing=0,depth=0;
const body=createBody(scene);
const panel=document.querySelector('main'), button=document.querySelector('button');
const keys=new Set();
let crouch=false,travelX=0,travelZ=0;
let yaw=0,pitch=-.18,jump=0,last=0,elapsed=0;
const mission=campaign(missionSet,lobby,strip,player,camera,(x,z,y)=>{
  Object.assign(player,new Player(),{x,z,y,eye:y+1.53});
  yaw=0; pitch=.095; bob=recline=flex=landing=0;
  crouch=false; jump=0;
  weapon.startCampaign();
  weapon.checkpoint();
});
buildStrips(lobby,strips.filter(p=>p.z>=-29));
buildStrips(missionSet,strips.filter(p=>p.z< -29));
function draw(dt=0) {
  const inCorridor=player.z < -29;
  lobby.visible=!inCorridor;
  const inAtrium=player.z< -170;
  missionSet.visible=inCorridor && !inAtrium;
  const inside=T.MathUtils.smoothstep(-player.z,69.4,71.2)*
    T.MathUtils.smoothstep(player.z,front-1.6,front+.4);
  ambient.intensity=2.22-1.76*inside;
  light.intensity=1.12-.99*inside;
  ambient.color.setHex(inCorridor ? 0xfff8ea : 0xf6faff);
  ambient.groundColor.setHex(inCorridor ? 0xe8e5de : 0xd8e0ef);
  entrance.light(inAtrium,ambient,light,renderer);
  body.draw(player,yaw,pitch,flex);
  const hit=player.impact;
  const bounce=player.bounce;
  const lean=player.lean;
  const shake=bounce ? lean*(1-smooth(bounce.t/.43)) : 0;
  const phase=(bounce?.t ?? 0)*58;
  const jolt=hit ? hit.strength*(hit.front ? 1:.28)*smooth(hit.t/.035)*
    (1-smooth(hit.t/.52)) : 0;
  const pulse=(hit?.t ?? 0)*66;
  const spin=hit?.rig.rotation;
  const sideFall=hit && !hit.front ? hit.side*player.fall : 0;
  const lookUp=hit?.trip ? -.84*player.fall : hit?.front ? .72*player.fall : .14*recline;
  camera.position.set(player.x,player.eye+bob-flex,player.z);
  camera.rotation.set(
    T.MathUtils.clamp(pitch-body.tilt+lookUp+(spin?.x ?? 0)+.018*shake*Math.sin(phase)+.083*jolt*Math.sin(pulse),-1.56,1.56),
    yaw+(spin?.y ?? 0)-.09*lean+.014*shake*Math.sin(phase*1.37)+.052*jolt*Math.sin(pulse*.73),
    body.roll+(spin?.z ?? 0)-.23*lean+.03*shake*Math.sin(phase*.81)-1.12*sideFall+.065*jolt*Math.sin(pulse*1.23),'YXZ');
  access.step(dt);
  if(panel.hidden && !access.active) {
    weapon.update(dt,yaw,pitch);
    bar.drink.update(dt,renderer.domElement,weapon.zoom);
    bar.focus();
    weapon.focus();
    wing.focus();
    elevator.focus();
    focusDoor();
    const panelTarget=access.focus();
    lockTests?.focus(!!panelTarget);
  }
  if(inAtrium) { shuttle.view(); sluice?.view(); }
  if(inAtrium && player.z>blueZ+32 && Math.abs(player.z-blankZ)>32 && Math.abs(player.z-hallCenter)>32) renderField(renderer,scene,camera,sluice);
  else bar.drink.world(renderer,scene);
  if(panel.hidden) bar.drink.draw(renderer);
  if(panel.hidden && !access.active) weapon.draw(renderer,dt,yaw,pitch,body,keys.has('KeyQ'));
}
function resize() {
  if(graphicsLost || !innerWidth || !innerHeight)return;
  // Limita a memória dos buffers em telas grandes e com escala do sistema.
  renderer.setDrawingBufferSize(innerWidth,innerHeight,
    Math.min(devicePixelRatio,restored?1:1.75,Math.sqrt(3000000/(innerWidth*innerHeight))));
  renderer.domElement.style.width=innerWidth+'px';
  renderer.domElement.style.height=innerHeight+'px';
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  draw();
}
const stage=document.querySelector('#stage');
let started=false;
function jumpToStage(id) {
  if(id==='lobby') return setupLobby();
  weapon.startCampaign();
  weapon.checkpoint();
  pitch=0;
  if(id==='ground') {
    Object.assign(player,new Player(),{x:0,z:atriumZ+startStep.z,y:startStep.y,eye:startStep.y+1.53});
    yaw=0; pitch=.095;
  } else {
    yaw=-Math.PI/2;
    if(id==='recepcao'){
      shuttle.startAt(blankZ,true);
      Object.assign(player,{x:73.95,z:blankZ+4,y:upperDeck.level,eye:upperDeck.level+1.53});
      yaw=-2.05;
      pitch=-.48;
      return;
    }
    shuttle.startAt(id==='blue'?blueZ:id==='hall'?hallZ:id==='blank'?blankZ:arrivalZ,id==='lab');
  }
}
const requested=new URL(location.href).searchParams.get('fase');
if(requested && [...stage.options].some(o=>o.value===requested)) {
  jumpToStage(requested);
  started=true;
}
stage.value='';
stage.options[1].hidden=!started;
stage.options[0].textContent=started?'Continuar':'Lobby de testes';
stage.onchange=()=>button.textContent=stage.value?'Iniciar fase':started?'Continuar':'Entrar na sala';
let graphicsLost=false,restored=false;
const defeat=document.createElement('aside');
defeat.hidden=true;
defeat.style.cssText='position:fixed;inset:45% 0 auto;text-align:center;color:white;z-index:1;pointer-events:none;text-shadow:0 2px 6px black';
defeat.textContent='Você morreu · Pressione Enter para reiniciar';
document.body.append(defeat);
renderer.domElement.addEventListener('webglcontextlost',event=>{
  event.preventDefault();
  graphicsLost=true;
  keys.clear();
  document.exitPointerLock();
  panel.hidden=false;
  button.disabled=true;
  button.textContent='Recuperando imagem…';
});
renderer.domElement.addEventListener('webglcontextrestored',()=>{
  graphicsLost=false;
  restored=true;
  renderer.shadowMap.needsUpdate=true;
  resize();
  button.disabled=false;
  button.textContent='Continuar';
});
// Um erro no quadro não pode deixar a simulação correndo sem imagem.
addEventListener('error',event=>{
  if(graphicsLost || !panel.hidden || !event.filename)return;
  const file=event.filename.split('?')[0].split('/').pop();
  panel.hidden=false;
  keys.clear();
  document.exitPointerLock();
  let notice=panel.querySelector('[role=alert]');
  if(!notice){
    notice=document.createElement('p');
    notice.setAttribute('role','alert');
    button.before(notice);
  }
  notice.textContent='Jogo pausado por erro em '+file+' (linha '+event.lineno+'). '+event.message;
  panel.scrollTop=0;
});
addEventListener('resize',resize);
resize();
button.disabled=false;
button.textContent=started?'Entrar na fase':'Entrar na sala';
button.onclick=async()=>{
  panel.querySelector('[role=alert]')?.remove();
  if(stage.value && started) {
    const url=new URL(location.href);
    url.searchParams.set('fase',stage.value);
    location.assign(url.href);
    return;
  }
  if(stage.value) jumpToStage(stage.value);
  else if(!started)setupLobby();
  stage.value='';
  stage.options[1].hidden=false;
  stage.options[0].textContent='Continuar';
  started=true;
  try { await renderer.domElement.requestPointerLock(); wind.start(); }
  catch { button.textContent='Tentar capturar o mouse'; }
};
const music=new Audio(new URL('./depois-da-meia-noite.mp3',import.meta.url).href);
const action=new Audio(new URL('./pulso-violeta.mp3',import.meta.url).href);
music.loop=action.loop=true;
const volume=document.querySelector('#volume');
const percent=document.querySelector('output');
const volumeKey='sala-branca.volume';
try { volume.value=localStorage.getItem(volumeKey) ?? '100'; } catch {}
let master=1;
let blend=0,level=1;
function soundtrack(dt) {
  const fight=wing.combat && !(wing.dead || shuttle.dead);
  if(fight && !blend) {
    action.currentTime=0;
    playTrack(action);
  }
  blend=T.MathUtils.clamp(blend+(fight ? dt*3 : -dt*3),0,1);
  if(!blend && !action.paused) action.pause();
  level=T.MathUtils.clamp(level+((wing.dead || shuttle.dead) ? -dt*10 : dt*4),0,1);
  mixTracks();
}
function mixTracks() {
  music.volume=.16*(1-blend)*level*master;
  action.volume=.085*blend*level*master;
}
function playTrack(track) {
  track.play().catch(error=>{
    if(error.name!=='AbortError') console.warn("Trilha indisponível",error);
  });
}
function applyVolume() {
  master=volume.valueAsNumber/100;
  percent.value=volume.value+'%';
  wind.setVolume(master);
  mixTracks();
}
applyVolume();
volume.oninput=()=>{
  applyVolume();
  try { localStorage.setItem(volumeKey,volume.value); } catch {}
};
document.addEventListener('pointerlockchange',()=>{
  panel.hidden=document.pointerLockElement===renderer.domElement;
  if(!graphicsLost)button.textContent='Continuar';
  keys.clear();
  weapon.aim(false);weapon.stop();
  if (!panel.hidden) {
    access.cancel();
    panel.scrollTop=0;
    wind.stop();
    music.pause();
    action.pause();
  } else {
    playTrack(music);
    if(blend) playTrack(action);
  }
  player.momentum=null;
  player.sprintTime=0;
  jump=0;
  last=performance.now();
  elapsed=0;
});
addEventListener('blur',()=>document.exitPointerLock());
addEventListener('mousemove',e=>{
  if (!panel.hidden) return;
  if(access.locked)return access.move(e.movementX,e.movementY);
  // Resposta imediata, com sensibilidade menor conforme a corrida acelera.
  const sensitivity=.002*(player.impact ? .58:1)*(1-.2*smooth((player.sprintTime-2.4)/.8));
  yaw-=e.movementX*sensitivity;
  pitch=T.MathUtils.clamp(pitch-e.movementY*sensitivity,-1.56,1.56);
});
addEventListener('keydown',e=>{
  if (!panel.hidden) return;
  e.preventDefault();
  if (e.code==='Escape') document.exitPointerLock();
  if(!wing.dead && !shuttle.dead && access.active){
    if(access.entering || (e.repeat && access.locked))return;
    access.close();
    if(e.code==='KeyE' || e.code==='Escape')return;
  }
  if(!e.repeat && e.code==='KeyE' && !wing.dead && !shuttle.dead && readPanel())return;
  if(wing.dead || shuttle.dead) {
    if((e.code==="Enter" || e.code==="NumpadEnter") && !e.repeat) {
      if(shuttle.dead) {
        wing.respawn();
        sluice?.reset();
        shuttle.restart();
        yaw=-Math.PI/2;
      } else {
        const ground=player.z< -170;
        const upstairs=shuttle.arrived;
        wing.respawn();
        if(ground) { shuttle.restart(); entrance.reset?.(); }
        yaw=shuttle.stairs?Math.PI:upstairs?-Math.PI/2:ground?0:Math.PI;
      }
      if(player.z< -170) {
        weapon.restore();
        if(Math.abs(player.z-hallCenter)<32)bar.reset(renderer.domElement);
      }
      pitch=-.08;
      bob=recline=flex=landing=0;
      crouch=false; jump=0;
      keys.clear();
    }
    return;
  }
  if (player.impact) {
    if (e.code==='Space' && !e.repeat) player.standUp();
    return;
  }
  if(player.pipe && !e.repeat && e.code==='Space') jump=tick;
  if (!e.repeat && (e.code==='ShiftLeft'||e.code==='ShiftRight')) { crouch=false; player.resumeSlide(); }
  if (player.grounded && !crouch && player.bend===0 && e.code==='Space'&&!e.repeat) jump=.058;
  if (player.grounded && !player.slide && !jump && !e.repeat &&
      (e.code==='ControlLeft'||e.code==='ControlRight')) {
    crouch=player.startSlide() || !crouch;
  }
  if(!e.repeat && !(e.code==="KeyE" && !weapon.focus() && (lockTests?.press()||sluice?.press()||focusDoor(true)||shuttle.press(weapon.pass)||bar.press()||mission.press()||elevator.press()||wing.press()))) weapon.key(e.code);
  keys.add(e.code);
});
addEventListener('keyup',e=>keys.delete(e.code));
function frame(now) {
  requestAnimationFrame(frame);
  if (graphicsLost || !panel.hidden) return;
  const dt=Math.min(.25,Math.max(0,(now-last)/1000));
  if(access.locked){last=now;elapsed=0;if(!access.idle)draw(Math.min(dt,.1));return;}
  elapsed+=dt;
  last=now;
  const right=keys.has('KeyD')-keys.has('KeyA');
  const back=keys.has('KeyS')-keys.has('KeyW');
  while (elapsed>=tick) {
    if(shuttle.dead) { elapsed=0; break; }
    const {x,z}=player;
    const move=bar.drink.walk(player,right,back,tick);
    const grounded=player.grounded,fall=-player.velocity;
    if(player.impact || player.climb || player.onWall) jump=0;
    // Se o apoio terminar durante a flexão, solte o salto já iniciado na borda.
    const launch=jump>0 && (jump<=tick || !grounded);
    if(jump>0) {
      jump=launch ? 0 : jump-tick;
      flex=.045*smooth(1-jump/.058);
      landing=0;
    } else if(landing>0) {
      landing=Math.max(0,landing-tick);
      const age=.23-landing;
      flex=depth*smooth(age/.065)*(1-smooth((age-.065)/.165));
    } else flex*=Math.exp(-25*tick);
    entrance.float?.(player,tick);
    sluice?.step(player,tick);
    const input={
      updraft:sluice?.activeAt(player),
      x:move.x*Math.cos(yaw)+move.z*Math.sin(yaw),
      z:move.z*Math.cos(yaw)-move.x*Math.sin(yaw),
      pipeOrbit:right,pipeAxis:-back,pipeSlide:keys.has('ControlLeft')||keys.has('ControlRight'),
      run:player.pipe?(keys.has('ShiftLeft')||keys.has('ShiftRight')):!move.idle && (move.trot||keys.has('ShiftLeft')||keys.has('ShiftRight')),
      grab:keys.has("KeyW"),fx:-Math.sin(yaw),fz:-Math.cos(yaw),
      crouch,jump:launch,edgeLaunch:launch && !grounded
    };
    const feetY=player.y;
    entrance.pushChair?.(player,input,tick);
    player.step(input);
    climbSounds(player,player.y-feetY);
    if(player.pipe) { crouch=false; yaw+=player.pipe.delta; }
    if(launch && player.jumping) wing.hearStep(true);
    const dx=player.x-x,dz=player.z-z;
    if(Math.hypot(dx,dz)>.0001) {travelX=dx;travelZ=dz;}
    if(player.boostedLaunch && !player.impact) wind.arc(travelX,travelZ);
    wing.push(player,tick);
    if(player.z>=-29)lockTests?.step(player,tick);
    if(player.z< -170) { entrance.step(player,tick); if(!wing.dead) shuttle.step(tick,wing.arrival,weapon.hasBlue); }
    if(player.z>=-170 || Math.abs(player.z-hallCenter)<32) bar.step(x,z,tick);
    elevator.step(tick);
    recline+=((player.slide ? 1:0)-recline)*.09;
    const leftSupport=body.phase<Math.PI;
    body.update(player,x,z,yaw);
    if(leftSupport!==(body.phase<Math.PI) && !player.climb) {
      if(player.grounded && !player.slide) wing.hearStep(player.speed>3.6);
      wind.step(leftSupport?-1:1,body.run,player.bend);
    }
    // Uma oscilação por apoio, com a mesma transição suave das passadas.
    const amplitude=.029*body.run;
    bob+=(amplitude*Math.sin(2*body.phase)-bob)*(1-Math.exp(-32*tick));
    if(!grounded && player.grounded && fall>2 && !player.climb) {
      wing.hearStep(true);
      const force=Math.min(1,fall/10);
      wind.burst('land',force);
      if(lift.rails.some(r=>Math.abs(player.y-r.top)<.01 && player.x>r.left-.32 && player.x<r.right+.32 && player.z>r.back-.32 && player.z<r.front+.32)) wind.burst("railGrip");
      if(!player.impact && !player.slide) {
        landing=.23;
        depth=.025+.085*force;
      }
    }
    elapsed-=tick;
  }
  wing.update(dt,yaw);
  const dead=wing.dead || shuttle.dead;
  if(defeat.hidden===dead){
    defeat.hidden=!dead;
    if(dead){keys.clear();weapon.stop();wind.stop();access.cancel();}
  }
  document.querySelector('#cover').toggleAttribute('hidden',wing.dead || !wing.concealed());
  soundtrack(dt);
  if(player.z<=-69 && (player.z> -170 || Math.abs(player.z-hallCenter)<32)) bar.sync();
  wind.slide(player.slide && player.grounded && !player.impact ? player.speed : 0);
  wind.update(player.impact ? 0:player.speed,dt,travelX,travelZ,yaw,keys.has('ShiftLeft')||keys.has('ShiftRight'));
  draw(dt);
}
requestAnimationFrame(frame);
addEventListener('wheel',e=>{
  if(!panel.hidden || wing.dead || shuttle.dead || e.ctrlKey || access.active) return;
  e.preventDefault();
  weapon.cycle(e.deltaY);
},{passive:false});
addEventListener('contextmenu',e=>{if(panel.hidden) e.preventDefault();});
addEventListener('mousedown',e=>{
  if(!panel.hidden) return;
  if(shuttle.dead) return;
  if(access.active)return access.click(e.button);
  if(e.button===2) weapon.aim(true);
  if(e.button===0 && !lockTests?.press() && !shuttle.press(weapon.pass) && !mission.press() && !elevator.press() && !wing.press()) weapon.fire();
});
addEventListener('mouseup',e=>{if(e.button===0) weapon.stop();if(e.button===2) weapon.aim(false);});
