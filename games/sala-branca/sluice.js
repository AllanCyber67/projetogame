import {nearAim} from './interaction.js';
import {beacon} from './atrium-finish.js';
import * as T from '../novo-jogo/vendor/three.module.js';
import {arrivalZ,pieces} from './room.js';


const travel=4.95, inset=2.97, half=14;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));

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
  const clouds=Array.from({length:104},()=>{
    const sprite=new T.Sprite(new T.SpriteMaterial({map,color:0xa9a49b,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    site.add(sprite);
    return sprite;
  });
  const grit=new T.BufferAttribute(new Float32Array(240*3),3);
  const dust=new T.Points(new T.BufferGeometry().setAttribute('position',grit),
    new T.PointsMaterial({size:.021,color:0xd8cbb4,transparent:true,depthWrite:false}));
  dust.frustumCulled=false;
  site.add(dust);
  function fall(time,gap,power) {
    dust.visible=power>0;
    if(!dust.visible) return;
    dust.material.opacity=.57*power;
    for(let i=0;i<grit.count;i++) {
      const t=(time*.36+i*.618)%1;
      const end=i%2?1:-1;
      grit.setXYZ(i,52+end*(14.1+t*Math.sin(i)*.85),26.94-27*t*t,
        Math.sin(i*83)*(gap+.45)+.21*Math.cos(time+i));
    }
    grit.needsUpdate=true;
  }
  function cloud(m,i,time,gap,power) {
    m.visible=power>0;
    if(!m.visible) return;
    const high=i>=44;
    const age=(time*(high ? .22 : .43)+i*.618)%1;
    if(high) {
      const end=i%2?1:-1;
      m.position.set(52+end*(14.19+.6*age),26.7-25*age*age,
        Math.sin(i*71)*(gap+.45)+.27*Math.sin(time+i));
      m.scale.set(1.5+age*2.6,2+age*5,1);
      m.material.rotation=.27*Math.sin(time+i);
      m.material.opacity=power*.18*Math.sin(Math.PI*age);
      return;
    }
    m.position.set(38.2+27.6*((i*.75487)%1)+.36*Math.sin(time+i),.06+age*1.85,
      (i%2?1:-1)*(gap-.26-age*.94));
    m.scale.setScalar(1.4+age*2.5);
    m.material.rotation=i+time*.31*(i%2?1:-1);
    m.material.opacity=power*.18*Math.sin(Math.PI*age);
  }
  return (time,gap,power)=>{
    fall(time,gap,power);
    clouds.forEach((m,i)=>cloud(m,i,time,gap,power));
  };
}

// O vão central e os dois nichos ficam livres mesmo com a prensa travada.
export function createSluice(site,camera,sound=()=>{}) {
  const cube=new T.BoxGeometry();
  const paints=new Map();
  function part(parent,x,y,z,w,h,d,color) {
    if(!paints.has(color)) paints.set(color,new T.MeshStandardMaterial({color,roughness:1,metalness:0}));
    const m=new T.Mesh(cube,paints.get(color));
    m.position.set(x,y,z);
    m.scale.set(w,h,d);
    parent.add(m);
    return m;
  }
  const iron=0x414749,black=0x1b2023,rim=0x969589,brass=0xba813e;
  // Sem reflexo especular ou troca de material ao encostar as folhas.
  const steel=new T.MeshBasicMaterial({color:0x54575a});
  function axle(parent,x,y,z,r,length,paint) {
    const mesh=new T.Mesh(new T.CylinderGeometry(r,r,length,24),new T.MeshStandardMaterial({color:paint,roughness:.82}));
    mesh.rotation.x=Math.PI/2;
    mesh.position.set(x,y,z);
    parent.add(mesh);
    return mesh;
  }
  const sides=[-1,1].map(sign=>{
    const panel=new T.Group(), arm=new T.Group(), wall=new T.Group();
    site.add(panel,wall);
    panel.position.set(35.58,0,sign*4.18);
    part(panel,0,.055,0,.82,.11,.74,black);
    part(panel,0,.135,0,.69,.055,.62,iron);
    part(panel,0,.56,0,.41,.82,.46,iron);
    for(const z of [-.15,0,.15]) part(panel,-.212,.54,z,.016,.61,.033,black);
    part(panel,0,.89,0,.59,.1,.66,black);
    const casing=part(panel,0,1.12,0,.61,.52,.72,iron);
    casing.rotation.z=-.12;
    const bezel=part(panel,-.308,1.158,0,.045,.457,.665,rim);
    bezel.rotation.z=-.12;
    part(panel,-.367,1.15,0,.09,.41,.38,black);
    arm.position.set(-.435,1.15,0);
    panel.add(arm);
    axle(panel,-.435,1.15,0,.093,.5,iron);
    for(const side of [-1,1]) {
      axle(panel,-.435,1.15,side*.245,.061,.04,brass);
      part(arm,-.15,0,side*.115,.318,.05,.035,rim);
      for(const y of [.995,1.32]) {
        const screw=axle(panel,y>1.1?-.334:-.374,y,side*.29,.017,.026,black);
        screw.rotation.set(0,0,Math.PI/2);
      }
      axle(arm,-.313,0,side*.215,.061,.028,black);
    }
    const grip=axle(arm,-.313,0,0,.056,.415,brass);
    const outline=new T.Mesh(grip.geometry,new T.MeshBasicMaterial({color:0xffffff,side:T.BackSide}));
    outline.scale.set(1.12,1.036,1.12);
    grip.add(outline);
    outline.visible=false;
    const lamp=part(panel,-.36,1.15,.28,.034,.131,.046,black);
    lamp.material=lamp.material.clone();

    wall.position.x=52;
    part(wall,0,13.5,sign*1.5,2*(half-1.2),27,3,iron).material=steel;
    // Duas nervuras de seção arredondada junto ao piso.
    for(const h of [.21,.32]) {
      const rail=new T.Mesh(new T.CylinderGeometry(.031,.031,25.6,12),paints.get(black));
      rail.rotation.z=Math.PI/2;
      rail.position.set(0,h,-sign*.012);
      wall.add(rail);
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
    }
    const solid={x:52,left:38,right:66,width:28,depth:3,thickness:27,top:27,slope:0,shell:true,display:true};
    const corners=[38,64.8].map(left=>({...solid,left,right:left+1.2,x:left+.6,width:1.2}));
    pieces.push(solid,...corners);
    const faces=wall.children.map(mesh=>{
      const base=mesh.material.color.clone();
      mesh.material=new T.MeshBasicMaterial({color:base});
      return {mesh,base};
    });
    return {sign,panel,wall,solid,corners,arm,outline,lamp,faces};
  });
  // Uma chapa só, com faixas no material, sem planos coplanares.
  const deck=site.getObjectByName('pressDeck') || part(site,52,-.5,0,28,1,6,iron);
  const seal={value:0};
  deck.material=steel.clone();
  deck.material.color.setHex(0x555550);
  deck.material.onBeforeCompile=shader=>{
    shader.uniforms.seal=seal;
    shader.vertexShader='varying vec3 plate;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nplate=position*vec3(28.,1.,6.);');
    shader.fragmentShader='uniform float seal; varying vec3 plate;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 edge=abs(plate.xz);
      float light=(.035+.38*pow(edge.x/14.,5.))*(1.-.994*seal);
      float band=smoothstep(2.35,2.4,edge.y);
      vec3 paint=mix(vec3(.18),vec3(.041),band);
      if(abs(edge.y-2.35)<.018) paint=vec3(.38,.24,.09);
      outgoingLight=paint*light*(1.-.86*smoothstep(2.4,3.,edge.y));
      #include <opaque_fragment>
    `);
  };
  const gasket=part(site,52,13.49,0,27.1,27.1,1.14,black);
  gasket.material=new T.MeshBasicMaterial({color:0x030405});
  const props=site.userData.props;
  const smoke=vapor(site);
  const signal=new T.MeshBasicMaterial({color:0x222222});
  for(const sign of [-1,1]) {
    part(site,119.35,5,sign*10.52,.23,2.8,.48,black);
    part(site,119.22,5,sign*10.52,.06,2.56,.27,rim).material=signal;
    part(site,68.08,3.5,sign*3.55,.12,1.7,.22,rim).material=signal;
  }
  // O halo e os arcos elétricos acompanham a mesma fonte que ilumina o concreto.
  const pixels=new Uint8Array(64*64*4);
  for(let i=0;i<4096;i++) {
    const r=Math.hypot(i%64-32,(i>>6)-32)/32;
    pixels.set([255,255,255,255*Math.max(0,1-r)**3],4*i);
  }
  const map=new T.DataTexture(pixels,64,64);
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  const glow=new T.SpriteMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  const lamps=[];
  for(const sign of [-1,1]) {
    for(const [x,y,z] of [[68.19,3.5,sign*3.55],[119.1,5,sign*10.52]]) {
      const halo=new T.Sprite(glow);
      halo.position.set(x,y,z);
      halo.scale.set(5,7,1);
      site.add(halo);
      lamps.push(halo.position);
    }
  }
  const sparks=new T.BufferAttribute(new Float32Array(4*18*6),3);
  const arc=new T.LineSegments(new T.BufferGeometry().setAttribute('position',sparks),
    new T.LineBasicMaterial({color:0xffdd91,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  arc.frustumCulled=false;
  site.add(arc);
  let age=1,lit=false;
  function emergency(dt) {
    const elapsed=5-remaining;
    const phase=elapsed%1.66;
    const on=remaining>1e-6 && (remaining<.85 ? remaining%.34>.13 :
      phase<.38 || (phase>.61 && phase<.81) || (phase>1.17 && phase<1.39));
    if(on!==lit) {
      if(on) sound('relay');
      else if(remaining<.85) {age=0;sound('short');}
      lit=on;
    }
    if(remaining>0 && Math.floor(elapsed*4)>Math.floor((elapsed-dt)*4)) sound('hum',elapsed);
    beacon.value=on ? .96+.04*Math.sin(time*49) : beacon.value*Math.exp(-16*dt);
    glow.opacity=.6*beacon.value;
    signal.color.setScalar(.009+beacon.value);
    age+=dt;
    arc.visible=age<.56;
    if(!arc.visible) return;
    arc.material.opacity=1-age/.56;
    for(let i=0;i<sparks.count;i++) {
      const lamp=lamps[Math.floor(i/36)];
      const seed=Math.floor(i/2)*17.37;
      const t=age*(i%2?1:.87);
      sparks.setXYZ(i,lamp.x+(lamp.x<90?1:-1)*t*(2+Math.cos(seed)),
        lamp.y-.6+t*2.8*Math.sin(seed)-7*t*t,lamp.z+t*3.5*Math.cos(seed*4));
    }
    sparks.needsUpdate=true;
  }
  let state,progress,time,remaining,tail,wait,pulse;
  // Só as quinas avançam meio metro além da chapa principal.
  function clearance(corner) {
    return Math.max(0,inset*(1-progress)-(corner ? .5 : 0));
  }
  function sync(dt) {
    seal.value=clamp((progress-.7)/.3,0,1);
    gasket.visible=progress===1;
    emergency(dt);
    const gap=inset*(1-progress);
    for(const s of sides) {
      s.wall.position.z=s.sign*gap;
      for(const {mesh,base} of s.faces) {
        const ambient=.025+.028*(1-seal.value);
        mesh.material.color.copy(base).multiplyScalar(ambient);
      }
      for(const b of [s.solid,...s.corners]) {
        b.back=arrivalZ+s.sign*clearance(b!==s.solid)-(s.sign<0?3:0);
        b.front=b.back+3;
      }
      if(s.on) s.age=Math.min(.36,s.age+dt);
      const t=s.age/.36;
      s.arm.rotation.z=-.78+1.56*t*t*(3-2*t)+.09*Math.sin(Math.PI*t*3)*t;
      s.lamp.material.emissive.setHex(s.on?0xffaa32:0x261502);
    }
    const moving=state==='closing'||state==='opening';
    smoke(time,gap,moving?Math.min(1,time*2):Math.min(1,tail));
  }
  function reset() {
    props?.reset();
    beacon.value=0;age=1;lit=false;
    state='ready';progress=time=remaining=tail=0;wait=pulse=0;
    for(const s of sides) {s.on=false;s.age=0;s.arm.rotation.z=-.78;}
    sync(0);
  }
  reset();
  const ray=new T.Raycaster(),bounds=new T.Box3(),center=new T.Vector3();
  ray.far=2.75;
  function focus(press=false) {
    camera.updateMatrixWorld();
    ray.setFromCamera({x:0,y:0},camera);
    let selected;
    for(const s of sides) {
      s.outline.visible=false;
      if(state==='ready' && !s.on && camera.position.x<35.58 && camera.position.x>31 &&
         (ray.intersectObject(s.panel,true).length || nearAim(ray.ray,bounds.setFromObject(s.panel).getCenter(center),2.75)<Infinity)) selected=s;
    }
    if(!selected) return false;
    if(!press) selected.outline.visible=true;
    else {
      selected.on=true;
      sound('lever');
      if(sides.every(s=>s.on)) {state='closing';time=0;sound('motor');}
    }
    return true;
  }
  function step(p,dt) {
    time+=dt;
    pulse=Math.max(0,pulse-dt);
    if(state==='sealed') {
      if(remaining>0) {
        remaining=Math.max(0,remaining-dt);
        if(remaining<1e-6) {
          remaining=0;
          wait=3.5;
          pulse=.32;
          sound('fieldOff');
        }
      } else {
        wait-=dt;
        if(wait<1e-6) {
          remaining=5;
          pulse=.85;
          sound('fieldOn');
        }
      }
    }
    tail=Math.max(0,tail-dt);

    if(state==='closing') {
      const phase=clamp((time-.65)/travel,0,1);
      progress=.18*phase+ .82*phase**4.2;
      if(time>.65 && Math.floor(time*6)>Math.floor((time-dt)*6)) sound('grind',phase);
      const gap=clearance(Math.abs(p.x-52)>12.48);
      if(p.x>37.68 && p.x<66.32 && Math.abs(p.z-arrivalZ)+.32>gap) {
        if(gap<=.32 || p.climb) {state='opening';sound('doors');}
        else p.z=arrivalZ+clamp(p.z-arrivalZ,.32-gap,gap-.32);
      }
      if(progress===1) {
        state=p.x>=66.32 && p.y>=-3?'sealed':'opening';
        wait=1.8;
        tail=1.6;

        sound('lock');
      }
    } else if(state==='opening') {
      progress=Math.max(0,progress-dt/2.5);
      if(!progress) reset();
    }
    sync(dt);
    props?.step(p,dt,remaining>0);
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
  return {step,view,reset,activeAt,press:()=>focus(true),get state(){return state;},get clock(){return time;},
    get flux(){return pulse+(remaining>0 ? .15 : 0);}};
}
