import {Health,chase} from './combat.js';
import {combatEffects} from './effects.js';
import * as T from '../novo-jogo/vendor/three.module.js';
import {pieces,gates} from './room.js';
import {box,group} from './pistol.js';

const V=T.Vector3,steel=0x364557,dark=0x172431,trim=0x8195a9;
const amber=0xffa730,cyan=0x32ffe0,red=0xff4422;
function lamp(parent,color,...dims) {
  const mesh=box(parent,color,...dims);
  mesh.material=new T.MeshBasicMaterial({color});
  return mesh;
}
function gateway(scene,solids,{x,z,leaves,covers},i) {
  const accent=[0x168986,0x305caa,0xc35425][i];
  box(scene,dark,3.86,.31,.32,x,3.55,z-.13);
  lamp(scene,0xe4ffff,2.85,.048,.04,x,3.54,z-.31);
  const doors=leaves.map((p,j)=>{
    const side=j?1:-1,mesh=solids[pieces.indexOf(p)];
    mesh.userData.door=true;
    box(scene,steel,.28,3.4,.32,x+side*1.74,1.7,z-.13);
    lamp(scene,cyan,.04,3.04,.035,x+side*1.66,1.7,z-.31);
    // Camadas com profundidades distintas. O painel recua antes de deslizar.
    for(const face of [-1,1]) {
      box(mesh,dark,1.48,3.26,.04,0,0,face*.23);
      for(const s of [-1,1]) {
        box(mesh,trim,1.28,1.28,.05,side*.045,s*.82,face*.266);
        box(mesh,steel,1.18,1.18,.04,side*.045,s*.82,face*.3);
        for(let k=0;k<4;k++) box(mesh,dark,.55,.038,.03,side*.17,s*(1.03+k*.078),face*.331);
        lamp(mesh,0xb0faff,.43,.043,.025,-side*.22,s*.126,face*.34).rotation.z=-side*s*.56;
      }
      lamp(mesh,amber,.03,3.1,.03,-side*.69,0,face*.277);
    }
    return {p,mesh,side};
  });
  box(scene,dark,.52,.62,.17,x-2.28,1.48,z-.09);
  const button=new T.Mesh(new T.CylinderGeometry(.18,.19,.15,32),new T.MeshBasicMaterial({color:amber}));
  button.rotation.x=Math.PI/2;
  button.position.set(x-2.28,1.48,z-.21);
  scene.add(button);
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

export function createWing(scene,camera,solids,player,burst) {
  const entries=gates.map((gate,i)=>gateway(scene,solids,gate,i));
  const bots=entries.flatMap(({z},i)=>[[0],[-6,6],[-8,0,8]][i].map((x,j)=>
    sentinel(scene,x,z+22-j*.4,j)));
  const ray=new T.Raycaster(),center=new T.Vector2();
  const hp=new Health(),effects=combatEffects(scene);
  let clock=0,checkpoint=0;
  function respawn() {
    const gate=entries[checkpoint];
    Object.assign(player,new player.constructor(),{x:gate.x,z:gate.z+2});
    hp.value=100;
    hp.delay=0;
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
      const hit=ray.intersectObject(gate.button)[0];
      const active=hit && hit.distance<2.8 && !(ray.intersectObjects(solids,false)[0]?.distance<hit.distance);
      gate.button.material.color.set(active?0xffffff:amber);
      if(active) return gate;
    }
  }
  function press() {
    const gate=focus();
    if(!gate) return false;
    gate.opening=true;
    gate.button.material.color.set(cyan);
    gate.button.position.z+=.055;
    burst();
    return true;
  }
  function hit(shot,limit) {
    let target=null;
    for(const b of bots) {
      if(!b.hp) continue;
      const contact=shot.intersectObject(b.root,true)[0];
      if(contact && contact.distance<limit) {
        limit=contact.distance;
        target=b;
      }
    }
    if(!target) return false;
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
    hp.update(dt);
    for(const [i,g] of entries.entries()) {
      if(player.z>=g.z+1.4) checkpoint=i;
    }
    for(const gate of entries) {
      if(!gate.opening||gate.t===1) continue;
      gate.t=Math.min(1,gate.t+dt/.28);
      for(const {mesh,p,side} of gate.doors) {
        p.x=gate.x+side*(.8+1.63*T.MathUtils.smoothstep(gate.t,.23,1));
        mesh.position.z=gate.z+.22+.27*T.MathUtils.smoothstep(gate.t,0,.23);
        p.front=mesh.position.z+.22;
        p.back=mesh.position.z-.22;
        p.left=p.x-.8;
        p.right=p.x+.8;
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
          burst(true);
          if(head.distanceTo(b.lock)<.55) {
            hp.hit();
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
    effects.update(dt,hp.value);
  }
  return {focus,press,hit,update,respawn,get dead(){return hp.value===0;}};
}
