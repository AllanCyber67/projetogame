import * as T from '../novo-jogo/vendor/three.module.js';
import {modules,tunnels,planters,wall} from './room.js';

export function gallery(lobby,missionSet,strip) {
  const graphite=0x50606a,ice=0xc0f5ef;
  for (const p of modules) {
    const z=p.front-p.depth/2;
    for (const side of [-1,1]) {
      // Encaixes escuros e filetes de luz sob as bordas de agarre.
      for (const [offset,h,color] of [[.21,.12,graphite],[.2,.035,ice]]) {
        const out=side*(1.5+(color===ice ? .012:.005));
        strip(p.x+out,p.top-offset,z,.012,h,2.48,color);
        strip(p.x,p.top-offset,z+out,2.48,h,.012,color);
      }
    }
    strip(p.x,p.top+.003,z,1.4,.006,.055,0xa5bec0);
  }
  for (const {x,z,y,clearance,length} of tunnels) {
    for (let i=-2;i<=2;i++) {
      const at=z+i*(length-.2)/4;
      for (const side of [-1,1]) {
        strip(x+side*1.753,y+clearance/2,at,.014,clearance,.12,graphite);
        strip(x+side*1.742,y+clearance/2,at,.012,clearance*.8,.06,ice);
      }
      strip(x,y+clearance-.008,at,3.52,.016,.12,graphite);
      strip(x,y+clearance-.02,at,3,.01,.06,0xffffff);
    }
  }
  // Pegadores alinhados com as posições das mãos e dos pés.
  for (let i=1;i<=9;i++) {
    const y=wall.top-4+i*.4;
    strip(wall.x,y-.045,wall.front+.035,2.7,.09,.07,graphite);
    strip(wall.x,y-.021,wall.front+.072,2.5,.036,.012,ice);
  }
  foliage(lobby,planters.filter(p=>p.z>=-29),strip,graphite);
  foliage(missionSet,planters.filter(p=>p.z< -29),strip,graphite);
}

function foliage(scene,pots,strip,graphite) {
  if(!pots.length) return;
  // Folhas lanceoladas, com nervura central e arcos de tamanhos variados.
  const colors=[0x235849,0x367a60,0x649873,0x89aa70];
  const positions=[],tints=[];
  for (const {x,y,z} of pots) {
    strip(x,y+.66,z,.9,.02,.9,0x344442);
    strip(x,y+.53,z,1.01,.06,1.01,graphite);
    for (let i=0;i<24;i++) {
      const a=i*2.4+x,reach=.24+.62*(i%7)/6;
      const height=1.88-reach+.17*Math.sin(7*i);
      const color=new T.Color(colors[i%4]);
      function point(t,side) {
        const w=.134*Math.sin(Math.PI*t)**.72;
        const r=.04+reach*t**1.45;
        return [x+Math.cos(a)*r-Math.sin(a)*w*side,
          y+.65+height*Math.sin(t*1.87)-reach*t**4*.54-Math.abs(side)*w*.36,
          z+Math.sin(a)*r+Math.cos(a)*w*side];
      }
      for (let j=0;j<8;j++) for (const side of [-1,1]) {
        const t=j/8,u=(j+1)/8;
        positions.push(...point(t,0),...point(t,side),...point(u,0),
          ...point(u,0),...point(t,side),...point(u,side));
        for(let k=0;k<6;k++) tints.push(color.r,color.g,color.b);
      }
    }
  }
  const leaves=new T.BufferGeometry();
  leaves.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  leaves.setAttribute('color',new T.Float32BufferAttribute(tints,3));
  leaves.computeVertexNormals();
  const mesh=new T.Mesh(leaves,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}));
  mesh.castShadow=true;
  scene.add(mesh);
}
