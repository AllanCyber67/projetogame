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
function sign(scene,text,x,y,z,width) {
  const canvas=document.createElement('canvas');
  canvas.width=768;
  canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#182633';
  ctx.fillRect(0,0,768,128);
  ctx.fillStyle='#e3f5ff';
  ctx.textAlign='center';
  ctx.font='bold 72px monospace';
  ctx.fillText(text,384,90);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const board=new T.Mesh(new T.PlaneGeometry(width,width/6),new T.MeshBasicMaterial({map}));
  board.position.set(x,y,z);
  board.rotation.y=Math.PI;
  scene.add(board);
}

function gateway(scene,solids,{z,leaves,covers},i) {
  const accent=[0x168986,0x305caa,0xc35425][i];
  const title=['01   /   ACESSO','02   /   NÚCLEO','03   /   REATOR'][i];
  sign(scene,title,0,3.92,z-.06,4);
  box(scene,dark,3.76,.24,.3,0,3.49,z-.04);
  lamp(scene,0xeeffff,3.4,.06,.31,0,3.49,z-.05);
  const doors=leaves.map((p,j)=>{
    const side=j?1:-1,mesh=solids[pieces.indexOf(p)];
    mesh.userData.door=true;
    box(scene,steel,.2,3.5,.34,side*1.7,1.75,z-.04);
    lamp(scene,cyan,.035,3.2,.04,side*1.65,1.65,z-.23);
    // Relevos dentro da espessura da parede ao recolher as folhas.
    for(const face of [-1,1]) {
      const layer=face*.181;
      box(mesh,trim,1.28,2.97,.035,0,0,layer);
      box(mesh,steel,1.17,2.76,.045,0,0,layer);
      for(const s of [-1,1]) {
        box(mesh,0x56697c,1.06,.93,.06,0,s*.87,layer);
        box(mesh,dark,.45,.075,.08,-side*.22,s*.145,layer).rotation.z=side*s*.57;
        for(let n=0;n<5;n++) box(mesh,dark,.62,.035,.07,0,s*(1.03+.055*n),layer);
      }
      lamp(mesh,amber,.045,2.96,.05,-side*.729,0,layer);
    }
    return {p,mesh,side};
  });
  box(scene,dark,.57,.85,.18,-2.21,1.48,z-.09);
  box(scene,trim,.47,.54,.12,-2.21,1.46,z-.19);
  const button=lamp(scene,amber,.35,.36,.13,-2.21,1.46,z-.24);
  sign(scene,'ABRIR  [E]',-2.21,1.82,z-.2,1.03);
  for(const s of [-1,1]) {
    box(scene,accent,.12,.01,10.9,s*5.96,.006,z+6.5);
    box(scene,steel,.12,.36,11,s*6.94,.18,z+6.5);
    box(scene,accent,.06,.55,11,s*6.96,2.55,z+6.5);
    for(let k=0;k<4;k++) {
      const at=z+2+k*2.9;
      box(scene,steel,.21,5,.25,s*6.91,2.5,at);
      box(scene,steel,6.9,.16,.32,s*3.45,4.91,at);
      lamp(scene,0xe5ffff,4.7,.05,.18,s*3.4,4.81,at);
      lamp(scene,0xf3ffff,.04,2,.12,s*6.79,3.45,at);
    }
  }
  for(const p of covers) {
    const at=p.front-.6;
    for(const h of [.1,p.top-.1]) box(scene,steel,p.width+.02,.15,1.22,p.x,h,at);
    box(scene,accent,p.width+.03,.064,1.23,p.x,p.top-.23,at);
    for(const s of [-1,1]) box(scene,trim,.065,p.top,1.22,p.x+s*(p.width/2-.09),p.top/2,at);
  }
  return {doors,button,z,opening:false,t:0};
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
  return {root,eye,muzzle,beam,shadow,x,z,index,hp:2,delay:1.6+index*.47,flash:0,lock:null};
}

export function createWing(scene,camera,solids,player,burst) {
  const entries=gates.map((gate,i)=>gateway(scene,solids,gate,i));
  sign(scene,'FIM   /   03',0,2.5,59.96,4.5);
  const bots=entries.flatMap(({z},i)=>[[0],[-1.65,2.7],[-4,0,4]][i].map((x,j)=>
    sentinel(scene,x,z+9.55-j*.25,j)));
  const ray=new T.Raycaster(),center=new T.Vector2();
  const damage=document.createElement('div');
  damage.style.cssText='position:fixed;inset:0;pointer-events:none;border:0;padding:0;background:radial-gradient(ellipse,transparent 46%,#dd351f);opacity:0';
  document.body.append(damage);
  let clock=0,hurt=0,hits=0,rest=0;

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
    hurt=Math.max(0,hurt-dt*2.5);
    damage.style.opacity=hurt;
    rest-=dt;
    if(rest<=0) hits=0;
    for(const gate of entries) {
      if(!gate.opening||gate.t===1) continue;
      gate.t=Math.min(1,gate.t+dt/.28);
      for(const {mesh,p,side} of gate.doors) {
        p.x=side*(.8+1.63*T.MathUtils.smoothstep(gate.t,0,1));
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
      root.position.y=1.42+.09*Math.sin(clock*2+b.x);
      root.position.x=b.x+.73*Math.sin(clock*1.35+b.index);
      b.shadow.position.x=root.position.x;
      b.flash-=dt;
      eye.material.color.set(b.flash>0?0xffffff:red);
      const delta=head.clone().sub(root.position);
      root.rotation.y=Math.atan2(-delta.x,-delta.z);
      const origin=muzzle.getWorldPosition(new V());
      const distance=origin.distanceTo(head);
      ray.set(origin,head.clone().sub(origin).normalize());
      if(player.z<23.9||distance>13||player.impact||player.climb||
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
            hurt=.68;
            rest=5;
            if(++hits>=3) {
              hits=0;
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
  }
  return {focus,press,hit,update};
}
