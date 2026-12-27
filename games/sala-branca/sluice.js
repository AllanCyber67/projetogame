import * as T from '../novo-jogo/vendor/three.module.js';
import {arrivalZ,pieces} from './room.js';
import {fieldPulse} from './atrium-finish.js';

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
    part(wall,0,13.5,sign*1.5,2*(half-1.2),27,3,iron);
    for(let i=-3;i<=3;i++) {
      part(wall,i*3.65,13.5,-sign*.012,3.58,26.7,.024,0x53595a);
      part(wall,i*3.65,1.1,-sign*.03,3.5,.085,.026,black);
    }
    for(const end of [-1,1]) {
      // Trilhos recuados nas quinas. Cada cremalheira entra nos vãos da oposta.
      part(wall,end*13.4,13.5,sign*1.78,1.2,27,2.44,black);
      for(const offset of [.68,2.75]) part(wall,end*14.012,13.5,sign*offset,.024,27,.065,rim);
      part(wall,end*14.01,13.5,sign*1.68,.02,26.8,1.8,0x51585a);
      const tooth=new T.BoxGeometry(1.12,.84,1.06);
      const pos=tooth.attributes.position;
      for(let k=0;k<pos.count;k++) if(pos.getZ(k)*sign<0) {
        pos.setY(k,pos.getY(k)*.72);
        pos.setX(k,pos.getX(k)*.84);
      }
      tooth.computeVertexNormals();
      const teeth=new T.InstancedMesh(tooth,paints.get(rim),15);
      for(let j=0;j<15;j++) {
        const matrix=new T.Matrix4().makeTranslation(end*13.4,.45+j*1.8+(sign*end>0?.9:0),sign*.035);
        teeth.setMatrixAt(j,matrix);
      }
      wall.add(teeth);
      part(site,52+end*14.15,.001,0,.26,.002,6,iron);
      part(site,52+end*14.15,.002,0,.035,.0025,6,rim);
    }
    part(site,52,.001,sign*2.75,28,.002,.32,black);
    part(site,52,.002,sign*2.61,28,.002,.025,brass);
    const solid={x:52,left:38,right:66,width:28,depth:3,thickness:27,top:27,slope:0,shell:true,display:true};
    const corners=[38,64.8].map(left=>({...solid,left,right:left+1.2,x:left+.6,width:1.2}));
    pieces.push(solid,...corners);
    return {sign,panel,wall,solid,corners,arm,outline,lamp};
  });
  const xyz=new T.BufferAttribute(new Float32Array(360*3),3);
  const dust=new T.Points(new T.BufferGeometry().setAttribute('position',xyz),
    new T.PointsMaterial({color:0xd4c7ad,size:.047,transparent:true,depthWrite:false}));
  site.add(dust);
  dust.frustumCulled=false;
  let state,progress,time;
  // Só as quinas avançam meio metro além da chapa principal.
  function clearance(corner) {
    return Math.max(0,(inset+.5)*(1-progress)-(corner?.5:0));
  }
  function sync(dt) {
    const gap=inset*(1-progress);
    for(const s of sides) {
      s.wall.position.z=s.sign*(gap+.50*gap/inset);
      for(const b of [s.solid,...s.corners]) {
        b.back=arrivalZ+s.sign*clearance(b!==s.solid)-(s.sign<0?3:0);
        b.front=b.back+3;
      }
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
    state='ready';progress=time=0;fieldPulse.value=0;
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
    fieldPulse.value=Math.max(0,fieldPulse.value-dt);
    if(state==='closing') {
      const phase=clamp((time-.65)/travel,0,1);
      progress=phase*phase;
      if(time>.65 && Math.floor(time*6)>Math.floor((time-dt)*6)) sound('grind',phase);
      const gap=clearance(Math.abs(p.x-52)>12.48);
      if(p.x>37.68 && p.x<66.32 && Math.abs(p.z-arrivalZ)+.32>gap) {
        if(gap<=.32 || p.climb) {state='opening';sound('doors');}
        else p.z=arrivalZ+clamp(p.z-arrivalZ,.32-gap,gap-.32);
      }
      if(progress===1) {
        state=p.x>=66.32 && p.y>=-3?'sealed':'opening';
        fieldPulse.value=state==='sealed'?.65:0;
        sound('lock');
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
      const a=(.006+.019*progress)*Math.min(1,time*3);
      camera.position.y+=a*(Math.sin(time*43)+.43*Math.sin(time*71));
      camera.rotation.z+=a*.34*Math.sin(time*32);
    }
  }

  function activeAt(p) {
    return state==='sealed' && p.x>=66.32 && Math.abs(p.z-arrivalZ)<44;
  }
  return {step,view,reset,activeAt,press:()=>focus(true),get state(){return state;}};
}
