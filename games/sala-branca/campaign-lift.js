import {serviceDoor} from './service-stairs.js';
import * as T from '../novo-jogo/vendor/three.module.js';
import {cardStop,cardLiftZ,blueZ,arrivalSides,atriumZ,hallArrival,hallZ,blankZ,hallCenter,hallStops,liftFloors,liftStops} from './room.js';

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
    slab(leaf,side*.098,1.6,0,.016,3.15,1.676,stone);
    slab(leaf,side*.109,1.6,-s*.836,.008,3.15,.018,coal);
  }
  return leaf;
}

export function station(site,z,closed=z<0,solids=[],withButton=true,offline=false) {
  const frame=new T.Group();
  frame.position.z=z;
  site.add(frame);
  // Portal de metal acetinado com faces inclinadas e juntas em meia-esquadria.
  const profile=new T.Shape();
  profile.moveTo(-2.16,0);
  for(const [u,v] of [[-2.16,3.66],[2.16,3.66],[2.16,0],[1.8,0],
    [1.8,3.3],[-1.8,3.3],[-1.8,0]]) profile.lineTo(u,v);
  profile.closePath();
  const trim=new T.Mesh(new T.ExtrudeGeometry(profile,{
    depth:.105,bevelThickness:.082,bevelSize:.092,bevelSegments:2
  }),new T.MeshStandardMaterial({color:0x999183,metalness:.32,roughness:.51}));
  trim.rotation.y=Math.PI/2;
  trim.position.x=-35.91;
  frame.add(trim);
  for(const s of [-1,1]) {
    slab(frame,-35.9,1.601,s*1.702,.19,3.202,.026,coal);
    slab(frame,-35.711,1.705,s*1.824,.012,3.41,.019,brass);
    if(closed) door(frame,s,-35.88);
  }
  slab(frame,-35.906,3.211,0,.186,.033,3.42,coal);
  slab(frame,-35.97,.009,0,.47,.018,3.375,steel);
  slab(frame,-35.92,4.067,0,.17,.42,1.19,steel);
  slab(frame,-35.823,4.067,0,.036,.34,1.11,coal);
  const signal=new T.MeshBasicMaterial({color:offline?0x171b1a:0x544e41});
  for(const s of [-1,1])
    slab(frame,-35.797,4.067,s*.067,.018,.039,.191,signal).rotation.x=s*.76;
  const plate=new T.Group();
  plate.position.set(-35.715,1.35,1.98);
  plate.scale.setScalar(.36);
  if(withButton)frame.add(plate);
  slab(plate,.04,0,0,.09,.7,.38,brass);
  slab(plate,.1,0,0,.04,.64,.33,coal);
  const ring=new T.MeshBasicMaterial({color:offline?0x292a28:0x692f25});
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
  return {focus,z,push(t){plate.position.x=-35.715-.019*t;},light(on){ring.color.setHex(on?0xff2915:0x692f25);signal.color.setHex(on?0xffcf85:0x544e41);}};
}

export function cabin(car,solids) {
  const lamp=new T.SpotLight(0xffdfa7,3.2,4.6,1.38,.64);
  lamp.position.set(-38,2.9,0);
  lamp.target.position.set(-38,0,0);
  car.add(lamp,lamp.target);
  const glow=new T.MeshBasicMaterial({color:0xffebbb});
  slab(car,-38,-.1,0,4,.2,3.4,coal);
  slab(car,-38,.002,0,3.68,.004,3.12,steel);
  slab(car,-38,3.3,0,4,.2,3.4,coal);
  slab(car,-38,3.171,0,3.86,.054,3.29,steel);
  for(const x of [-39.38,-36.62]) for(const side of [-1,1]) {
    const z=side*1.15;
    slab(car,x,3.121,z,.48,.04,.48,coal);
    slab(car,x,3.091,z,.414,.024,.414,brass);
    slab(car,x,3.07,z,.36,.024,.36,glow);
  }
  const rail=new T.MeshStandardMaterial({color:0xbdb4a1,metalness:.45,roughness:.38});
  function bar(x,z,len,alongZ) {
    const m=new T.Mesh(new T.CylinderGeometry(.037,.037,len,20),rail);
    m.position.set(x,.98,z);
    if(alongZ) m.rotation.x=Math.PI/2;
    else m.rotation.z=Math.PI/2;
    car.add(m);
  }
  bar(-39.797,0,2.875,true);
  slab(car,-40.1,1.6,0,.2,3.2,3.4,coal);
  for(let i=-2;i<=2;i++) slab(car,-39.97,1.6,i*.66,.05,3.05,.64,stone);
  const doors=[];
  for(const s of [-1,1]) {
    slab(car,-38,1.6,s*1.8,4,3.2,.2,coal);
    for(let j=0;j<4;j++) slab(car,-36.5-j,1.6,s*1.68,.97,3.04,.04,stone);
    bar(-38.055,s*1.514,3.14,false);
    slab(car,-39.867,.98,s*1.21,.158,.059,.073,coal);
    for(const x of [-39.38,-36.73]) slab(car,x,.98,s*1.59,.073,.059,.15,coal);
    doors.push(door(car,s,-36.12));
  }
  // A mesma geometria serve à visão dos guardas e aos disparos do jogador.
  car.traverse(mesh=>{
    if(!mesh.isMesh) return;
    mesh.userData.carrier=mesh.parent;
    solids.push(mesh);
  });
  lamp.visible=true;
  return {open(t){
    lamp.intensity=2.5+.7*t;
    doors.forEach((m,i)=>m.position.z=(2*i-1)*(.85+1.71*t));
    car.updateWorldMatrix(true,true);
  }};
}

const floorSeconds=3, startup=1.2, riseSeconds=4.8;

export function campaignLift(scene,site,camera,player,sound,onArrival,solids,destination=hallZ) {
  const stations=[4,-4].map(z=>station(site,z,false,solids));
  const spare=new T.Group();
  spare.position.z=-4;site.add(spare);
  const right=cabin(spare,solids);right.open(0);
  const restricted=new T.Group();
  restricted.rotation.y=Math.PI;
  restricted.position.z=cardLiftZ;
  site.add(restricted);
  station(restricted,0,false,solids,false);
  const service=cabin(restricted,solids);
  service.open(0);
  let serviceTime=-1;
  let lowerDoor,upperDoor,panels;
  function reader(access){
    panels=access;
    lowerDoor=serviceDoor(site,access,solids,sound);
    const panel=access.mount(site,{accept:w=>w.cardInHand==='blue',onUnlock(){
      serviceTime=0;sound('doors');
    }});
    panel.rotation.y=-Math.PI/2;
    panel.position.set(35.71,1.35,cardLiftZ-1.98);
  }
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
  let arrivalSide=arrivalSides[0];
  let groundLane=0,buttons=[],pressed,blackout=[],stairs=false;
  const rides=[controls,right].map((door,i)=>({door,age:-1,stop:liftStops[liftFloors.indexOf(atriumZ-i*8)]}));
  const stopZ=()=>destination===hallZ?hallArrival-groundLane*6.5:destination===blankZ?blankZ+arrivalSide:destination;
  function landing(room){
    buttons=room.buttons||[];
    blackout=room.blackout||[];
    if(destination===blankZ)upperDoor=serviceDoor(room.site,panels,solids,sound,true);
    pressed=null;
  }
  function landingTarget(){
    if(!buttons.length)return;
    camera.updateMatrixWorld();
    ray.setFromCamera({x:0,y:0},camera);
    for(const b of blackout){
      const p=b.focus.getWorldPosition(new T.Vector3());
      if(camera.position.distanceTo(p)<3 && ray.ray.distanceToPoint(p)<.21)return b;
    }
    if(player.x< -35.76 || player.x> -32.5 || ray.ray.direction.x>=0)return;
    const d=(-35.69-camera.position.x)/ray.ray.direction.x;
    if(d<0 || d>3)return;
    const p=ray.ray.at(d,new T.Vector3());
    return buttons.find(b=>Math.abs(p.z-destination-4-b.z-1.98)<.29 && Math.abs(p.y-1.35)<.31);
  }
  let lifts,departing=-1,denied=0;
  const upper=[[47.69,-7.28,1.35],[47.69,3.32,1.35],[18.31,-14.52,11.59]];
  function connect(pair) {
    lifts=pair;
    for(const car of lifts)car.age=-1;
  }
  function upperTarget() {
    if(!lifts || state!=='done' || destination!==hallZ) return -1;
    camera.updateMatrixWorld();
    ray.setFromCamera({x:0,y:0},camera);
    return upper.findIndex(([x,z,y],i)=>{
      if(!lifts[i]) return false;
      if(ray.ray.direction.x*(i===2?-1:1)<=0) return false;
      const t=(x-camera.position.x)/ray.ray.direction.x;
      if(!(t>0 && t<3)) return false;
      const p=ray.ray.at(t,new T.Vector3());
      return Math.abs(p.z-hallCenter-z)<.31 && Math.abs(p.y-y)<.32;
    });
  }
  function target() {
    if((arrived && destination!==atriumZ) || player.x< -35.76 || player.x> -32.5 || Math.abs(player.z-atriumZ)>10) return;
    camera.updateMatrixWorld();
    ray.setFromCamera({x:0,y:0},camera);
    if(ray.ray.direction.x>=0) return;
    const distance=(-35.69-camera.position.x)/ray.ray.direction.x;
    if(distance<0 || distance>3) return;
    const point=ray.ray.at(distance,new T.Vector3());
    return stations.find(s=>Math.abs(point.z-atriumZ-s.z-1.98)<.29 && Math.abs(point.y-1.35)<.31);
  }
  function change(next,effect) {
    time=0;
    state=next;
    if(effect) sound(effect);
  }
  const serviceTarget=()=> (destination===blankZ?upperDoor:lowerDoor)?.focus(camera);
  function press(pass=false) {
    if(serviceTarget()?.tryOpen())return true;
    const button=landingTarget();
    if(button){pressed=button;flash=.34;sound('call');return true;}
    const index=upperTarget();
    if(index>=0) {
      if(index===2 && !pass) {denied=.35;sound('short');return true;}
      if(lifts[index].age<0) {lifts[index].age=0;lifts[index].travel=1.4;sound('call');}
      return true;
    }
    const s=target();
    if(!s) return false;
    sound('call');
    const ride=rides[stations.indexOf(s)];
    if(state==='idle' && ride.age<0){ride.age=0;sound('motor');}
    return true;
  }
  let missing=false;
  function step(dt,backup=[],blue=false) {
    time+=dt;
    const crossing=destination===blankZ && state==='done' && upperDoor.step(dt,player);
    if(crossing && blue)change('stairs');
    if(crossing && !blue && !missing){
      const hint=document.createElement('div');
      hint.className='place-title';
      hint.style.cssText='top:72%;font:16px sans-serif;letter-spacing:.05em;text-transform:none';
      hint.textContent='Pegue o cartão azul do funcionário antes de sair.';
      document.body.append(hint);
      hint.onanimationend=()=>hint.remove();
    }
    missing=crossing && !blue;
    if(state==='stairs'){
      const progress=Math.max(time/.62,(blankZ+4-19.15-player.z)/2.8);
      black.style.opacity=ease(progress);
      if(progress<1)return;
      destination=atriumZ;stairs=true;
      car.position.z=atriumZ+4;
      for(const ride of rides){ride.door.open(0);ride.stop.top=3.2;ride.age=-1;}
      Object.assign(player,new player.constructor(),{x:0,z:atriumZ-38.25,eye:1.53});
      onArrival(atriumZ);
      change('emerge');
    }
    lowerDoor.step(dt,player);
    if(state==='emerge'){
      black.style.opacity=1-ease(time/.38);
      if(time>=.34 && time-dt<.34)lowerDoor.exit();
      player.x=0;
      player.z=atriumZ-38.25+4.1*ease(time/1.45);
      if(time>=1.45)change('done');
      return;
    }
    if(serviceTime>=0 && serviceTime<.72){
      serviceTime+=dt;
      service.open(ease(serviceTime/.72));
      if(serviceTime>=.72)cardStop.top=-1;
    }
    if(stairs && state==='done' && destination===atriumZ && serviceTime>=.72 &&
       player.x>37.05 && Math.abs(player.z-atriumZ-cardLiftZ)<1.65 && player.y<2){
      cardStop.top=3.2;
      change('service','doors');
    }
    if(state==='service'){
      service.open(1-ease(time/.64));
      if(time>=.64 && time-dt<.64)sound('motor');
      black.style.opacity=ease((time-.75)/1.45);
      if(time>=2.3){
        destination=blueZ;
        stairs=false;
        car.position.z=blueZ+4;
        controls.open(0);
        Object.assign(player,new player.constructor(),{x:-38,z:blueZ+4,eye:1.53});
        onArrival(blueZ);
        change('arrival','chime');
      }
      return;
    }
    if(lifts && state==='done') {
      denied=Math.max(0,denied-dt);
      for(const [i,lift] of lifts.entries()) {
        if(backup[i] && lift.age<0) {lift.age=0;lift.travel=5.5;sound('motor');}
        if(lift.age<0) {lift.light(i===2 && denied>0);continue;}
        const travel=lift.travel;
        const previous=lift.age;
        lift.age+=dt;
        if(previous<travel && lift.age>=travel) sound('doors');
        const open=ease((lift.age-travel)/.65);
        lift.light(open<1);
        lift.open(open);
        if(open<1) continue;
        hallStops[i].top=-1;
        const inside=i===2 ? player.x<16.94 && Math.abs(player.y-10.24)<.9 :
          player.x>49.1 && player.y<2;
        if(inside && Math.abs(player.z-hallCenter-[-5.3,5.3,-16.5][i])<1.65) {
          departing=i;
          hallStops[i].top=i===2?13.44:3.2;
          change('depart','doors');
          break;
        }
      }
    }
    if(state==='depart') {
      lifts[departing].open(1-ease(time/.64));
      if(time>=.64 && time-dt<.64) sound('motor');
      black.style.opacity=ease((time-.75)/1.45);
      if(time>=2.3) {
        destination=blankZ;
        arrivalSide=arrivalSides[1-departing]??arrivalSides[0];
        Object.assign(player,new player.constructor(),{x:-38,z:stopZ()+4,eye:1.53});
        car.position.z=stopZ()+4;
        controls.open(0);
        lifts=null;
        onArrival(destination,arrivalSide);
        change('arrival','chime');
      }
      return;
    }
    flash=Math.max(0,flash-dt);
    for(const b of blackout)b.push(b===pressed?Math.sin(Math.PI*flash/.34):0);
    for(const b of buttons)b.light(b===pressed && flash>0);
    for(let i=0;i<rides.length;i++){
      const r=rides[i];
      stations[i].light(r.age>=0 && r.age<startup+floors*floorSeconds+.42);
    }
    if(state==='done' && player.y<(destination===hallZ ? -22 : -3)) {
      falling+=dt;
      black.style.opacity=ease((falling-.27)/.96);
      if(falling>=1.23 && !dead) {
        dead=true;
        sound('ring');
      }
    }
    if(state==='idle'){
      for(const [i,r] of rides.entries()){
        if(r.age<0)continue;
        const travel=r.age-startup;
        r.age+=dt;
        const remaining=floors*floorSeconds-travel;
        if(travel>=0 && remaining>0 && travel%floorSeconds<dt)sound('motor');
        if(remaining<=0 && remaining>-dt)sound('chime');
        if(remaining>-.42)continue;
        if(remaining>-.42-dt)sound('doors');
        if(remaining>-1.06){r.door.open(ease((-remaining-.42)/.64));continue;}
        if(r.stop.top>0){r.door.open(1);r.stop.top=-1;}
        if(player.x< -37.05 && Math.abs(player.z-atriumZ-stations[i].z)<1.65){
          groundLane=i;
          r.stop.top=3.2;
          change('closing','doors');
          break;
        }
      }
    } else if(state==='closing') {
      rides[groundLane].door.open(1-ease(time/.64));
      if(time>=.64) change('rising','motor');
    } else if(state==='rising') {
      black.style.opacity=ease((time-1.15)/3.3);
      if(time>=riseSeconds) {
        // Troca de cenário sob o preto, preservando posição e olhar na cabine.
        const dz=stopZ()+4-atriumZ-stations[groundLane].z;
        player.z+=dz;
        for(const joint of player.impact?.rig.joints ?? []) {
          joint.pos.z+=dz;
          joint.prev.z+=dz;
        }
        car.position.z=stopZ()+4;
        controls.open(0);
        car.updateWorldMatrix(true,true);
        arrived=true;
        onArrival(destination,arrivalSides[1-groundLane]);
        change('arrival','chime');
      }
    } else if(state==='arrival') {
      black.style.opacity=1-ease((time-.14)/.7);
      if(time>1.04) change('exit','doors');
    } else if(state==='exit') {
      controls.open(ease(time/.64));
      if(time>=.64) {
        liftStops[liftFloors.indexOf(stopZ())].top=-1;
        change('done');
      }
    }
  }
  function view() {
    serviceTarget();
    if(lifts) {const index=upperTarget();lifts.forEach((l,i)=>l.focus.visible=i===index);}
    const button=landingTarget();
    for(const b of [...buttons,...blackout])b.focus.visible=b===button;
    const selected=target();
    for(const s of stations) s.focus.visible=s===selected;
    if(state==='service' || state==='rising' || state==='depart') {
      const shake=(.019*Math.exp(-time*1.7)+.005)*ease(time/.14);
      camera.position.y+=shake*(Math.sin(time*49)+.48*Math.sin(time*77));
      camera.rotation.z+=shake*.33*Math.sin(time*32);
    }
  }
  function restart() {
    dead=false;
    flash=falling=0;
    black.style.opacity=0;
    if(!arrived) {
      for(const r of rides){r.age=-1;r.stop.top=3.2;r.door.open(0);}
      groundLane=0;change('idle');return;
    }
    if(stairs){
      Object.assign(player,new player.constructor(),{x:0,z:atriumZ-34,eye:1.53});
      change('done');return;
    }
    if(lifts) lifts.forEach((l,i)=>{
      l.age=-1;l.open(0);l.light(false);
      hallStops[i].top=i===2?13.44:3.2;
    });
    departing=-1;
    denied=0;
    liftStops[liftFloors.indexOf(stopZ())].top=3.2;
    controls.open(0);
    change('arrival');
    Object.assign(player,new player.constructor(),{x:-38,z:stopZ()+4,eye:1.53});
  }
  function startAt(floor,skipArrival=false) {
    destination=floor;
    arrived=true;
    car.position.z=stopZ()+4;
    car.updateWorldMatrix(true,true);
    onArrival(floor,floor===hallZ?arrivalSides[1]:arrivalSide);
    restart();
    if(skipArrival) {
      change('done');
      controls.open(1);
      liftStops[liftFloors.indexOf(stopZ())].top=-1;
      Object.assign(player,{x:33,z:floor});
    }
  }
  return {reader,landing,startAt,connect,press,step,view,restart,get stairs(){return stairs;},get arrived(){return arrived;},get dead(){return dead;}};
}
