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
  box(49.5,-40.5,0,1,79,56,stone);
  for(const side of [-1,1]) box(49.5,-.5,side*15.75,1,1,24.5,stone);
  for(const s of [-1,1]) {
    taper(77+s*26,-6.05,0,2,10,10,-4*s,0,10,24);
    // As duas galerias deixam cinco metros de parede em cada ponta.
    const wall=(x,y,w,h)=>box(x,y,28.5*s,w,h,1,stone);
    wall(77,-35,54,90);
    wall(77,(H+18)/2,54,H-18);
    box(77,9.5,34*s,44,1,16,stone);
    box(77,18.5,34*s,44,1,16,stone);
    box(77,14,42.5*s,46,10,1,stone);
    for(const end of [-1,1]) {
      wall(77+24.5*end,14,5,8);
      box(77+22.5*end,14,33*s,1,8,18,stone);
      for(let j=0;j<3;j++) {
        box(77+end*(26.3-j*1.22),H/2-20,s*(23.5+j*1.6),
          1.2,H+40,9-j*3.2,stone);
      }
    }
    box(77,9.5,25*s,46,1,2,stone);
    taper(77,21,26*s,46,6,4,0,s*1.98,46,.04);
    // Eixos verticais na vista frontal. Em perfil, avançam para a ponte.
    for(let i=-2;i<=2;i++) {
      const x=77+7.4*i;
      taper(x,14,26.6*s,1.05,8,1.6,0,-2.35*s,1.05,1.6);
      box(x,(H+18)/2,24.25*s,1.05,H-18,1.6,stone);
      box(x,(H+24)/2,26.52*s,1.05,H-24,3,stone);
    }
  }
  box(104.5,(H-80)/2,0,1,H+80,56,stone);
  box(103.83,9.5,0,.18,19,.14,shadow);
  for(const side of [-1,1]) {
    box(103.76,9.5,4.035*side,.52,19,7.93,metal);
    for(const y of [4.75,9.5,14.25]) box(103.49,y,side*4,.03,.045,7.88,shadow);
    box(102.58,9.5,side*8.12,.12,19,.21,shadow);
    for(let i=0;i<3;i++) {
      const height=19+i*1.4;
      const x=103.25-i*.56;
      const trim=i===1?0x80796b:stone;
      box(x,height/2,side*(8.5+i),1.3,height,1,trim);
      if(side===1) box(x,height+.7,0,1.3,1.4,18+2*i,trim);
    }
    for(let i=0;i<3;i++) {
      const z=side*(13+i*1.42);
      box(102,H/2-20,z,4,H+40,1.38,stone);
    }
  }
  const sky=new T.Mesh(new T.PlaneGeometry(54,56),new T.MeshBasicMaterial({color:new T.Color(.19,.30,.43)}));
  sky.rotation.x=Math.PI/2;
  sky.position.set(77,110,0);
  site.add(sky);
}
