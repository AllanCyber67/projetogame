import * as T from '../novo-jogo/vendor/three.module.js';
import {hallCenter,hallShell,hallDoors,hallPlants,hallHeight,waitingSeats,hallColumns,deskEdge,deskEnds,seatExtent} from './room.js';
import {finishes} from './atrium-finish.js';

import {station} from './campaign-lift.js?v=route1';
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
    fabric:new T.MeshStandardMaterial({color:0x914039,roughness:1}),
    walnut:new T.MeshStandardMaterial({color:0x573321}),
    mirror:new T.MeshStandardMaterial({color:0x97acb3}),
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
  for(const {x,y,z,w,h,d,paint} of hallShell) box(x,y,z,w,h,d,paint);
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
  const arch=new T.ExtrudeGeometry(corner,{depth:1,bevelEnabled:false,curveSegments:20});
  for(const side of [-1,1]) {
    const mesh=new T.Mesh(arch,materials.wall);
    mesh.position.set(27+2.5*side,4.5,-9);
    mesh.scale.x=-side;
    site.add(mesh);
    solids.push(mesh);
    for(const x of [-13,7]) box(x+side*3,4.36,-14.5,.26,.06,8,'lamp');
    for(const y of [-3,1.8,6.6]) box(27+side*2.95,y,-18.8,.08,.16,1.8,'lamp');
  }
  function round(x,y,z,r,h,paint) {
    const mesh=new T.Mesh(new T.CylinderGeometry(r,r,h,48),materials[paint]);
    mesh.position.set(x,y,z);
    site.add(mesh);
    return mesh;
  }
  function sofa(inner,outer,y,h,paint) {
    const shape=new T.Shape();
    shape.absarc(0,0,outer,0,Math.PI,false);
    shape.absarc(0,0,inner,Math.PI,0,true);
    shape.closePath();
    const geo=new T.ExtrudeGeometry(shape,{depth:h-.08,bevelSize:.04,bevelThickness:.04,bevelSegments:4,curveSegments:36});
    geo.rotateX(-Math.PI/2);
    const mesh=new T.Mesh(geo,materials[paint]);
    mesh.position.set(-13,y+.04,-14.5);
    site.add(mesh);
  }
  sofa(1.7,2.27,0,.17,'walnut');
  sofa(1.6,2.27,.17,.29,'fabric');
  sofa(2.12,2.34,.46,.5,'fabric');
  round(-13,.26,-14.5,.2,.52,'trim');
  round(-13,.565,-14.5,.86,.09,'walnut');
  round(-13,.616,-14.5,.84,.018,'porcelain');
  for(const x of [6.3,8.9,11.5]) {
    round(x,.19,-19,.28,.38,'porcelain');
    round(x,.39,-19,.4,.14,'porcelain');
    round(x,.462,-19,.29,.008,'partition');
    box(x,1.17,-19.492,.18,.07,.015,'trim');
  }
  for(const z of [-16.5,-14.5,-12.5]) {
    box(1.025,1.94,z,.05,1.4,1.78,'trim');
    box(1.06,1.94,z,.03,1.32,1.7,'mirror');
    round(1.64,.958,z,.4,.08,'porcelain');
    round(1.64,1,z,.32,.01,'mirror');
    box(1.23,1.11,z,.055,.38,.055,'trim');
    box(1.35,1.3,z,.29,.05,.055,'trim');
  }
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
