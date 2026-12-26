import * as T from '../novo-jogo/vendor/three.module.js';
import {bench} from './room.js';
import {box,group,pistol,magazine,capacity,glove,sleeve,connectArm} from './pistol.js';

const V=T.Vector3, ease=T.MathUtils.smoothstep;
function workbench(scene) {
  const {x,y,z}=bench;
  box(scene,0x223244,1.7,.012,.72,x,y+.006,z);
  for(const side of [-1,1]) box(scene,0x36b7af,1.64,.004,.009,x,y+.014,z+side*.33);
  const items=[];
  const white=new T.MeshBasicMaterial({color:0xffffff,side:T.BackSide});
  for(let i=0;i<4;i++) {
    const root=group(scene),gun=i===0;
    root.position.set(x+(gun?-.35:(i-1)*.29),y+(gun?.062:.05),z);
    root.rotation.set(0,Math.PI/2,Math.PI/2,'YXZ');
    root.scale.setScalar(1.65);
    if(gun) pistol(root);
    else magazine(root);
    const parts=[],outline=group(root);
    root.traverse(m=>{if(m.isMesh) parts.push(m);});
    root.updateMatrixWorld(true);
    const inverse=root.matrixWorld.clone().invert();
    for(const part of parts) {
      const shell=new T.Mesh(part.geometry,white);
      shell.applyMatrix4(inverse.clone().multiply(part.matrixWorld));
      part.geometry.computeBoundingBox();
      const size=part.geometry.boundingBox.getSize(new V());
      for(const axis of ['x','y','z']) shell.scale[axis]+=.009/size[axis];
      outline.add(shell);
    }
    outline.visible=false;
    items.push({root,gun,parts,outline});
  }
  return items;
}

export function createWeapon(scene,camera,solids,player,burst) {
  const items=workbench(scene),dot=document.querySelector('i');
  const ray=new T.Raycaster(),center=new T.Vector2(),marks=[];
  const markGeometry=new T.CircleGeometry(.026,12);
  const markMaterial=new T.MeshBasicMaterial({color:0x27303a});
  const view=new T.Scene(),lens=new T.PerspectiveCamera(64,1,.01,3);
  const light=new T.DirectionalLight(0xfff6e6,2);
  light.position.set(-3,5,2);
  view.add(light,new T.HemisphereLight(0xeaf6ff,0x909cb5,2));
  const grip=group(view),gun=pistol(grip),mag=magazine(view);
  const right=glove(grip,1),left=glove(view,-1);
  const arms=[sleeve(view),sleeve(view)];
  const flash=new T.PointLight(0xffad42,0,.9);
  flash.position.set(0,.02,-.25);
  gun.root.add(flash);
  const spark=new T.Mesh(new T.OctahedronGeometry(.04),new T.MeshBasicMaterial({color:0xffdf86}));
  spark.scale.z=2;
  flash.add(spark);
  let armed=false,raised=false,aim=false,rounds=0,selected=null;
  let action='',time=0,lift=0,ads=0,recoil=0,ready=0,turn=0,lastYaw=null;
  const spare=[];
  const busy=()=>player.impact||player.climb||player.onWall;
  function select() {
    selected=null;
    if(!items.length) return;
    if(busy()) {
      for(const item of items) item.outline.visible=false;
      return;
    }
    let distance=2.45;
    camera.updateMatrixWorld();
    ray.setFromCamera(center,camera);
    for(const item of items) {
      const hit=ray.intersectObjects(item.parts,false)[0];
      if(hit && hit.distance<distance) {
        distance=hit.distance;
        selected=item;
      }
    }
    if(selected && ray.intersectObjects(solids,false)[0]?.distance<distance) selected=null;
    for(const item of items) item.outline.visible=item===selected;
  }
  function key(code) {
    if(busy()||action) return;
    if(code==='KeyE') {
      select();
      if(!selected) return;
      burst();
      scene.remove(selected.root);
      items.splice(items.indexOf(selected),1);
      if(selected.gun) {
        armed=true;
        dot.hidden=true;
        rounds=capacity;
        ready=.72;
      } else spare.push(capacity);
      selected=null;
    } else if(armed) {
      if(code==='KeyF') raised=!raised;
      if(code==='KeyQ'||(code==='KeyR'&&Math.max(...spare)>rounds)) {
        action=code;
        time=0;
      }
    }
  }
  function fire() {
    if(!armed||busy()||action||recoil>0) return;
    if(!rounds) return burst();
    burst(true);
    rounds--;
    recoil=.18;
    ready=.76;
    lift=Math.max(lift,.89);
    const spread=.026*(1-ads);
    camera.updateMatrixWorld();
    ray.setFromCamera(new T.Vector2((Math.random()-.5)*spread/camera.aspect,(Math.random()-.5)*spread),camera);
    const hit=ray.intersectObjects(solids,false)[0];
    if(!hit) return;
    const mark=marks.length<32?new T.Mesh(markGeometry,markMaterial):marks.shift();
    const normal=hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    mark.position.copy(hit.point).addScaledVector(normal,.016);
    mark.lookAt(mark.position.clone().add(normal));
    scene.add(mark);
    marks.push(mark);
  }
  function draw(renderer,dt,yaw,pitch,phase) {
    turn=T.MathUtils.clamp(turn*Math.exp(-4*dt)+yaw-(lastYaw??yaw),-1,1);
    lastYaw=yaw;
    if(busy()) {
      action='';
      ready=recoil=lift=ads=0;
      return;
    }

    // Retirar, girar para conferir a janela lateral e encaixar de volta.
    const reload=action==='KeyR',duration=reload?1.35:2.65;
    if(reload&&time<duration/2&&time+dt>=duration/2) {
      const i=spare.indexOf(Math.max(...spare));
      [rounds,spare[i]]=[spare[i],rounds];
    }
    if(action) {
      for(const point of [.19,.85]) {
        if(time<duration*point && time+dt>=duration*point) burst();
      }
      time+=dt;
    }
    const t=action?Math.min(1,time/duration):0;
    const envelope=(a,b)=>ease(t,a,b)*ease(1-t,a,b);
    const inspect=envelope(0,.18),out=envelope(.16,.31),show=envelope(.29,.43);
    if(t===1) action='';
    ready=Math.max(0,ready-dt);
    const approach=(v,target)=>T.MathUtils.lerp(v,+target,1-Math.exp(-16*dt));
    lift=approach(lift,armed&&(raised||aim||ready>0||!!action));
    ads=approach(ads,armed&&aim&&!action);
    const down=ease(-pitch,.24,1.32),run=ease(player.speed,4,8);
    const swing=Math.sin(phase)*run;
    function rest(side) {
      const edge=run*ease(-side*turn,.05,.55)*(1-down);
      return new V(side*(.22+.13*edge),-.59+.54*down+edge*(.37+side*swing*.06),
        -.43-.09*down-side*swing*.065);
    }
    const kick=Math.sin(Math.PI*recoil/.18);
    grip.position.copy(rest(1)).lerp(new V(.155,-.105,-.43),lift)
      .lerp(new V(0,-.052,-.335),ads).lerp(new V(.135,.057,-.46),inspect);
    grip.position.y+=kick*.018;
    grip.rotation.set((-.83+.64*down)*(1-lift)+kick*.18,-.19*lift*(1-ads)+inspect*.81,inspect*.28);
    gun.root.visible=mag.root.visible=armed;
    gun.slide.position.z=kick*.032;
    flash.visible=recoil>.126;
    flash.intensity=1;
    recoil=Math.max(0,recoil-dt);
    mag.fill(rounds);
    const m=mag.root;
    m.position.set(0,-.098-.165*out,.018+.03*out).applyQuaternion(grip.quaternion).add(grip.position);
    m.position.lerp(new V(-.09,reload?-.41:0,-.32),show);
    m.rotation.set(-.16,0,0);
    m.quaternion.premultiply(grip.quaternion).slerp(new T.Quaternion().setFromEuler(new T.Euler(.04,-1.52,.16)),show);
    left.position.copy(rest(-1)).lerp(new V(-.017,-.008,-.047).applyQuaternion(grip.quaternion).add(grip.position),lift)
      .lerp(m.position,inspect);
    left.position.y+=.004*inspect;
    left.rotation.z=-.23*inspect;
    connectArm(arms[0],left,new V(-.35,-.47,.05));
    connectArm(arms[1],right,new V(.35,-.47,.05));
    lens.aspect=camera.aspect;
    lens.updateProjectionMatrix();
    renderer.autoClear=false;
    renderer.clearDepth();
    renderer.render(view,lens);
    renderer.autoClear=true;
  }
  return {key,fire,draw,focus:select,aim(value){aim=value;}};
}
