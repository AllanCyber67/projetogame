import * as T from '../novo-jogo/vendor/three.module.js';
import {box,group} from './pistol.js';
import {bindLeaf,pushLeaf} from './doors.js';

export function menSign(site,x,y,z,yaw){
  const plate=group(site);
  plate.position.set(x,y,z);
  plate.rotation.y=yaw;
  box(plate,0x35383b,1.02,.43,.05,0,0,0);
  const canvas=document.createElement('canvas');
  canvas.width=768;canvas.height=310;
  const c=canvas.getContext('2d');
  const steel=c.createLinearGradient(0,0,768,30);
  ['#847e79','#cbc3ba','#f3ede7','#b1aba8','#827f7c'].forEach((v,i)=>steel.addColorStop(i/4,v));
  c.fillStyle=steel;c.fillRect(0,0,768,310);
  for(let i=0;i<310;i++){
    c.fillStyle=i%3?'#ffffff10':'#14151810';
    c.fillRect(0,i,768,1);
  }
  c.fillStyle=c.strokeStyle='#151617';
  function disc(x,y,r){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();}
  disc(421,53,23);
  c.lineCap='round';c.lineWidth=29;
  c.beginPath();c.moveTo(421,264);c.lineTo(421,98);c.stroke();
  c.lineWidth=19;c.lineTo(386,162);c.stroke();
  c.beginPath();c.moveTo(320,177);c.lineTo(330,177);c.quadraticCurveTo(329,221,374,220);c.quadraticCurveTo(372,263,320,263);c.fill();
  for(let i=0;i<4;i++)disc(392-i*11,187+i*i*1.55,3.2);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const face=new T.Mesh(new T.PlaneGeometry(.99,.4),new T.MeshBasicMaterial({map,color:0xbebebe}));
  face.position.z=.026;plate.add(face);
}

export function restroom(site,solids,y){
  menSign(site,76.96,y+3.03,0,-Math.PI/2);
  const pivot=group(site);
  pivot.position.set(77,y,-.66);
  const leaf={x:-.66,z:77,origin:site.position.z,side:-1};
  const door=box(pivot,0x849193,.085,2.63,1.31,0,1.32,.66);
  bindLeaf(door,leaf);solids.push(door);
  for(const side of [-1,1]){
    box(door,0x292c30,.025,.32,.085,.054*side,-.17,.49);
    box(door,0xb8b9bb,.055,.036,.21,.084*side,-.16,.42);
    box(site,0x536166,.09,2.68,.078,76.96,y+1.34,.699*side);
  }
  box(site,0x536166,.09,.08,1.48,76.96,y+2.69,0);
  const led=box(site,0xffffff,1.45,.035,.42,79.5,y+3.12,0);
  led.material=new T.MeshBasicMaterial({color:0xfff6e8});
  const light=new T.PointLight(0xfff6e8,5,3.4);
  light.position.set(79.6,y+2.45,0);site.add(light);
  const white=0xbac4c1,metal=0x52616a;
  box(site,metal,.82,.012,.33,78.91,y+.912,-1.12);
  box(site,white,.74,.014,.26,78.91,y+.92,-1.12);
  box(site,metal,.05,.26,.05,78.91,y+1.04,-1.32);
  box(site,metal,.05,.045,.23,78.91,y+1.17,-1.22);
  box(site,white,.14,.96,.6,81.02,y+.64,.28);
  box(site,metal,.035,.1,.18,80.94,y+1,.28);
  const rim=new T.Mesh(new T.TorusGeometry(.23,.042,10,40),new T.MeshStandardMaterial({color:0xe2e1d7}));
  rim.rotation.x=Math.PI/2;rim.scale.x=1.32;
  rim.position.set(80.76,y+.477,.28);site.add(rim);
  function reset(){
    Object.assign(leaf,{angle:0,speed:0,latched:0,manual:false,hold:0,forced:false});
    pivot.rotation.y=0;pivot.updateMatrixWorld(true);
  }
  reset();
  return {reset,step(p,dt){
    if(p.x<74 && !leaf.speed && !leaf.latched)return;
    const local={x:p.z-site.position.z,z:p.x,y:p.y-y};
    pushLeaf(leaf,local,dt);
    p.x=local.z;p.z=local.x+site.position.z;
    pivot.rotation.y=leaf.angle;pivot.updateMatrixWorld(true);
  }};
}
