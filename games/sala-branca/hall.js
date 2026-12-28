import * as T from '../novo-jogo/vendor/three.module.js';
import {table,areca,paintings} from "./atelier.js";
import {undersides,parapets,sofaStart,sofaEnd,stalls,loungePlants,hallCenter,hallShell,hallDoors,hallPlants,hallHeight,waitingSeats,hallColumns,deskEdge,deskEnds,seatExtent} from './room.js';
import {finishes} from './atrium-finish.js';

import {station} from './campaign-lift.js?v=loop1';
import {bindLeaf,pushLeaf} from './doors.js';
import {box as detail} from './pistol.js';

// Tapete com trama e frisos que acompanham os quatro chanfros do salão.
function rug() {
  const canvas=document.createElement('canvas');
  canvas.width=1800;
  canvas.height=1900;
  const ctx=canvas.getContext('2d');
  ctx.scale(100,100);
  ctx.translate(9,9);
  ctx.fillStyle='#174340';
  ctx.fillRect(-9,-9,18,19);
  function border(inset,width,color) {
    const r=9-inset,s=6-inset*(Math.SQRT2-1);
    ctx.beginPath();
    for(const [x,y] of [[r,s],[s,r],[-s,r],[-r,s],[-r,-s],[-s,-r],[s,-r],[r,-s]]) ctx.lineTo(x,y);
    ctx.closePath();
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.stroke();
  }
  border(.58,.76,'#102d31');
  border(.23,.035,'#c29c65');
  border(.35,.025,'#89a69a');
  border(.81,.025,'#89a69a');
  border(.94,.045,'#c29c65');
  border(1.08,.02,'#be9165');
  ctx.setLineDash([.06,.07]);
  border(.58,.17,'#b19261');
  ctx.setLineDash([]);
  for(let j=-12;j<=12;j++) for(let i=-12;i<=12;i++) {
    const x=i*.66,y=j*.66;
    if(Math.max(Math.abs(x),Math.abs(y))>7.7 || Math.abs(x)+Math.abs(y)>13) continue;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(Math.PI/4);
    ctx.strokeStyle=(i+j)%2?'#28514b':'#204944';
    ctx.lineWidth=.018;
    ctx.strokeRect(-.12,-.12,.24,.24);
    ctx.restore();
  }
  const pixels=ctx.getImageData(0,0,1800,1900);
  let seed=571;
  for(let i=0;i<pixels.data.length;i+=4) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const fiber=(seed/4294967296-.5)*31+((i/4)%2?4:-4);
    for(let c=0;c<3;c++) pixels.data[i+c]+=fiber;
  }
  ctx.putImageData(pixels,0,0);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=8;
  return new T.MeshStandardMaterial({map,roughness:1});
}

function limestone() {
  const material=new T.MeshStandardMaterial({color:0xc0af91,roughness:.53});
  material.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 stone;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nstone=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=`varying vec3 stone;
      float grains(vec2 p) {
        vec2 f=fract(p);
        f=f*f*(3.-2.*f);
        vec4 a=dot(floor(p),vec2(53.7,177.3))+vec4(0.,53.7,177.3,231.);
        vec4 b=fract(sin(a)*4183.);
        return mix(mix(b.x,b.y,f.x),mix(b.z,b.w,f.x),f.y);
      }
    `+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 st=vec2(stone.z+.37*stone.y,stone.x+.8*stone.y);
      float cloud=grains(st*3.)+.48*grains(st*12.)+.26*grains(st*46.);
      float vein=abs(sin(3.7*st.x+st.y+4.*cloud));
      diffuseColor.rgb*=.83+.19*cloud+.10*grains(st*138.)-.12*(1.-smoothstep(.0,.12,vein));
    `);
  };
  return material;
}

export function createHall(scene,solids,tree) {
  const site=new T.Group();
  site.position.z=hallCenter;
  scene.add(site);
  const finish=finishes(site.position.z,true);
  const materials={
    porcelain:new T.MeshStandardMaterial({color:0xf1ece0}),
    partition:new T.MeshStandardMaterial({color:0x506161}),
    carpet:rug(),marble:limestone(),
    nickel:new T.MeshStandardMaterial({color:0x989287,metalness:.32,roughness:.32}),
    walnut:new T.MeshStandardMaterial({color:0x573321}),

    bench:finish(0x9f9887,true),wall:finish(0xb4a78f,true),floor:finish(0x686962,true),ceiling:finish(0x958b78,true),
    trim:new T.MeshStandardMaterial({color:0x514c42,roughness:.85}),
    lamp:new T.MeshBasicMaterial({color:0xffefc9})
  };
  const cube=new T.BoxGeometry();
  function box(x,y,z,w,h,d,paint) {
    const mesh=new T.Mesh(cube,materials[paint]);
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    site.add(mesh);
    if(paint==='trim') solids.push(mesh);
    return mesh;
  }
  for(const paint of new Set(hallShell.map(p=>p.paint))) {
    const parts=hallShell.filter(p=>p.paint===paint);
    const batch=new T.InstancedMesh(cube,materials[paint],parts.length);
    parts.forEach(({x,y,z,w,h,d},i)=>batch.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z)));
    site.add(batch);
  }
  for(const {x,y,z,w,d,riseX,riseZ,thickness=1.22} of [...parapets,...undersides]) {
    const geo=new T.BoxGeometry(w,thickness,d);
    geo.applyMatrix4(new T.Matrix4().makeShear(riseX,0,0,0,0,riseZ));
    const mesh=new T.Mesh(geo,materials.bench);
    mesh.position.set(x,y,z);
    site.add(mesh);
  }
  for(const s of [-1,1]) {
    if(s>0) box(6,.095,7.987,84,.19,.024,'trim');
    const end=new T.Group();
    end.rotation.y=Math.PI;
    end.position.set(12,0,0);
    site.add(end);
    station(end,s*5.3,true,solids);
    box(-35.94,1.61,s*1.81,.12,3.22,.22,'trim');
  }
  box(-35.94,3.32,0,.12,.22,3.84,'trim');
  for(let x=-30;x<48;x+=12) {
    box(x,hallHeight-.04,0,.68,.08,15.96,'trim');
    box(x,hallHeight-.09,0,.34,.02,13.8,'lamp');
  }
  for(const [x,z] of hallPlants) {
    const plant=tree.clone();
    plant.position.set(x,0,z);
    plant.rotation.y=x*.6;
    site.add(plant);
  }
  // O eixo vertical da extrusão é Y. O desenho em planta usa X e Z.
  function slab(points,y,h,paint,bevel=0) {
    const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)));
    const geometry=new T.ExtrudeGeometry(shape,{depth:h-2*bevel,bevelEnabled:!!bevel,
      bevelSize:bevel,bevelThickness:bevel,bevelSegments:3});
    geometry.rotateX(-Math.PI/2);
    const mesh=new T.Mesh(geometry,materials[paint]);
    mesh.position.y=y+bevel;
    site.add(mesh);
    return mesh;
  }
  const seat=[];
  for(const side of [-1,1]) {
    for(let i=0;i<=20;i++) {
      const d=side<0?i/20:1-i/20;
      const depth=.48+.48*Math.sin(d*Math.PI/2);
      seat.push([side*(seatExtent(depth)-.035),8-depth+.035]);
    }
  }
  seat.unshift([-8.365,7.99]);
  seat.push([8.365,7.99]);
  for(const x of waitingSeats) slab(seat,.34,.21,'bench',.035).position.x=x;
  for(const {x,side,width,base,top} of hallColumns) {
    const profile=new T.Shape([[0,0],[base,0],[top,hallHeight],[0,hallHeight]]
      .map(([u,y])=>new T.Vector2(u,y)));
    const geometry=new T.ExtrudeGeometry(profile,{depth:width,bevelEnabled:false});
    // As normais e a projeção do concreto precisam usar os mesmos eixos da sala.
    geometry.rotateY(side*Math.PI/2);
    const pillar=new T.Mesh(geometry,materials.bench);
    pillar.position.set(x-side*width/2,0,side*8);
    site.add(pillar);
    solids.push(pillar);
  }
  function counter(y,h,paint,inset) {
    const points=[];
    for(const side of [-1,1]) {
      const end=deskEnds[side>0?1:0];
      const half=[[end,side*(2.9-inset)]];
      for(let i=0;i<=32;i++) {
        const z=.48+(2.42-inset)*Math.cos(i*Math.PI/64);
        half.push([deskEdge(z,false,inset),side*z]);
      }
      points.push(...(side<0?half:half.reverse()));
    }
    for(const side of [1,-1]) {
      const end=deskEnds[side>0?1:0];
      const half=[[end,side*(1.4+inset)]];
      for(let i=0;i<=32;i++) {
        const z=.48+(.92+inset)*Math.cos(i*Math.PI/64);
        half.push([deskEdge(z,true,inset),side*z]);
      }
      points.push(...(side>0?half:half.reverse()));
    }
    slab(points,y,h,paint);
  }
  counter(0,.11,'trim',.12);
  counter(.11,.67,'bench',.055);
  counter(.78,.04,'trim',.04);
  counter(.82,.09,'wall',0);
  for(const side of [-1,1]) {
    const pot=tree.clone();
    pot.position.set(43.55,.91,side*2.05);
    pot.rotation.y=side;
    pot.scale.setScalar(.32);
    site.add(pot);
  }
  // Arredondamento interno da passagem aberta.
  const corner=new T.Shape();
  corner.moveTo(0,0);
  corner.lineTo(.9,0);
  corner.absarc(.9,-.9,.9,Math.PI/2,Math.PI,false);
  corner.closePath();
  const arch=new T.ExtrudeGeometry(corner,{depth:6,bevelEnabled:false,curveSegments:20});
  for(const side of [-1,1]) {
    const mesh=new T.Mesh(arch,materials.wall);
    mesh.position.set(27+2.5*side,4.5,-14);
    mesh.scale.x=-side;
    site.add(mesh);
    solids.push(mesh);
    box(-13+side*5,10.95,-18,.31,.08,12,'lamp');
    box(7+side*3,4.95,-14.5,.22,.08,8,'lamp');
    for(let i=-2;i<=2;i++) box(32.5+side*7.96,i*10.24+1.8,-22,.08,.16,5,'lamp');
  }
  function round(x,y,z,r,h,paint) {
    const mesh=new T.Mesh(new T.CylinderGeometry(r,r,h,48),materials[paint]);
    mesh.position.set(x,y,z);
    site.add(mesh);
    return mesh;
  }
  for(const [x,z] of loungePlants) {
    const palm=(x+13)*(z+18)>0 ? areca(0):tree.clone();
    palm.position.set(x,0,z);
    palm.scale.setScalar(1.25);
    site.add(palm);
    const sx=Math.sign(x+13),sz=Math.sign(z+18);
    const pier=box(-13+sx*7.7,5.5,-18+sz*7.7,4.32,11,.56,'wall');
    pier.rotation.y=sx*sz*Math.PI/4;
    box(-13+sx*7.485,5.5,-18+sz*7.485,.07,8,.07,'lamp');
  }
  // Trama em escala local para acompanhar as curvas do estofado.
  function textile(color,scale) {
    const mat=new T.MeshStandardMaterial({color,roughness:1,side:T.DoubleSide});
    mat.onBeforeCompile=s=>{
      s.vertexShader='varying vec3 weave;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nweave=position;');
      s.fragmentShader='varying vec3 weave;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 q=weave*${scale.toFixed(1)};
        float thread=sin(q.x+q.z)*cos(q.y+q.z);
        float fleck=fract(sin(dot(floor(q),vec3(17.7,52.2,7.1)))*1317.);
        diffuseColor.rgb*=.96+(.17*thread+.21*(fleck-.5))/(1.+length(fwidth(q)));
      `);
    };
    mat.customProgramCacheKey=()=>String(scale);
    return mat;
  }
  materials.fabric=textile(0x843629,146);
  function arc(inner,outer,y,h,paint,start=sofaStart,end=sofaEnd) {
    const shape=new T.Shape();
    shape.absarc(0,0,outer,start,end,false);
    shape.absarc(0,0,inner,end,start,true);
    shape.closePath();
    const bevel=Math.min(.044,h*.35);
    const geo=new T.ExtrudeGeometry(shape,{depth:h-2*bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:5,curveSegments:36});
    geo.rotateX(-Math.PI/2);
    const mesh=new T.Mesh(geo,materials[paint]);
    mesh.position.set(-13,y+bevel,-18);
    solids.push(mesh);
    site.add(mesh);
  }
  arc(2.06,2.81,0,.18,'walnut');
  arc(2.02,2.84,.18,.04,'trim');
  arc(2.71,2.88,.22,.84,'walnut');
  const span=(sofaEnd-sofaStart)/12;
  for(let i=0;i<12;i++) {
    const start=sofaStart+i*span,end=start+span;
    arc(1.99,2.61,.22,.26,'fabric',start+.024,end-.024);
    arc(2.61,2.73,.48,.60,'fabric',start+.018,end-.018);
  }
  const pedestal=new T.Group();
  table(pedestal,0);
  pedestal.scale.set(1.5,1,1.5);
  pedestal.position.set(-13,0,-18);
  pedestal.children[3].material=textile(0x456460,52);
  site.add(pedestal);
  // Moldura única para o tríptico do ateliê.
  materials.brass=new T.MeshStandardMaterial({color:0xb0894d,roughness:.38});
  box(-13,4.72,-26.88,8.54,5.87,.22,'walnut');
  box(-13,4.72,-26.739,8.31,5.64,.072,'brass');
  box(-13,4.72,-26.684,8.13,5.46,.04,'walnut');
  const artwork=new T.Mesh(new T.PlaneGeometry(8,5.33),new T.MeshBasicMaterial({map:paintings}));
  artwork.position.set(-13,4.72,-26.65);
  site.add(artwork);
  // Caixotões octogonais concêntricos e nervuras radiais.
  for(const [r,h,y,paint] of [[8.55,.34,10.77,'bench'],[7.65,.17,10.52,'trim'],
    [7.31,.4,10.24,'bench'],[5.71,.08,10.0,'lamp'],[5.54,.22,9.86,'wall'],[3.24,.1,9.69,'brass'],[3.04,.16,9.55,'bench']]) {
    const mesh=new T.Mesh(new T.CylinderGeometry(r,r,h,8,1,false,Math.PI/8),materials[paint]);
    mesh.position.set(-13,y,-18);
    site.add(mesh);
  }
  for(let i=0;i<8;i++) {
    const a=i*Math.PI/4+Math.PI/8;
    box(-13+4.16*Math.cos(a),9.66,-18+4.16*Math.sin(a),2.72,.2,.13,'bench').rotation.y=-a;
  }
  const amber=new T.MeshStandardMaterial({color:0x914312,roughness:.2});
  const glass=new T.MeshStandardMaterial({color:0xf9edd9,transparent:true,opacity:.32,depthWrite:false,roughness:.14,side:T.DoubleSide});
  function lathe(x,z,profile,material) {
    const geometry=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),36);
    const mesh=new T.Mesh(geometry,material);
    mesh.position.set(x,.801,z);
    site.add(mesh);
  }
  lathe(-13,-18.16,[[0,0],[.084,0],[.095,.025],[.095,.26],[.082,.284],[.036,.312],[.032,.398],[0,.398]],amber);
  lathe(-13,-18.16,[[.096,.064],[.096,.214]],materials.walnut);
  for(const y of [.065,.204]) lathe(-13,-18.16,[[.097,y],[.097,y+.009]],materials.brass);
  round(-13,1.19,-18.16,.039,.054,'brass');
  for(const x of [-13.31,-12.69]) {
    lathe(x,-17.84,[[0,0],[.068,0],[.076,.16],[.069,.16],[.061,.018],[0,.018]],glass);
    lathe(x,-17.84,[[0,.02],[.062,.02],[.065,.077],[0,.077]],amber);
  }
  // Cuba única, suspensa e com um rasgo longitudinal de drenagem.
  function ledge(x,z,w,d,y,h,r,paint) {
    const shape=new T.Shape();
    for(const [u,v,a] of [[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]])
      shape.absarc(u*(w/2-r),v*(d/2-r),r,a*Math.PI/2,(a+1)*Math.PI/2,false);
    shape.closePath();
    const geo=new T.ExtrudeGeometry(shape,{depth:h,bevelSize:.018,bevelThickness:.018,bevelSegments:3});
    geo.rotateX(-Math.PI/2);
    const mesh=new T.Mesh(geo,materials[paint]);
    mesh.position.set(x,y,z);
    site.add(mesh);
    return mesh;
  }
  // Seção transversal da bancada. A curva fica só na espessura frontal.
  function counterSection(z,length,basin) {
    const profile=new T.Shape();
    profile.moveTo(1,.64);
    profile.lineTo(2.26,.64);
    profile.quadraticCurveTo(2.36,.64,2.36,.74);
    profile.lineTo(2.36,.87);
    profile.quadraticCurveTo(2.36,.94,2.29,.94);
    if(basin) {
      profile.lineTo(2.15,.94);
      profile.lineTo(1.4,.745);
      profile.lineTo(1.365,.745);
      profile.lineTo(1.365,.94);
    }
    profile.lineTo(1.045,.94);
    profile.lineTo(1.045,1.085);
    profile.lineTo(1,1.085);
    profile.closePath();
    const geometry=new T.ExtrudeGeometry(profile,{depth:length,bevelEnabled:false,curveSegments:12});
    const mesh=new T.Mesh(geometry,materials.marble);
    mesh.position.z=z;
    site.add(mesh);
  }
  counterSection(-20,.44,false);
  counterSection(-19.56,10.12,true);
  counterSection(-9.44,.44,false);
  box(1.3825,.746,-14.5,.034,.003,10.12,'trim');
  for(const z of [-18.25,-15.75,-13.25,-10.75]) {
    round(1.21,1.112,z,.052,.344,'nickel');
    round(1.21,.951,z,.074,.022,'nickel');
    box(1.36,1.164,z,.32,.046,.078,'nickel');
    box(1.517,1.146,z,.037,.067,.078,'nickel');
    box(1.26,1.31,z,.22,.024,.059,'nickel');
  }
  const cubicles=stalls.map(leaf=>{
    const z=leaf.x+.66;
    // Louça suspensa com perfil contínuo e bacia rebaixada.
    const shell=new T.LatheGeometry([[.01,.2],[.19,.2],[.28,.235],[.38,.34],[.406,.454],
      [.403,.481],[.38,.498],[.319,.498],[.294,.48],[.28,.413],[.21,.32],[.12,.295],[.01,.295]]
      .map(([r,h])=>new T.Vector2(r,h)),56);
    const bowl=new T.Mesh(shell,materials.marble);
    bowl.position.set(12.47,0,z);
    bowl.scale.x=1.26;
    site.add(bowl);
    round(12.47,.303,z,.14,.012,'partition').scale.x=1.26;
    ledge(12.85,z,.28,.76,.48,.29,.06,'marble');
    box(12.975,1.21,z,.055,.19,.42,'trim');
    const pivot=new T.Group();
    pivot.position.set(leaf.z,0,leaf.x);
    pivot.rotation.y=-Math.PI/2;
    site.add(pivot);
    const door=detail(pivot,0x726b5e,1.31,2.55,.075,.66,1.625,0);
    door.material=materials.wall;
    bindLeaf(door,leaf);
    solids.push(door);
    for(const side of [-1,1]) detail(door,0xc0ab84,.035,.57,.06,.51,-.2,side*.058);
    return pivot;
  });
  const pivots=hallDoors.map(leaf=>{
    const x=leaf.x+.66;
    const pivot=new T.Group();
    pivot.position.set(leaf.x,0,-8);
    site.add(pivot);
    const door=detail(pivot,0xd6d0bf,1.31,2.62,.08,.66,1.32,0);
    door.userData.door=true;
    bindLeaf(door,leaf);
    solids.push(door);
    for(const s of [-1,1]) {
      box(x+.713*s,1.34,-7.98,.105,2.68,.1,'trim');
      detail(door,0x726454,.095,.32,.03,.5,-.19,.052*s);
      detail(door,0x423f35,.2,.04,.058,.44,-.164,.091*s);
    }
    box(x,2.705,-7.98,1.53,.11,.1,'trim');
    detail(door,0xa39e91,1.28,.23,.018,0,-1.18,.045);
    return pivot;
  });
  site.updateMatrixWorld(true);
  function step(player,dt) {
    stalls.forEach((leaf,i)=>{
      pushLeaf(leaf,{x:player.z-hallCenter,z:player.x,y:player.y},dt);
      cubicles[i].rotation.y=leaf.angle-Math.PI/2;
      cubicles[i].updateMatrixWorld(true);
    });
    hallDoors.forEach((leaf,i)=>{
      pushLeaf(leaf,player,dt);
      pivots[i].rotation.y=-leaf.angle;
      pivots[i].updateMatrixWorld(true);
    });
  }
  return {site,step,light(active,ambient,sun){
    site.visible=active;
    if(!active) return;
    scene.background=null;
    ambient.color.setHex(0xfff2d8);
    ambient.groundColor.setHex(0xc4bcae);
    ambient.intensity=1.86;
    sun.intensity=0;
  }};
}
