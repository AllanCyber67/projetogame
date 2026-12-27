import * as T from '../novo-jogo/vendor/three.module.js';
import {crossing} from './room.js';

// Eixo X da fenda até o portão. As paredes descem até o breu.
export function buildCrossing(site,box,stone,H) {
  const shadow=0x24292b,metal=0x797770;
  // Varia a seção entre a base e o topo, preservando as faces planas.
  function taper(x,y,z,w,h,d,dx,dz,width,depth) {
    const mesh=box(x,y,z,w,h,d,stone);
    const geometry=new T.BoxGeometry(w,h,d);
    const v=geometry.attributes.position;
    for(let i=0;i<v.count;i++) if(v.getY(i)>0) {
      v.setX(i,v.getX(i)*width/w+dx);
      v.setZ(i,v.getZ(i)*depth/d+dz);
    }
    geometry.computeVertexNormals();
    mesh.scale.setScalar(1);
    mesh.geometry=geometry;
  }
  for(const [x,z,w,d,h] of crossing) box(x,-h/2,z,w,h,d,stone);
  for(const s of [-1,1]) {
    const x=64+s*26;
    taper(x,-6.05,0,2,10,10,-4*s,0,10,24);
    // Salas vazias, abertas a dez metros da ponte.
    const wall=(x,y,w,h)=>box(x,y,28.5*s,w,h,1,stone);
    wall(64,-35,54,90);
    wall(64,(H+18)/2,54,H-18);
    for(const end of [-1,1]) wall(64+19*end,14,16,8);
    box(64,9.5,34*s,22,1,16,stone);
    box(64,18.5,34*s,22,1,16,stone);
    box(64,14,42.5*s,24,10,1,stone);
    for(const end of [-1,1]) {
      box(64+11.5*end,14,33*s,1,8,18,stone);
      taper(64+2.8*end,14,24.7*s,1.12,8,1.65,4*end,0,.88,1.65);
      // Nervuras nos quatro cantos do poço.
      for(let j=0;j<3;j++) {
        const u=64+end*(25-j*1.32),v=s*(24+j*1.25);
        box(u,-14,v,1.28,66,7-j*2,stone);
        taper(u,27+j*2,v,1.28,16+j*4,7-j*2,0,s*(3-j),1.28,1);
      }
    }
    box(64,9.6,25*s,24,.8,2,stone);
    taper(64,21,26*s,24,6,4,0,s*1.98,24,.04);
  }
  box(91.5,(H-80)/2,0,1,H+80,56,stone);
  box(90.83,9.5,0,.18,19,.14,shadow);
  for(const side of [-1,1]) {
    box(90.76,9.5,4.035*side,.52,19,7.93,metal);
    for(const y of [4.75,9.5,14.25]) box(90.49,y,side*4,.03,.045,7.88,shadow);
    box(89.58,9.5,side*8.12,.12,19,.21,shadow);
    for(let i=0;i<3;i++) {
      const height=19+i*1.4;
      const x=90.25-i*.56;
      const trim=i===1?0x80796b:stone;
      box(x,height/2,side*(8.5+i),1.3,height,1,trim);
      if(side===1) box(x,height+.7,0,1.3,1.4,18+2*i,trim);
    }
    for(let i=0;i<3;i++) {
      const z=side*(13+i*1.42);
      box(89,-16,z,4,64,1.38,stone);
      taper(89,22+i*2,z,4,12+i*4,1.38,1.6,-side*i*1.15,.8,1.38);
    }
  }
  const sky=new T.Mesh(new T.PlaneGeometry(56,58),new T.MeshBasicMaterial({color:0xadcfee}));
  sky.rotation.x=Math.PI/2;
  sky.position.set(65,118,0);
  site.add(sky);
}
