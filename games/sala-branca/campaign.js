import {corridorUtilities} from "./atelier.js";
import * as T from '../novo-jogo/vendor/three.module.js';
import {box,group} from './pistol.js';
import {campaignX,corridorHeight,receptionHeight,missionHall,tutorial} from './room.js';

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
  corridorUtilities(scene,corridorHeight,missionHall);
  trainingLights(strip);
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

// O mesmo acabamento marca as superfícies de contato das três salas.
function trainingLights(strip) {
  const {start,width,height,length,gaps,slides,climbs}=tutorial;
  const edge=0x397b82,light=0xffedc5;
  for(let d=2;d<length;d+=4) {
    strip(0,height-.025,start-d,4,.04,.32,light);
    for(const side of [-1,1]) strip(side*(width/2-.008),height/2,start-d,.012,height,.026,0xc3cddd);
  }
  for(const d of [0,22,44]) {
    for(const side of [-1,1]) strip(side*2.41,1.8,start-d+.01,.08,3.6,.02,edge);
    strip(0,3.64,start-d+.01,4.9,.08,.02,edge);
  }
  for(const [a,b] of gaps) {
    for(const d of [a-.12,b+.12]) strip(0,.006,start-d,width,.01,.2,edge);
    strip(0,-.15,start-b+.01,width,.1,.018,light);
  }
  for(const [a,b] of slides) {
    for(const d of [a-.012,b+.012]) {
      strip(0,.99,start-d,width,.32,.02,edge);
      strip(0,.89,start-d+(d<a?.016:-.016),4,.046,.012,light);
    }
    for(const x of [-1.45,1.45]) strip(x,.006,start-(a+b)/2,.085,.01,b-a+5,edge);
  }
  for(const [d,y] of climbs) {
    strip(0,y-.1,start-d+.014,width,.2,.022,edge);
    strip(0,y-.06,start-d+.03,4,.05,.01,light);
  }
}
