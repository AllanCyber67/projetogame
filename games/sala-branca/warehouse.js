import * as T from '../novo-jogo/vendor/three.module.js';
import {upperDeck,warehouseHeight} from './room.js';

export function warehouse(site){
  const {level}=upperDeck;
  const batches=new Map();
  function panel(color,x,y,z,w,h,d,angle=0){
    if(!batches.has(color)) batches.set(color,[]);
    const m=new T.Matrix4().makeRotationZ(angle);
    m.scale(new T.Vector3(w,h,d)).setPosition(x,level+y,z);
    batches.get(color).push(m);
  }
  const dark=0x202830,frame=0x47535a;
  const roof=warehouseHeight-level;
  for(const s of [-1,1]){
    for(const x of [50,64]){
      for(const t of [-1,1]) panel(dark,x+t*1.42,roof/2,s*11.37,.065,roof,.035);
      for(const y of [.55,roof-.55]) panel(frame,x,y,s*11.35,3.6,1.1,.09);
    }
    for(const t of [-1,1]) panel(dark,74.39,roof/2,s*4.35+t*1.26,.035,roof,.065);
    for(const y of [.55,roof-.55]) panel(frame,74.36,y,s*4.35,.09,1.1,3.2);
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
    const mat=new T.MeshStandardMaterial({color,map,roughness:.84});
    const batch=new T.InstancedMesh(cube,mat,parts.length);
    parts.forEach((m,i)=>batch.setMatrixAt(i,m));
    site.add(batch);
  }
}
