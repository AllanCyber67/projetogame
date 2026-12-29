import * as T from '../novo-jogo/vendor/three.module.js';
import {cargoModels} from './cargo.js';
import {stock,upperDeck,warehouseHeight} from './room.js';


export function warehouse(site){
  const {level}=upperDeck;
  const batches=new Map();
  function panel(color,x,y,z,w,h,d,angle=0){
    if(!batches.has(color)) batches.set(color,[]);
    const m=new T.Matrix4().makeRotationZ(angle);
    m.scale(new T.Vector3(w,h,d)).setPosition(x,level+y,z);
    batches.get(color).push(m);
  }
  const models=cargoModels(site,panel,level);
  const frame=0x446061,orange=0xb56030,dark=0x292e2c;
  for(const {x,z,w,d,h,base,kind} of stock){
    const y=base+h/2;
    if(kind==='upright'){
      {
        const edge=z;
        panel(frame,x,y,edge,w,h,.12);
        for(let j=0;j<10;j++){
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
    const layers=h>3?Math.ceil(h/1.98):1;
    const across=w>2.8?2:1,deep=d>3?2:1;
    for(let i=0;i<across;i++) for(let j=0;j<deep;j++){
      const variant=(kind+i+2*j)%4;
      const count=layers+(layers>1 && variant===3?1:0);
      for(let n=0;n<count;n++){
        models.add(x-w/2+(i+.5)*w/across,base+(n+.5)*h/count,z-d/2+(j+.5)*d/deep,
          w/across,h/count,d/deep,(variant+n)%4);
      }
    }
  }
  models.build();
  const roof=warehouseHeight-level;
  for(const x of [39,44,49,54,59]){
    panel(frame,x,roof-.5,0,.32,.72,16);
    panel(dark,x,roof-.94,0,.5,.16,10);
    panel(0x545959,x,roof-1.04,0,.35,.05,9.8);
    for(const side of [-1,1]){
      panel(dark,x,12.4,side*5.92,.16,.24,.58);
      panel(0x545959,x,12.26,side*5.92,.14,.04,.52);
    }
  }
  // Faixas de carga nas duas bordas da travessia.
  for(const s of [-1,1]) for(let i=0;i<9;i++)
    panel(orange,56.66+i*.38,4.086,s*1.98,.22,.01,.32);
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
  for(const x of [43,57]){
    const light=new T.PointLight(0xc2d7eb,22,15);
    light.position.set(x,11,0);
    site.add(light);
  }
}
