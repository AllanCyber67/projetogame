import * as T from '../novo-jogo/vendor/three.module.js';
import {cargoModels} from './cargo.js?v=iron1';
import {stock,upperDeck,warehouseHeight,parkourOffset,racks,rackLevels,rackPitch} from './room.js';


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
  const frame=0x47535a,orange=0xb26a32,dark=0x202830,steel=0x788189;
  // Ossatura dupla, consolas inclinadas e trilhos de retenção.
  for(const {x,z,alongZ,count,pitch,face} of racks){
    const length=count*pitch,height=rackLevels*rackPitch;
    function beam(color,u,y,v,w,h,d,angle=0){
      const X=x+(alongZ?v*face:u),Z=z+(alongZ?u:v*face);
      if(!alongZ) return panel(color,X,y,Z,w,h,d,angle);
      if(!batches.has(color)) batches.set(color,[]);
      const m=new T.Matrix4().makeRotationY(-Math.PI/2);
      m.multiply(new T.Matrix4().makeRotationZ(angle));
      m.scale(new T.Vector3(w,h,d)).setPosition(X,level+y,Z);
      batches.get(color).push(m);
    }
    beam(dark,0,height/2,-.968,length,height,.06);
    for(let i=0;i<=count;i++){
      const u=i*pitch-length/2;
      beam(frame,u,height/2,0,.19,height,1.9);
      beam(dark,u,height/2,.95,.29,height,.09);
      for(const s of [-1,1]) beam(steel,u+s*.103,height/2,1.01,.045,height,.06);
      for(let j=0;j<rackLevels;j++){
        const y=j*rackPitch;
        beam(frame,u,y+.22,1.04,.36,.64,.09);
        beam(orange,u,y+.25,1.1,.28,.12,.04);
        for(const s of [-1,1]){
          if(i+s<0 || i+s>count)continue;
          beam(frame,u+s*.32,y+.45,.94,.68,.13,.12,-s*.8);
          beam(dark,u+s*.32,y+rackPitch-.27,.94,.71,.15,.12,s*.72);
        }
      }
    }
    for(let j=0;j<=rackLevels;j++){
      const y=j*rackPitch;
      beam(dark,0,y+.115,0,length,.23,1.96);
      beam(steel,0,y+.18,.99,length,.052,.046);
      for(let i=0;i<count;i++){
        const u=(i+.5)*pitch-length/2;
        beam(frame,u,y+.078,1.004,pitch-.54,.094,.065);
        for(const s of [-1,1]) beam(orange,u+s*(pitch/2-.38),y+.076,1.05,.19,.08,.025);
      }
    }
  }
  for(const {x,z,w,d,h,base,kind,single,step,grade} of stock){
    if(kind==='post'||kind==='rackDeck') continue;
    if(kind==='shelf'){
      panel(frame,x,base+h/2,z,w,h,d);
      for(const s of [-1,1]) panel(dark,x,base+h/2,z+s*d/2,w,.035,.016);
      continue;
    }
    if(grade){
      models.ramp(x,base+h/2,z,w,h,d,kind,grade);
      continue;
    }
    if(single){
      models.add(x,base+h/2,z,w,h,d,kind);
      continue;
    }
    if(step){
      // Empilhamento em amarração. Cada retângulo sustenta uma sequência
      // de degraus e a união das peças reproduz o perfil físico da escada.
      if(step.index) continue;
      const start=x-w/2;
      function pile(first,n){
        if(n===1){
          models.add(start+(first+.5)*w,base+(first+.5)*h,z,w,h,d,[1,2,0,0,2,1,2,0][first%8]);
          return;
        }
        const low=n===8?4:Math.ceil(n/2),span=n-low;
        models.bulk(start+(first+low+span/2)*w,base+(first+low/2)*h,z,span*w,low*h,d,(first+low)%3);
        pile(first,low);
        pile(first+low,span);
      }
      pile(0,step.count);
      continue;
    }
    if(kind==='foundation'){
      // Cada ilha mantém o mesmo piso contínuo, mas com emendas desencontradas.
      const spans=z<0?[4.7,2.1,6.1,5.1]:[3.2,5.9,2.5,4.1,2.3];
      let edge=x-w/2;
      spans.forEach((span,i)=>{
        const mid=edge+span/2;
        if(span<2.8){
          const cut=h*(i%2?.64:.39);
          models.bulk(mid,base+cut/2,z,span,cut,d,2);
          models.bulk(mid,base+(cut+h)/2,z,span,h-cut,d,0);
        }else models.bulk(mid,base+h/2,z,span,h,d,(i+(z>0?1:0))%3);
        edge+=span;
      });
      continue;
    }
    if(h>=2.35 || w>4 || d>3.5){
      const style=kind%3;
      if(h>6){
        const bottom=h*(style===1?.62:.54);
        models.bulk(x,base+bottom/2,z,w,bottom,d,style);
        models.bulk(x,base+(h+bottom)/2,z,w,h-bottom,d,(style+1)%3);
      }else{
        models.bulk(x,base+h/2,z,w,h,d,style);
      }
      continue;
    }
    models.add(x,base+h/2,z,w,h,d,kind);
  }
  models.build();
  const roof=warehouseHeight-level;
  for(const s of [-1,1]){
    for(const x of [50,64]){
      for(const t of [-1,1]) panel(dark,x+t*1.42,roof/2,s*11.37,.065,roof,.035);
      for(const y of [.55,roof-.55]) panel(frame,x,y,s*11.35,3.6,1.1,.09);
    }
    for(const t of [-1,1]) panel(dark,74.39,roof/2,s*4.35+t*1.26,.035,roof,.065);
    for(const y of [.55,roof-.55]) panel(frame,74.36,y,s*4.35,.09,1.1,3.2);
  }
  for(const x of [40,46,52,58,64,70,76]){
    panel(frame,x,roof-.5,0,.32,.72,28);
    panel(dark,x,roof-.94,0,.5,.16,10);
    panel(0x545959,x,roof-1.04,0,.35,.05,9.8);
  }
  // Faixas de carga nas duas bordas da travessia.
  for(const s of [-1,1]) for(let i=0;i<9;i++)
    panel(orange,parkourOffset+56.66+i*.38,4.086,s*1.98,.22,.01,.32);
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
  for(const x of [46,66]){
    const light=new T.PointLight(0xc2d7eb,22,15);
    light.position.set(x,11,0);
    site.add(light);
  }
}
