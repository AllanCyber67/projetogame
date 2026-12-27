import * as T from '../novo-jogo/vendor/three.module.js';
import {arrivalZ,pieces} from './room.js';
import {fieldPulse} from './atrium-finish.js';

const travel=6.4, inset=3, half=14;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));

// Chapa estampada com rebites, juntas e relevos alternados.
function plateMap() {
  const n=256,data=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
    const a=x%32-16,b=y%32-16;
    const flip=((x>>5)+(y>>5))%2?1:-1;
    const u=a+flip*b,v=a-flip*b;
    const edge=Math.min(x,y,n-1-x,n-1-y);
    const bolt=Math.hypot(Math.min(x,n-x)-11,Math.min(y,n-y)-11);
    let c=88+Math.random()*21;
    if(edge<3) c=25;
    else if(edge<5) c=145;
    else if(bolt<6) c=bolt>4?26:145;
    else if(edge>17 && Math.abs(u)+4*Math.abs(v)<19) c+=v>0?62:-40;
    data.set([c,c+2,c+3,255],4*(y*n+x));
  }
  const tex=new T.DataTexture(data,n,n);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.generateMipmaps=true;
  tex.minFilter=T.LinearMipMapLinearFilter;
  tex.magFilter=T.LinearFilter;
  tex.needsUpdate=true;
  return tex;
}

// Nuvens translúcidas com bordas irregulares, iluminadas pelo pó claro.
function vapor(site) {
  const n=128,data=new Uint8Array(n*n*4);
  for(let i=0;i<n*n;i++) {
    const x=(i%n-64)/64,y=((i>>7)-64)/64;
    let d=1-Math.hypot(x,y);
    for(let f=5;f<90;f*=2) d+=Math.sin(x*f+Math.sin(y*f))*Math.cos(y*f-x)/f;
    data.set([255,255,255,255*clamp(d,0,1)**1.65],i*4);
  }
  const map=new T.DataTexture(data,n,n);
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  const clouds=Array.from({length:64},()=>{
    const sprite=new T.Sprite(new T.SpriteMaterial({map,color:0xd3caba,transparent:true,depthWrite:false}));
    site.add(sprite);
    return sprite;
  });
  return (time,gap,power)=>clouds.forEach((m,i)=>{
    m.visible=power>0;
    if(!m.visible) return;
    const age=(time*.43+i*.618)%1;
    m.position.set(38.2+27.6*((i*.75487)%1)+.36*Math.sin(time+i),.06+age*1.85,
      (i%2?1:-1)*(gap-.26-age*.94));
    m.scale.setScalar(1.4+age*2.5);
    m.material.rotation=i+time*.31*(i%2?1:-1);
    m.material.opacity=power*.46*Math.sin(Math.PI*age);
  });
}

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
  const steel=plateMap();
  const deck=part(site,52,-.024,0,28,.05,5.2,iron);
  steel.repeat.set(20,4);
  deck.material=new T.MeshStandardMaterial({map:steel,bumpMap:steel,bumpScale:.018,
    color:0x86817a,metalness:.48,roughness:.59,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  for(const side of sides) {
    const lining=steel.clone();
    lining.repeat.set(2,15);
    for(const mesh of side.wall.children) if(mesh.scale.x===3.58) {
      mesh.material=deck.material.clone();
      mesh.material.map=mesh.material.bumpMap=lining;
    }
  }
  const smoke=vapor(site);
  const signal=new T.MeshBasicMaterial({color:0x222222});
  for(const sign of [-1,1]) {
    part(site,119.35,5,sign*10.52,.23,2.8,.48,black);
    part(site,119.22,5,sign*10.52,.06,2.56,.27,rim).material=signal;
    part(site,68.08,3.5,sign*3.55,.12,1.7,.22,rim).material=signal;
  }
  let state,progress,time,remaining,tail;
  // Só as quinas avançam meio metro além da chapa principal.
  function clearance(corner) {
    return Math.max(0,inset*(1-progress)-(corner ? .5 : 0));
  }
  function sync(dt) {
    const gap=inset*(1-progress);
    for(const s of sides) {
      s.wall.position.z=s.sign*gap;
      for(const b of [s.solid,...s.corners]) {
        b.back=arrivalZ+s.sign*clearance(b!==s.solid)-(s.sign<0?3:0);
        b.front=b.back+3;
      }
      s.arm.rotation.z+=((s.on?.78:-.78)-s.arm.rotation.z)*(1-Math.exp(-14*dt));
      s.lamp.material.emissive.setHex(s.on?0xffaa32:0x261502);
    }
    const moving=state==='closing'||state==='opening';
    smoke(time,gap,moving?Math.min(1,time*2):Math.min(1,tail));
    const flash=remaining>1e-6 && (remaining>1.2 || Math.floor(remaining*9)%2===0);
    signal.color.setHex(flash?0xffffff:0x24282a);
  }
  function reset() {
    state='ready';progress=time=remaining=tail=0;fieldPulse.value=0;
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
    remaining=Math.max(0,remaining-dt);
    tail=Math.max(0,tail-dt);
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
        remaining=state==='sealed'?5:0;
        tail=1.6;
        fieldPulse.value=remaining ? .65 : 0;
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
    if(tail>1.1) {
      const kick=(tail-1.1)*.065;
      camera.rotation.z+=kick*Math.sin(time*55);
      camera.position.y+=kick*Math.sin(time*87);
    }
    if(state==='closing'||state==='opening') {
      const a=(.006+.019*progress)*Math.min(1,time*3);
      camera.position.y+=a*(Math.sin(time*43)+.43*Math.sin(time*71));
      camera.rotation.z+=a*.34*Math.sin(time*32);
    }
  }

  function activeAt(p) {
    return remaining>1e-6 && p.x>=66.32 && Math.abs(p.z-arrivalZ)<44;
  }
  return {step,view,reset,activeAt,press:()=>focus(true),get state(){return state;}};
}
