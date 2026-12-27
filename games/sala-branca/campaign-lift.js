import * as T from '../novo-jogo/vendor/three.module.js';
import {atriumZ,arrivalZ,liftStops} from './room.js';

const ease=t=>T.MathUtils.smoothstep(t,0,1);
const coal=0x292927,brass=0xab8760,stone=0xb6aa93,steel=0x827d72;
const cube=new T.BoxGeometry();
function slab(parent,x,y,z,w,h,d,color) {
  const m=new T.Mesh(cube,color.isMaterial?color:new T.MeshStandardMaterial({color,roughness:.59}));
  m.scale.set(w,h,d);
  m.position.set(x,y,z);
  parent.add(m);
  return m;
}

function display(parent,x,y,z,w,h,angle,grid=false) {
  const canvas=document.createElement('canvas');
  canvas.width=512; canvas.height=grid?1024:128;
  const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
  m.rotation.y=angle;
  m.position.set(x,y,z);
  parent.add(m);
  let previous;
  return value=>{
    if(value===previous) return;
    previous=value;
    ctx.fillStyle='#242420'; ctx.fillRect(0,0,512,canvas.height);
    ctx.textAlign='center';
    ctx.fillStyle='#ffb66f'; ctx.font='bold 88px monospace';
    ctx.fillText(value,256,97);
    if(grid) for(let i=0;i<60;i++) {
      const u=56+100*(i%5),v=184+73*Math.floor(i/5);
      ctx.beginPath(); ctx.arc(u,v,32,0,Math.PI*2);
      ctx.fillStyle=i===0?'#a23622':'#494944'; ctx.fill();
      ctx.strokeStyle='#b39974'; ctx.lineWidth=3; ctx.stroke();
      ctx.font='bold 20px monospace'; ctx.fillStyle='#fff0cd';
      ctx.fillText(1280-i,u,v+7);
    }
    map.needsUpdate=true;
  };
}

function station(site,z) {
  const frame=new T.Group();
  frame.position.z=z;
  site.add(frame);
  for(const s of [-1,1]) {
    slab(frame,-35.88,1.71,s*1.98,.24,3.42,.56,steel);
    slab(frame,-35.746,1.71,s*1.75,.035,3.42,.06,brass);
    if(z<0) slab(frame,-35.94,1.6,s*.85,.11,3.2,1.69,steel);
  }
  slab(frame,-35.88,3.38,0,.25,.36,4.52,coal);
  const read=display(frame,-35.748,3.38,0,1.05,.26,Math.PI/2);
  read(z>0?'▼ 018':'— —');
  slab(frame,-35.73,1.35,1.98,.09,.7,.38,brass);
  slab(frame,-35.67,1.35,1.98,.04,.64,.33,coal);
  const ring=new T.MeshBasicMaterial({color:0x692f25});
  const outline=new T.MeshBasicMaterial({color:0xffffff});
  function disk(r,x,material) {
    const m=new T.Mesh(new T.CylinderGeometry(r,r,.023,40),material);
    m.rotation.z=Math.PI/2;
    m.position.set(x,1.35,1.98);
    frame.add(m);
    return m;
  }
  const focus=disk(.157,-35.637,outline);
  focus.visible=false;
  disk(.134,-35.62,ring);
  disk(.107,-35.604,new T.MeshStandardMaterial({color:brass}));
  for(const s of [-1,1]) slab(frame,-35.586,1.35,1.98+s*.029,.013,.016,.08,coal).rotation.x=s*.72;
  slab(frame,-35.642,1.58,1.98,.02,.026,.17,ring);
  return {read,focus,z,light:on=>ring.color.setHex(on?0xff2915:0x692f25)};
}

function cabin(car) {
  const lamp=new T.PointLight(0xffdfa7,3.2,4.6);
  lamp.position.set(-38,2.9,0);
  car.add(lamp);
  const glow=new T.MeshBasicMaterial({color:0xffebbb});
  slab(car,-38,-.1,0,4,.2,3.4,coal);
  slab(car,-38,.002,0,3.68,.004,3.12,steel);
  slab(car,-38,3.3,0,4,.2,3.4,coal);
  slab(car,-38,3.18,0,2.8,.04,1.88,glow);
  slab(car,-40.1,1.6,0,.2,3.2,3.4,coal);
  for(let i=-2;i<=2;i++) slab(car,-39.97,1.6,i*.66,.05,3.05,.64,stone);
  const doors=[];
  for(const s of [-1,1]) {
    slab(car,-38,1.6,s*1.8,4,3.2,.2,coal);
    for(let j=0;j<4;j++) slab(car,-36.5-j,1.6,s*1.68,.97,3.04,.04,stone);
    slab(car,-38,.88,s*1.58,3.48,.065,.06,brass);
    slab(car,-39.86,1.6,s*1.56,.06,3,.044,glow);
    const leaf=new T.Group();
    car.add(leaf);
    slab(leaf,-36.12,1.6,0,.18,3.2,1.7,steel);
    for(const side of [-1,1]) {
      slab(leaf,-36.12+side*.096,1.6,0,.014,2.98,1.54,stone);
      slab(leaf,-36.12+side*.107,1.6,-s*.79,.01,3.2,.045,coal);
    }
    doors.push(leaf);
  }
  slab(car,-37.08,1.63,-1.62,.84,1.56,.08,brass);
  const read=display(car,-37.08,1.63,-1.577,.76,1.48,0,true);
  read('0000');
  const rear=display(car,-39.93,2.15,0,1.14,.285,Math.PI/2);
  rear('0000');
  return {read(n){read(n);rear(n);},open(t){
    doors.forEach((m,i)=>m.position.z=(2*i-1)*(.85+1.71*t));
  }};
}

function landing(parent) {
  slab(parent,-32,-.1,0,8,.2,12,steel);
  slab(parent,-32,4.9,0,8,.2,12,stone);
  slab(parent,-27.9,2.4,0,.2,4.8,12,stone);
  slab(parent,-36.5,4,0,1,1.6,12,stone);
  for(const s of [-1,1]) {
    slab(parent,-36.5,1.6,s*3.85,1,3.2,4.3,stone);
    slab(parent,-32,2.4,s*6.1,8,4.8,.2,stone);
    slab(parent,-32,4.78,s*2,6,.04,.18,new T.MeshBasicMaterial({color:0xffefcd}));
  }
}

function vapor(car) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d'),fog=ctx.createRadialGradient(32,32,0,32,32,32);
  fog.addColorStop(0,'white'); fog.addColorStop(1,'transparent');
  ctx.fillStyle=fog; ctx.fillRect(0,0,64,64);
  const map=new T.CanvasTexture(canvas);
  const puffs=Array.from({length:20},()=>{
    const puff=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}));
    puff.visible=false;
    car.add(puff);
    return puff;
  });
  return t=>puffs.forEach((p,i)=>{
    const u=(t-(i%5)*.13)/1.38;
    p.visible=u>0 && u<1;
    if(!p.visible) return;
    p.material.opacity=.14*Math.sin(Math.PI*u);
    p.scale.setScalar(.22+u*.98);
    p.position.set((i%4<2?-36.55:-39.53)+.21*Math.sin(i+u*4),.08+u*1.15,(i%2?1:-1)*(1.42-.38*u));
  });
}

export function campaignLift(scene,site,camera,player,sound) {
  const stations=[station(site,4),station(site,-4)];
  const car=new T.Group(),upper=new T.Group();
  car.position.set(0,0,atriumZ+4);
  upper.position.set(0,0,arrivalZ+4);
  scene.add(car,upper);
  upper.visible=false;
  const controls=cabin(car),mist=vapor(car);
  controls.open(0);
  const black=document.createElement('aside');
  black.style.cssText='position:fixed;inset:0;background:black;opacity:0;pointer-events:none;z-index:1';
  document.body.append(black);
  const ray=new T.Raycaster();
  let state='idle',time=0,flash=0,arrived=false;
  function target() {
    if(arrived || player.x< -35.76 || player.x> -32.5 || Math.abs(player.z-atriumZ)>10) return;
    camera.updateMatrixWorld();
    ray.setFromCamera({x:0,y:0},camera);
    if(ray.ray.direction.x>=0) return;
    const distance=(-35.6-camera.position.x)/ray.ray.direction.x;
    if(distance<0 || distance>3) return;
    const point=ray.ray.at(distance,new T.Vector3());
    return stations.find(s=>Math.abs(point.z-atriumZ-s.z-1.98)<.195 && Math.abs(point.y-1.35)<.35);
  }
  function change(next,effect) {
    time=0;
    state=next;
    if(effect) sound(effect);
  }
  function press() {
    const s=target();
    if(!s) return false;
    sound('call');
    if(s.z<0) flash=.34;
    else if(state==='idle') change('calling','motor');
    return true;
  }
  function step(dt) {
    time+=dt;
    flash=Math.max(0,flash-dt);
    stations[1].light(flash>0);
    stations[0].light(state==='calling'||state==='waiting');
    if(state==='calling') {
      stations[0].read('▼ '+String(Math.round(18*(1-ease(time/1.95)))).padStart(3,'0'));
      if(time>=2) change('waiting','chime');
    } else if(state==='waiting' && time>.42) change('opening','doors');
    else if(state==='opening') {
      controls.open(ease(time/.64));
      if(time>=.64) {
        liftStops[0].top=-1;
        change('open');
      }
    } else if(state==='open' && player.x< -37.05 && Math.abs(player.z-atriumZ-4)<1.7) {
      liftStops[0].top=3.2;
      change('closing','doors');
    } else if(state==='closing') {
      controls.open(1-ease(time/.64));
      if(time>=.64) change('rising','motor');
    } else if(state==='rising') {
      mist(time);
      controls.read('▲ '+String(Math.round(1280*ease(time/2.6))).padStart(4,'0'));
      black.style.opacity=ease((time-1.25)/1.15);
      if(time>=2.6) {
        // Troca de cenário sob o preto, preservando posição e olhar na cabine.
        const dz=arrivalZ-atriumZ;
        player.z+=dz;
        for(const joint of player.impact?.rig.joints ?? []) {
          joint.pos.z+=dz;
          joint.prev.z+=dz;
        }
        car.position.z=arrivalZ+4;
        arrived=true;
        landing(upper);
        upper.visible=true;
        change('arrival','chime');
      }
    } else if(state==='arrival') {
      black.style.opacity=1-ease((time-.14)/.7);
      if(time>1.04) change('exit','doors');
    } else if(state==='exit') {
      controls.open(ease(time/.64));
      if(time>=.64) {
        liftStops[1].top=-1;
        change('done');
      }
    }
  }
  function view() {
    const selected=target();
    for(const s of stations) s.focus.visible=s===selected;
    if(state==='rising') {
      const shake=.014*Math.sin(Math.PI*time/2.6);
      camera.position.y+=shake*(Math.sin(time*49)+.48*Math.sin(time*77));
      camera.rotation.z+=shake*.33*Math.sin(time*32);
    }
  }
  return {press,step,view,get arrived(){return arrived;}};
}
