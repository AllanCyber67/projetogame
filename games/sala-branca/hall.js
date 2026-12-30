import {restroom,menSign} from './restroom.js';
import {balcony} from './service-stairs.js';
import {atriumWater} from './atrium-water.js';
import {rollingChair} from './chair.js?v=51';
import * as T from '../novo-jogo/vendor/three.module.js';
import {table,areca} from "./atelier.js";
import {blueZ,blueShell,waitingHall,receptionArc,cornerPots,arrivalSides,lowerStations,lowerPots,upperColumns,upperDeck,blankZ,blankShell,fountains,fountainPots,hallStaircase,undersides,parapets,sofaStart,sofaEnd,stalls,loungePlants,hallCenter,hallShell,hallDoors,hallPlants,hallHeight,waitingSeats,hallColumns,postDesk,deskEdge,deskEnds,seatExtent} from './room.js';
import {finishes} from './atrium-finish.js';

import {station,cabin} from './campaign-lift.js?v=flow59';
import {bindLeaf,pushLeaf,pushSideLeaf} from './doors.js';
import {box as detail} from './pistol.js';

// Tapete com trama e frisos que acompanham os quatro chanfros do salão.
function rug() {
  const canvas=document.createElement('canvas');
  canvas.width=1800;
  canvas.height=1900;
  const ctx=canvas.getContext('2d');
  ctx.scale(100,100);
  ctx.translate(9,9);
  ctx.fillStyle='#344954';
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
    ctx.strokeStyle=(i+j)%2?'#536c78':'#496471';
    ctx.lineWidth=.021;
    ctx.strokeRect(-.185,-.185,.37,.37);
    ctx.fillRect(-.065,-.065,.13,.13);
    ctx.beginPath();
    ctx.moveTo(-.28,0);ctx.lineTo(-.185,0);
    ctx.moveTo(.185,0);ctx.lineTo(.28,0);
    ctx.stroke();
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

function limestone(color=0xc0af91) {
  const material=new T.MeshStandardMaterial({color,roughness:.46});
  material.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 stone;\n'+s.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>\n
#ifdef USE_INSTANCING
stone=(instanceMatrix*vec4(position,1.)).xyz;
#else
stone=(position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz)));
#endif
`);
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
      float seam=abs(sin(.92*st.x+1.46*st.y+.76*cloud+1.42*grains(st*.7)));
      diffuseColor.rgb+=vec3(.028,.024,.02)*(1.-smoothstep(.0,.038,seam));
      diffuseColor.rgb*=.83+.19*cloud+.10*grains(st*138.)-.12*(1.-smoothstep(.0,.12,vein));
    `);
  };
  return material;
}

import {securityCycle,scanX,scanRadius} from './security.js?v=52';
import {checkpointArt} from './checkpoint-art.js?v=35';

export function createHall(scene,solids,tree,blank=false,arrivalSide=arrivalSides[0],alarm=()=>{}) {
  let stairShade=0;
  const site=new T.Group();
  const blue=blank==='blue';
  site.position.z=blue?blueZ+4:blank?blankZ+4:hallCenter;
  scene.add(site);
  const finish=finishes(site.position.z,true);
  const materials={
    porcelain:new T.MeshStandardMaterial({color:0xf1ece0}),
    partition:new T.MeshStandardMaterial({color:0x506161}),
    stall:limestone(0x515047),basalt:limestone(0x393c3c),honey:limestone(0xc4baa5),carpet:rug(),marble:limestone(),
    nickel:new T.MeshStandardMaterial({color:0x989287,metalness:.32,roughness:.32}),
    walnut:new T.MeshStandardMaterial({color:0x573321}),

    bench:finish(0x9f9887,true),wall:finish(0xb4a78f,true),floor:finish(0x686962,true),ceiling:finish(0x958b78,true),
    trim:new T.MeshStandardMaterial({color:0x514c42,roughness:.85}),
    stairLamp:new T.MeshBasicMaterial({color:0xf3f9ff}),
    lamp:new T.MeshBasicMaterial({color:0xe8d6b2})
  };
  const cube=new T.BoxGeometry();
  function box(x,y,z,w,h,d,paint,parent=site) {
    const mesh=new T.Mesh(cube,materials[paint]);
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    parent.add(mesh);
    if(paint==='trim') solids.push(mesh);
    return mesh;
  }
  const shell=blue?blueShell:blank?blankShell:hallShell.map(p=>{
    if(p.x>=.7 && p.x<=13.3 && p.z< -9) {
      if(p.paint==='floor') return {...p,paint:'basalt'};
      if(p.paint==='wall') return {...p,paint:p.h===7?'honey':'marble'};
    }
    return p;
  });
  // Revestimento só na face interna da parede da entrada.
  if(!blank) {
  for(const side of [-1,1]) box(7+side*3.33,3.5,-9.011,5.34,7,.022,'honey');
  box(7,4.825,-9.011,1.32,4.35,.022,'honey');
  }
  for(const paint of new Set(shell.map(p=>p.paint))) {
    const parts=shell.filter(p=>p.paint===paint);
    const batch=new T.InstancedMesh(cube,materials[paint],parts.length);
    parts.forEach(({x,y,z,w,h,d},i)=>batch.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z)));
    site.add(batch);
  }
  if(blue){
    const buttons=[station(site,0,false,solids)];
    for(let x=-29;x<48;x+=10){
      box(x,14.39,0,.37,.22,11,'trim');
      box(x,14.26,0,.19,.046,10.84,'lamp');
    }
    site.updateMatrixWorld(true);
    return {site,buttons,light,step(){}};
  }
  if(!blank) for(const {x,y,z,w,d,riseX,riseZ,thickness=1.22} of [...parapets,...undersides]) {
    const geo=new T.BoxGeometry(w,thickness,d);
    geo.applyMatrix4(new T.Matrix4().makeShear(riseX,0,0,0,0,riseZ));
    const mesh=new T.Mesh(geo,materials.bench);
    mesh.position.set(x,y,z);
    site.add(mesh);
  }
  const lifts=[],buttons=[];
  for(const s of [-1,1]) {
    if(s>0) box(6,.095,7.987,84,.19,.024,'trim');
    if(blank) {
      const z=s*arrivalSides[1];
      buttons.push(station(site,z,false,solids));
      if(z!==arrivalSide){
        const car=new T.Group();
        car.position.z=z;
        site.add(car);
        lifts.push(cabin(car,solids));
      }
      continue;
    }
    buttons.push(station(site,s*arrivalSides[1],s*arrivalSides[1]!==arrivalSide,solids));
    const end=new T.Group();
    end.rotation.y=Math.PI;
    end.position.set(12,0,0);
    site.add(end);
    const panel=station(end,s*5.3,false,solids);
    const car=new T.Group();
    car.position.z=s*5.3;
    end.add(car);
    const doors=cabin(car,solids);
    doors.open(0);
    lifts[s>0?0:1]={...panel,...doors};
  }
  if(!blank && hallStaircase) {
  const landing=new T.Group();
  landing.position.set(54,10.24,-16.5);
  site.add(landing);
  const reader=station(landing,0,false,solids);
  const upperCar=new T.Group();
  landing.add(upperCar);
  const upperDoors=cabin(upperCar,solids);
  upperDoors.open(0);
  lifts.push({...reader,...upperDoors});
  box(18.28,11.29,-14.52,.055,.19,.23,'trim');
  box(18.316,11.29,-14.52,.024,.034,.17,'brass');
  }
  if(!blank) box(-35.94,3.32,0,.12,.22,3.84,'trim');
  for(const x of [-29.5,-18,-8,2,12,22,32,42.5]) {
    if(blank && x>37) continue;
    box(x,hallHeight-.04,0,.56,.08,12.6,'trim');
    box(x,hallHeight-.09,0,.24,.02,12.1,'lamp');
  }
  for(const {x,side,width,base,top,bottom=0} of (blank?upperColumns:hallColumns)) {
    const profile=new T.Shape([[0,bottom],[base,bottom],[top,hallHeight],[0,hallHeight]]
      .map(([u,y])=>new T.Vector2(u,y)));
    const geometry=new T.ExtrudeGeometry(profile,{depth:width,bevelEnabled:false});
    // As normais e a projeção do concreto precisam usar os mesmos eixos da sala.
    geometry.rotateY(side*Math.PI/2);
    const pillar=new T.Mesh(geometry,materials.bench);
    pillar.position.set(x-side*width/2,0,side*8);
    site.add(pillar);
    solids.push(pillar);
  }

  function light(active,ambient,sun){
    site.visible=active;
    if(!active) return;
    scene.background=null;
    ambient.color.setHex(0xfff2d8);
    ambient.groundColor.setHex(0xc4bcae);
    ambient.intensity=1.48-.93*stairShade;
    ambient.color.lerp(new T.Color(0xe3edff),stairShade);
    ambient.groundColor.lerp(new T.Color(0x98a5b4),stairShade);
    sun.intensity=0;
  }
  if(blank) {
    const {edge,inner,level,profile}=upperDeck;
    const metal=new T.MeshStandardMaterial({color:0x564f43,metalness:.27,roughness:.52});
    const up=new T.Vector3(0,1,0);
    function rail(a,b,r) {
      const dir=b.clone().sub(a);
      const tube=new T.Mesh(new T.CylinderGeometry(r,r,dir.length(),16),metal);
      tube.position.lerpVectors(a,b,.5);
      tube.quaternion.setFromUnitVectors(up,dir.normalize());
      site.add(tube);
      solids.push(tube);
    }
    const post=(x,y,z)=>rail(new T.Vector3(x,y,z),new T.Vector3(x,y+1.06,z),.032);
    for(let i=1;i<6;i++) post(edge,level,inner*(i/3-1));
    for(const h of [.54,1.06]) {
      const r=h===.54?.021:.043;
      rail(new T.Vector3(edge,level+h,-inner),new T.Vector3(edge,level+h,inner),r);
      for(const side of [-1,1]) {
        const z=side*inner;
        for(let i=0;i<profile.length;i++) {
          const [x,y]=profile[i],point=new T.Vector3(x,y+h,z);
          const joint=new T.Mesh(new T.SphereGeometry(r,16,10),metal);
          joint.position.copy(point);
          site.add(joint);
          if(h===1.06) post(x,y,z);
          if(!i) continue;
          const [a,b]=profile[i-1];
          rail(new T.Vector3(a,b+h,z),point,r);
          if(h===1.06) {
            const spans=Math.ceil((x-a)/1.85);
            for(let j=1;j<spans;j++) post(a+(x-a)*j/spans,b+(y-b)*j/spans,z);
          }
        }
      }
    }
    waterStations(lowerStations,lowerPots,[-1,1]);
    const cornerPlant=areca(6);
    for(const [x,z] of cornerPots) {
      const pot=cornerPlant.clone();
      pot.position.set(x,0,z);
      pot.scale.setScalar(1.2);
      site.add(pot);
    }
    const bench=[];
    for(const side of [-1,1]) {
      for(let j=0;j<=16;j++) {
        const a=(side<0?j:16-j)*Math.PI/32;
        bench.push([side*(.96+.225*Math.cos(a)),7.46-.225*Math.sin(a)]);
      }
    }
    bench.unshift([-1.185,7.99]);
    bench.push([1.185,7.99]);
    for(const x of lowerStations) slab(bench,.34,.21,'bench',.035).position.x=x;
    balcony(site);
    const blackout=[];
    const {seat:seatX,fern,water,lifts:portals,palm}=waitingHall;
    const low=areca(5),high=areca(6);
    function waitingBench(x,z,angle){
      const shape=bench.map(([u,v])=>[u,v-8]);
      const seat=slab(shape,level+.34,.21,'bench',.035);
      seat.position.x=x;
      seat.position.z=z;
      seat.rotation.y=angle;
    }
    for(const s of [-1,1]){
      if(s>0){
        waitingBench(seatX,s*14,s<0?Math.PI:0);
        const fountain=new T.Group();
        fountain.rotation.y=s>0?Math.PI:0;
        fountain.position.set(water,level,s*6);
        site.add(fountain);
        waterStations([0],[],[],fountain);
        box(water,level+.51,s*13.62,2.44,1.02,.76,'bench');
      }
      for(const [model,x,z,size] of [[low,fern,13.28,1],[high,palm,13.14,1.2]]){
        if(s<0 && model===low)continue;
        const plant=model.clone();
        plant.position.set(x,level,s*z);
        plant.scale.setScalar(size);
        site.add(plant);
      }
      for(const x of portals){
        const portal=new T.Group();
        portal.rotation.y=s*Math.PI/2;
        portal.position.set(x,level,s*(14-36));
        site.add(portal);
        blackout.push(station(portal,0,true,solids,true,true));
        // A luz hemisférica dos portais pertence à sala, mesmo vista do corredor.
        portal.traverse(m=>{
          if(m.material?.isMeshStandardMaterial) m.material.onBeforeCompile=portalLighting;
        });
      }
    }
    const wc=restroom(site,solids,level);
    const falls=atriumWater(site);
    const chair=rollingChair(officeChair(site,level),alarm);
    for(const [y,h,paint,inset] of [[0,.11,'trim',.12],[.11,.7,'bench',.055],[.81,.05,'trim',.035],[.86,.1,'wall',0]]){
      const rim=[],inside=[];
      for(let i=-46;i<=46;i++){
        const z=i*.075;
        rim.push([Math.min(74.4,receptionArc(z)+inset),z]);
        inside.push([Math.min(74.4,receptionArc(z)+.94-inset),z]);
      }
      slab([...rim,...inside.reverse()],level+y,h,paint);
    }
    buildDesk();
    const art=checkpointArt(site,solids);
    const shade=new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 v;
        void main(){
          float r=length(v-.5)*2.;
          float a=.106;
          gl_FragColor=vec4(1.,.025,.012,1.65*a*(1.-smoothstep(.94,1.,r)));
        }`
    });
    const pool=new T.Mesh(new T.CircleGeometry(scanRadius,96),shade);
    pool.rotation.x=-Math.PI/2;
    site.add(pool);
    const cycle=securityCycle(arrivalSide,alarm,lifts[0].open,(gap,alert,z,broken)=>{
      art.move(gap,z,broken);
      art.light.color.setHex(alert?0xff361b:broken?0x97ceb1:0xffd892);
      pool.position.set(scanX,level+.012,z);
      pool.visible=!broken && !alert;
    });
    for(const m of art.parts) m.userData.shootCamera=cycle.shoot;
    site.updateMatrixWorld(true);
    return {site,light,buttons,blackout,...cycle,pushChair:chair.push,reset(){cycle.reset();chair.reset();wc.reset();},step(player,dt){
      stairShade=T.MathUtils.smoothstep(player.x,36.5,39.5);
      wc.step(player,dt);
      falls(player,dt);
      cycle.step(player,dt);
      art.update(dt);
    }};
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
    if(blank) {
      const {front,scale,width,origin}=postDesk;
      for(const point of points){
        point[0]=deskEnds.includes(point[0])?postDesk.end:front+(point[0]-origin)*scale;
        point[1]*=width;
      }
    }
    slab(points,y,h,paint);
  }
  buildDesk();
  function buildDesk(){
    counter(0,.11,'trim',.12);
    counter(.11,.67,'bench',.055);
    counter(.78,.04,'trim',.04);
    counter(.82,.09,'wall',0);
  }
  for(const side of [-1,1]) {
    const pot=tree.clone();
    pot.position.set(43.55,.91,side*2.05);
    pot.rotation.y=side;
    pot.scale.setScalar(.32);
    site.add(pot);
  }
  if(hallStaircase) {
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


    const guide=new T.PointLight(0xeaf4ff,5.4,9);
    guide.position.set(side<0?21:40.04,side<0?12.48:3.96,-16.5);
    site.add(guide);
    const {x,y,z}=guide.position;
    box(x,y+.14,z,.52,.09,.31,'trim');
    box(x,y+.075,z,.39,.05,.22,'stairLamp');
    if(side<0) box(x,(y+14.74)/2,z,.032,14.74-y,.032,'trim');
    else box(40.36,y+.14,z,.28,.09,.31,'trim');
  }
  for(const side of [-1,1]) {
    if(side<0) {
      box(31.25,1.68,-14.065,.38,.14,.13,"trim");
      box(31.25,1.65,-14.14,.28,.055,.03,"stairLamp");
      const marker=new T.PointLight(0xecf4ff,3.2,7.4);
      marker.position.set(31.25,1.56,-14.34);
      site.add(marker);
    }
  }
  } else {
    waterStations(fountains,fountainPots,[-1]);
  }
  function waterStations(stations,pots,sides,parent=site) {
    const fern=pots.length && areca(5);
    for(const x of pots) for(const side of sides) {
      const pot=fern.clone();
      pot.position.set(x,0,side*(blank?7.28:7.48));
      pot.scale.setScalar(blank?1:.64);
      pot.rotation.y=x;
      site.add(pot);
    }
    for(const cx of stations) {
      box(cx,1.21,-7.96,2.44,.39,.078,'bench',parent);
      box(cx,1.04,-7.62,2.46,.05,.76,'nickel',parent);
      box(cx,1.07,-7.59,2.23,.015,.46,'basalt',parent);
      box(cx,.12,-7.233,2.41,.055,.016,'trim',parent);
      for(const side of [-1,1]) {
        const x=cx+side*.58;
        round(x,1.20,-7.87,.037,.27,'nickel',parent);
        box(x,1.324,-7.73,.074,.05,.30,'nickel',parent);
        round(x,1.29,-7.595,.025,.05,'nickel',parent);
        round(x,1.08,-7.59,.064,.006,'nickel',parent);
        round(x,1.085,-7.59,.045,.004,'trim',parent);
        round(x+.12,1.09,-7.87,.04,.048,'nickel',parent);
      }
    }
  }
  for(const side of [-1,1]) {
    const lamp=new T.PointLight(0xffe3b1,4.8,6.6);
    lamp.position.set(6.6,4.6,-14.5+side*2.4);
    site.add(lamp);
  }
  function round(x,y,z,r,h,paint,parent=site) {
    const mesh=new T.Mesh(new T.CylinderGeometry(r,r,h,48),materials[paint]);
    mesh.position.set(x,y,z);
    parent.add(mesh);
    return mesh;
  }
  for(const [x,z] of loungePlants) {
    const palm=areca(5);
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
  const landscape=new T.TextureLoader().load(new URL('./paisagem.png',import.meta.url).href);
  landscape.colorSpace=T.SRGBColorSpace;
  materials.brass=new T.MeshStandardMaterial({color:0xb0894d,roughness:.38});
  box(-13,4.72,-26.88,8.54,5.87,.22,'walnut');
  box(-13,4.72,-26.739,8.31,5.64,.072,'brass');
  box(-13,4.72,-26.684,8.13,5.46,.04,'walnut');
  const artwork=new T.Mesh(new T.PlaneGeometry(8,5.33),new T.MeshBasicMaterial({map:landscape}));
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
  for(const [r,h,y,paint] of [[5.72,.23,6.89,'bench'],[5.3,.17,6.7,'trim'],
    [5.19,.23,6.51,'wall'],[4.32,.08,6.36,'lamp'],[4.19,.17,6.25,'bench'],[2.9,.1,6.14,'brass'],[2.81,.15,6.04,'ceiling']]) {
    const ring=new T.Mesh(new T.CylinderGeometry(r,r,h,8,1,false,Math.PI/8),materials[paint]);
    ring.position.set(7,y,-14.5);
    site.add(ring);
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
  // Rodapé de pedra escura e remate metálico sob a bancada.
  for(const z of [-19.97,-9.03]) {
    box(5.86,.104,z,7.1,.208,.055,'basalt');
    box(5.86,.224,z,7.1,.018,.059,'brass');
  }
  box(1.05,.59,-14.5,.064,.064,9.72,'lamp');
  for(const z of [-17.25,-11.75]) {
    const glow=new T.PointLight(0xffcf89,.72,2.6);
    glow.position.set(2.23,.48,z);
    site.add(glow);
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
    door.material=materials.stall;
    bindLeaf(door,leaf);
    solids.push(door);
    for(const side of [-1,1]) detail(door,0xc0ab84,.035,.57,.06,.51,-.2,side*.058);
    return pivot;
  });
  menSign(site,7,3.14,-7.96,0);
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
    stairShade=T.MathUtils.smoothstep(player.x,14,18)*T.MathUtils.smoothstep(hallCenter-player.z,9,16);

    stalls.forEach((leaf,i)=>{
      pushSideLeaf(leaf,player,hallCenter,dt);
      cubicles[i].rotation.y=leaf.angle-Math.PI/2;
      cubicles[i].updateMatrixWorld(true);
    });
    hallDoors.forEach((leaf,i)=>{
      pushLeaf(leaf,player,dt);
      pivots[i].rotation.y=-leaf.angle;
      pivots[i].updateMatrixWorld(true);
    });
  }
  return {site,lifts,buttons,step,light};
}

function officeChair(site,level){
  const chair=new T.Group();
  site.add(chair);
  chair.position.y=level;
  const finish=(color,metalness=0)=>new T.MeshStandardMaterial({color,metalness,roughness:metalness?.48:.87});
  const frame=finish(0x353639,.4),rubber=finish(0x1e2022),cloth=finish(0x777778),steel=finish(0x999999,.55);
  function add(parent,geo,mat,x,y,z){
    const mesh=new T.Mesh(geo,mat);
    mesh.position.set(x,y,z);
    parent.add(mesh);
    return mesh;
  }
  function pad(parent,w,h,d,r,mat,x,y,z){
    const shape=new T.Shape();
    const a=w/2-r,b=h/2-r;
    shape.moveTo(-a,-b);shape.lineTo(a,-b);shape.lineTo(a,b);shape.lineTo(-a,b);shape.closePath();
    const geo=new T.ExtrudeGeometry(shape,{depth:d-2*r,bevelSize:r,bevelThickness:r,bevelSegments:4});
    geo.translate(0,0,r-d/2);
    return add(parent,geo,mat,x,y,z);
  }
  const cylinder=(r,h)=>new T.CylinderGeometry(r,r,h,20);
  for(let i=0;i<5;i++){
    const spoke=new T.Group();
    chair.add(spoke);
    spoke.rotation.y=i*Math.PI*2/5;
    pad(spoke,.052,.047,.345,.012,frame,0,.125,.166).rotation.x=.14;
    add(spoke,cylinder(.021,.06),steel,0,.089,.32);
    for(const s of [-1,1]){
      add(spoke,cylinder(.041,.024),rubber,.018*s,.041,.32).rotation.z=Math.PI/2;
      add(spoke,cylinder(.017,.006),frame,.032*s,.041,.32).rotation.z=Math.PI/2;
    }
  }
  add(chair,cylinder(.062,.18),frame,0,.186,0);
  add(chair,cylinder(.038,.17),steel,0,.35,0);
  for(const [y,w,d,h,mat] of [[.419,.52,.49,.06,frame],[.49,.56,.54,.104,cloth]])
    pad(chair,w,d,h,.024,mat,0,y,0).rotation.x=-Math.PI/2;
  pad(chair,.105,.37,.056,.014,frame,0,.58,-.274);
  const back=new T.Group();
  chair.add(back);
  back.position.set(0,.882,-.264);
  back.rotation.x=-.115;
  pad(back,.55,.632,.076,.034,frame,0,0,0);
  pad(back,.515,.596,.083,.039,cloth,0,0,.045);
  for(const side of [-1,1]){
    pad(chair,.036,.282,.082,.012,frame,side*.298,.575,-.043);
    pad(chair,.076,.052,.32,.02,rubber,side*.298,.728,.016);
  }
  return chair;
}

function portalLighting(shader){
  const sky=new T.Color(0xe3edff).multiplyScalar(.55);
  const ground=new T.Color(0x98a5b4).multiplyScalar(.55);
  const chunk=T.ShaderChunk.lights_fragment_begin.replace(
    'getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal )',
    `mix(vec3(${ground.toArray()}),vec3(${sky.toArray()}),.5+.5*dot(geometryNormal,hemisphereLights[i].direction))`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',chunk);
}
