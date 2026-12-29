import * as T from '../novo-jogo/vendor/three.module.js';
import {stock,upperDeck,hangingPipe} from './room.js';
import {pipeKit} from './pipe-kit.js';

export function warehouse(site,solids){
  const {level}=upperDeck;
  const batches=new Map();
  function panel(color,x,y,z,w,h,d,angle=0){
    if(!batches.has(color)) batches.set(color,[]);
    const m=new T.Matrix4().makeRotationZ(angle);
    m.scale(new T.Vector3(w,h,d)).setPosition(x,level+y,z);
    batches.get(color).push(m);
  }
  const frame=0x446061,orange=0xb56030,dark=0x292e2c;
  for(const {x,z,w,d,h,base,kind} of stock){
    const y=base+h/2;
    if(kind==='upright'){
      {
        const edge=z;
        panel(frame,x,y,edge,w,h,.12);
        for(let j=0;j<5;j++){
          panel(orange,x,.18+j*1.94,edge,.15,.32,.15);
          for(let i=1;i<9;i++) panel(dark,x,.4+j*1.94+i*.158,edge,.124,.064,.046);
        }
      }
      continue;
    }
    if(kind==='shelf'){
      panel(frame,x,y,z,w,h,d);
      for(const s of [-1,1]) panel(dark,x,y,z+s*d/2,w,.035,.016);
      continue;
    }
    const color=[0x806447,0x56696a,0x73744d,0x916348][kind];
    const num=Math.ceil(h/1.46);
    for(let n=0;n<num;n++){
      const a=h/num,b=base+(n+.5)*a;
      panel(color,x,b,z,w,a-.016,d);
      for(const s of [-1,1]){
        panel(dark,x+s*w*.34,b,z,.048,a,d+.018);
        panel(dark,x,b,z+s*d*.34,w+.018,a,.048);
        panel(0x433e36,x,b+s*(a/2-.046),z,w+.025,.082,d+.025);
        panel(0xc3b790,x-.17,b+.04,z+s*(d/2+.012),.22,.12,.012);
      }
      panel(0xbfb599,x-w/2-.012,b,z,.012,.14,.26);
      panel(dark,x-w/2-.021,b,z,.01,.052,.20);
    }
  }
  for(const x of [39.6,43.1,47.4]){
    panel(dark,x,10.34,0,.37,.16,5.7);
    panel('lamp',x,10.24,0,.22,.05,4.9);
  }
  const cube=new T.BoxGeometry();
  const pixels=new Uint8Array(128*128*4);
  for(let i=0;i<pixels.length;i+=4){
    const grain=221+Math.sin(i*12.934)*10+Math.sin(i*.026)*5+Math.cos(i*.003)*4;
    pixels.fill(grain,i,i+3);
    pixels[i+3]=255;
  }
  const map=new T.DataTexture(pixels,128,128);
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  for(const [color,parts] of batches){
    const mat=color==='lamp'?new T.MeshBasicMaterial({color:0xe5f6ff}):new T.MeshStandardMaterial({color,map,roughness:.84});
    const batch=new T.InstancedMesh(cube,mat,parts.length);
    parts.forEach((m,i)=>batch.setMatrixAt(i,m));
    site.add(batch);
  }
  const {tube,flange}=pipeKit(site,solids);
  const {x,bottom,top}=hangingPipe;
  const point=y=>new T.Vector3(x,y,hangingPipe.z-site.position.z);
  tube(point(bottom),point(top));
  for(const y of [bottom+.08,bottom+1.87,top-.13]) flange(point(y));
  const light=new T.PointLight(0xd6eeff,46,12);
  light.position.set(43,12,0);
  site.add(light);
}
