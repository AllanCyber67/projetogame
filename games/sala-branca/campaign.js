import * as T from '../novo-jogo/vendor/three.module.js';
import {box,group} from './pistol.js';
import {pieces,campaignX,firstDoor} from './room.js';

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

export function campaign(scene,solids,strip,player,camera,teleport) {
  const lobby=portal(scene,campaignX,24,'CAMPANHA');
  const back=portal(scene,0,-30,'LOBBY');
  sign(scene,'SALA 1',0,3.49,-49.78,3.6);
  sign(scene,'01',0,3,-67.98,6);
  for(const s of [-1,1]) {
    strip(s*2.79,.01,-40,.09,.015,19.6,amber);
    strip(s*2.97,.21,-40,.06,.42,19.6,steel);
    strip(s*1.56,1.5,-49.76,.065,3,.04,amber);
    for(let i=0;i<5;i++) {
      const z=-32-i*4;
      strip(s*2.94,2,z,.12,4,.23,steel);
      strip(s*2.87,2.38,z,.03,2.1,.08,0xf1ffff);
      strip(s*1.25,3.96,z,2.45,.06,.19,0xffffff);
      strip(s*4,5.96,z-20,7,.06,.28,0xffffff);
      strip(s*8.96,3,z-20,.08,6,.19,steel);
    }
  }
  const leaves=firstDoor.map(p=>{
    const mesh=solids[pieces.indexOf(p)];
    const side=Math.sign(p.x);
    box(mesh,steel,1.23,1.65,.05,0,.32,.15);
    box(mesh,amber,.06,.62,.06,-side*.58,.03,.18);
    return {p,mesh,side};
  });
  let open=0;
  function step(dt) {
    const near=Math.abs(player.z+50)<4 && Math.abs(player.x)<2.95;
    const next=T.MathUtils.clamp(open+(near?1:-1)*dt/.22,0,1);
    if(next===open) return;
    open=next;
    for(const {p,mesh,side} of leaves) {
      p.x=mesh.position.x=side*(.75+1.5*T.MathUtils.smoothstep(open,0,1));
      p.left=p.x-.75;
      p.right=p.x+.75;
      mesh.updateMatrixWorld();
    }
  }
  const dir=new T.Vector3();
  function press() {
    if(player.impact || player.climb) return false;
    camera.getWorldDirection(dir);
    if(dir.z<=0) return false;
    const door=player.z<-25?back:lobby;
    const distance=(door.z-.15-camera.position.z)/dir.z;
    const y=camera.position.y+distance*dir.y;
    if(distance<0 || distance>3 || y<0 || y>3.65 ||
       Math.abs(camera.position.x+distance*dir.x-door.x)>1.75) return false;
    const destination=door===back?lobby:back;
    teleport(destination.x,destination.z-2);
    return true;
  }
  return {press,step};
}
