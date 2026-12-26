import * as T from '../novo-jogo/vendor/three.module.js';
import {glove,sleeve,connectArm} from './pistol.js';

export function whisky(scene,camera,parts) {
  const outline=new T.Group();
  scene.add(outline);
  const white=new T.MeshBasicMaterial({color:0xffffff});
  for(const side of [-1,1]) {
    const ring=new T.Mesh(new T.TorusGeometry(side>0?.075:.062,.003,6,36),white);
    ring.rotation.x=Math.PI/2;
    ring.position.y=side*.078;
    const line=new T.Mesh(new T.CylinderGeometry(.003,.003,.157,6),white);
    line.position.x=side*.0685;
    line.rotation.z=-side*.083;
    outline.add(ring,line);
  }
  outline.visible=false;
  const view=new T.Scene(),lens=new T.PerspectiveCamera(64,1,.01,3);
  view.add(new T.HemisphereLight(0xfff1d4,0xb48670,2.3));
  const cup=new T.Group();
  view.add(cup);
  const meshes=parts.map(({mesh})=>new T.Mesh(mesh.geometry,mesh.material));
  cup.add(...meshes);
  const liquid=meshes[2];
  const hand=glove(cup,1),arm=sleeve(view);
  hand.position.set(.009,.085,0);
  hand.scale.set(1.46,1.1,1.42);
  const elbow=new T.Vector3(.36,-.45,.06);
  const baseFov=camera.fov;
  let time=0,dose=0,strength=0,clock=0;
  function focus(body) {
    outline.visible=!!body;
    if(!body) return;
    outline.position.copy(body.position);
    outline.quaternion.copy(body.quaternion);
    const eye=outline.worldToLocal(camera.position.clone());
    outline.rotateY(Math.atan2(eye.x,eye.z));
  }
  function update(dt,canvas) {
    if(time) {
      const previous=time;
      time+=dt;
      if(previous<1.1 && time>=1.1) dose=Math.min(3,dose+1);
      if(time>=2) time=0;
    }
    if(!dose && !strength) return;
    clock+=dt;
    dose=Math.max(0,dose-dt/24);
    strength+=(dose/3-strength)*(1-Math.exp(-dt*2));
    if(!dose && strength<.001) strength=0;
    const s=strength, wave=Math.sin(clock*1.8);
    camera.rotation.z+=s*.042*Math.sin(clock*1.4);
    camera.rotation.x+=s*.019*Math.sin(clock*2.1);
    camera.fov=baseFov+s*4*wave;
    camera.updateProjectionMatrix();
    canvas.style.filter=s ? `saturate(${1+s}) hue-rotate(${s*(35+80*wave)}deg)` : '';
  }
  function draw(renderer) {
    if(!time) return;
    const ramp=(a,b)=>T.MathUtils.smoothstep(time,a,b);
    const raise=ramp(0,.64)-ramp(1.36,2);
    const tip=ramp(.54,1.23)-ramp(1.3,1.82);
    cup.position.set(.31-.25*raise,-.54+.435*raise+.065*tip,-.49+.17*raise+.075*tip);
    cup.rotation.set(1.43*tip,-.16*(1-tip),-.17+.17*raise);
    liquid.scale.y=1-ramp(.8,1.27);
    liquid.position.y=-.056*(1-liquid.scale.y);
    liquid.visible=liquid.scale.y>0;
    connectArm(arm,hand,elbow);
    lens.aspect=camera.aspect;
    lens.updateProjectionMatrix();
    renderer.autoClear=false;
    renderer.clearDepth();
    renderer.render(view,lens);
    renderer.autoClear=true;
  }
  return {focus,update,draw,start(){time=.001;outline.visible=false;},get active(){return time>0;}};
}
