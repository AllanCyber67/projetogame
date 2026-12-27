import * as T from '../novo-jogo/vendor/three.module.js';
import {crossing} from './room.js';

// Eixo X da fenda até o portão. As paredes descem até o breu.
export function buildCrossing(site,box,stone,H) {
  const shadow=0x24292b,metal=0x798970;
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
  for(const {x,z,w,d,top,base} of crossing) {
    box(x,(top+base)/2,z,w,top-base,d,stone);
  }
  for(const s of [-1,1]) {
    taper(89+s*26,-6.95,0,2,10,10,-4*s,0,10,24);
    // As duas galerias deixam cinco metros de parede em cada ponta.
    const wall=(x,y,w,h)=>box(x,y,28.5*s,w,h,1,stone);
    wall(89,-35,54,90);
    wall(89,(H+18)/2,54,H-18);
    box(89,9.5,34*s,44,1,16,stone);
    box(89,18.5,34*s,44,1,16,stone);
    box(89,14,42.5*s,46,10,1,stone);
    for(const end of [-1,1]) {
      wall(89+24.5*end,14,5,8);
      // A parede lateral recua atrás da ombreira inclinada.
      box(89+22.5*end,14,35*s,1,8,14,stone);
      for(let j=0;j<3;j++) {
        box(89+end*(26.3-j*1.22),H/2-20,s*(23.5+j*1.6),
          1.2,H+40,9-j*3.2,stone);
      }
    }
    box(89,9.5,25*s,46,1,2,stone);
    taper(89,21,26*s,46,6,4,0,s*1.98,46,.04);
    // Eixos verticais na vista frontal. Em perfil, avançam para a ponte.
    for(let i=-3;i<=3;i++) {
      const x=89+7.45*i;
      // A face posterior fica no mesmo prumo. A frente avança no topo.
      taper(x,14,27.3*s,1.05,8,1.4,0,-1.15*s,1.05,3.7);
      box(x,(H+18)/2,24.95*s,1.05,H-18,1.3,stone);
      box(x,(H+24)/2,26.8*s,1.05,H-24,2.4,stone);
    }
  }
  box(115.83,9.5,0,.18,19,.14,shadow);
  for(const side of [-1,1]) {
    box(115.76,9.05,4.035*side,.52,19.9,7.93,metal);
    for(const y of [4.75,9.5,14.25]) box(115.49,y,side*4,.03,.045,7.88,shadow);
    box(114.58,9.5,side*8.12,.12,19,.21,shadow);
    for(let i=0;i<3;i++) {
      const height=19+i*1.4;
      const x=115.25-i*.56;
      const trim=i===1?0x80796b:stone;
      box(x,(height-.9)/2,side*(8.5+i),1.3,height+.9,1,trim);
      if(side===1) box(x,height+.7,0,1.3,1.4,18+2*i,trim);
    }
    for(let i=0;i<3;i++) {
      const z=side*(13+i*1.42);
      box(114,H/2-20,z,4,H+40,1.38,stone);
    }
  }
  const sky=new T.Mesh(new T.PlaneGeometry(54,56),new T.MeshBasicMaterial({color:new T.Color(.19,.30,.43)}));
  sky.rotation.x=Math.PI/2;
  sky.position.set(89,110,0);
  site.add(sky);
}
