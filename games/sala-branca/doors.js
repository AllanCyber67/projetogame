import * as T from '../novo-jogo/vendor/three.module.js';
import {pieces,passages,halfGate} from './room.js';
import {box,group} from './pistol.js';

const steel=0x7d93a2,pale=0xa6b8bf,slate=0x526675,ink=0x23323d;
const line=new T.LineBasicMaterial({color:ink});
function plate(parent,points,color,z,depth) {
  const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
  const geometry=new T.ExtrudeGeometry(shape,{
    depth,bevelEnabled:true,bevelSegments:1,bevelSize:.012,bevelThickness:.012
  });
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color,metalness:.24,roughness:.62}));
  mesh.position.z=z;
  mesh.add(new T.LineSegments(new T.EdgesGeometry(geometry,50),line));
  parent.add(mesh);
  return mesh;
}

export function bulkhead(scene,solids,x,z,leaves) {
  const doors=leaves.map((p,i)=>{
    const side=i?1:-1,mesh=solids[pieces.indexOf(p)];
    mesh.userData.door=true;
    for(const face of [-1,1]) {
      const frame=group(scene);
      frame.position.set(x,0,z+.5+face*.5);
      frame.scale.set(side,1,face);
      // Moldura bipartida com cantos chanfrados.
      plate(frame,[[.015,4.3],[1.91,4.3],[2.8,3],[2.8,.01],[3.51,.01],[3.99,.45],
        [3.99,2.31],[2.61,4.54],[1.91,4.54],[1.64,4.93],[.015,4.93]],steel,-.1,.36);
      plate(frame,[[2.8,.58],[3.17,.79],[3.17,2.79],[2.05,4.44],[.02,4.44],
        [.02,4.29],[1.86,4.29],[2.8,2.92]],slate,.27,.09);
      plate(frame,[[3.23,2.81],[3.8,2.47],[2.56,4.45],[2.21,4.45]],pale,.27,.105);
      plate(frame,[[2.81,.03],[3.51,.03],[4.08,.42],[4.08,.9],[3.76,.9],
        [3.51,.65],[3.12,.65],[2.81,.45]],pale,.27,.16);
      plate(frame,[[.22,4.57],[1.47,4.57],[1.58,4.69],[1.48,4.83],[.22,4.83],[.13,4.7]],pale,.27,.06);
      for(let n=0;n<3;n++) box(frame,ink,.055,.19,.03,3.4-.155*n,2.99+.24*n,.41).rotation.z=.56;
      const leaf=group(mesh);
      leaf.scale.set(side,1,face);
      leaf.position.set(-side*halfGate/2,-2.15,0);
      plate(leaf,[[.045,.1],[1.66,.1],[1.66,.56],[1.93,.9],[2.51,.9],[2.7,1.2],
        [2.7,2.6],[1.64,4.16],[.05,4.16],[.05,3.01],[.48,2.66],[.48,2.32],[.045,1.91]],steel,.224,.046);
      plate(leaf,[[.2,.99],[.47,.62],[1.37,.62],[1.61,.99],[2.3,1.25],[2.41,1.66],
        [2.41,2.36],[1.67,3.13],[.72,2.26],[.72,1.97],[.2,1.61]],pale,.28,.036);
      plate(leaf,[[.71,1.66],[1.68,2.64],[1.95,2.38],[.95,1.41]],slate,.326,.031);
      box(leaf,ink,.065,1.06,.028,1.34,2.04,.38).rotation.z=-.79;
      box(leaf,slate,.68,.06,.032,.95,.96,.358);
      plate(leaf,[[.18,3.22],[.67,2.81],[1.33,3.46],[1.33,3.94],[.18,3.94]],pale,.28,.04);
      box(leaf,ink,.11,.44,.07,.135,2.49,.29);
      for(const [u,v] of [[.52,1.15],[2.19,1.59],[2.19,2.28],[1.68,2.95]]) {
        box(leaf,slate,.055,.055,.025,u,v,.34).rotation.z=.785;
      }
      for(let n=0;n<3;n++) box(leaf,ink,.14,.28,.023,.58+n*.31,.29,.3).rotation.z=.54;
    }
    return {mesh,p,side};
  });
  box(scene,ink,.5,.63,.09,x-3.59,1.49,z-.32);
  box(scene,pale,.42,.55,.07,x-3.59,1.49,z-.392);
  const button=new T.Mesh(new T.CylinderGeometry(.165,.18,.14,32),
    new T.MeshStandardMaterial({color:0xb66a34,roughness:.51}));
  button.rotation.x=Math.PI/2;
  button.position.set(x-3.59,1.49,z-.46);
  scene.add(button);
  const target=box(button,ink,.4,.42,.18,0,0,0);
  target.visible=false;
  target.rotation.x=-Math.PI/2;
  return {doors,button};
}

// Ângulo positivo abre no sentido de +Z. A mola só fecha até o ponto de contato.
export function pushLeaf(leaf,player,dt) {
  const u=(leaf.x-player.x)*leaf.side,v=player.z-leaf.z;
  const r=Math.hypot(u,v);
  leaf.speed+=(-17*leaf.angle-6.6*leaf.speed)*dt;
  let next=leaf.angle+leaf.speed*dt;
  if(player.y<2.65 && u>0 && r<1.32+.36) {
    const center=Math.atan2(v,u);
    const gap=r<=1.32?Math.asin(Math.min(1,.36/r)):
      Math.acos(Math.min(1,(r*r+1.32**2-.36**2)/(2*r*1.32)));
    const side=leaf.angle>=center?1:-1;
    if((next-center)*side<gap) {
      next=center+side*gap;
      leaf.speed=side*Math.min(8,Math.max(0,side*(next-leaf.angle)/dt));
    }
  }
  leaf.angle=Math.max(-1.57,Math.min(1.57,next));
  if(Math.abs(next)>1.57) leaf.speed=0;
}

export function swingDoors(scene,solids) {
  const leaves=[];
  const white=0xffffff;
  passages.forEach(({x,z,single},i)=>{
    const half=single ? .66 : 1.32;
    const color=i?0x536f73:0x9c7053;
    for(const s of [-1,1]) {
      box(scene,white,.135,2.64,1.09,x+(half+.0625)*s,1.32,z+.5);
      if(single && s===1) continue;
      const pivot=group(scene);
      pivot.position.set(x+s*half,0,z+.5);
      const door=box(pivot,white,1.308,2.61,.075,-s*.66,1.325,0);
      door.userData.door=true;
      if(single) door.add(new T.LineSegments(new T.EdgesGeometry(door.geometry),new T.LineBasicMaterial({color:0x98a6b6})));
      solids.push(door);
      for(const face of [-1,1]) {
        box(door,white,1.27,.33,.018,0,-1.1,face*.046);
        box(door,white,.23,.52,.017,s*.42,-.18,face*.046);
        box(door,white,.18,.036,.028,s*.42,-.18,face*.065);
        box(door,white,1.1,.026,.016,0,.53,face*.045);
      }
      leaves.push({pivot,x:pivot.position.x,z:z+.5,side:s,angle:0,speed:0});
      if(single) continue;
      box(scene,slate,.15,.25,14,s*11.91,.13,z+8);
      box(scene,color,.05,.48,14,s*11.96,2.2,z+8);
      for(let n=0;n<4;n++) {
        box(scene,steel,11.8,.12,.51,s*6,5.91,z+2+n*3.5);
        box(scene,0xffffff,8,.08,.34,s*6,5.8,z+2+n*3.5);
      }
    }
    // A travessa termina abaixo da parede e encosta no topo dos batentes.
    box(scene,white,2*half+.26,.15,1.09,x,2.715,z+.5);
  });
  return (player,dt)=>{
    for(const leaf of leaves) {
      if(!leaf.angle && Math.abs(player.z-leaf.z)>2) continue;
      pushLeaf(leaf,player,dt);
      leaf.pivot.rotation.y=leaf.side*leaf.angle;
      leaf.pivot.updateMatrixWorld();
    }
  };
}
