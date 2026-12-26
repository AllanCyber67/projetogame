import {corridorUtilities} from "./atelier.js";
import * as T from '../novo-jogo/vendor/three.module.js';
import {box,group} from './pistol.js';
import {campaignX,corridorHeight,receptionHeight,missionHall} from './room.js';

const steel=0x344555, amber=0xe99831;
function sign(parent,text,x,y,z,width) {
  const canvas=document.createElement('canvas');
  canvas.width=1024;
  canvas.height=192;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#162431';
  ctx.fillRect(0,0,1024,192);
  ctx.fillStyle='#ffbc52';
  ctx.fillRect(0,0,24,192);
  ctx.fillStyle='white';
  ctx.font='bold 116px sans-serif';
  ctx.textAlign='center';
  ctx.fillText(text,512,137,940);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const label=new T.Mesh(new T.PlaneGeometry(width,width*192/1024),new T.MeshBasicMaterial({map}));
  label.position.set(x,y,z);
  parent.add(label);
}

function portal(scene,x,z,label) {
  const frame=group(scene);
  frame.position.set(x,0,z);
  frame.rotation.y=Math.PI;
  for(const s of [-1,1]) {
    box(frame,steel,.25,3,.28,s*1.62,1.5,.14);
    box(frame,0x586d7c,1.49,3,.12,s*.75,1.5,.065);
    box(frame,steel,1.24,1.38,.04,s*.75,1.86,.14);
    box(frame,amber,.055,2.68,.04,s*1.61,1.5,.3);
    box(frame,amber,.09,.45,.05,s*.15,1.45,.17);
  }
  sign(frame,label,0,3.31,.2,3.5);
  sign(frame,'E   /   CLIQUE',0,.99,.17,1.4);
  return {x,z};
}

export function campaign(scene,lobby,strip,player,camera,teleport) {
  lockedDoor(scene);
  corridorUtilities(scene,corridorHeight);
  ceilingPipes(scene);
  const door=portal(lobby,campaignX,24,'CAMPANHA');
  for(let z=-32;z>-70;z-=4) {
    strip(0,corridorHeight-.02,z,4,.04,.25,0xffedc5);
    for(const s of [-1,1]) strip(s*2.994,corridorHeight/2,z,.012,corridorHeight,.018,0xc3cddd);
  }
  for(let z=missionHall.front-3;z>missionHall.back;z-=4) {
    strip(0,corridorHeight-.02,z,4,.04,.25,0xffedc5);
    for(const s of [-1,1]) strip(s*(missionHall.half-.006),corridorHeight/2,z,.012,corridorHeight,.018,0xc3cddd);
  }
  for(let z=-72;z>=-92;z-=4) {
    strip(10.994,receptionHeight/2,z,.012,receptionHeight,.018,0xc3cddd);
  }
  const dir=new T.Vector3();
  function press() {
    if(player.impact || player.climb) return false;
    camera.getWorldDirection(dir);
    if(dir.z<=0) return false;
    const distance=(door.z-.15-camera.position.z)/dir.z;
    const y=camera.position.y+distance*dir.y;
    if(distance<0 || distance>3 || y<0 || y>3.65 ||
       Math.abs(camera.position.x+distance*dir.x-door.x)>1.75) return false;
    teleport(0,-32);
    return true;
  }
  return {press};
}
// A parede de entrada permanece sólida atrás das folhas trancadas.
function lockedDoor(scene) {
  const frame=group(scene);
  frame.position.z=-30;
  const white=0xffffff;
  box(frame,0x8896a4,2.68,2.65,.02,0,1.325,-.015);
  box(frame,white,2.9,.13,.15,0,2.705,-.075);
  for(const s of [-1,1]) {
    box(frame,white,.13,2.64,.15,s*1.385,1.32,-.075);
    const leaf=box(frame,white,1.3,2.61,.065,s*.66,1.325,-.06);
    box(leaf,0xe4ebf2,1.27,.33,.018,0,-1.1,-.046);
    box(leaf,0xe4ebf2,.23,.52,.017,-s*.42,-.18,-.046);
    box(leaf,0x9daebd,.18,.036,.028,-s*.42,-.18,-.065);
  }
}

// Percursos em metros a partir do teto e da entrada do corredor das missões.
function ceilingPipes(scene) {
  const rack=group(scene);
  rack.position.set(0,corridorHeight,missionHall.front-1);
  const enamel=new T.MeshStandardMaterial({color:0xcad2d5,metalness:.23,roughness:.46});
  const alloy=new T.MeshStandardMaterial({color:0x96a5ad,metalness:.35,roughness:.4});
  const steelBand=new T.MeshStandardMaterial({color:0x596c76,metalness:.38,roughness:.46});
  const up=new T.Vector3(0,1,0);
  function pipe(radius,material,route) {
    const curve=new T.CatmullRomCurve3(route.map(([x,drop,d])=>new T.Vector3(x,-drop,-d)));
    const length=curve.getLength();
    rack.add(new T.Mesh(new T.TubeGeometry(curve,Math.ceil(length*6),radius,16),material));
    const count=Math.ceil(length/3.4);
    const bands=new T.InstancedMesh(new T.CylinderGeometry(radius+.018,radius+.018,.084,16),steelBand,count);
    const rods=new T.InstancedMesh(new T.CylinderGeometry(.018,.018,1,8),alloy,count);
    const part=new T.Object3D();
    for(let i=0;i<count;i++) {
      const t=(i+.5)/count;
      const point=curve.getPointAt(t);
      part.position.copy(point);
      part.quaternion.setFromUnitVectors(up,curve.getTangentAt(t));
      part.scale.setScalar(1);
      part.updateMatrix();
      bands.setMatrixAt(i,part.matrix);
      part.quaternion.identity();
      part.position.y=point.y/2;
      part.scale.y=-point.y;
      part.updateMatrix();
      rods.setMatrixAt(i,part.matrix);
    }
    rack.add(bands,rods);
  }
  pipe(.19,enamel,[[-3.08,.48,-.1],[-3.08,.48,4],[-2.53,.61,7],[-2.52,.61,12],
    [-3.1,.42,15],[-3.1,.42,22],[-2.8,.48,26],[-2.8,.48,32],[-3.1,.48,33],[-3.85,.48,33.3]]);
  pipe(.087,alloy,[[-2.58,.32,-.1],[-2.58,.32,3],[-2.18,.3,6],[-2.17,.3,10],
    [-2.32,.3,14],[-2.32,.3,17],[-2.32,.22,17.5],[-2.32,-.15,17.8]]);
  pipe(.145,alloy,[[3.8,.53,2],[3.1,.53,2.3],[2.95,.53,3.3],[2.95,.53,10],
    [2.41,.72,14],[2.41,.72,18],[2.92,.46,21],[2.92,.46,29],[2.54,.52,34],[2.54,.52,40.2]]);
  pipe(.105,enamel,[[3.3,.21,-.1],[3.3,.21,7],[3.12,.32,11],[2.89,.36,15],
    [3.26,.32,22],[3.26,.32,26],[3.26,.23,26.6],[3.26,-.15,27]]);
  pipe(.075,alloy,[[2.26,-.15,23],[2.26,.33,23.5],[2.26,.39,25],[2.21,.39,32],[2.21,.39,40.2]]);
}
