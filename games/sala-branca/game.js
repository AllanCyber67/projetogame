import {createWind} from './wind.js';
import {createBody} from "./body.js";
import * as T from '../novo-jogo/vendor/three.module.js';
import {pieces} from './room.js';
import {Player,tick,smooth} from './motion.js';

const scene=new T.Scene();
const camera=new T.PerspectiveCamera(72,1,.025,100);
const renderer=new T.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate=false;
renderer.shadowMap.needsUpdate=true;
document.body.append(renderer.domElement);
scene.add(new T.HemisphereLight(0xf6faff,0xd8e0ef,2.22));
const light=new T.DirectionalLight(0xfff9ed,1.12);
light.position.set(14,30,10);
light.castShadow=true;
Object.assign(light.shadow.camera,{left:-34,right:34,top:34,bottom:-34,far:80});
light.shadow.mapSize.set(2048,2048);
light.shadow.normalBias=.018;
scene.add(light);

const line=new T.LineBasicMaterial({color:0x8293ab,transparent:true,opacity:.55});
for (const p of pieces) {
  const geometry=new T.BoxGeometry(p.width,p.thickness,p.depth);
  geometry.applyMatrix4(new T.Matrix4().makeShear(0,0,0,0,0,-p.slope));
  const color=p.shell && p.top===0?0xcbd3dd:0xffffff;
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color}));
  mesh.position.set(p.x,p.top-p.thickness/2+p.depth*p.slope/2,p.front-p.depth/2);
  mesh.castShadow=!p.shell;
  mesh.receiveShadow=true;
  if (!p.shell) mesh.add(new T.LineSegments(new T.EdgesGeometry(geometry),line));
  scene.add(mesh);
}
const grid=new T.GridHelper(48,24,0x9aa9bc,0x9aa9bc);
grid.position.y=.002;
grid.material.transparent=true;
grid.material.opacity=.4;
scene.add(grid);

// Faixas de luz embutidas e juntas das paredes.
function strip(x,y,z,w,h,d,color) {
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color}));
  mesh.position.set(x,y,z);
  scene.add(mesh);
}
for (let n=-20;n<=20;n+=4) {
  strip(n,11.99,0,.55,.02,44,0xffffff);
  for (const s of [-23.99,23.99]) {
    strip(n,6,s,.025,12,.02,0xaab7c7);
    strip(s,6,n,.02,12,.025,0xaab7c7);
  }
}
for (const s of [-23.97,23.97]) {
  strip(0,.12,s,48,.24,.02,0x7e90a7);
  strip(s,.12,0,.02,.24,48,0x7e90a7);
  strip(0,10,s,48,.25,.02,0xffffff);
  strip(s,10,0,.02,.25,48,0xffffff);
}

const wind=createWind();
const player=new Player();
let recline=0,trot=0,bob=0;
const body=createBody(scene);
const panel=document.querySelector('main'), button=document.querySelector('button');
const keys=new Set();
let crouch=false;
let yaw=0,pitch=0,jump=false,last=0,elapsed=0;
function draw() {
  body.draw(player,yaw,pitch);
  const hit=player.impact;
  const recoil=hit ? smooth(hit.t/(hit.front ? .32:.09))*smooth((hit.duration-hit.t)/(hit.front ? .52:.29)) : 0;
  const lean=hit && !hit.front ? hit.side*recoil : 0;
  const lookUp=hit?.front ? .72*recoil : .14*recline;
  camera.position.set(player.x,player.eye+bob,player.z);
  camera.rotation.set(T.MathUtils.clamp(pitch-body.tilt+lookUp,-1.56,1.56),
    yaw-.095*lean,body.roll-.14*lean,'YXZ');
  renderer.render(scene,camera);
}
function resize() {
  renderer.setSize(innerWidth,innerHeight);
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  draw();
}
addEventListener('resize',resize);
resize();
button.disabled=false;
button.textContent='Entrar na sala';
button.onclick=async()=>{
  try { await renderer.domElement.requestPointerLock(); wind.start(); }
  catch { button.textContent='Tentar capturar o mouse'; }
};
document.addEventListener('pointerlockchange',()=>{
  panel.hidden=document.pointerLockElement===renderer.domElement;
  button.textContent='Continuar';
  keys.clear();
  if (!panel.hidden) wind.stop();
  resetLook();
  player.momentum=null;
  player.sprintTime=0;
  jump=false;
  last=performance.now();
  elapsed=0;
});
addEventListener('blur',()=>document.exitPointerLock());
const pendingLook=[];
function turn(dx,dy) {
  yaw-=dx*.002;
  pitch=T.MathUtils.clamp(pitch-dy*.002,-1.56,1.56);
}
let turnX=0,turnY=0;
function resetLook() {
  pendingLook.length=0;
  turnX=turnY=0;
}
function applyLook(now) {
  if (player.sprintStage!==3) return resetLook();
  while (pendingLook.length && pendingLook[0].due<=now) {
    const {dx,dy}=pendingLook.shift();
    turnX+=dx;
    turnY+=dy;
  }
  // Limita o giro a 180°/s e o movimento acumulado a 12°.
  const amount=Math.hypot(turnX,turnY);
  if (!amount) return;
  const step=Math.min(amount*(1-Math.exp(-tick/.03)),Math.PI*tick/.002);
  turn(turnX*step/amount,turnY*step/amount);
  const remaining=(Math.min(amount,Math.PI/15/.002)-step)/amount;
  turnX*=remaining;
  turnY*=remaining;
}
addEventListener('mousemove',e=>{
  if (!panel.hidden) return;
  if (player.sprintStage===3) {
    pendingLook.push({dx:e.movementX,dy:e.movementY,due:performance.now()+25});
  } else {
    turn(e.movementX,e.movementY);
  }
});
addEventListener('keydown',e=>{
  if (!panel.hidden) return;
  e.preventDefault();
  if (e.code==='Escape') document.exitPointerLock();
  if (player.impact) return;
  if (player.grounded && !crouch && player.bend===0 && e.code==='Space'&&!e.repeat) jump=true;
  if (player.grounded && !player.slide && !jump && !e.repeat &&
      (e.code==='ControlLeft'||e.code==='ControlRight')) {
    if (!player.startSlide()) crouch=!crouch;
  }
  keys.add(e.code);
});
addEventListener('keyup',e=>keys.delete(e.code));
function frame(now) {
  requestAnimationFrame(frame);
  if (!panel.hidden) return;
  const dt=Math.min(.25,Math.max(0,(now-last)/1000));
  elapsed+=dt;
  last=now;
  const right=keys.has('KeyD')-keys.has('KeyA');
  const back=keys.has('KeyS')-keys.has('KeyW');
  while (elapsed>=tick) {
    applyLook(now-elapsed*1000);
    const {x,z}=player;
    player.step({
      x:right*Math.cos(yaw)+back*Math.sin(yaw),
      z:back*Math.cos(yaw)-right*Math.sin(yaw),
      run:keys.has('ShiftLeft')||keys.has('ShiftRight'),
      grab:keys.has("KeyW"),fx:-Math.sin(yaw),fz:-Math.cos(yaw),
      crouch,jump
    });
    recline+=((player.slide ? 1:0)-recline)*.09;
    trot+=player.speed*tick*3.5;
    bob+=((player.coasting && player.grounded ? .026*Math.sin(trot):0)-bob)*.2;
    body.update(player,x,z,yaw);
    jump=false;
    elapsed-=tick;
  }
  wind.update(player.impact ? 0:player.speed,dt);
  draw();
}
requestAnimationFrame(frame);
