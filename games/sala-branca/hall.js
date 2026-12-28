import * as T from '../novo-jogo/vendor/three.module.js';
import {table} from "./atelier.js";
import {sofaStart,sofaEnd,stalls,loungePlants,hallCenter,hallShell,hallDoors,hallPlants,hallHeight,waitingSeats,hallColumns,deskEdge,deskEnds,seatExtent} from './room.js';
import {finishes} from './atrium-finish.js';

import {station} from './campaign-lift.js?v=loop1';
import {bindLeaf,pushLeaf} from './doors.js';
import {box as detail} from './pistol.js';

export function createHall(scene,solids,tree) {
  const site=new T.Group();
  site.position.z=hallCenter;
  scene.add(site);
  const finish=finishes(site.position.z,true);
  const materials={
    porcelain:new T.MeshStandardMaterial({color:0xf1ece0}),
    partition:new T.MeshStandardMaterial({color:0x506161}),
    carpet:textile(0x355555,1700),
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
    const palm=tree.clone();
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
  ledge(1.67,-14.5,1.34,10.96,.72,.2,.27,'porcelain');
  ledge(1.73,-14.5,.72,10.36,.939,.005,.28,'partition');
  ledge(1.73,-14.5,.09,9.96,.963,.004,.04,'trim');
  for(const z of [-18.25,-15.75,-13.25,-10.75]) {
    const pipe=new T.CatmullRomCurve3([[1,1.52],[1.36,1.52],[1.62,1.46],[1.73,1.24]].map(([x,y])=>new T.Vector3(x,y,z)));
    site.add(new T.Mesh(new T.TubeGeometry(pipe,20,.047,12,false),materials.trim));
    round(1.73,1.245,z,.061,.044,'walnut');
  }
  const cubicles=stalls.map(leaf=>{
    const z=leaf.x+.66;
    ledge(12.19,z,1.02,.82,.25,.23,.36,'porcelain');
    ledge(12.04,z,.59,.53,.482,.01,.25,'partition');
    box(12.545,1.21,z,.055,.19,.42,'trim');
    const pivot=new T.Group();
    pivot.position.set(leaf.z,0,leaf.x);
    pivot.rotation.y=-Math.PI/2;
    site.add(pivot);
    const door=detail(pivot,0x65746f,1.31,2.74,.075,.66,1.5,0);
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
