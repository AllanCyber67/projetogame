import * as T from '../novo-jogo/vendor/three.module.js';
import {arrivalZ,labBlocks,consoles,terracePots,potBodies} from './room.js';
import {beacon,potShade} from './atrium-finish.js';

export function galleryProps(site,box,stone,tree) {
  for(const [x,y,z,w,h,d] of labBlocks) {
    box(x,y,z,w,h,d,stone);
    if(y>20) {
      const s=Math.sign(z);
      box(x,y-.21,z-s*(d/2+.014),w*.73,.62,.028,0x161b1e);
      box(x,y-.59,z-s*(d/2+.09),w*.79,.12,.18,0x575853);
    }
  }
  const lamps=[];
  for(const [x,s] of consoles) {
    box(x,10.44,s*31,3.55,.88,.86,0x555853);
    const desk=new T.Group();
    desk.position.set(x,11.12,s*31);
    desk.rotation.x=s*Math.atan(.32);
    site.add(desk);
    const panel=(u,y,v,w,h,d,c)=>box(u,y,v*s,w,h,d,c,desk);
    panel(0,0,0,3.7,.23,1.11,0x717168);
    for(const u of [-1.18,0,1.18]) {
      panel(u,.13,0,1.08,.04,.86,0x202629);
      panel(u-.14,.16,.1,.61,.04,.45,0x3a4745);
      for(let j=0;j<4;j++) {
        const led=panel(u+.33,.17,j*.15-.19,.093,.042,.054,0x202629);
        led.material=new T.MeshBasicMaterial();
        lamps.push(led.material);
      }
      panel(u-.1,.17,-.26,.69,.055,.069,0x89857a);
    }
  }
  const pots=terracePots.map(([x,y,z],i)=>{
    const group=new T.Group(),plant=tree.clone(),body=potBodies[i];
    group.add(plant);
    site.add(group);
    plant.position.y=-.69;
    plant.scale.setScalar(1.77);
    const paints=new Map();
    plant.traverse(m=>{
      if(!m.isMesh) return;
      m.castShadow=false;
      if(!paints.has(m.material)) {
        const mat=m.material.clone();
        mat.emissive?.setHex(0);
        paints.set(m.material,{mat,color:mat.color.clone()});
      }
      m.material=paints.get(m.material).mat;
    });
    const pos=group.position,vel=new T.Vector3(),sign=Math.sign(z);
    function sync() {
      potShade.value[i].copy(pos);
      Object.assign(body,{x:pos.x,left:pos.x-.8,right:pos.x+.8,
        front:arrivalZ+pos.z+.8,back:arrivalZ+pos.z-.8,top:pos.y+.69});
      for(const {mat,color} of paints.values()) {
        mat.color.copy(color).multiplyScalar((.004+.075*beacon.value)*Math.max(0,1+pos.y/20));
      }
    }
    function reset() {
      group.visible=true;
      pos.set(x,y+.69,z);
      group.rotation.set(0,-Math.PI/2,0);
      vel.setScalar(0);
      sync();
    }
    reset();
    function step(p,dt,lift) {
      if(!group.visible) return;
      if(lift && pos.y> -1) {
        vel.y=Math.min(2.45,vel.y+1.5*dt);
        vel.x+=(.56+.17*i-vel.x)*dt;
        vel.z+=(sign*(i ? .27 : .12)-vel.z)*dt;
      } else vel.y-=15.5*dt;
      if(pos.y>-.21 || vel.y>0) {
        group.rotation.y+=sign*.81*dt;
        group.rotation.z=sign*.17*Math.sin(group.rotation.y+Math.PI/2);
      }
      pos.addScaledVector(vel,dt);
      const dx=pos.x-p.x,dz=pos.z-(p.z-arrivalZ);
      if(Math.abs(dx)<1.12 && Math.abs(dz)<1.12 && pos.y+.69>p.y && pos.y-.69<p.y+p.height) {
        const axis=Math.abs(dx)>Math.abs(dz)?'x':'z';
        const delta=axis==='x'?dx:dz;
        pos[axis]+=(Math.sign(delta)||1)*(1.12-Math.abs(delta));
        vel[axis]=(Math.sign(delta)||1)*1.7;
      }
      pos.x=Math.max(68.8,pos.x);
      const onDeck=pos.x<78 && Math.abs(pos.z)<12;
      if(onDeck && pos.y<=-.21 && vel.y<0) {
        pos.y=-.21;
        vel.y=0;
        vel.multiplyScalar(Math.exp(-7*dt));
        group.rotation.z*=Math.exp(-8*dt);
      }
      if(pos.y< -32) group.visible=false;
      sync();
    }
    return {reset,step};
  });
  let clock=0;
  return {
    reset(){for(const pot of pots) pot.reset();},
    step(p,dt,lift) {
      clock+=dt;
      lamps.forEach((m,i)=>m.color.setHex(Math.sin(clock*2.6+i*5)> .62?
        (i%3?0x49655f:0x82633e):0x151b1c));
      for(const pot of pots) pot.step(p,dt,lift);
    }
  };
}
