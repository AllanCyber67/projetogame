import * as T from '../novo-jogo/vendor/three.module.js';
import {crossing,portalFrames,portalCut} from './room.js';

// Eixo X da fenda até o portão. As paredes descem até o breu.
export function buildCrossing(site,box,stone,H,finish) {
  const smooth=finish(0xaaa493,'smooth');
  function cast(...args) {
    const mesh=box(...args,stone);
    mesh.material=smooth;
    return mesh;
  }
  // Varia a seção entre a base e o topo, preservando as faces planas.
  function taper(x,y,z,w,h,d,dx,dz,width,depth) {
    const mesh=cast(x,y,z,w,h,d);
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
    if(x===52 && top===0) {
      // A chapa industrial ocupa o miolo entre as duas soleiras.
      for(const end of [37,67]) cast(end,-.5,0,2,1,6);
      cast(52,-.5,0,28,1,6).name='pressDeck';
      continue;
    }
    if(x===52 || x===95 || (x===73 && d<1)) cast(x,(top+base)/2,z,w,top-base,d);
    else box(x,(top+base)/2,z,w,top-base,d,stone);
  }
  for(const s of [-1,1]) {
    taper(95+s*26,-6.95,0,2,10,10,-4*s,0,10,24);
    // As duas galerias deixam cinco metros de parede em cada ponta.
    const wall=(x,y,w,h)=>box(x,y,28.5*s,w,h,1,stone);
    wall(95,-35,54,90);
    wall(95,(H+18)/2,54,H-18);
    cast(95,9.5,35*s,44,1,14);
    box(95,18.5,34*s,44,1,16,stone);
    box(95,14,42.5*s,46,10,1,stone);
    for(const end of [-1,1]) {
      wall(95+24.5*end,14,5,8);
      // A parede lateral recua atrás da ombreira inclinada.
      box(95+22.5*end,14,35*s,1,8,14,stone);
      for(let j=0;j<3;j++) {
        box(95+end*(26.3-j*1.22),H/2-20,s*(23.5+j*1.6),
          1.2,H+40,9-j*3.2,stone);
      }
    }
    // O peitoril passa só 30 cm da base inclinada.
    cast(95,9.81,27.15*s,46,.38,1.7);
    taper(95,9.31,27.91*s,46,.62,.18,0,-.65*s,46,1.48);
    box(95,9.56,26.49*s,45.95,.09,.1,0x393933);
    taper(95,21,26*s,46,6,4,0,s*1.98,46,.04);
    // Eixos verticais na vista frontal. Em perfil, avançam para a ponte.
    for(let i=-3;i<=3;i++) {
      const x=95+7.45*i;
      // A face posterior fica no mesmo prumo. A frente avança no topo.
      taper(x,14,27.3*s,1.05,8,1.4,0,-1.15*s,1.05,3.7);
      cast(x,(H+18)/2,24.95*s,1.05,H-18,1.3);
      box(x,(H+24)/2,26.8*s,1.05,H-24,2.4,stone);
    }
  }
  // Perfis contínuos com chanfros retos nos quatro cantos.
  function profile(extra) {
    const w=8+extra,h=19+extra,b=-extra,k=portalCut(extra);
    return [[-w+k,b],[w-k,b],[w,b+k],[w,h-k],[w-k,h],[-w+k,h],[-w,h-k],[-w,b+k]]
      .map(([u,v])=>new T.Vector2(u,v));
  }
  function portal(x,outer,inner,paint) {
    const shape=new T.Shape(profile(outer));
    if(inner!==null) shape.holes.push(new T.Path(profile(inner)));
    const geometry=new T.ExtrudeGeometry(shape,{depth:121.91-x,bevelEnabled:false});
    const mesh=new T.Mesh(geometry,paint);
    mesh.rotation.y=-Math.PI/2;
    mesh.position.x=121.91;
    mesh.castShadow=mesh.receiveShadow=true;
    site.add(mesh);
  }
  const metal=finish(0x9c9fa1,'metal');
  metal.metalness=.62;
  metal.roughness=.43;
  portal(121.5,0,null,metal);
  const finishes=[finish(0x292a28),smooth,finish(0x857f72,'smooth'),smooth];
  portalFrames.forEach((frame,i)=>portal(...frame,finishes[i]));
  for(const side of [-1,1]) {
    for(let i=0;i<3;i++) {
      const z=side*(13+i*1.42);
      box(120,H/2-20,z,4,H+40,1.38,stone);
    }
  }
  const sky=new T.Mesh(new T.PlaneGeometry(54,56),new T.MeshBasicMaterial({color:new T.Color(.001,.0015,.003)}));
  sky.rotation.x=Math.PI/2;
  sky.position.set(95,110,0);
  site.add(sky);
}
