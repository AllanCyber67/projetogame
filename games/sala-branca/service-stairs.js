import {createLock} from './locks.js?v=57';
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
  c.width=512;c.height=256;
  const ctx=c.getContext('2d'),white='#f6fae6',green='#104633';
  ctx.fillStyle=green;ctx.fillRect(0,0,512,256);
  ctx.fillStyle=ctx.strokeStyle=white;ctx.lineWidth=3;
  ctx.beginPath();ctx.roundRect(7,7,498,242,10);ctx.stroke();
  ctx.fillRect(59,25,140,206);
  ctx.beginPath();ctx.moveTo(246,46);
  for(let i=0;i<4;i++){ctx.lineTo(292+i*43,46+i*41);ctx.lineTo(292+i*43,87+i*41);}
  ctx.lineTo(473,210);ctx.lineWidth=16;ctx.stroke();
  ctx.strokeStyle=ctx.fillStyle=green;
  ctx.beginPath();ctx.arc(154,52,17,0,Math.PI*2);ctx.fill();
  ctx.lineJoin=ctx.lineCap='round';
  for(const [width,path] of [[19,[74,109,96,79,144,79,178,109,203,109]],
    [35,[143,85,116,132]],[25,[118,129,101,179,48,179]],[26,[120,129,166,207]]]){
    ctx.beginPath();ctx.lineWidth=width;
    for(let i=0;i<path.length;i+=2)ctx.lineTo(path[i],path[i+1]);
    ctx.stroke();
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  part(parent,0x23382f,0,3.38,-.08,1.18,.6,.03);
  const face=new T.Mesh(new T.PlaneGeometry(1.16,.58),new T.MeshBasicMaterial({map}));
  face.position.set(0,3.38,-.063);parent.add(face);
}
export function serviceDoor(site,access,solids,sound,upper=false){
  const root=new T.Group(),doors=[];
  const x=upper?gallery.door:0,y=upper?gallery.y:0,z=(upper?-14:-36)+.095;
  site.add(root);root.position.set(x,y,z);
  sign(root);
  const worldZ=z+(upper?blankZ+4:atriumZ);
  const stop={x,width:2.8,depth:.18,shell:true,left:x-1.4,right:x+1.4,front:worldZ+.09,back:worldZ-.09,top:y+2.7,thickness:2.7,slope:0};
  pieces.push(stop);
  part(root,metal,0,2.74,0,3.04,.18,.22);
  if(!upper)part(root,0x131815,0,1.34,-.08,2.88,2.68,.02);
  for(const s of [-1,1]){
    solids.push(part(root,metal,s*1.47,1.34,0,.16,2.68,.22));
    const leaf=new T.Group();root.add(leaf);doors.push(leaf);
    leaf.position.x=s*1.39;
    solids.push(part(leaf,0x82867e,-s*.695,1.33,0,1.384,2.64,.095));
    part(leaf,metal,-s*.695,1.12,.062,1.1,.125,.045);
    part(leaf,edge,-s*.695,1.13,.099,1,.066,.052);
    part(leaf,metal,-s*.695,.16,.054,1.31,.24,.018);
    part(leaf,0x20332f,-s*.695,1.91,.054,.33,.59,.02);
    part(leaf,0x526e67,-s*.695,1.91,.069,.25,.51,.02);
  }
  part(root,metal,1.79,1.34,0,.51,.67,.2);
  part(root,0xe6b438,1.79,1.63,.13,.46,.048,.04);
  let t=0;
  const lock=createLock({parent:root,access,sound,credential:{accept:w=>w.cardInHand==='employee'},
    shake(offset){for(const leaf of doors)leaf.position.z=offset;root.updateWorldMatrix(true,true);},
    unlock(){sound('doors');}
  });
  lock.panel.position.set(1.79,1.34,.13);
  const border=new T.Group();
  root.add(border);border.visible=false;
  const white=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false});
  for(const s of [-1,1]){
    part(border,metal,s*1.37,1.33,.1,.032,2.62,.012).material=white;
    part(border,metal,0,1.33+s*1.3,.1,2.76,.032,.012).material=white;
  }
  root.updateWorldMatrix(true,true);
  const ray=new T.Raycaster(),point=new T.Vector3();
  function focus(camera){
    border.visible=false;
    if(!lock.locked || Math.abs(camera.position.z-worldZ)>6)return;
    camera.updateWorldMatrix(true,false);
    ray.setFromCamera({x:0,y:0},camera);
    const {origin,direction}=ray.ray;
    const distance=(worldZ-origin.z)/direction.z;
    if(!(distance>0 && distance<=6))return;
    ray.ray.at(distance,point);
    if(Math.abs(point.x-x)>1.39 || point.y<y || point.y>y+2.66)return;
    ray.far=Math.max(0,distance-.17/Math.abs(direction.z));
    if(ray.intersectObjects(solids,false).length)return;
    border.visible=true;
    return lock;
  }
  return {unlock:lock.release,focus,step(dt,p){
    lock.step(dt);
    if(lock.locked)return false;
    if(t<1){
      t=Math.min(1,t+dt*1.8);
      doors.forEach((m,i)=>{m.rotation.y=(i?-1:1)*T.MathUtils.smoothstep(t,0,1)*1.52;});
      root.updateWorldMatrix(true,true);
      if(t===1)stop.top=y-.1;
    }
    return upper && t===1 && Math.abs(p.x-x)<1.45 && p.z<worldZ-5.8;
  }};
}

export function balcony(site){
  const {start,end,z,width,y}=gallery,base=upperDeck.level;
  function rail(x,z,u,v,bottom,top){
    const length=Math.hypot(u-x,v-z),n=Math.ceil(length/1.65);
    for(let i=0;i<=n;i++){
      const t=i/n;
      part(site,metal,x+(u-x)*t,bottom+(top-bottom)*t+.51,z+(v-z)*t,.063,1.02,.063);
    }
    for(const h of [.5,1.02]){
      const m=part(site,h===1.02?edge:metal,(x+u)/2,(bottom+top)/2+h,(z+v)/2,Math.hypot(length,top-bottom),.065,.08);
      m.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),new T.Vector3(u-x,top-bottom,v-z).normalize());
    }
  }
  const front=z+width/2;
  part(site,metal,(end+gallery.finish)/2,base+.05,front+.006,gallery.finish-end,.1,.015);
  rail(start,front,end,front,base,y);
  rail(end,front,gallery.finish,front,y,y);
  rail(gallery.finish,front,gallery.finish,z-width/2,y,y);
  const x=gallery.door;
  rail(x-1.4,-27.8,x+1.54,-27.8,y+1.92,y+1.92);
  for(const s of [-1,1]){
    const u=x+s*1.32;
    rail(u,-15,u,-23,y,y);
    rail(u,-23,u,-27.8,y,y-1.92);
    rail(x+3+s*1.32,-23,x+3+s*1.32,-27.8,y,y+1.92);
  }
  for(const v of [-16.5,-20.5,-26]){
    const h=v===-26?5.86:3.12;
    part(site,metal,x,y+h,v,1.9,.08,.24);
    part(site,edge,x,y+h-.05,v,1.76,.03,.15).material=new T.MeshBasicMaterial({color:0xe6ecdf});
  }
}
