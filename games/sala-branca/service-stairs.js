import * as T from '../novo-jogo/vendor/three.module.js';
import {blankZ,atriumZ,gallery,upperDeck,pieces} from './room.js';

const cube=new T.BoxGeometry();
function part(parent,color,x,y,z,w,h,d){
  const m=new T.Mesh(cube,new T.MeshStandardMaterial({color,roughness:.64}));
  m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);
  return m;
}
const metal=0x484943,edge=0x99896e;
function sign(parent){
  const c=document.createElement('canvas');
  c.width=1024;c.height=192;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#103d32';ctx.fillRect(0,0,1024,192);
  ctx.fillStyle=ctx.strokeStyle='#f9fff2';ctx.lineWidth=4;
  ctx.strokeRect(7,7,1010,178);
  ctx.beginPath();ctx.moveTo(36,149);
  for(let i=0;i<4;i++){ctx.lineTo(66+i*29,149-i*28);ctx.lineTo(66+i*29,121-i*28);}
  ctx.lineWidth=11;ctx.stroke();
  ctx.font='bold 68px sans-serif';ctx.fillText('ESCADA DE SERVIÇO',200,95);
  ctx.font='bold 33px sans-serif';ctx.fillText('ACESSO RESTRITO   •   FUNCIONÁRIOS',204,148);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  part(parent,0x23382f,0,3.19,.1,3.12,.61,.1);
  const face=new T.Mesh(new T.PlaneGeometry(3.08,.5775),new T.MeshBasicMaterial({map}));
  face.position.set(0,3.19,.152);parent.add(face);
}
export function serviceDoor(site,access,solids,sound,upper=false){
  const root=new T.Group(),doors=[];
  const x=upper?55:0,y=upper?gallery.y:0,z=upper?-12.9:-34.9;
  site.add(root);root.position.set(x,y,z);
  sign(root);
  const worldZ=z+(upper?blankZ+4:atriumZ);
  const stop={x,width:2.8,depth:.18,shell:true,left:x-1.4,right:x+1.4,front:worldZ+.09,back:worldZ-.09,top:y+2.7,thickness:2.7,slope:0};
  pieces.push(stop);
  part(root,metal,0,2.74,-.48,3.04,.18,1.25);
  part(root,0x131815,0,1.34,-1.05,2.88,2.68,.05);
  for(const s of [-1,1]){
    solids.push(part(root,metal,s*1.47,1.34,-.48,.16,2.68,1.25));
    const leaf=new T.Group();root.add(leaf);doors.push(leaf);
    leaf.position.x=s*1.39;
    solids.push(part(leaf,0x82867e,-s*.695,1.33,0,1.384,2.64,.095));
    part(leaf,metal,-s*.695,1.12,.062,1.1,.125,.045);
    part(leaf,edge,-s*.695,1.13,.099,1,.066,.052);
    part(leaf,metal,-s*.695,.16,.054,1.31,.24,.018);
    part(leaf,0x20332f,-s*.695,1.91,.054,.33,.59,.02);
    part(leaf,0x526e67,-s*.695,1.91,.069,.25,.51,.02);
  }
  part(root,metal,1.79,1.34,-.47,.51,.67,1.18);
  part(root,0xe6b438,1.79,1.63,.13,.46,.048,.04);
  let opening=false,t=0;
  function unlock(){opening=true;sound('doors');}
  access.mount(root,{accept:w=>w.cardInHand==='employee',onUnlock:unlock}).position.set(1.79,1.34,.13);
  root.updateWorldMatrix(true,true);
  return {unlock,step(dt,p){
    if(!opening)return false;
    if(t<1){
      t=Math.min(1,t+dt*1.8);
      doors.forEach((m,i)=>{m.rotation.y=(i?1:-1)*T.MathUtils.smoothstep(t,0,1)*1.21;});
      root.updateWorldMatrix(true,true);
      if(t===1)stop.top=y-.1;
    }
    return t===1 && Math.abs(p.x-x)<1.14 && Math.abs(p.y-y)<.55 && Math.abs(p.z-worldZ)<.46;
  }};
}

export function balcony(site){
  const {start,end,z,width,y}=gallery,base=upperDeck.level;
  function rail(x,z,u,v,bottom,top){
    const length=Math.hypot(u-x,v-z),n=Math.ceil(length/1.65);
    for(let i=0;i<=n;i++){
      const t=i/n;
      part(site,metal,x+(u-x)*t,bottom+(top-bottom)*t+.44,z+(v-z)*t,.063,1.16,.063);
    }
    for(const h of [-.14,.51,1.02]){
      const m=part(site,h===1.02?edge:metal,(x+u)/2,(bottom+top)/2+h,(z+v)/2,Math.hypot(length,top-bottom),h<0?.23:.065,.08);
      m.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),new T.Vector3(u-x,top-bottom,v-z).normalize());
    }
  }
  for(const s of [-1,1])rail(start,z+s*width/2,end,z+s*width/2,base,y);
  rail(end,-8.42,62,-8.42,y,y);
  rail(end,-10.86,end,-14,y,y);
  rail(62,-8.42,62,-14,y,y);
  for(const x of [52,56,61]){
    part(site,metal,x,y-.37,-11.2,.19,.23,5.6);
    part(site,metal,x,y-1.09,-12.33,.15,.16,3.44).rotation.x=-.45;
  }
}
