import {mirage} from './mirage.js';
import * as T from '../novo-jogo/vendor/three.module.js';
import {glove,sleeve,connectArm} from './pistol.js';
import {drinks} from './drinks.js';

const potency={cigarette:0,glass:1,bottle:1.35,gin:.85,redWine:.65,whiteWine:.6,goblet:.5,soda:0};
const smooth=T.MathUtils.smoothstep;

export function drinking(scene,camera,targets,discard) {
  const view=new T.Scene(),lens=new T.PerspectiveCamera(64,1,.01,3);
  view.add(new T.HemisphereLight(0xfff1d4,0xb48670,2.3));
  const cup=new T.Group(),outline=new T.Group();
  scene.add(outline);
  view.add(cup);
  const white=new T.MeshBasicMaterial({color:0xffffff});
  const models={};
  for(const kind of Object.keys(potency)) {
    const parts=targets.filter(t=>t.bodies[0]?.kind===kind);
    const model=new T.Group(),lines=new T.Group();
    for(const {mesh} of parts) model.add(new T.Mesh(mesh.geometry,mesh.material));
    // O contorno acompanha o perfil de revolução do próprio objeto.
    const points=model.children[0].geometry.parameters.points;
    const rim=points.reduce((best,p,i)=>p.y>points[best].y?i:best,0);
    for(const sign of [-1,1]) {
      const path=points.slice(0,rim+1).map(p=>new T.Vector3(sign*p.x,p.y,0));
      const curve=new T.CurvePath();
      for(let i=1;i<path.length;i++) curve.add(new T.LineCurve3(path[i-1],path[i]));
      lines.add(new T.Mesh(new T.TubeGeometry(curve,48,.003,5),white));
    }
    for(const p of [points[1],points[rim]]) {
      const ring=new T.Mesh(new T.TorusGeometry(p.x,.003,6,36),white);
      ring.rotation.x=Math.PI/2;
      ring.position.y=p.y;
      lines.add(ring);
    }
    models[kind]={model,lines,lip:points[rim].y};
  }
  const ember=new T.Mesh(new T.SphereGeometry(.011,10,6),new T.MeshBasicMaterial({color:0xf86325}));
  models.cigarette.model.add(ember);
  ember.position.y=-.084;
  const haze=Array.from({length:8},()=>{
    const wisp=new T.Mesh(new T.SphereGeometry(1,10,8),new T.MeshBasicMaterial({
      transparent:true,opacity:0,depthWrite:false,color:0xcbd6da}));
    view.add(wisp);
    return wisp;
  });
  const hand=glove(cup,1),arm=sleeve(view);
  const elbow=new T.Vector3(.36,-.45,.06);
  const render=mirage();
  // A potência rege o equilíbrio. O volume recente libera as ondas visuais.
  let volume=0,sinceSip=0,cycle=0,extreme=0;
  const baseFov=camera.fov;
  let time=0,dose=0,strength=0,clock=0,shock=0,pulse=0,kind;
  let throwing=false,duration=0;
  let idle=0,stepLength=0,heading=0;
  let wait=1,stumble=0,side=1,forward=0;
  function focus(body) {
    outline.visible=!!body;
    if(!body) return;
    const {lines}=models[body.kind];
    if(outline.children[0]!==lines) outline.clear().add(lines);
    outline.scale.setScalar(size(body));
    outline.position.copy(body.position);
    outline.position.y+=body.base*(size(body)-1);
    outline.quaternion.copy(body.quaternion);
    const eye=outline.worldToLocal(camera.position.clone());
    outline.rotateY(Math.atan2(eye.x,eye.z));
  }
  function start(type) {
    kind=type;
    throwing=false;
    time=.001;
    outline.visible=false;
    models[kind].model.visible=true;
    cup.clear().add(models[kind].model,hand);
    const size=kind==='goblet'?.86:(drinks[kind]?.r??.073)*20;
    hand.rotation.set(0,0,0);
    hand.userData.fingers[0].position.y=-.059;
    hand.userData.fingers[1].position.y=-.080;
    hand.position.set(.009,kind==='goblet'?.055:drinks[kind]? .035:.085,0);
    hand.scale.set(size,1.1,size);
    if(kind==='cigarette') {
      hand.scale.setScalar(1);
      // A haste atravessa o espaço entre o indicador e o médio.
      hand.userData.fingers[0].position.y=-.052;
      hand.userData.fingers[1].position.y=-.087;
      hand.rotation.set(0,Math.PI/2,0);
      hand.position.set(.043,.0695,.067);
    }
  }
  function update(dt,canvas,zoom=0) {
    const fov=baseFov-13*zoom;
    if(camera.fov!==fov) {camera.fov=fov;camera.updateProjectionMatrix();}
    if(time) {
      const previous=time;
      time+=dt;
      if(previous<1.05 && time>=1.05) {
        dose=Math.min(4,dose+potency[kind]);
        if(potency[kind]) {
          volume=Math.min(7,volume+(drinks[kind] ? 1 : .4));
          sinceSip=0;
        }
        throwing=kind!=='cigarette' && dose>=2.5;
        pulse=Math.min(1,pulse+potency[kind]);
      }
      if(previous<1.72 && time>=1.72) {
        models[kind].model.visible=false;
        if(kind!=='cigarette') discard(throwing);
      }
      if(time>=2) time=0;
    }
    if(!dose && !strength && !shock && !pulse) return;
    clock+=dt;
    dose=Math.max(0,dose-dt/24);
    strength+=(dose/4-strength)*(1-Math.exp(-dt*1.6));
    shock+=(pulse-shock)*(1-Math.exp(-dt*14));
    pulse*=Math.exp(-dt*1.65);
    if(!dose && strength<.001) strength=shock=pulse=0;
    sinceSip+=dt;
    if(sinceSip>30) volume=Math.max(0,volume-dt/18);
    if(!strength) volume=0;
    // Uma onda de quatro segundos seguida por oito de descanso.
    const intensity=smooth(volume,5.4,5.8)*smooth(strength,.25,.65);
    cycle=intensity ? (cycle+dt)%12 : 0;
    extreme=intensity*smooth(cycle,0,1.5)*(1-smooth(cycle,2.5,4));
    const s=Math.min(1.2,strength*(.85+.15*extreme)+shock),wave=Math.sin(clock*1.8);
    camera.rotation.z+=s*.117*Math.sin(clock*1.4);
    camera.rotation.x+=s*.045*Math.sin(clock*2.1);
    camera.fov=fov+s*10*wave+shock*8;
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[0]*=1+extreme*.24*Math.sin(clock*1.45);
    camera.projectionMatrix.elements[5]*=1+extreme*.22*Math.cos(clock*1.17);
    camera.projectionMatrix.elements[4]+=s*.098*Math.sin(clock*2.6);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    canvas.style.filter=s ? `saturate(${1+2*s}) hue-rotate(${s*(50+150*wave)}deg) blur(${s*s*(1.6-extreme*1.15)}px)` : '';
  }
  // Desvia o comando antes da física para preservar colisões e inércia.
  function walk(player,x,z,dt) {
    const s=strength;
    player.impairment=s;
    if(!s || !player.grounded || player.impact || player.climb || player.slide || player.bend) {
      stumble=idle=0;
      return {x,z};
    }
    // Passos involuntários separados por pausas, sempre para frente ou de lado.
    if(!x && !z && !stumble && s>.6 && !player.onWall) {
      idle-=dt;
      if(idle<=0) {
        stepLength=.75+Math.random()*.95;
        idle=stepLength+.35+Math.random()*1.2;
        heading=(Math.random()-.5)*Math.PI;
      }
      const pace=.24*smooth(s,.6,.93)*Math.sin(Math.PI*Math.min(1,idle/stepLength));
      return {x:pace*Math.sin(heading),z:-pace*Math.cos(heading),idle:true};
    }
    idle=0;
    if((x||z) && s>.2) wait-=dt;
    if(wait<=0) {
      wait=1.1+(1-s)*3+Math.random()*1.6;
      side=Math.random()<.5?-1:1;
      forward=.08+smooth(s,.45,.85)*(.25+.75*Math.random());
      duration=.32+s*.31;
      stumble=duration;
    }
    const angle=s*(.47*Math.sin(clock*2.3)+.21*Math.sin(clock*3.8));
    const a=Math.cos(angle),b=Math.sin(angle);
    const sway=smooth(stumble,0,.23)*smooth(duration-stumble,0,.09);
    stumble=Math.max(0,stumble-dt);
    const mix=sway*Math.min(1,s*1.8);
    // Só o comando de ré pode produzir movimento para trás.
    const driftZ=Math.min(Math.max(0,z),b*x+a*z);
    return {trot:mix>.48,x:(a*x-b*z)*(1-mix)+mix*side*(1-.65*forward),
      z:driftZ*(1-mix)-mix*forward};
  }
  function draw(renderer) {
    if(!time) return;
    const ramp=(a,b)=>smooth(time,a,b);
    const raise=ramp(0,.64)-ramp(1.36,2);
    const tip=ramp(.54,1.23)-ramp(1.3,1.82);
    const {model,lip}=models[kind];
    cup.position.set(.31-.25*raise,-.65+.545*raise+.065*tip,-.49+.17*raise+(.153-lip)*tip);
    cup.rotation.set(1.43*tip,-.16*(1-tip),-.17+.17*raise);
    const swing=ramp(1.48,1.76)-ramp(1.76,2);
    if(throwing) {
      cup.position.z-=.24*swing;
      cup.position.y+=.32*swing;
      cup.rotation.x-=.9*swing;
    } else {
      cup.position.y+=.14*swing;
      cup.rotation.z-=.58*swing;
    }
    for(const [i,wisp] of haze.entries()) {
      const t=(time-1.02-i*.049)/.6;
      wisp.visible=kind==='cigarette' && t>0 && t<1;
      if(!wisp.visible) continue;
      wisp.position.set(.024*Math.sin(i+t*5)-.11*t,-.093+.22*t,-.24-.25*t);
      wisp.scale.setScalar(.012+.083*t);
      wisp.material.opacity=.16*(1-t);
    }
    if(kind==='cigarette') {
      cup.rotation.set(.12,.74,-.24);
      model.rotation.x=Math.PI/2;
      model.scale.set(.68,.68,.68);
      model.position.z=.008;
      cup.position.set(.23-.196*raise,-.55+.475*raise,-.39+.135*raise);
      ember.material.color.setHex(time>.65 && time<1.25?0xffab32:0x882b12);
    } else if(!drinks[kind]) {
      const liquid=model.children[2];
      liquid.scale.y=1-ramp(.8,1.27);
      liquid.position.y=(kind==='glass'?-.056:.012)*(1-liquid.scale.y);
      liquid.visible=liquid.scale.y>0;
    } else model.children[2].visible=time<.52;
    connectArm(arm,hand,elbow);
    lens.aspect=camera.aspect;
    lens.updateProjectionMatrix();
    renderer.autoClear=false;
    renderer.clearDepth();
    renderer.render(view,lens);
    renderer.autoClear=true;
  }
  function size(body) {
    return extreme && body.kind ? 1+extreme*.47*Math.sin(clock*2.2+body.id*2.4) : 1;
  }
  function world(renderer,scene) {
    // Linhas só no centro da onda, com dez segundos sem sobreposição.
    const bandsPulse=smooth(cycle,1,1.8)*(1-smooth(cycle,2.2,3));
    render(renderer,scene,camera,extreme,clock,bandsPulse);
  }
  function reset(canvas) {
    time=dose=strength=shock=pulse=volume=cycle=extreme=stumble=idle=0;
    outline.visible=false;
    canvas.style.filter='';
    camera.fov=baseFov;
    camera.updateProjectionMatrix();
  }
  return {reset,focus,update,draw,start,walk,size,world,get active(){return time>0;}};
}
