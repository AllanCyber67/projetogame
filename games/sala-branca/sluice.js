import * as T from '../novo-jogo/vendor/three.module.js';
import {arrivalZ,pieces} from './room.js';
import {contact} from './footprint.js';

const travel=6.4, inset=3, half=14;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));

// O vão central e os dois nichos ficam livres mesmo com a prensa travada.
export function createSluice(site,camera,sound=()=>{}) {
  const cube=new T.BoxGeometry();
  const paints=new Map();
  function part(parent,x,y,z,w,h,d,color) {
    if(!paints.has(color)) paints.set(color,new T.MeshStandardMaterial({color,roughness:.52,metalness:.28}));
    const m=new T.Mesh(cube,paints.get(color));
    m.position.set(x,y,z);
    m.scale.set(w,h,d);
    parent.add(m);
    return m;
  }
  const iron=0x414749,black=0x1b2023,rim=0x969589,brass=0xba813e;
  const sides=[-1,1].map(sign=>{
    const panel=new T.Group(), arm=new T.Group(), wall=new T.Group();
    site.add(panel,wall);
    panel.position.set(35.58,0,sign*4.18);
    part(panel,0,.08,0,.84,.16,.76,black);
    part(panel,0,.55,0,.49,.92,.52,iron);
    part(panel,0,.54,0,.51,.73,.32,black);
    part(panel,0,1.11,0,.72,.55,.76,iron);
    part(panel,-.36,1.11,0,.035,.48,.69,rim);
    part(panel,-.39,1.11,0,.04,.42,.33,black);
    for(const s of [-1,1]) {
      part(panel,-.41,1.11,s*.19,.065,.44,.025,iron);
      for(const h of [.94,1.28]) part(panel,-.39,h,s*.29,.04,.036,.036,black);
    }
    arm.position.set(-.41,1.11,0);
    panel.add(arm);
    part(arm,-.16,0,0,.34,.06,.072,rim);
    const grip=part(arm,-.34,0,0,.1,.105,.43,brass);
    const outline=new T.LineSegments(new T.EdgesGeometry(cube),new T.LineBasicMaterial({color:0xffffff}));
    outline.scale.setScalar(1.045);
    grip.add(outline);
    outline.visible=false;
    const lamp=part(panel,-.392,1.11,.26,.024,.105,.052,black);
    lamp.material=lamp.material.clone();

    wall.position.x=52;
    part(wall,0,13.5,sign*1.5,2*half,27,3,iron);
    for(let i=-3;i<=3;i++) {
      part(wall,i*3.8,13.5,-sign*.012,3.72,26.7,.024,0x53595a);
      part(wall,i*3.8,1.1,-sign*.03,3.6,.085,.026,black);
    }
    for(const end of [-1,1]) {
      part(wall,end*13.65,13.5,-sign*.03,.61,27,.06,black);
      part(wall,end*13.31,13.5,-sign*.05,.085,27,.1,rim);
      for(const offset of [.23,.36,2.75]) part(wall,end*14.012,13.5,sign*offset,.024,27,.065,rim);
      part(wall,end*14.01,13.5,sign*1.55,.02,26.8,2.1,0x51585a);
      const teeth=new T.InstancedMesh(cube,paints.get(rim),54);
      for(let j=0;j<54;j++) {
        const matrix=new T.Matrix4().makeScale(.54,.23,.21);
        matrix.setPosition(end*13.78,.125+j*.5+(sign>0?.25:0),-sign*.055);
        teeth.setMatrixAt(j,matrix);
      }
      wall.add(teeth);
      part(site,52+end*14.15,.001,0,.26,.002,6,iron);
      part(site,52+end*14.15,.002,0,.035,.0025,6,rim);
    }
    part(site,52,.001,sign*2.75,28,.002,.32,black);
    part(site,52,.002,sign*2.61,28,.002,.025,brass);
    const solid={x:52,left:38,right:66,width:28,depth:3,thickness:27,top:27,slope:0,shell:true,display:true};
    pieces.push(solid);
    return {sign,panel,wall,solid,arm,outline,lamp};
  });
  const xyz=new T.BufferAttribute(new Float32Array(360*3),3);
  const dust=new T.Points(new T.BufferGeometry().setAttribute('position',xyz),
    new T.PointsMaterial({color:0xd4c7ad,size:.047,transparent:true,depthWrite:false}));
  site.add(dust);
  dust.frustumCulled=false;
  let state,progress,time,flight;
  function sync(dt) {
    const gap=inset*(1-progress);
    for(const s of sides) {
      s.wall.position.z=s.sign*(gap+.16*gap/inset);
      s.solid.back=arrivalZ+s.sign*gap-(s.sign<0?3:0);
      s.solid.front=s.solid.back+3;
      s.arm.rotation.z+=((s.on?.78:-.78)-s.arm.rotation.z)*(1-Math.exp(-14*dt));
      s.lamp.material.emissive.setHex(s.on?0xffaa32:0x261502);
    }
    dust.visible=state==='closing'||state==='opening';
    if(!dust.visible) return;
    dust.material.opacity=.58*Math.min(1,time*4);
    for(let i=0;i<xyz.count;i++) {
      const t=(time*.49+i*.618)%1;
      xyz.setXYZ(i,38.1+27.8*((i*.75487)%1),.03+t*(1.2+Math.sin(i*5)),(i%2?1:-1)*(gap-t*.85));
    }
    xyz.needsUpdate=true;
  }
  function reset() {
    state='ready';progress=time=0;flight=null;
    for(const s of sides) {s.on=false;s.arm.rotation.z=-.78;}
    sync(0);
  }
  reset();
  const ray=new T.Raycaster();
  ray.far=2.75;
  function focus(press=false) {
    camera.updateMatrixWorld();
    ray.setFromCamera({x:0,y:0},camera);
    let selected;
    for(const s of sides) {
      s.outline.visible=false;
      if(state==='ready' && !s.on && camera.position.x<35.58 && ray.intersectObject(s.panel,true).length) selected=s;
    }
    if(!selected) return false;
    if(!press) selected.outline.visible=true;
    else {
      selected.on=true;
      sound('call');
      if(sides.every(s=>s.on)) {state='closing';time=0;sound('motor');}
    }
    return true;
  }
  function step(p,dt) {
    time+=dt;
    if(state==='closing') {
      if(Math.floor(time/2.1)>Math.floor((time-dt)/2.1)) sound('motor');
      progress=clamp((time-.65)/travel,0,1);
      const gap=inset*(1-progress);
      if(p.x>37.68 && p.x<66.32 && Math.abs(p.z-arrivalZ)+.32>gap) {
        if(gap<=.32 || p.climb) {state='opening';sound('doors');}
        else p.z=arrivalZ+clamp(p.z-arrivalZ,.32-gap,gap-.32);
      }
      if(progress===1) {
        state=p.x>=66.32 && p.y>=-3?'sealed':'opening';
        sound('doors');
      }
    } else if(state==='opening') {
      progress=Math.max(0,progress-dt/2.5);
      if(!progress) reset();
    }
    sync(dt);
  }
  function view() {
    focus();
    if(dust.visible) {
      const a=.017*Math.min(1,time*3);
      camera.position.y+=a*(Math.sin(time*43)+.43*Math.sin(time*71));
      camera.rotation.z+=a*.34*Math.sin(time*32);
    }
  }
  // Propulsão nos três eixos com inércia. Cada eixo para no primeiro contato.
  function drift(p,input,dt) {
    if(state!=='sealed'||p.x<66.32||Math.abs(p.z-arrivalZ)>44) return false;
    if(!flight) {
      const m=p.momentum;
      flight={x:m?m.x*m.speed:0,z:m?m.z*m.speed:0,y:1.65};
      p.slide=p.slideCarry=p.impact=p.climb=p.momentum=p.airMotion=null;
      p.grounded=p.jumping=false;
      p.boostedLaunch=false;
      p.sprintTime=p.bend=p.stride=0;
      p.height=1.65;
    }
    const length=Math.max(1,Math.hypot(input.x,input.y,input.z));
    for(const axis of ['x','z','y']) {
      const thrust=input[axis]/length;
      flight[axis]+=((input.run?10:6)*thrust-flight[axis])*(1-Math.exp(-(thrust?3:.95)*dt));
      const old=p[axis];
      p[axis]+=flight[axis]*dt;
      if(p.y>63 || p.y< -25 || pieces.some(b=>{
        const h=contact(b,p.x,p.z);
        return h && h.floor>p.y+1e-7 && h.ceiling<p.y+p.height-1e-7;
      })) {
        p[axis]=old;
        flight[axis]=0;
      }
    }
    p.eye=p.y+1.53;
    p.velocity=flight.y;
    p.speed=Math.hypot(flight.x,flight.z);
    return true;
  }
  return {step,view,reset,drift,press:()=>focus(true),get state(){return state;}};
}
