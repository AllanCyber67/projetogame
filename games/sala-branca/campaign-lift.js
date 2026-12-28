import * as T from '../novo-jogo/vendor/three.module.js';
import {atriumZ,hallZ,arrivalZ,hallCenter,hallStops,liftFloors,liftStops} from './room.js';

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

function door(parent,s,x) {
  const leaf=new T.Group();
  leaf.position.set(x,0,s*.85);
  parent.add(leaf);
  // Folga numérica na emenda central para o raio não escapar entre os triângulos.
  slab(leaf,0,1.6,0,.18,3.2,1.7002,steel);
  for(const side of [-1,1]) {
    slab(leaf,side*.096,1.6,0,.014,2.98,1.54,stone);
    slab(leaf,side*.107,1.6,-s*.79,.01,3.2,.045,coal);
  }
  return leaf;
}

export function station(site,z,closed=z<0,solids=[]) {
  const frame=new T.Group();
  frame.position.z=z;
  site.add(frame);
  for(const s of [-1,1]) {
    slab(frame,-35.88,1.71,s*1.98,.24,3.42,.56,steel);
    slab(frame,-35.746,1.71,s*1.75,.035,3.42,.06,brass);
    if(closed) door(frame,s,-35.88);
  }
  slab(frame,-35.88,3.38,0,.25,.36,4.52,steel);
  const plate=new T.Group();
  plate.position.set(-35.76,1.35,1.98);
  plate.scale.setScalar(.36);
  frame.add(plate);
  slab(plate,.04,0,0,.09,.7,.38,brass);
  slab(plate,.1,0,0,.04,.64,.33,coal);
  const ring=new T.MeshBasicMaterial({color:0x692f25});
  const outline=new T.MeshBasicMaterial({color:0xffffff});
  function disk(r,x,material) {
    const m=new T.Mesh(new T.CylinderGeometry(r,r,.023,40),material);
    m.rotation.z=Math.PI/2;
    m.position.set(x,0,0);
    plate.add(m);
    return m;
  }
  const focus=disk(.157,.135,outline);
  focus.visible=false;
  disk(.134,.159,ring);
  disk(.107,.183,new T.MeshStandardMaterial({color:brass}));
  for(const s of [-1,1]) slab(plate,.2,0,s*.029,.013,.016,.08,coal).rotation.x=s*.72;
  slab(plate,.13,.23,0,.02,.026,.17,ring);
  frame.updateWorldMatrix(true,true);
  frame.traverse(m=>{if(m.isMesh && m!==focus) solids.push(m);});
  return {focus,z,light:on=>ring.color.setHex(on?0xff2915:0x692f25)};
}

export function cabin(car,solids) {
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
    doors.push(door(car,s,-36.12));
  }
  // A mesma geometria serve à visão dos guardas e aos disparos do jogador.
  car.traverse(mesh=>{
    if(!mesh.isMesh) return;
    mesh.userData.carrier=mesh.parent;
    solids.push(mesh);
  });
  lamp.visible=false;
  return {open(t){
    if(t>0) lamp.visible=true;
    doors.forEach((m,i)=>m.position.z=(2*i-1)*(.85+1.71*t));
    car.updateWorldMatrix(true,true);
  }};
}

const floorSeconds=3, startup=1.2, riseSeconds=4.8;

export function campaignLift(scene,site,camera,player,sound,onArrival,solids,destination=hallZ) {
  const stations=[station(site,4,false,solids),station(site,-4,true,solids)];
  const car=new T.Group();
  car.position.set(0,0,atriumZ+4);
  scene.add(car);
  let falling=0,dead=false;
  const controls=cabin(car,solids);
  controls.open(0);
  const black=document.createElement('aside');
  black.style.cssText='position:fixed;inset:0;background:black;opacity:0;pointer-events:none;z-index:1';
  document.body.append(black);
  const floors=4;
  const ray=new T.Raycaster();
  let state='idle',time=0,flash=0,arrived=false;
  let lifts,called=false,callAge=0,backupAge=0;
  function connect(pair) { lifts=pair; }
  function upperTarget() {
    if(!lifts || state!=='done' || player.x>47.82) return false;
    camera.updateMatrixWorld();
    ray.setFromCamera({x:0,y:0},camera);
    const t=(47.69-camera.position.x)/ray.ray.direction.x;
    if(!(t>0 && t<3)) return false;
    const p=ray.ray.at(t,new T.Vector3());
    return Math.abs(p.z-hallCenter+7.28)<.14 && Math.abs(p.y-1.35)<.19;
  }
  function target() {
    if(arrived || player.x< -35.76 || player.x> -32.5 || Math.abs(player.z-atriumZ)>10) return;
    camera.updateMatrixWorld();
    ray.setFromCamera({x:0,y:0},camera);
    if(ray.ray.direction.x>=0) return;
    const distance=(-35.69-camera.position.x)/ray.ray.direction.x;
    if(distance<0 || distance>3) return;
    const point=ray.ray.at(distance,new T.Vector3());
    return stations.find(s=>Math.abs(point.z-atriumZ-s.z-1.98)<.105 && Math.abs(point.y-1.35)<.16);
  }
  function change(next,effect) {
    time=0;
    state=next;
    if(effect) sound(effect);
  }
  function press() {
    if(upperTarget()) {
      if(!called) {called=true;sound('call');}
      return true;
    }
    const s=target();
    if(!s) return false;
    sound('call');
    if(s.z<0) flash=.34;
    else if(state==='idle') change('calling','motor');
    return true;
  }
  function step(dt,backup=0) {
    time+=dt;
    if(lifts) {
      const [left,right]=lifts;
      if(backup>0 && !backupAge) sound('motor');
      if(backupAge<2.5 && backup>=2.5) sound('doors');
      backupAge=backup;
      right.light(backup>0 && backup<3.2);
      right.open(ease((backup-2.5)/.65));
      hallStops[1].top=backup>=3.15?-1:3.2;
      if(state==='done') {
        if(called) {
          callAge+=dt;
          if(callAge>=1.4 && callAge-dt<1.4) sound('doors');
          left.light(callAge<2);
          left.open(ease((callAge-1.4)/.65));
          if(callAge>=2.05) hallStops[0].top=-1;
        }
        if(player.grounded && player.y>=10.22 && player.y<10.3 &&
          Math.abs(player.x-27)<2.45 && Math.abs(player.z-hallCenter+16.5)<2.45) change('stairs');
        else if(hallStops[0].top<0 && player.x>49.1 && Math.abs(player.z-hallCenter+5.3)<1.65) {
          hallStops[0].top=3.2;
          change('depart','doors');
        }
      }
      if(state==='depart' || state==='stairs') {
        const stairs=state==='stairs';
        if(!stairs) {
          left.open(1-ease(time/.64));
          if(time>=.64 && time-dt<.64) sound('motor');
        }
        black.style.opacity=ease(stairs?time/.5:(time-.75)/1.45);
        if(time>=(stairs?.55:2.3)) {
          destination=arrivalZ;
          Object.assign(player,new player.constructor(),{x:stairs?-34:-38,z:destination+4,eye:1.53});
          car.position.z=destination+4;
          car.updateWorldMatrix(true,true);
          controls.open(stairs?1:0);
          lifts=null;
          onArrival(destination);
          change(stairs?'landing':'arrival','chime');
          if(stairs) liftStops[1].top=-1;
        }
        return;
      }
    }
    if(state==='landing') {
      black.style.opacity=1-ease(time/.55);
      if(time>=.55) change('done');
      return;
    }
    flash=Math.max(0,flash-dt);
    stations[1].light(flash>0);
    stations[0].light(state==='calling'||state==='waiting');
    if(state==='done' && player.y<(destination===hallZ ? -22 : -3)) {
      falling+=dt;
      black.style.opacity=ease((falling-.27)/.96);
      if(falling>=1.23 && !dead) {
        dead=true;
        sound('ring');
      }
    }
    if(state==='calling') {
      const travel=time-startup;
      if(travel>=0 && travel<floors*floorSeconds && travel%floorSeconds<dt) sound('motor');
      if(travel>=floors*floorSeconds) change('waiting','chime');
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
      black.style.opacity=ease((time-1.15)/3.3);
      if(time>=riseSeconds) {
        // Troca de cenário sob o preto, preservando posição e olhar na cabine.
        const dz=destination-atriumZ;
        player.z+=dz;
        for(const joint of player.impact?.rig.joints ?? []) {
          joint.pos.z+=dz;
          joint.prev.z+=dz;
        }
        car.position.z=destination+4;
        car.updateWorldMatrix(true,true);
        arrived=true;
        onArrival(destination);
        change('arrival','chime');
      }
    } else if(state==='arrival') {
      black.style.opacity=1-ease((time-.14)/.7);
      if(time>1.04) change('exit','doors');
    } else if(state==='exit') {
      controls.open(ease(time/.64));
      if(time>=.64) {
        liftStops[liftFloors.indexOf(destination)].top=-1;
        change('done');
      }
    }
  }
  function view() {
    if(lifts) lifts[0].focus.visible=upperTarget();
    const selected=target();
    for(const s of stations) s.focus.visible=s===selected;
    if(state==='rising' || state==='depart') {
      const shake=(.019*Math.exp(-time*1.7)+.005)*ease(time/.14);
      camera.position.y+=shake*(Math.sin(time*49)+.48*Math.sin(time*77));
      camera.rotation.z+=shake*.33*Math.sin(time*32);
    }
  }
  function restart() {
    if(lifts) {called=false;callAge=backupAge=0;change("done");lifts[0].open(0);hallStops[0].top=3.2;}
    dead=false;
    falling=0;
    black.style.opacity=0;
    Object.assign(player,new player.constructor(),{x:-38,z:destination+4,eye:1.53});
  }
  return {connect,press,step,view,restart,get arrived(){return arrived;},get dead(){return dead;}};
}
