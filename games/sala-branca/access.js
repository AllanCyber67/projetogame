import * as T from '../novo-jogo/vendor/three.module.js';
import {nearAim} from './interaction.js';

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
  cursor.style.cssText='position:fixed;pointer-events:none;border:2px solid white;border-radius:50%;width:9px;height:9px;left:0;top:0;will-change:transform;box-shadow:0 0 3px black;z-index:4';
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
      root.scale.setScalar(.78);
      // Recessed glass, twin rails and a segmented status strip.
      block(root,0,0,.055,.391,.388,.004,0x080e14);
      for(const side of [-1,1]){
        block(root,side*.2,0,.056,.004,.37,.004,0x637988);
        for(const end of [-1,1])block(root,side*.195,end*.205,.056,.012,.012,.004,0x747e83);
        for(let j=0;j<4;j++)block(root,side*(.093+j*.019),.198,.056,.012,.006,.004,0x829da9);
      }
      for(let i=0;i<9;i++){
        const x=(i%3-1)*.126,y=(1-Math.floor(i/3))*.126;
        block(root,x,y,.062,.118,.118,.01,0x566b77);
        keys.push(block(root,x,y,.07,.111,.111,.009,0x263440));
      }
    }else{
      block(root,0,.04,.056,.184,.116,.008,0xd4d4ca);
      block(root,0,.064,.061,.184,.024,.004,0x232932);
      block(root,0,-.094,.062,.34,.046,.02,0x737880);
      block(root,0,-.094,.073,.31,.016,.004,0x08090a);
    }
    const outline=block(root,0,0,.022,.462,.482,.043,0xffffff);
    outline.material.dispose();
    outline.material=new T.MeshBasicMaterial({color:0xffffff,side:T.BackSide});
    outline.visible=false;
    panels.push({root,keys,sequence,led,onUnlock,accept,outline});
    return root;
  }
  function move(dx,dy){
    mouse.x=T.MathUtils.clamp(mouse.x+2*dx/innerWidth,-1,1);
    mouse.y=T.MathUtils.clamp(mouse.y-2*dy/innerHeight,-1,1);
    cursor.style.transform=`translate3d(${(1+mouse.x)*innerWidth/2}px,${(1-mouse.y)*innerHeight/2}px,0) translate(-50%,-50%)`;
  }
  function paint(color){
    current.keys.forEach(k=>k.material.emissive.setHex(color));
    current.led.material.emissive.setHex(color||0xffad48);
  }
  function close(){
    if(!current || time<.32 || (exit && exit-time<=.28))return;
    cursor.hidden=true;
    exit=time+.28;
    flash=result=0;
  }
  function cancel(){
    if(!current)return;
    if(!current.granted)paint(0);
    current=null;
    cursor.hidden=true;
    document.body.classList.remove('reading');
  }
  const center=new T.Vector3(),normal=new T.Vector3(),aim=new T.Vector2();
  let pending,delay,denied,retry,swiped;
  function focus(){
    if(!panels.length)return;
    camera.updateWorldMatrix(true,false);
    ray.setFromCamera(aim,camera);
    let target,best=Infinity;
    for(const p of panels){
      if(p.granted || p===pending)continue;
      p.root.localToWorld(center.set(0,0,.08));
      if(ray.ray.direction.dot(p.root.getWorldDirection(normal))>=0)continue;
      const score=nearAim(ray.ray,center,p.sequence?3.4:1.65,solids);
      if(score<best){target=p;best=score;}
    }
    for(const p of panels)p.outline.visible=p===target;
    return target;
  }
  function open(){
    const p=focus();
    if(!p)return false;
    if(!p.sequence){
      if(!weapon.cardInHand)sound('denied');
      else{
        pending=p;
        swiped=weapon.cardInHand;
        delay=.21;
        p.outline.visible=false;
        weapon.swipeCard();
      }
      return true;
    }
    p.outline.visible=false;
    current=p;
    time=progress=flash=result=exit=0;
    wrong=false;
    weapon.stop();weapon.aim(false);
    document.body.classList.add('reading');
    mouse.set(0,0);
    move(0,0);
    return true;
  }
  function reject(){paint(red);sound('denied');result=time+.42;progress=0;wrong=false;}
  function grant(p){
    p.granted=true;
    if(p.sequence){paint(green);exit=time+.66;}
    else p.led.material.emissive.setHex(green);
    sound('chime');
    p.onUnlock();
  }
  function click(button){
    if(button===2)return close();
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
    if(denied && (retry-=dt)<=0){
      if(!denied.granted)denied.led.material.emissive.setHex(0xffad48);
      denied=null;
    }
    if(pending && (delay-=dt)<=0){
      if(weapon.cardInHand===swiped){
        if(pending.accept(weapon))grant(pending);
        else{
          denied=pending;
          retry=.5;
          denied.led.material.emissive.setHex(red);
          sound('denied');
        }
      }
      pending=null;
    }
    if(!current)return;
    time+=dt;
    const {root,sequence}=current;
    if(flash && time>=flash){
      flash=0;paint(0);
      if(progress===sequence.length)wrong?reject():grant(current);
    }
    if(result && time>=result){paint(0);result=0;}
    if(exit && time>=exit)return cancel();
    const approach=exit?Math.min(time,exit-.28):time;
    const mix=T.MathUtils.smoothstep(approach,0,.32)*(exit?T.MathUtils.smoothstep(exit-time,0,.28):1);
    const depth=.08+.415/(Math.tan(camera.fov*Math.PI/360)*Math.min(1,camera.aspect));
    camera.position.lerp(root.localToWorld(new T.Vector3(0,0,depth)),mix);
    camera.quaternion.slerp(root.getWorldQuaternion(new T.Quaternion()),mix);
    camera.updateMatrixWorld();
    cursor.hidden=!sequence||time<.32||!!exit||progress===sequence.length;
  }
  return {mount,focus,open,close,move,click,cancel,step,
    get entering(){return !!current && time<.32;},
    get locked(){return !!current && (!exit || exit-time>.28);},
    get active(){return !!current;},
    get idle(){return !!current?.sequence && time>=.32 && !flash && !exit && !result;}
  };
}
