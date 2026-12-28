import * as T from '../novo-jogo/vendor/three.module.js';
import {arrivalZ,consoleCurve,labBlocks,consoles,terracePots,potBodies} from './room.js';
import {beacon,potShade} from './atrium-finish.js';

export function galleryProps(site,box,stone,tree) {
  for(const dimensions of labBlocks) box(...dimensions,stone);
  const lamps=[];
  for(const [x,s] of consoles) {
    const desk=new T.Group();
    desk.position.set(x,10,s*31);
    if(s<0) desk.rotation.y=Math.PI;
    site.add(desk);
    // Perfil contínuo com pontas curvas, superfície inclinada e rebordo de alumínio.
    function shell(w,d,y,h,r,color,tilt) {
      const g=new T.BoxGeometry(2*w,h,2*d,64,1,12);
      const v=g.attributes.position;
      for(let i=0;i<v.count;i++) {
        const u=v.getX(i),z=v.getZ(i);
        const dx=Math.max(0,Math.abs(u)-w+r),dz=Math.max(0,Math.abs(z)-d+r);
        const f=Math.min(1,r/Math.max(.001,Math.hypot(dx,dz)));
        v.setXYZ(i,u-Math.sign(u)*dx*(1-f),y+h/2+v.getY(i)-z*tilt,z-Math.sign(z)*dz*(1-f));
      }
      g.computeVertexNormals();
      const mesh=new T.Mesh(g,new T.MeshBasicMaterial({color}));
      desk.add(mesh);
      return mesh;
    }
    // Subdivisão do tampo antes de curvar as duas alas.
    function surface(w,d,y,h,r,color,tilt) {
      const mesh=shell(w,d,y,h,r,color,tilt);
      const pos=mesh.geometry.attributes.position;
      for(let i=0;i<pos.count;i++) pos.setZ(i,pos.getZ(i)+consoleCurve(pos.getX(i)));
      mesh.geometry.computeVertexNormals();
    }
    surface(2.54,.385,0,.82,.21,0x202328,0);
    surface(2.77,.52,.81,.22,.23,0x65635a,.29);
    surface(2.69,.455,1.025,.035,.18,0x11191c,.29);
    surface(2.57,.38,1.056,.018,.14,0x293035,.29);
    function key(u,z,w,d,h,color) {
      const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color}));
      mesh.position.set(u,1.09-z*.29+h/2,z+consoleCurve(u));
      mesh.rotation.set(Math.atan(.29),-Math.atan(.22*u),0,'YXZ');
      desk.add(mesh);
      return mesh;
    }
    for(const u of [-1.88,-1.18,0,1.18,1.88]) {
      key(u,-.08,u===0?1.42:.53,.36,.026,0x0c1215);
      for(let j=-2;j<=2;j++) {
        const a=u+j*(u===0?.23:.083);
        key(a,.235,u===0?.16:.055,.096,.04,0x51504a);
        lamps.push(key(a,-.04,.044,.048,.052,0x384041).material);
      }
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
      if(body.proxy) {
        body.proxy.position.set(pos.x,pos.y,arrivalZ+pos.z);
        body.proxy.updateWorldMatrix(true,false);
      }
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
      const d=Math.hypot(dx,dz),reach=body.roundRadius+.32;
      if(d<reach && pos.y+.69>p.y && pos.y-.69<p.y+p.height) {
        const nx=d?dx/d:1,nz=d?dz/d:0;
        pos.x+=nx*(reach-d);
        pos.z+=nz*(reach-d);
        const impulse=Math.max(0,1.7-vel.x*nx-vel.z*nz);
        vel.x+=nx*impulse;
        vel.z+=nz*impulse;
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
