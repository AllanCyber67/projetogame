import {meshAim} from './interaction.js';
import {projectiles} from './ballistics.js';
import {updateAlert} from './alert.js';
import {guardImpacts,impactZone} from './guard-impact.js';
import {createGuards} from './guards.js';
import {acoustic} from './hall-response.js?v=flow52';
import {Health,chase} from './combat.js';
import {combatEffects} from './effects.js';
import * as T from '../novo-jogo/vendor/three.module.js';
import {gates,halfGate,blankZ,atriumZ,startStep,hallCenter,hallDoors,stalls} from './room.js';
import {doorContacts,bulkhead,swingDoors} from './doors.js';
import {box,group} from './pistol.js';

const V=T.Vector3,steel=0x364557,dark=0x172431,trim=0x8195a9;
const amber=0xb66a34,cyan=0x32ffe0,red=0xff4422;
function lamp(parent,color,...dims) {
  const mesh=box(parent,color,...dims);
  mesh.material=new T.MeshBasicMaterial({color});
  return mesh;
}
function gateway(scene,solids,{x,z,leaves,covers},i) {
  const accent=[0x168986,0x305caa,0xc35425][i];
  const {doors,button}=bulkhead(scene,solids,x,z,leaves);
  for(const s of [-1,1]) {
    box(scene,accent,.15,.012,24.8,s*10.9,.013,z+13.5);
    box(scene,steel,.12,.36,24.9,s*11.94,.19,z+13.5);
    box(scene,accent,.06,.55,24.9,s*11.96,2.55,z+13.5);
    for(let k=0;k<6;k++) {
      const at=z+2.5+k*4.2;
      box(scene,steel,.21,5.9,.25,s*11.91,3,at);
      box(scene,steel,11.8,.16,.32,s*6,5.91,at);
      lamp(scene,0xe5ffff,8,.05,.18,s*6,5.8,at);
      lamp(scene,0xf3ffff,.04,2.8,.12,s*11.79,3.55,at);
    }
  }
  for(const p of covers) {
    const at=p.front-.6;
    for(const h of [.1,p.top-.1]) box(scene,steel,p.width+.04,.15,1.24,p.x,h,at);
    box(scene,accent,p.width+.03,.052,1.23,p.x,p.top-.23,at);
    for(const s of [-1,1]) box(scene,trim,.065,p.top-.42,1.22,p.x+s*(p.width/2-.09),p.top/2-.035,at);
  }
  return {doors,button,x,z,opening:false,t:0};
}

function sentinel(scene,x,z,index) {
  const root=group(scene);
  root.position.set(x,1.42,z);
  box(root,dark,.74,.67,.55,0,0,0);
  box(root,steel,.83,.28,.59,0,.23,0);
  box(root,0xbfcbd3,.68,.11,.5,0,.4,0);
  box(root,dark,.72,.22,.16,0,.13,-.29);
  const eye=lamp(root,red,.53,.077,.06,0,.14,-.37);
  for(const s of [-1,1]) {
    box(root,steel,.25,.49,.53,s*.48,-.04,0);
    box(root,0xb34228,.27,.23,.55,s*.48,.08,0);
    lamp(root,cyan,.21,.048,.35,s*.48,-.3,0);
    for(let k=0;k<3;k++) box(root,trim,.12,.027,.045,s*.26,-.09-.06*k,-.295);
  }
  box(root,trim,.28,.24,.58,0,-.16,-.39);
  box(root,dark,.19,.17,.45,0,-.16,-.69);
  const muzzle=lamp(root,red,.117,.106,.04,0,-.16,-.92);
  const shadow=new T.Mesh(new T.CircleGeometry(.68,24),new T.MeshBasicMaterial({
    color:dark,transparent:true,opacity:.22,depthWrite:false
  }));
  shadow.rotation.x=-Math.PI/2;
  shadow.position.set(x,.012,z);
  scene.add(shadow);
  const beam=lamp(scene,red,1,1,1,0,0,0);
  beam.visible=false;
  return {vx:0,vz:0,root,eye,muzzle,beam,shadow,x,z,index,hp:2,delay:1.6+index*.47,flash:0,lock:null};
}

export function createWing(scene,camera,solids,player,burst,missionSet) {
  const push=swingDoors(scene,solids,missionSet);
  const entries=gates.map((gate,i)=>gateway(scene,solids,gate,i));
  const world=scene.parent||scene;
  const shots=projectiles(world,solids,player);
  let debris=group(world);
  let impacts=guardImpacts(debris);
  const floor=group(world);
  let watch=createGuards(floor,solids,player,true);
  const waiting=group(world);
  waiting.visible=false;
  let patrol=createGuards(waiting,solids,player,'hall');
  const upstairs=()=>Math.abs(player.z-hallCenter)<32;
  const backup=group(world);
  let response=null;
  let postSide;
  function station(side){
    postSide=side;
    response=createGuards(backup,solids,player,{side});
    enemies.push(...response.agents);
  }
  function deploy(){
    response?.deploy();
  }
  const atSecond=()=>Math.abs(player.z-blankZ-4)<32;
  let returnSide;
  function investigateReturn(side){
    returnSide=side;
    enemies.push(...patrol.investigateReturn(side));
  }
  // Pause os corpos, rastros e itens de cada piso enquanto ele estiver fora da cena.
  const remains=new Map();
  let current;
  function switchFloor(id){
    if(current===id)return;
    if(current!==undefined){
      debris.visible=false;
      remains.set(current,{debris,impacts});
      if(remains.has(id))({debris,impacts}=remains.get(id));
      else {debris=group(world);impacts=guardImpacts(debris);}
      debris.visible=true;
    }
    current=id;
  }
  const active=()=>atSecond() && response || (upstairs()?patrol:onGround()?watch:guards);
  const onGround=()=>Math.abs(player.z-atriumZ)<100;
  function hearShot(origin,suppressed,friendly) {
    active().hearShot(origin,suppressed,friendly);
  }
  const guards=createGuards(scene,solids,player);
  const bots=[sentinel(scene,-6,entries[1].z+22,0),sentinel(scene,0,entries[2].z+22,1)];
  let enemies=[...bots,...guards.agents,...watch.agents,...patrol.agents];
  const ray=new T.Raycaster(),center=new T.Vector2();
  const hp=new Health(),effects=combatEffects(world);
  let clock=0,checkpoint=0;
  function respawn() {
    clock=0;
    shots.reset();
    if(response && atSecond()){
      enemies=enemies.filter(g=>!response.agents.includes(g));
      response=null;
      backup.clear();
      station(postSide);
      debris.clear();
      impacts=guardImpacts(debris);
    }
    if(upstairs() || onGround()) {
      debris.clear();
      impacts=guardImpacts(debris);
      const parent=upstairs()?waiting:floor;
      parent.clear();
      if(upstairs()) patrol=createGuards(waiting,solids,player,'hall');
      else watch=createGuards(floor,solids,player,true);
      enemies=[...bots,...guards.agents,...watch.agents,...patrol.agents];
    }
    if(upstairs()) {
      if(returnSide)investigateReturn(returnSide);
      for(const door of hallDoors) door.forced=false;
      for(const door of [...hallDoors,...stalls]) Object.assign(door,{latched:0,angle:0,speed:0,hold:0,manual:false,forced:false,contacts:null});
    }
    const returnToStairs=onGround();
    const gate=entries[checkpoint];
    Object.assign(player,new player.constructor(),{x:gate.x,z:gate.z+2});
    if(returnToStairs) {
      Object.assign(player,{x:0,z:atriumZ+startStep.z,y:startStep.y,eye:startStep.y+1.53});
      watch.reset();
    }
    guards.reset();
    for(const g of [...guards.agents,...watch.agents,...patrol.agents]) {
      g.notice=false;
      g.signalAge=1;
      if(g.signal) g.signal.visible=false;
    }
    hp.value=100;
    hp.delay=0;
    effects.update(1,100);
    for(const b of bots) {
      b.root.position.set(b.x,1.42,b.z);
      b.vx=b.vz=0;
      b.delay=2+b.index*.4;
      b.lock=null;
      b.fired=b.active=b.beam.visible=false;
    }
  }
  function focus() {
    if(player.z<20||player.impact||player.climb) return;
    camera.updateMatrixWorld();
    ray.setFromCamera(center,camera);
    for(const gate of entries) {
      if(gate.opening) continue;
      const hit=ray.intersectObject(gate.button,true)[0];
      const active=hit && hit.distance<2.8 && !(ray.intersectObjects(solids,false)[0]?.distance<hit.distance) || meshAim(ray.ray,gate.button,2.8,solids)<Infinity;
      gate.button.material.color.set(active?0xffffff:amber);
      if(active) return gate;
    }
  }
  function press() {
    const gate=focus();
    if(!gate) return false;
    gate.opening=true;
    gate.button.material.color.set(0x536b60);
    gate.button.position.z+=.055;
    burst();
    return true;
  }
  function echo(point) {
    if(onGround()) return 1.42;
    if(!upstairs()) return 1;
    return point.z>hallCenter-8?1.08:point.x>18?1.32:.55;
  }
  function impact(point,normal) {
    const delta=point.clone().sub(camera.position),d=delta.length();
    const side=delta.applyQuaternion(camera.quaternion.clone().invert()).x;
    effects.sparks(point,normal);
    burst('wall',d,side/Math.max(1,d),false,echo(point));
  }
  function hit(shot,limit,punch=false) {
    let target=null,contactPoint;
    const dir=shot.ray.direction;
    const lateral=new V().crossVectors(dir,Math.abs(dir.y)<.99?new V(0,1,0):new V(1,0,0)).normalize();
    const up=new V().crossVectors(lateral,dir);
    const probe=new T.Raycaster();
    for(const b of enemies) {
      if((!b.hp && (punch || !b.memory)) || b.dormant || (b.memory && !active().agents.includes(b))) continue;
      b.root.updateWorldMatrix(true,true);
      const center=b.pelvis?.getWorldPosition(new V()) || b.root.position;
      const along=T.MathUtils.clamp(center.clone().sub(shot.ray.origin).dot(dir),0,limit);
      if(shot.ray.at(along,new V()).distanceToSquared(center)>6.25)continue;
      const visible=({object})=>{
        if(object===b.shadow || object===b.flash) return false;
        for(let part=object;part;part=part.parent) if(!part.visible) return false;
        return true;
      };
      let contact=shot.intersectObject(b.root,true).find(visible);
      // Amostra a borda do projétil na pose atual e testa a cobertura no mesmo raio.
      if(!contact && !punch && b.memory){
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4;
          probe.ray.origin.copy(shot.ray.origin).addScaledVector(lateral,.034*Math.cos(a)).addScaledVector(up,.034*Math.sin(a));
          probe.ray.direction.copy(dir);
          probe.far=limit;
          const edge=probe.intersectObject(b.root,true).find(visible);
          if(!edge)continue;
          probe.far=edge.distance;
          if(!probe.intersectObjects(solids,false).length){contact=edge;break;}
        }
      }
      if(contact && contact.distance<limit) {
        limit=contact.distance;
        target=b;
        contactPoint=contact;
      }
    }
    // O punho ocupa uma faixa de contato. Cada aproximação é testada
    // contra a geometria para não atravessar quinas ou portas.
    if(punch && !target) {
      for(const g of active().agents) {
        if(!g.hp || g.dormant) continue;
        for(const p of [g.head.getWorldPosition(new V()),g.coat.localToWorld(new V(0,1.3,0))]) {
          const v=p.clone().sub(shot.ray.origin),d=v.length();
          if(d>limit+.12 || v.dot(shot.ray.direction)<=0 || shot.ray.distanceToPoint(p)>.32) continue;
          const probe=new T.Raycaster(shot.ray.origin,v.normalize(),0,d);
          if(probe.intersectObjects(solids,false).length) continue;
          target=g;
          contactPoint={point:p};
          limit=d-.12;
        }
      }
    }
    if(!target || (punch && !target.memory)) return false;
    // Só o rastro de um projétil precisa terminar no ponto de impacto.
    if(!punch) shot.far=limit;
    if(target.memory) {
      if(punch) {
        if(impacts.knockout(target,shot.ray.direction,contactPoint.point)) {
          effects.punch(contactPoint.point,camera);
          burst('punch');
        }
        else burst('relay');
        return true;
      }
      if(target.armored && !['leftLeg','rightLeg'].includes(impactZone(contactPoint.object))) {effects.sparks(contactPoint.point);burst('relay');return true;}
      const zone=impacts.hit(target,contactPoint,shot.ray.direction);
      burst(zone==='head'?'head':'body',limit);
      target.memory.last={x:player.x,z:player.z};
      target.memory.remaining=5;
      target.memory.confirmed=true;

      return true;
    }
    effects.sparks(shot.ray.at(limit,new V()));
    target.active=true;
    target.hp--;
    target.flash=.14;
    target.eye.material.color.set(0xffffff);
    if(!target.hp) {
      target.beam.visible=false;
      target.muzzle.material.color.set(dark);
    }
    return true;
  }
  function update(dt,yaw) {
    clock+=dt;
    floor.visible=onGround();
    waiting.visible=upstairs();
    backup.visible=atSecond();
    switchFloor(backup.visible?2:waiting.visible?1:0);
    const wasAlive=hp.value>0;
    hp.update(dt);
    impacts.update(dt,player,yaw);
    for(const [i,g] of entries.entries()) {
      if(player.z>=g.z+1.4) checkpoint=i;
    }
    for(const gate of entries) {
      if(!gate.opening||gate.t===1) continue;
      gate.t=Math.min(1,gate.t+dt/.28);
      for(const {mesh,p,side} of gate.doors) {
        p.x=gate.x+side*(halfGate/2+(halfGate+.03)*T.MathUtils.smoothstep(gate.t,.23,1));
        mesh.position.z=gate.z+.22+.27*T.MathUtils.smoothstep(gate.t,0,.23);
        p.front=mesh.position.z+.22;
        p.back=mesh.position.z-.22;
        p.left=p.x-halfGate/2;
        p.right=p.x+halfGate/2;
        mesh.position.x=p.x;
        mesh.updateMatrixWorld();
      }
      if(gate.t===1) burst();
    }
    const head=new V(player.x,player.eye-.18,player.z);
    for(const b of bots) {
      const {root,eye,muzzle,beam}=b;
      if(!b.hp) {
        root.position.y=Math.max(.34,root.position.y-4*dt);
        root.rotation.z=Math.min(1.5,root.rotation.z+5*dt);
        eye.material.color.set(dark);
        continue;
      }
      const home=entries.find(g=>b.z<g.z+26);
      if(home.t===1 && player.z>=home.z) b.active=true;
      if(!b.active || !hp.value) {
        beam.visible=false;
        continue;
      }
      if(player.z>=24 && !player.impact) chase(b,head,clock,dt,bots);
      b.shadow.position.z=root.position.z;
      b.shadow.position.x=root.position.x;
      b.flash-=dt;
      eye.material.color.set(b.flash>0?0xffffff:red);
      const delta=head.clone().sub(root.position);
      root.rotation.y=Math.atan2(-delta.x,-delta.z);
      const origin=muzzle.getWorldPosition(new V());
      const distance=origin.distanceTo(head);
      ray.set(origin,head.clone().sub(origin).normalize());
      if(player.z<23.9||distance>22||player.impact||player.climb||
          ray.intersectObjects(solids,false)[0]?.distance<distance) {
        b.fired=false;
        b.delay=1.6+b.index*.47;
        b.lock=null;
        beam.visible=false;
        continue;
      }
      b.delay-=dt;
      if(b.delay<.54 && !b.lock) b.lock=head.clone();
      if(b.lock) {
        beam.visible=true;
        beam.position.lerpVectors(origin,b.lock,.5);
        beam.lookAt(b.lock);
        const width=b.delay<=0?.055:.009;
        beam.scale.set(width,width,origin.distanceTo(b.lock));
        beam.material.color.set(b.delay<=0?0xffdd88:red);
        if(b.delay<=0 && !b.fired) {
          b.fired=true;
          guards.hearShot(origin,false,true);
          burst(true,distance);
          if(head.distanceTo(b.lock)<.55) {
            hp.hit();
            burst('body');
            effects.blood();
            if(!hp.value) {
              const away=delta.setY(0).normalize();
              player.knockDown(true,1,.75,away.x,away.z,4,0,0,-Math.sin(yaw),-Math.cos(yaw));
            }
          }
        }
        if(b.delay<-.09) {
          b.delay=2.1;
          b.lock=null;
          beam.visible=b.fired=false;
        }
      } else b.fired=false;
    }
    const squad=active();
    doorContacts(squad.agents,(g,direction)=>{
      const point=g.head.getWorldPosition(new V());
      if(impacts.knockout(g,direction,point)) {
        g.wakeIn=2.6;
        g.dazed=0;
      }
      burst('punch',point.distanceTo(camera.position));
    });
    const before=squad.team?.requests.join();
    squad.update(dt,clock,hp.value,(origin,landed,headshot,suppressed,point,index,rifle)=>{
      hearShot(origin,suppressed,true);
      const delta=origin.clone().sub(camera.position);
      const d=upstairs()?acoustic(origin,camera.position):delta.length();
      burst(rifle?'rifle':suppressed?'suppressed':true,d,.8*(delta.x*Math.cos(yaw)-delta.z*Math.sin(yaw))/Math.max(1,d),d>delta.length()+4,echo(origin));
      shots.launch(origin,point,index,rifle);
    },api);
    shots.step(dt,headshot=>{
      if(!hp.value || player.impact) return;
      if(headshot) { hp.value=0; burst('head'); }
      else { hp.hit(); burst('body'); }
      effects.blood();
      if(!hp.value) {
        const fx=-Math.sin(yaw),fz=-Math.cos(yaw);
        player.climb=null;
        player.knockDown(true,1,1,-fx,-fz,5.5,0,0,fx,fz);
      }
    },impact,(offset)=>burst("whiz",offset.length(),Math.tanh(3*(offset.x*Math.cos(yaw)-offset.z*Math.sin(yaw)))));
    if(before!==squad.team?.requests.join()) burst('dispatch',camera.position.distanceTo(squad.agents[0].root.position));
    for(const g of squad.agents) {
      if(g.dormant) continue;
      const cue=updateAlert(backup.visible?backup:waiting.visible?waiting:floor.visible?floor:scene,g,dt) || (g.breachCue?"guardReady":null);
      g.breachCue=false;
      if(dt<=0 || !g.hp || !hp.value || (!cue && !g.footfall)) continue;
      const delta=g.root.position.clone().sub(camera.position);
      const distance=upstairs()?acoustic(g.root.position,camera.position):delta.length();
      const pan=.8*(delta.x*Math.cos(yaw)-delta.z*Math.sin(yaw))/Math.max(1,distance);
      if(g.footfall && distance<28) burst(g.running?'guardRun':'guardStep',distance,pan,distance>delta.length()+4);
      if(cue && distance<40) burst(cue,distance,pan);
    }
    if(wasAlive && !hp.value) burst('ring');
    effects.update(dt,hp.value);
  }
  const api={investigateReturn,get clerk(){return atSecond() && response?.agents.find(g=>g.clerk);},station,deploy,echo,impact,get arrival(){return patrol.team.requests;},concealed:()=>active().concealed(),get pickups(){return [patrol.sink,...patrol.tableGuns];},push,focus,press,hit,update,respawn,get loot(){return impacts.loot;},hearShot,hearStep(running){active().hearStep(running);},get combat(){return active().agents.some(g=>g.hp && g.state==="chase" && (g.visible>=3 || g.recoil>0));},get dead(){return hp.value===0;}};
  return api;
}
