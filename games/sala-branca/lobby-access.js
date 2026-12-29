import * as T from '../novo-jogo/vendor/three.module.js';
import {pieces} from './room.js';
import {group,box} from './pistol.js';
import {bindLeaf,pushLeaf} from './doors.js';
import {station,cabin} from './campaign-lift.js?v=flow41';
import {createLock} from './locks.js?v=49';

const z=19.55, steel=0x526778, trim=0x263644, stone=0xd3dce2;
function collider(x,cz,w,d,h){
  const p={x,width:w,depth:d,top:h,thickness:h,slope:0,shell:true,
    left:x-w/2,right:x+w/2,back:cz-d/2,front:cz+d/2};
  pieces.push(p);
  return p;
}

export function lobbyAccess(lobby,solids,access,camera,weapon,sound){
  const targets=[],locks=[],leaves=[],motors=[];
  function wall(x,w,h,b=0,cz=z,d=.32){
    collider(x,cz,w,d,h).thickness=h-b;
    solids.push(box(lobby,stone,w,h-b,d,x,(h+b)/2,cz));
  }
  wall(3.6,1.36,.95,0,18.88,.62);
  box(lobby,steel,1.39,.05,.65,3.6,.975,18.88);
  weapon.placeCredentials(3.6,1.016,18.88);
  let edge=2.9;
  function bay(x,type,credential){
    const lift=type==='lift',vertical=type==='shutter',double=type==='double';
    const w=lift?3.4:vertical?2.4:double?2.64:1.32,h=lift?3.2:2.65;
    wall((edge+x-w/2)/2,x-w/2-edge,4.5);
    wall(x,w,vertical?2*h:4.5,h);
    edge=x+w/2;
    const assembly=group(lobby),moving=[];
    if(lift){
      const frame=group(lobby);
      frame.position.set(x,0,z-36);
      frame.rotation.y=Math.PI/2;
      const signal=station(frame,0,false,solids);
      assembly.position.copy(frame.position);
      assembly.rotation.copy(frame.rotation);
      const car=cabin(assembly,solids);
      const halves=[-1,1].map(s=>{
        collider(x+s*1.8,z+2,.2,4,3.2);
        return collider(x+s*.85,z+.12,1.7,.18,h);
      });
      collider(x,z+4.1,3.4,.2,h);
      moving.push(t=>{
        signal.light(true);
        car.open(t);
        halves.forEach((p,i)=>{
          p.x=x+(2*i-1)*(.85+1.71*t);
          p.left=p.x-.85;p.right=p.x+.85;
        });
      });
    }else{
      for(const s of [-1,1])box(lobby,trim,.09,h,.38,x+s*(w/2+.045),h/2,z);
      box(lobby,trim,w+.18,.1,.38,x,h+.05,z);
      if(vertical){
        const gate=box(assembly,steel,w,h,.14,x,h/2,z);
        solids.push(gate);
        for(let i=-3;i<=3;i++)box(gate,trim,w,.035,.16,0,i*.35,0);
        const p=collider(x,z,w,.14,h);
        moving.push(t=>{gate.position.y=h*(.5+t);p.top=h*(1+t);gate.updateWorldMatrix(true,false);});
      }
    }
    const pair=double?[]:null,hinges=[];
    if(!lift && !vertical)for(const side of double?[-1,1]:[-1]){
      const pivot=group(assembly);
      pivot.position.set(x+side*w/2,0,z);
      const mesh=box(pivot,steel,1.312,2.63,.078,-side*.66,1.325,0);
      solids.push(mesh);
      for(const s of [-1,1]){
        box(mesh,trim,.16,.36,.015,-side*.47,-.19,s*.045);
        box(mesh,0xd6bb83,.22,.04,.055,-side*.41,-.16,s*.07);
      }
      if(credential==='key'){
        box(mesh,0xd6bb83,.075,.09,.016,.47,-.31,-.054);
        box(mesh,trim,.018,.053,.008,.47,-.31,-.066);
      }
      const leaf={pivot,x:pivot.position.x,z,side,angle:0,speed:0};
      bindLeaf(mesh,leaf,pair);
      hinges.push(leaf);
      leaves.push(leaf);
    }
    const stop=hinges.length?collider(x,z,w,.08,h):null;
    const light=new T.MeshBasicMaterial({color:0xff4937});
    const strip=box(lobby,trim,w*.48,.048,.018,x,h+.18,z-.17);
    strip.material=light;
    const base=assembly.position.z;
    let travel=0;
    const lock=createLock({parent:lobby,access,sound,credential,
      shake(offset){assembly.position.z=base+offset;assembly.updateWorldMatrix(true,true);},
      unlock(){
        if(stop)pieces.splice(pieces.indexOf(stop),1);
        light.color.setHex(0x43ffb0);
        for(const leaf of hinges)leaf.latched=camera.position.z<z?1:-1;
        if(moving.length)sound('doors');
      }});
    if(lock.panel){
      lock.panel.rotation.y=Math.PI;
      lock.panel.position.set(lift?x+1.98:x-w/2-.43,1.36,z-(lift?.4:.162));
    }
    for(const leaf of hinges)leaf.lock=lock;
    // Um alvo fixo evita que a vibração ou a emenda entre folhas interrompa o foco.
    const border=group(lobby);
    border.position.set(x,h/2,z);
    border.visible=false;
    const white=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false});
    for(const side of [-1,1]){
      box(border,trim,.032,h,.012,side*(w/2-.026),0,0).material=white;
      box(border,trim,w-.02,.032,.012,0,side*(h/2-.026),0).material=white;
    }
    targets.push({lock,border,x,w,h,lift});
    locks.push(lock);
    if(moving.length)motors.push(dt=>{
      if(lock.locked || travel>=1)return;
      travel=Math.min(1,travel+dt/.78);
      moving[0](T.MathUtils.smoothstep(travel,0,1));
    });
  }
  const card={accept:w=>w.cardInHand!=='employee'},pin={sequence:[1,2,3]};
  bay(5.2,'single',null);
  bay(7.45,'single','key');
  bay(9.8,'single',card);
  bay(12.85,'double',pin);
  bay(16.45,'shutter',{accept:w=>w.cardInHand==='blue'});
  bay(21.4,'lift',pin);
  wall((edge+24)/2,24-edge,4.5);
  const ray=new T.Raycaster(),center=new T.Vector2();
  ray.far=6;
  const point=new T.Vector3();
  let highlighted;
  function focus(skip=false){
    if(highlighted)highlighted.visible=false;
    if(skip || Math.abs(camera.position.z-z)>6 || camera.position.x< -3)return;
    camera.updateWorldMatrix(true,false);
    ray.setFromCamera(center,camera);
    const {origin,direction}=ray.ray;
    const t=(z-origin.z)/direction.z;
    if(!(t>0 && t<=6))return;
    ray.ray.at(t,point);
    const match=targets.find(p=>p.lock.locked && Math.abs(point.x-p.x)<=p.w/2+.025 &&
      point.y>=0 && point.y<=p.h);
    if(!match)return;
    ray.far=Math.max(0,t-.21/Math.abs(direction.z));
    if(ray.intersectObjects(solids,false).length)return;
    highlighted=match.border;
    highlighted.position.z=z+Math.sign(origin.z-z)*(match.lift?.31:.13);
    highlighted.visible=true;
    return match.lock;
  }
  return {
    focus,
    press(){return focus()?.tryOpen(weapon.keyInHand);},
    step(player,dt){
      for(const lock of locks)lock.step(dt);
      for(const motor of motors)motor(dt);
  
      for(const leaf of leaves){
        if(leaf.lock.locked || (Math.abs(player.z-z)>3 && !leaf.speed))continue;
        pushLeaf(leaf,player,dt);
        leaf.pivot.rotation.y=leaf.side*leaf.angle;
        leaf.pivot.updateMatrixWorld();
      }
    }
  };
}
