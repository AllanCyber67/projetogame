import * as T from '../novo-jogo/vendor/three.module.js';
import {accessCard} from './weapon.js';

const cube=new T.BoxGeometry(), green=0x36ff97, red=0xff3322;
function block(parent,x,y,z,w,h,d,color){
  const m=new T.Mesh(cube,new T.MeshStandardMaterial({color,roughness:.42,metalness:.25}));
  m.scale.set(w,h,d);
  m.position.set(x,y,z);
  parent.add(m);
  return m;
}

// Local +Z faces the user. The host owns movement, collision and destination.
export function createAccess(camera,solids,weapon,sound){
  const panels=[],ray=new T.Raycaster(),mouse=new T.Vector2();
  const cursor=document.createElement('span');
  cursor.style.cssText='position:fixed;pointer-events:none;border:2px solid white;border-radius:50%;width:9px;height:9px;transform:translate(-50%,-50%);box-shadow:0 0 3px black;z-index:4';
  cursor.hidden=true;
  document.body.append(cursor);
  let current,time,flash,result,progress,wrong,exit;
  function mount(parent,{sequence=null,onUnlock,accept=()=>true}){
    if(sequence && (!sequence.length || sequence.some(n=>!Number.isInteger(n)||n<1||n>9))) throw Error('Sequência inválida');
    const root=new T.Group(),keys=[];
    parent.add(root);
    block(root,0,0,.022,.44,.46,.044,0x969590);
    block(root,0,0,.046,.418,.438,.015,0x171b20);
    const led=block(root,0,.198,.055,.15,.007,.006,0x171b20);
    led.material.emissive.setHex(0xffad48);
    if(sequence){
      for(let i=0;i<9;i++) keys.push(block(root,(i%3-1)*.126,(1-Math.floor(i/3))*.126,.064,.113,.113,.024,0x47525b));
    }else{
      block(root,0,.04,.056,.184,.116,.008,0xd4d4ca);
      block(root,0,.064,.061,.184,.024,.004,0x232932);
      block(root,0,-.094,.062,.34,.046,.02,0x737880);
      block(root,0,-.094,.073,.31,.016,.004,0x08090a);
    }
    panels.push({root,keys,sequence,led,onUnlock,accept});
    return root;
  }
  function move(dx,dy){
    mouse.x=T.MathUtils.clamp(mouse.x+2*dx/innerWidth,-1,1);
    mouse.y=T.MathUtils.clamp(mouse.y-2*dy/innerHeight,-1,1);
    cursor.style.left=(1+mouse.x)*50+'%';
    cursor.style.top=(1-mouse.y)*50+'%';
  }
  function paint(color){
    current.keys.forEach(k=>k.material.emissive.setHex(color));
    current.led.material.emissive.setHex(color||0xffad48);
  }
  function cancel(){
    if(!current)return;
    if(!current.granted)paint(0);
    current.card?.removeFromParent();
    current=null;
    cursor.hidden=true;
    document.body.classList.remove('reading');
  }
  function open(){
    camera.updateWorldMatrix(true,false);
    for(const p of panels){
      if(p.granted)continue;
      const center=p.root.localToWorld(new T.Vector3(0,0,.08));
      const distance=center.distanceTo(camera.position);
      if(distance>3.4)continue;
      ray.setFromCamera(mouse.set(0,0),camera);
      const hit=ray.ray.intersectPlane(new T.Plane().setFromNormalAndCoplanarPoint(p.root.getWorldDirection(new T.Vector3()),center),new T.Vector3());
      if(!hit || ray.ray.direction.dot(p.root.getWorldDirection(new T.Vector3()))>=0)continue;
      p.root.worldToLocal(hit);
      if(Math.max(Math.abs(hit.x),Math.abs(hit.y))>.29)continue;
      ray.set(camera.position,center.sub(camera.position).normalize());
      ray.far=distance-.012;
      const blocked=ray.intersectObjects(solids,false).length;
      ray.far=Infinity;
      if(blocked)continue;
      current=p;
      time=progress=flash=result=exit=0;
      wrong=false;
      weapon.stop();weapon.aim(false);
      document.body.classList.add('reading');
      move(0,0);
      if(!p.sequence){
        if(!weapon.cardInHand||!p.accept(weapon)){reject();exit=.48;}
        else{
          p.card=new T.Group();
          accessCard(p.card);
          p.card.rotation.x=Math.PI/2;
          p.root.add(p.card);
        }
      }
      return true;
    }
    return false;
  }
  function reject(){paint(red);sound('short');result=time+.42;progress=0;wrong=false;}
  function grant(){
    current.granted=true;
    paint(green);sound('chime');
    exit=time+.66;
    current.onUnlock();
  }
  function click(button){
    if(button===2)return cancel();
    if(button!==0||cursor.hidden||result||exit||progress===current.sequence?.length)return;
    const {keys,sequence}=current;
    ray.setFromCamera(mouse,camera);
    const hit=ray.intersectObjects(keys,false)[0];
    if(!hit)return;
    paint(0);
    hit.object.material.emissive.setHex(0xffffff);
    sound('relay');
    wrong ||= keys.indexOf(hit.object)+1!==sequence[progress];
    progress++;
    flash=time+.145;
  }
  function step(dt){
    if(!current)return;
    time+=dt;
    const {root,sequence,card}=current;
    if(flash && time>=flash){
      flash=0;paint(0);
      if(progress===sequence.length)wrong?reject():grant();
    }
    if(result && time>=result){paint(0);result=0;}
    if(card?.parent){
      const t=T.MathUtils.smoothstep(time,.18,.85);
      card.position.set(.37-.74*t,-.094,.096);
      if(t===1){card.removeFromParent();grant();}
    }
    if(exit && time>=exit)return cancel();
    const mix=T.MathUtils.smoothstep(time,0,.32)*(exit?T.MathUtils.smoothstep(exit-time,0,.25):1);
    const depth=.08+.31/(Math.tan(camera.fov*Math.PI/360)*Math.min(1,camera.aspect));
    camera.position.lerp(root.localToWorld(new T.Vector3(0,0,depth)),mix);
    camera.quaternion.slerp(root.getWorldQuaternion(new T.Quaternion()),mix);
    camera.updateMatrixWorld();
    cursor.hidden=!sequence||time<.32||!!exit||progress===sequence.length;
  }
  return {mount,open,move,click,cancel,step,get active(){return !!current;}};
}
