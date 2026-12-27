import {gardenWave} from "./garden-wave.js";
import {buildBooths} from "./booths.js";
import {nurseryPlants} from "./plants.js";
import {chair} from "./chairs.js";
import * as T from '../novo-jogo/vendor/three.module.js';
import {box,group} from './pistol.js';
import {atelier,salons,alcoves,utilityBay,reception,receptionHeight,booths,boothTable,barShelves,coolers} from './room.js';

const ink=0x183330, brass=0xc28a49, ivory=0xffefcf, clay=0xcc4822, walnut=0x623325;
const tau=2*Math.PI;
function surface(parent,w,h,y,z,paint) {
  const canvas=document.createElement('canvas');
  canvas.width=960;
  canvas.height=Math.round(960*h/w);
  paint(canvas.getContext('2d'),canvas.height);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
  m.position.set(0,y,z);
  parent.add(m);
  return m;
}
function label(parent,text,w,y,z) {
  surface(parent,w,w*.095,y,z,(c,h)=>{
    c.fillStyle='#162e2c'; c.fillRect(0,0,960,h);
    c.font='bold 47px sans-serif'; c.textAlign='center';
    c.fillStyle='#ffe4af'; c.fillText(text,480,62,902);
  });
}

// Séries de gravuras em quatro tintas.
export function print(parent,i) {
  box(parent,walnut,1.55,2,.09,0,2.31,.12);
  box(parent,brass,1.5,1.95,.02,0,2.31,.17);
  surface(parent,1.44,1.89,2.31,.183,(c,h)=>{
    const paper='#f7e6bf',red='#da5028',night='#102e36',blue='#388589',gold='#efa83b';
    function rect(color,x,y,w,d){c.fillStyle=color;c.fillRect(x,y,w,d);}
    function circle(color,x,y,r){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();}
    rect(paper,0,0,960,h);
    c.save(); c.beginPath(); c.rect(58,58,844,1030); c.clip();
    if(i===0) {
      rect(night,0,0,960,h);
      for(let k=0;k<75;k++) circle(paper,k*137%960,k*k*17%940,2+k%3);
      circle(red,480,510,305);
      for(let k=0;k<12;k++) rect(night,150,510+k*25,680,k*1.6);
      c.strokeStyle=paper;c.lineWidth=14;c.beginPath();c.ellipse(480,510,500,83,-.39,0,tau);c.stroke();
      circle(gold,729,317,43);
      for(let k=0;k<12;k++) rect(blue,0,832+k*23,960,2+k);
    } else if(i===1) {
      circle(gold,640,312,182);
      for(let j=0;j<5;j++) {
        c.fillStyle=[red,'#a43326',blue,'#24515a',night][j];
        c.beginPath();c.moveTo(0,h);
        for(let x=0;x<=960;x+=4) c.lineTo(x,530+j*122+125*Math.sin(x/225+j*1.4));
        c.lineTo(960,h);c.fill();
      }
    } else if(i===2) {
      rect(blue,0,0,960,h);
      for(let k=0;k<9;k++) {
        const r=395-k*37,color=[night,paper,gold,red][k%4];
        circle(color,480,548,r);rect(color,480-r,548,r*2,650);
      }
      circle(red,480,555,49);
      for(let k=-4;k<=4;k++){
        c.strokeStyle=paper;c.lineWidth=4;c.beginPath();c.moveTo(480+k*24,670);c.lineTo(480+k*125,1100);c.stroke();
      }
    } else {
      rect(night,0,0,960,h);
      for(let k=0;k<19;k++) {
        c.beginPath();c.ellipse(480,554,362,126,k*.165,0,tau);
        c.strokeStyle=k%2?gold:paper;c.lineWidth=5;c.stroke();
      }
      circle(red,480,554,102);circle(blue,768,306,64);
    }
    c.restore();
    c.fillStyle=night;c.font='bold 60px sans-serif';
    c.fillText(['Ó R B I T A','D U N A S','P O R T A L','Á T O M O'][i],58,1190);
    c.fillText('Q0'+(i+1),766,1190);
  });
}

function turn(parent,color,profile,lit=false) {
  const shape=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),48);
  const mat=new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.36,
    metalness:color===brass ? .52:.08,emissive:lit?0xffb85a:0,emissiveIntensity:.69});
  const mesh=new T.Mesh(shape,mat);
  parent.add(mesh);
  return mesh;
}
function disc(p,c,r,y,d) {
  return turn(p,c,[[0,y],[r,y],[r,y+d],[0,y+d]]);
}
export function table(p,i) {
  const color=[ivory,walnut,ink,clay][i];
  disc(p,brass,.38,.005,.035);
  const profiles=[
    [[.38,.04],[.36,.07],[.22,.09],[.11,.15],[.064,.26],[.064,.57],[.1,.65],[.31,.72]],
    [[.3,.04],[.21,.1],[.15,.33],[.22,.37],[.22,.41],[.15,.45],[.21,.66],[.3,.72]],
    [[.37,.04],[.36,.09],[.17,.13],[.17,.63],[.34,.72]],
    [[.34,.04],[.33,.14],[.24,.26],[.11,.37],[.24,.48],[.33,.6],[.34,.72]]
  ];
  turn(p,color,profiles[i]);
  if(i===2) for(let n=0;n<20;n++) {
    const a=n*tau/20;
    disc(p,brass,.012,.13,.5).position.set(.17*Math.cos(a),0,.17*Math.sin(a));
  }
  disc(p,brass,.618,.72,.024);
  turn(p,color,[[.61,.744],[.63,.76],[.63,.785],[.608,.8],[0,.8]]);
}

export function lamp(p,i) {
  disc(p,ink,.175,0,.025);
  disc(p,brass,.16,.025,.022);
  disc(p,brass,.021,.047,.39);
  if(i===0) {
    turn(p,clay,[[.16,.047],[.146,.1],[.049,.17],[.044,.43]]);
    turn(p,0xffde95,[[0,.395],[.291,.395],[.291,.425],[0,.425]],true);
    turn(p,clay,[[.31,.41],[.306,.47],[.28,.53],[.22,.59],[.14,.63],[0,.65]]);
  } else if(i===1) {
    turn(p,walnut,[[.08,.047],[.1,.13],[.033,.32],[.03,.46]]);
    const shade=turn(p,0xffdd9a,[[.285,.38],[.18,.71]],true);
    const pos=shade.geometry.attributes.position;
    for(let k=1;k<pos.count;k+=2) {
      const scale=(Math.floor(k/2)%2) ? .94:1;
      for(const j of [k-1,k]) pos.setXYZ(j,pos.getX(j)*scale,pos.getY(j),pos.getZ(j)*scale);
    }
    shade.geometry.computeVertexNormals();
    disc(p,brass,.181,.71,.008);
  } else if(i===2) {
    const ring=new T.Mesh(new T.TorusGeometry(.294,.014,10,64),new T.MeshStandardMaterial({color:brass}));
    ring.position.y=.35; ring.rotation.z=.4;p.add(ring);
    disc(p,ink,.04,.05,.14);
    turn(p,ivory,Array.from({length:25},(_,n)=>[.19*Math.sin(n*Math.PI/24),.35-.19*Math.cos(n*Math.PI/24)]),true);
  } else {
    box(p,ink,.57,.43,.31,0,.288,0);
    box(p,brass,.534,.392,.022,0,.288,.161);
    surface(p,.49,.35,.29,.175,(c,h)=>{
      c.fillStyle='#102527';c.fillRect(0,0,960,h);
      for(let n=0;n<7;n++){
        c.strokeStyle='#92ffd0';c.lineWidth=5;c.beginPath();
        for(let x=0;x<960;x++) c.lineTo(x,h/2+Math.sin(x*.022+n*.21)*235*Math.sin(x*Math.PI/960));
        c.stroke();
      }
      c.fillStyle='#10252788'; for(let y=0;y<h;y+=8)c.fillRect(0,y,960,3);
    });
  }
}

export function showroom(scene,missionSet) {
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=128;
  const ctx=canvas.getContext("2d");
  const fade=ctx.createRadialGradient(64,64,22,64,64,64);
  fade.addColorStop(0,"#17263480");
  fade.addColorStop(1,"#17263400");
  ctx.fillStyle=fade;ctx.fillRect(0,0,128,128);
  const shadow=new T.Mesh(new T.PlaneGeometry(1.82,1.82),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false
  }));
  shadow.rotation.x=-Math.PI/2;shadow.position.y=.006;
  const lamps=receptionFurniture(missionSet,shadow);
  salons.forEach((layout,i)=>salon(scene,layout,i,shadow));
  neutralGallery(scene,shadow);
  nurseryPlants(scene,{mount,label,shadow,turn,disc});
  utilityCollection(scene);
  atelier.forEach((x,i)=>{
    const bay=group(scene);
    box(scene,brass,2.79,.045,.11,x,4.15,23.92);
    bay.position.set(x,0,24);bay.rotation.y=Math.PI;
    box(bay,ink,2.794,4.15,.07,0,2.075,.04);
    box(bay,brass,.023,4.14,.02,1.374,2.07,.08);
    box(bay,walnut,2.79,.22,.1,0,.11,.13);
    print(bay,i);
    label(bay,['M01  TULIPA     /     L01  AURORA','M02  NOGUEIRA     /     L02  LINHO','M03  CANELADA     /     L03  ECLIPSE','M04  AMPULHETA     /     L04  SINAL'][i],2.38,3.66,.09);
    const base=group(bay);base.position.z=2;
    base.add(shadow.clone());
    table(base,i);
    const top=group(base);top.position.y=.8;
    lamp(top,i);
  });
  return lamps;
}

const paintings=new T.TextureLoader().load(new URL('./renaissance.png',import.meta.url).href);
function mount(parent,x,y,z) {
  const p=group(parent);p.position.set(x,y,z);return p;
}
const sphere=new T.SphereGeometry(1,24,16);
const finishes=new Map();
function oval(p,color,x,y,z,w,h,d) {
  if(!finishes.has(color)) finishes.set(color,new T.MeshStandardMaterial({color,roughness:.48}));
  const m=new T.Mesh(sphere,finishes.get(color));
  m.position.set(x,y,z);m.scale.set(w,h,d);p.add(m);
  return m;
}

function pair(p,i) {
  for(const side of [-1,1]) {
    const f=mount(p,1.48*side,2.12,.09);
    const w=side<0?1.14:1.83;
    box(f,walnut,w+.25,2.52,.1,0,0,0);
    box(f,brass,w+.19,2.46,.055,0,0,.07);
    box(f,side<0?walnut:ivory,w+.08,2.35,.025,0,0,.106);
    if(side<0) {
      const geo=new T.PlaneGeometry(w,2.28);
      const uv=geo.attributes.uv;
      for(let k=0;k<uv.count;k++) uv.setX(k,(i+.006+.988*uv.getX(k))/3);
      const art=new T.Mesh(geo,new T.MeshBasicMaterial({map:paintings}));
      art.position.z=.125;f.add(art);
    } else surface(f,w,2.28,0,.125,(c,h)=>{
      c.fillStyle=['#eedebd','#122d35','#df592d'][i];c.fillRect(0,0,960,h);
      const colors=['#f8e7bc','#193437','#d95429','#db9d42','#548886'];
      c.translate(480,h/2);
      if(i===0) for(let k=0;k<8;k++) {
        c.fillStyle=colors[(k+1)%5];c.beginPath();
        c.arc((k%2-.5)*390,Math.floor(k/2)*256-384,242,-Math.PI/2,Math.PI/2);
        c.fill();c.rotate(Math.PI);
      }
      if(i===1) for(let k=0;k<52;k++) {
        c.rotate(.062);c.strokeStyle=colors[[0,3,4][Math.floor(k/18)]];
        c.lineWidth=6;c.strokeRect(-380+k*5,-380+k*5,760-k*10,760-k*10);
      }
      if(i===2) for(let k=0;k<16;k++) {
        c.beginPath();c.lineWidth=54;c.strokeStyle=colors[[0,1,3][k%3]];
        for(let x=-500;x<510;x+=5)c.lineTo(x,k*78-585+135*Math.sin(x/151+k*.18));
        c.stroke();
      }
    });
    label(f,'Q'+String(side<0?5+i:8+i).padStart(2,"0"),1.08,-1.39,.055);
  }
}

function rug(p,i) {
  const carpet=surface(p,5.45,4.18,.012,2.59,(c,h)=>{
    const colors=['#913b27','#225353','#c98531'];
    c.fillStyle=colors[i];c.fillRect(0,0,960,h);
    c.strokeStyle='#f7d79e';
    for(const d of [12,19,46,50]) c.strokeRect(d,d,960-2*d,h-2*d);
    for(let x=32;x<950;x+=32) for(const y of [32,h-32]) {
      c.save();c.translate(x,y);c.rotate(Math.PI/4);c.strokeRect(-7,-7,14,14);c.restore();
    }
    c.translate(480,h/2);c.lineWidth=3;
    for(let k=0;k<12;k++) {
      c.beginPath();
      if(!i) {c.moveTo(-400+k*22,0);c.lineTo(0,-282+k*16);c.lineTo(400-k*22,0);c.lineTo(0,282-k*16);c.closePath();}
      if(i===1) c.ellipse((k%2?1:-1)*208,0,48+12*k,110+k*15,0,0,tau);
      if(i===2) {c.rotate(Math.PI/12);c.ellipse(0,0,340,72,0,0,tau);}
      c.stroke();
    }
  });
  carpet.rotation.x=-Math.PI/2;
}
function pendant(p,i,drop=1.28) {
  disc(p,ink,.13,drop-.05,.05);
  disc(p,brass,.014,.05,drop-.1);
  const shade=group(p);
  p=shade;
  if(i===0) {
    for(let j=0;j<3;j++) {
      const r=.52-j*.1,y=.08-j*.112;
      turn(p,clay,[[r,y],[r,y+.022],[r*.35,y+.19],[0,y+.19]]);
    }
  } else if(i===1) {
    for(let k=0;k<6;k++) {
      const arm=group(p);arm.rotation.y=k*tau/6;
      box(arm,brass,.62,.03,.03,.31,0,0);
      oval(arm,0xffedb9,.64,0,0,.14,.14,.14).material.emissive.setHex(0xffae54);
    }
  } else {
    turn(p,ivory,[[.1,-.31],[.34,-.26],[.48,-.11],[.49,.1],[.32,.26],[.08,.32]],true);
    for(const [y,r] of [[-.26,.345],[-.11,.487],[.1,.497],[.26,.33]]) disc(p,walnut,r,y,.013);
  }
  turn(p,ivory,[[0,-.26],[.13,-.22],[.17,-.12],[.16,0],[0,.1]],true);
  return shade;
}

function radio(p,i) {
  const tone=[walnut,ivory,clay][i];
  box(p,tone,.52,.303,.19,0,.17,0);
  box(p,ink,.476,.258,.02,0,.17,.104);
  for(let k=0;k<16;k++) box(p,brass,.007,.218,.012,-.213+k*.016,.17,.119);
  surface(mount(p,.131,0,0),.163,.081,.223,.12,(c,h)=>{
    c.fillStyle='#ffcc77';c.fillRect(0,0,960,h);
    c.fillStyle='#301800';c.font='bold 116px serif';c.fillText('FM   98.4',195,190);
    for(let k=0;k<35;k++) c.fillRect(23+26*k,290,5,k%5?45:102);
    c.fillStyle='#db3222';c.fillRect(565,225,12,208);
  });
  for(const s of [-1,1]) {
    oval(p,brass,.131+s*.048,.11,.129,.034,.034,.02);
    box(p,ink,.04,.025,.11,s*.18,.013,0);
    box(p,brass,.013,.08,.015,s*.13,.36,0);
  }
  box(p,walnut,.28,.024,.024,0,.4,0);
  box(p,brass,.007,.39,.007,-.22,.49,-.07).rotation.z=.27;
}
function stillLife(p,i) {
  const books=mount(p,.29,0,.16);
  for(let j=0;j<3;j++) {
    const b=mount(books,0,.026+j*.052,0);
    b.rotation.y=.12-j*.23;
    const color=[ink,clay,walnut][j];
    box(b,ivory,.272,.042,.19,0,0,0);
    for(const s of [-1,1])box(b,color,.29,.005,.2,0,s*.023,0);
    box(b,color,.29,.047,.012,0,0,.098);
    for(const s of [-1,1]) box(b,brass,.006,.043,.004,s*.117,0,.106);
    box(b,brass,.091,.006,.004,0,0,.106);
  }
  const cup=mount(p,-.18,0,.36);
  disc(cup,ivory,.133,0,.014);
  disc(cup,brass,.125,.014,.004);
  turn(cup,[ivory,ink,clay][i],[[.04,.018],[.065,.058],[.074,.129],[.067,.13],[.06,.085]]);
  disc(cup,0x32190d,.066,.108,.003);
  const handle=new T.Mesh(new T.TorusGeometry(.035,.009,8,24),new T.MeshStandardMaterial({color:brass}));
  handle.position.set(.083,.076,0);cup.add(handle);
  radio(mount(p,-.29,0,-.17),i);
  const pot=mount(p,.29,0,-.23);
  turn(pot,[clay,ivory,ink][i],[[.079,0],[.113,.17],[.121,.175],[.121,.203],[.107,.203]]);
  disc(pot,walnut,.11,.182,.01);
  if(i===1) {
    oval(p,0x357859,0,.394,0,.08,.23,.08);
    for(const s of [-1,1]) oval(p,0x579461,s*.084,.38+s*.05,0,.051,.118,.048).rotation.z=-s*.45;
    oval(p,0xec6749,0,.63,0,.034,.025,.037);
  } else for(let k=0;k<14;k++) {
    const stem=mount(pot,0,.185,0);stem.rotation.y=k*2.4;
    const len=i===0 ? .115:.22;
    oval(stem,k%2?0x367551:0x6f954b,.06,len*.77,0,.036,len,.055).rotation.z=-(.22+k*.079);
    if(i===2 && k%3===0) {
      const h=.39+k*.012;
      disc(stem,0x497647,.004,0,h).rotation.z=-.23;
      oval(stem,0xdb7142,h*.23,h*.98,0,.041,.065,.039);
    }
  }
}
function salon(scene,{z,r,y},i,shadow) {
  const p=mount(scene,-24,0,z);
  p.rotation.y=Math.PI/2;
  box(p,[0x254740,0x783921,0x233747][i],5.97,4.4,.08,0,2.2,.05);
  box(p,walnut,5.97,.14,4.7,0,4.48,2.35);
  box(p,brass,5.94,.044,.04,0,4.42,4.71);
  for(const s of [-1,1]) box(p,brass,.028,4.38,.035,s*2.95,2.2,.105);
  const n=i+1;
  label(mount(p,-1.48,0,0),"M0"+(5+i)+"   •   C0"+n+"   •   P0"+n,2.19,3.91,.102);
  label(mount(p,1.48,0,0),"T0"+n+"   •   V0"+n+"   •   R0"+n,2.19,3.91,.102);
  pair(p,i); rug(p,i);
  const center=mount(p,0,0,2.7);
  pendant(mount(center,0,3.13,0),i);
  for(const s of [-1,1]) {
    const seat=mount(center,s*(r+.56),0,0);
    seat.rotation.y=-s*Math.PI/2;chair(seat,i);
  }
  const finish=[walnut,ink,ivory][i];
  turn(center,finish,[[.46,.02],[.46,.08],[.23,.16],[.13+i*.05,y*.51],[.31,y-.1],[.49,y-.075]]);
  disc(center,brass,r-.015,y-.09,.028);
  disc(center,finish,r,y-.062,.062);
  stillLife(mount(center,0,y,0),i);
  function contact(x,h,z,w,d) {
    const m=shadow.clone();
    m.position.set(x,h,z);m.scale.set(w,d,1);
    center.add(m);
  }
  contact(0,.016,0,1.3,1.3);
  for(const side of [-1,1]) contact(side*(r+.56),.016,0,.76,.69);
  contact(-.29,y+.002,-.17,.53,.26);
  contact(.29,y+.002,.16,.31,.25);
  contact(.29,y+.002,-.23,.22,.22);
  contact(-.18,y+.002,.36,.23,.23);
  batchBoxes(p);
}

// Agrupa detalhes estáticos do mobiliário por acabamento.
function batchBoxes(root) {
  root.updateWorldMatrix(true,true);
  const inverse=root.matrixWorld.clone().invert();
  const batches=new Map();
  root.traverse(m=>{
    if(m.geometry?.type!=='BoxGeometry') return;
    if(m.children.length) return;
    if(!batches.has(m.material)) batches.set(m.material,[]);
    batches.get(m.material).push(m);
  });
  for(const [material,parts] of batches) {
    if(parts.length<3) continue;
    const batch=new T.InstancedMesh(new T.BoxGeometry(),material,parts.length);
    parts.forEach((part,i)=>{
      const {width,height,depth}=part.geometry.parameters;
      const matrix=inverse.clone().multiply(part.matrixWorld);
      batch.setMatrixAt(i,matrix.scale(new T.Vector3(width,height,depth)));
      part.removeFromParent();
      part.geometry.dispose();
    });
    root.add(batch);
  }
}

// Coleção de corredor. As posições locais partem da face da parede.
const bone=0xeee7db, pewter=0x666763, oak=0xb29370, linen=0xbab3a6;
function slab(p,color,w,h,d,r,x,y,z) {
  const path=new T.Shape();
  const a=w/2,b=d/2;
  path.moveTo(-a+r,-b);
  path.lineTo(a-r,-b);path.quadraticCurveTo(a,-b,a,-b+r);
  path.lineTo(a,b-r);path.quadraticCurveTo(a,b,a-r,b);
  path.lineTo(-a+r,b);path.quadraticCurveTo(-a,b,-a,b-r);
  path.lineTo(-a,-b+r);path.quadraticCurveTo(-a,-b,-a+r,-b);
  const edge=Math.min(.014,h*.2);
  const geo=new T.ExtrudeGeometry(path,{depth:h-edge*2,bevelSize:edge,bevelThickness:edge,bevelSegments:4,curveSegments:8});
  geo.rotateX(-Math.PI/2);geo.translate(0,edge-h/2,0);
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.64}));
  p.add(m);m.position.set(x,y,z);
  return m;
}
function benchSeat(p) {
  for(const s of [-1,1]) {
    slab(p,pewter,.1,.29,.46,.035,s*.97,.145,.4);
    slab(p,oak,.08,.51,.06,.022,s*.97,.575,.14);
  }
  slab(p,oak,2.52,.074,.59,.15,0,.317,.4);
  slab(p,pewter,2.44,.025,.52,.14,0,.365,.4);
  for(let i=-5;i<=5;i++) {
    slab(p,linen,.19,.11,.55,.072,i*.22,.433,.407);
    slab(p,bone,.19,.11,.345,.071,i*.22,.682,.183).rotation.x=-1.7;
  }
}
function mist(p) {
  box(p,oak,2.51,1.35,.065,0,1.89,.08);
  box(p,bone,2.46,1.3,.02,0,1.89,.12);
  surface(p,2.27,1.11,1.89,.134,(c,h)=>{
    c.fillStyle='#e7e3d9';c.fillRect(0,0,960,h);
    c.fillStyle='#faf8ee';c.beginPath();c.arc(621,147,85,0,tau);c.fill();
    ['#d2cec2','#b2b2a9','#89918e','#646e6c','#404b4b'].forEach((color,i)=>{
      c.fillStyle=color;c.beginPath();c.moveTo(0,h);
      for(let x=0;x<=960;x++) {
        const t=x*.009+i*4;
        c.lineTo(x,210+i*51+60*Math.sin(t)+12*Math.sin(4*t)+5*Math.cos(11*t)+2*Math.sin(38*t));
      }
      c.lineTo(960,h);c.fill();
    });
  });
}
function opal(p,y,r,h) {
  const profile=Array.from({length:25},(_,k)=>{
    const a=k*Math.PI/24;
    return [r*Math.sin(a),y-r*Math.cos(a)+(k>12?h:0)];
  });
  turn(p,0xfff5dc,profile,true);
}
function sconce(p) {
  slab(p,pewter,.19,.06,.78,.09,0,0,.083).rotation.x=Math.PI/2;
  const stem=mount(p,0,0,.19);
  opal(stem,-.25,.086,.5);
  for(const s of [-1,1]) disc(stem,oak,.095,s*.329-.03,.06);
}
function clockFace(p) {
  const frame=mount(p,0,1.99,.072);
  frame.rotation.x=Math.PI/2;
  disc(frame,pewter,.593,0,.072);
  disc(frame,oak,.558,.072,.018);
  surface(p,1.084,1.084,1.99,.166,c=>{
    c.translate(480,480);c.fillStyle='#f2efe5';c.beginPath();c.arc(0,0,480,0,tau);c.fill();
    c.fillStyle='#414641';
    for(let i=0;i<60;i++) {
      if(i%5) c.fillRect(-3,-444,6,20);
      else c.fillRect(-10,-444,20,74);
      c.rotate(tau/60);
    }
    for(const [angle,width,length] of [[-.96,27,244],[1.04,15,345],[3.45,5,376]]) {
      c.save();c.rotate(angle);if(width===5)c.fillStyle='#a28463';
      c.fillRect(-width/2,-length,width,length+55);c.restore();
    }
    c.beginPath();c.arc(0,0,19,0,tau);c.fill();
  }).material.transparent=true;
}
function consoleShelf(p) {
  slab(p,pewter,2.63,.28,.39,.16,0,.731,.257);
  slab(p,bone,2.69,.054,.445,.19,0,.873,.275);
  for(const s of [-1,1]) {
    for(let k=0;k<27;k++) box(p,oak,.038,.229,.035,s*(.04+k*.043),.728,.458);
    slab(p,pewter,.23,.019,.055,.009,s*.21,.737,.495);
  }
  for(let i=0;i<3;i++) {
    const book=mount(p,-.85,.93+i*.06,.267);
    book.rotation.y=i*.09;
    box(book,[linen,pewter,bone][i],.38,.058,.239,0,0,0);
    box(book,oak,.081,.009,.004,0,0,.121);
  }
  turn(mount(p,.74,.9,.29),linen,[[.073,0],[.12,.046],[.14,.14],[.128,.23],[.061,.32],[.045,.36],[.045,.47],[.036,.47],[.036,.37]]);
  turn(mount(p,1.017,.9,.27),pewter,[[.056,0],[.095,.05],[.1,.119],[.075,.166],[.039,.18],[.039,.217],[.031,.217],[.031,.18]]);
}
function relief(p) {
  for(let i=-1;i<=1;i++) {
    const f=mount(p,i*.74,1.74,.09);
    box(f,oak,.683,1.76,.062,0,0,0);
    box(f,bone,.65,1.72,.024,0,0,.042);
    for(let n=-5;n<=5;n++) {
      const points=[];
      for(let k=0;k<=32;k++) {
        const t=k/32;
        points.push(new T.Vector3(n*.035+.116*Math.sin(t*tau+i*1.7+n*.09),1.54*(t-.5),.056));
      }
      const geo=new T.TubeGeometry(new T.CatmullRomCurve3(points),40,.012,8,false);
      f.add(new T.Mesh(geo,new T.MeshStandardMaterial({color:i?0xccc4b3:0xb5ada2})));
    }
  }
}
function reedPot(p) {
  turn(p,bone,[[.205,0],[.246,.06],[.273,.61],[.27,.68],[.244,.68],[.24,.61]]);
  disc(p,pewter,.247,.624,.012);
  for(let i=0;i<22;i++) {
    const leaf=mount(p,0,.625,0);
    leaf.rotation.y=i*2.4;
    const h=.34+.32*Math.sin(i*9)**2;
    oval(leaf,[0x657364,0x455548,0x919581][i%3],.123,h*.8,0,.041,h,.063).rotation.z=-.12-i*.022;
  }
}
function beacon(p) {
  disc(p,pewter,.269,0,.049);
  disc(p,oak,.196,.049,.026);
  disc(p,pewter,.026,.075,1.09);
  disc(p,oak,.099,1.12,.08);
  opal(p,1.35,.154,.446);
  for(let k=0;k<4;k++) disc(p,linen,.156,1.49+k*.048,.009);
}
function neutralGallery(scene,shadow) {
  const groups=[
    [['N01','Banco',benchSeat],['N02','Serra',mist],['N03','Arandela',p=>{for(const s of [-1,1])sconce(mount(p,s*1.68,1.87,0));}]],
    [['N04','Aparador',consoleShelf],['N05','Relógio',clockFace]],
    [['N06','Relevo',relief],['N07','Folhagem',p=>reedPot(mount(p,-1.39,0,.45))],['N08','Coluna',p=>beacon(mount(p,1.39,0,.45))]]
  ];
  alcoves.forEach((x,i)=>{
    const bay=mount(scene,x,0,-24);
    box(bay,0xfaf9f6,4.98,3.42,.04,0,1.71,.025);
    for(const [id,,build] of groups[i]) {
      const item=group(bay);item.name=id;build(item);
    }
    label(bay,groups[i].map(([id,name])=>id+' '+name).join('    /    '),3.16,3.02,.052);
    for(const s of [-1,1]) {
      const m=shadow.clone();m.scale.set(i===2 ? .63:1.29,.58,1);
      if(i===1) { m.material=m.material.clone();m.material.opacity=.28; }
      m.position.set(s*(i===2?1.39:.65),.007,.42);bay.add(m);
    }
    batchBoxes(bay);
  });
}

const steel=0x999d9c, joint=0x505657, recess=0x242b2d;
function ceilingLamp(p) {
  disc(p,pewter,.18,-.06,.06);
  disc(p,oak,.133,-.086,.028);
  disc(p,steel,.027,-.52,.44);
  turn(p,bone,[[.065,-.41],[.19,-.48],[.48,-.54],[.59,-.612],[.59,-.64],[.34,-.64]]);
  disc(p,oak,.561,-.66,.022);
  turn(p,bone,[[.43,-.66],[.49,-.73],[.49,-.76],[.37,-.76]]);
  turn(p,ivory,[[.397,-.75],[.38,-.82],[.31,-.874],[.16,-.91],[0,-.918]],true);
  disc(p,pewter,.089,-.927,.023);
  for(let k=0;k<3;k++) {
    const arm=group(p);
    arm.rotation.y=k*tau/3;
    box(arm,pewter,.017,.148,.022,.454,-.693,0);
  }
}

function ventilation(p,branches=[[.99,.224,3.39],[1.59,.122,2.71]],ceiling=false) {
  // Dois ramais com curvas de raio constante e juntas de inspeção.
  for(const [z,r,span] of branches) {
    const y=ceiling ? 0 : 3.73, bend=Math.min(.46,z-.09);
    const path=new T.CurvePath();
    const v=(x,d)=>new T.Vector3(x,y,d);
    const line=(a,b)=>path.add(new T.LineCurve3(a,b));
    const end=span-bend, k=bend*.552285;
    line(v(-span,0),v(-span,z-bend));
    path.add(new T.CubicBezierCurve3(v(-span,z-bend),v(-span,z-bend+k),v(-end-k,z),v(-end,z)));
    line(v(-end,z),v(end,z));
    path.add(new T.CubicBezierCurve3(v(end,z),v(end+k,z),v(span,z-bend+k),v(span,z-bend)));
    line(v(span,z-bend),v(span,0));
    const pipe=new T.Mesh(new T.TubeGeometry(path,Math.max(144,Math.ceil(span*36)),r,32,false),
      new T.MeshStandardMaterial({color:r>.2?0xb2b1aa:0xdfded6,roughness:.47,metalness:.23}));
    p.add(pipe);
    for(const s of [-1,1]) {
      const collar=mount(p,s*span,y,.04);
      collar.rotation.x=Math.PI/2;
      disc(collar,joint,r+.064,0,.055);
      disc(collar,steel,r+.043,.055,.036);
      const supports=span>4 ? [2,6,10,14].filter(x=>x<end-.12) : [.78,end-.16];
      for(const x of supports) {
        const band=mount(p,s*x,y,z);
        band.rotation.z=Math.PI/2;
        disc(band,joint,r+.011,-.051,.102);
        disc(band,steel,r+.022,-.036,.072);
        if(ceiling) {
          box(p,pewter,.04,.035,z,s*x,y,z/2);
          box(p,pewter,.15,.13,.03,s*x,y,.015);
        } else {
          box(p,pewter,.04,.47,.035,s*x,y+.235,z);
          box(p,pewter,.15,.03,.13,s*x,4.185,z);
        }
      }
    }
  }
}
function linearGrille(p) {
  slab(p,joint,2.14,.005,.51,.045,0,.006,0);
  slab(p,steel,2.11,.004,.48,.038,0,.01,0);
  box(p,recess,1.98,.002,.375,0,.013,0);
  for(let i=-24;i<=24;i++) box(p,steel,.018,.004,.376,i*.04,.016,0);
  for(const s of [-1,1]) {
    box(p,pewter,1.981,.002,.012,0,.019,s*.12);
    for(const t of [-1,1]) box(p,joint,.021,.002,.021,s*1.017,.014,t*.181);
  }
}
function roundGrille(p) {
  disc(p,joint,.478,.004,.004);
  disc(p,steel,.464,.008,.004);
  disc(p,recess,.411,.012,.002);
  for(let i=1;i<=9;i++) {
    const r=i*.043;
    turn(p,steel,[[r-.009,.014],[r-.009,.019],[r+.009,.019],[r+.009,.014]]);
  }
  for(let k=0;k<4;k++) box(p,pewter,.82,.003,.017,0,.02,0).rotation.y=k*Math.PI/4;
  disc(p,steel,.079,.021,.003);
  disc(p,joint,.033,.024,.001);
}
function utilityCollection(scene) {
  const {x,z,height}=utilityBay;
  const bay=mount(scene,x,0,z);
  box(bay,0xfaf9f6,7.96,height,.04,0,height/2,.025);
  box(bay,bone,7.96,.14,3.8,0,height+.07,1.9);
  box(bay,pewter,7.96,.034,.032,0,height+.02,3.8);
  const exhibits=[
    ['N09','Ópala',ceilingLamp,0,height,2.63],
    ['N10','Dutos',ventilation,0,0,0],
    ['N11','Linear',linearGrille,-2.26,0,2.36],
    ['N12','Radial',roundGrille,0,0,2.36],
    ['N13','Veneziana',p=>{
      p.rotation.x=Math.PI/2;
      linearGrille(p);
      for(let i=-4;i<=4;i++) box(p,linen,1.99,.016,.031,0,.041,i*.041).rotation.x=.54;
    },2.26,1.52,.051]
  ];
  for(const [id,name,build,a,b,c] of exhibits) {
    const item=mount(bay,a,b,c);
    item.name=id;
    build(item);
    const top=b===height||id==='N10';
    label(mount(bay,top?(b?-1:1):a,0,0),id+'   '+name,1.59,top?2.96:.85,.06);
  }
  batchBoxes(bay);
}

export function corridorUtilities(scene,height,hall) {
  const fixtures=group(scene);
  for(const side of [-1,1]) {
    const wall=mount(fixtures,side*3,height-4.2,-45);
    wall.rotation.y=-side*Math.PI/2;
    ventilation(wall,[[.42,.224,14],[.84,.122,13.36]]);
  }
  // No teto, o eixo longitudinal acompanha o corredor e as curvas voltam para cima.
  function run(x,start,end,radius) {
    const pipe=mount(fixtures,x,height,hall.front-1-(start+end)/2);
    pipe.rotation.set(Math.PI/2,Math.PI/2,0,'YXZ');
    ventilation(pipe,[[.47,radius,(end-start)/2]],true);
  }
  run(-3.05,1.5,11,.224);
  run(-2.57,3,8,.122);
  run(2.9,7,16,.122);
  run(3.1,24,36,.224);
  run(2.62,28,34,.122);
  run(-2.95,31,39,.224);
  linearGrille(mount(fixtures,0,0,-67.8));
  for(const [side,distance] of [[-1,6],[1,15],[-1,26]]) {
    const frame=mount(fixtures,side*hall.half,0,hall.front-distance);
    frame.rotation.y=-side*Math.PI/2;
    relief(frame);
  }
  for(const distance of [4,37]) linearGrille(mount(fixtures,0,0,hall.front-distance));
  wornTiles(fixtures,hall);
  batchBoxes(fixtures);
}

function receptionFinishes(scene) {
  // Tapete contínuo em escala real, com campo de leques e cercadura dupla.
  const rug=surface(scene,22,22,.004,-81.5,c=>{
    c.fillStyle='#902029';
    c.fillRect(0,0,960,960);
    c.lineWidth=1;
    for(let j=-1;j<=34;j++) for(let i=-1;i<=20;i++) {
      const x=i*48+(j%2)*24,y=j*28;
      c.fillStyle=j%2?'#96242a':'#8a1c26';
      c.beginPath();c.moveTo(x,y+20);c.arc(x,y+20,32,-2.42,-.72);c.closePath();c.fill();
      c.strokeStyle='#aa3833';
      for(let k=-3;k<=3;k++) {
        c.beginPath();c.moveTo(x,y+18);c.lineTo(x+30*Math.sin(k*.26),y+20-30*Math.cos(k*.26));c.stroke();
      }
      c.beginPath();c.arc(x,y+20,32,-2.42,-.72);c.stroke();
    }
    for(const [inset,width,color] of [[23,28,'#561522'],[8,2,'#dfa35e'],[14,1,'#c18a54'],[33,1,'#c18a54'],[39,3,'#dfa35e'],[46,1,'#d18050']]){
      c.strokeStyle=color;c.lineWidth=width;c.strokeRect(inset,inset,960-inset*2,960-inset*2);
    }
    for(let s=0;s<4;s++){
      for(let n=0;n<38;n++){
        c.save();c.translate(24+n*24,24);c.rotate(Math.PI/4);
        c.strokeStyle='#c78750';c.strokeRect(-5,-5,10,10);
        c.fillStyle='#cc7346';c.fillRect(-2,-2,4,4);c.restore();
      }
      c.translate(960,0);c.rotate(Math.PI/2);
    }
    const pixels=c.getImageData(0,0,960,960);
    for(let n=0;n<pixels.data.length;n+=4){
      const tone=7*Math.sin(n*13.73)+4*Math.cos(n*.021);
      for(let j=0;j<3;j++) pixels.data[n+j]+=tone;
    }
    c.putImageData(pixels,0,0);
  });
  rug.rotation.x=-Math.PI/2;
  rug.material=new T.MeshStandardMaterial({map:rug.material.map,roughness:1});
  const lining=group(scene);
  const tones=[0x996849,0xb18058,0xa77551,0xa16d4b];
  const darkTones=[0x522c20,0x633829,0x5b3224,0x572f22];
  function panel(x,z,angle,width,bottom=0,dark=false) {
    const palette=dark?darkTones:tones;
    const wall=mount(lining,x,bottom,z);
    wall.rotation.y=angle;
    const height=receptionHeight-bottom, count=Math.round(width/.2);
    const pitch=width/count, trim=.17;
    box(wall,dark?0x20120d:0x483023,.04,height,width,-.023,height/2,0);
    for(let k=0;k<count;k++) {
      const at=(k+.5)*pitch-width/2;
      box(wall,palette[(k*7+Math.floor(k/3))%4],.08,height-2*trim,pitch-.036,-.08,height/2,at);
      box(wall,dark?0x86563b:0xc29671,.012,height-2*trim,.009,-.117,height/2,at+pitch/2-.022);
    }
    for(const y of [trim/2,height-trim/2]) box(wall,dark?0x422317:0x60402c,.126,trim,width,-.064,y,0);
  }
  for(const s of [-1,1]) {
    if(s>0) panel(11,-81.5,0,22);
    panel(s*6.165,-70.5,-Math.PI/2,9.43);
  }
  for(const [z,width] of barShelves.sides) panel(-11,z,Math.PI,width,0,true);
  panel(-11,barShelves.z,Math.PI,barShelves.opening,barShelves.top,true);
  for(const s of [-1,1]) panel(s*6.165,-92.5,Math.PI/2,9.43);
  panel(0,-92.5,Math.PI/2,2.9,2.79);
  panel(0,-70.5,-Math.PI/2,2.9,2.79);
  batchBoxes(lining);
}

function receptionFurniture(scene,shadow) {
  receptionFinishes(scene);
  const {desk}=reception;
  const counter=mount(scene,desk.x,0,desk.z);
  shadow=shadow.clone();
  shadow.material=shadow.material.clone();
  shadow.material.color.setHex(0x100705);
  function shade(parent,x,z,w,d) {
    const m=shadow.clone();
    m.position.set(x,.006,z);
    m.scale.set(w,d,1);
    parent.add(m);
  }
  const pot=new T.Group();
  reedPot(pot);
  for(const {x,z} of reception.pots) {
    const planter=mount(scene,x,.005,z);
    planter.rotation.y=Math.sign(x)*.6;
    planter.add(pot.clone());
    shade(scene,x,z,.65,.65);
  }
  counter.rotation.y=Math.PI/2;
  const {length}=desk;
  slab(counter,pewter,length,.13,.76,.04,0,.075,0);
  slab(counter,bone,length,.88,.89,.04,0,.57,0);
  slab(counter,oak,length,.045,.93,.04,0,1.015,0);
  slab(counter,bone,length,.09,1,.04,0,1.075,0);
  for(let x=-length/2+.05;x<length/2;x+=.077)
    box(counter,oak,.044,.64,.04,x,.462,.448);
  for(let x=.5;x<length;x+=1) shade(counter,x-length/2,0,1.23,1.04);
  slab(counter,oak,length,.067,.48,.04,0,.775,-.666);
  batchBoxes(counter);
  const lamps=receptionLights(scene,desk);
  buildBooths(scene);
  boothSettings(scene,shadow);
  return lamps;
}

function receptionLights(scene,desk) {
  const ceiling=surface(scene,22,22,receptionHeight-.008,desk.z,c=>{
    c.fillStyle='#402820';c.fillRect(0,0,960,960);
    for(let row=-1;row<=16;row++) for(let col=-1;col<=8;col++){
      c.save();
      c.translate(col*128+(row%2)*64,row*64);
      c.rotate(Math.PI/4);
      c.fillStyle=(row+col)%2?'#513125':'#48291f';
      c.fillRect(-42,-42,84,84);
      c.strokeStyle='#281a16';c.lineWidth=3;c.strokeRect(-44,-44,88,88);
      c.shadowColor='#ffc76a';c.shadowBlur=14;
      c.strokeStyle='#916434';c.lineWidth=1.6;c.strokeRect(-39,-39,78,78);
      c.fillStyle='#d8a656';c.fillRect(-3,-3,6,6);
      c.restore();
    }
  });
  ceiling.rotation.x=Math.PI/2;
  const map=ceiling.material.map;
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.set(.8,.8);
  ceiling.material=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffdfaa,emissiveIntensity:.46});
  const lamps=[];
  const lampX=(-11+desk.x-.5)/2;
  recessedBar(scene);
  drinksCoolers(scene);
  for(const offset of [-7,-3.5,0,3.5,7]) {
    const lampY=5.94+offset*.13;
    const lamp=mount(scene,lampX,lampY,desk.z+offset);
    lamp.scale.set(.84,1.05,.84);
    const shade=pendant(lamp,2,(receptionHeight-lampY)/1.05);
    const glow=new T.PointLight(0xffd18a,13,9,2);
    glow.position.set(lampX,lampY-.37,desk.z+offset);
    scene.add(glow);
    lamps.push({shade,glow});
  }
  return lamps;
}

// Uma mesa e um jardim no eixo de cada sofá.
function boothSettings(scene,shadow) {
  gardenWave(scene);

  const table=new T.Group();
  const {x,width,depth,height}=boothTable;
  slab(table,walnut,width-.06,.04,depth-.06,.21,0,height-.069,0);
  slab(table,brass,width,.018,depth,.22,0,height-.047,0);
  slab(table,bone,width,.038,depth,.22,0,height-.019,0);
  for(const s of [-1,1]) {
    const foot=mount(table,s*.66,0,0);
    const shade=shadow.clone();
    shade.scale.set(.72,.72,1);
    foot.add(shade);
    turn(foot,pewter,[[.31,.01],[.31,.04],[.27,.062],[.123,.094],[.082,.17],
      [.082,height-.22],[.125,height-.14],[.22,height-.08]]);
    disc(foot,brass,.085,.171,.024);
  }
  for(const z of booths.centers) {
    const top=table.clone();
    top.position.set(x,0,z);
    scene.add(top);
  }
}

function drinksCoolers(scene) {
  const unit=group(scene);
  const white=0xd1dbd6,frame=0x263231;
  const lit=(color,...size)=>{
    const m=box(unit,color,...size);
    m.material=new T.MeshBasicMaterial({color});
  };
  // Nicho com iluminação interna, visto através da porta.
  box(unit,frame,1.51,2.67,.12,0,1.34,-.47);
  lit(0x809b9b,1.36,2.04,.026,0,1.38,-.397);
  for(const s of [-1,1]) {
    box(unit,frame,.115,2.65,.94,s*.694,1.34,.053);
    box(unit,steel,.068,2.15,.064,s*.66,1.37,.515);
    lit(0xe1f8ef,.022,1.98,.024,s*.617,1.36,.397);
  }
  box(unit,frame,1.5,.34,1.04,0,.18,0);
  box(unit,frame,1.5,.24,1.04,0,2.55,0);
  lit(0xcadad2,1.34,.106,.012,0,2.55,.528);
  for(let k=0;k<6;k++) box(unit,steel,1.02,.012,.024,-.094,.081+k*.035,.527);
  lit(0x9ee3d6,.11,.048,.01,.562,.17,.533);
  for(const y of [.34,2.399]) box(unit,steel,1.38,.062,.061,0,y,.515);
  for(const y of [.91,1.65]) box(unit,steel,.043,.04,.135,.59,y,.58);
  box(unit,white,.046,.81,.045,.59,1.28,.651);
  const glass=box(unit,white,1.26,2.01,.018,0,1.37,.49);
  glass.material=new T.MeshBasicMaterial({color:0xa5e3ee,transparent:true,opacity:.14,depthWrite:false});
  const drinks=[];
  for(let row=0;row<4;row++) {
    const y=.37+row*.507;
    box(unit,white,1.26,.025,.78,0,y,0);
    lit(0xaec2bf,1.25,.034,.029,0,y,.393);
    for(let j=0;j<6;j++) drinks.push({x:(j-2.5)*.19,y:y+.013,row,j});
  }
  const colors=[0x365b3e,0x994721,0x246365,0x665028];
  function bottles(profile,labels) {
    const geometry=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),16);
    const m=new T.InstancedMesh(geometry,new T.MeshBasicMaterial(),drinks.length);
    drinks.forEach(({x,y,row,j},i)=>{
      m.setMatrixAt(i,new T.Matrix4().makeTranslation(x,y,.19));
      m.setColorAt(i,new T.Color(labels?(j<3?0xe3cba2:0xbdd5cd):colors[(row+(j<3?0:1))%4]));
    });
    unit.add(m);
  }
  bottles([[.066,0],[.066,.232],[.031,.289],[.026,.38],[0,.38]],false);
  bottles([[.067,.064],[.067,.164]],true);
  bottles([[.03,.353],[.03,.38],[0,.38]],true);
  batchBoxes(unit);
  for(const z of coolers.centers){
    const cooler=unit.clone();
    cooler.position.set(coolers.x,0,z);
    cooler.rotation.y=Math.PI/2;
    scene.add(cooler);
  }
}

function brickwork(c,w,h) {
  c.fillStyle='#412519';
  c.fillRect(0,0,w,h);
  const palette=['#78442b','#673724','#805038','#6e402b'];
  for(let j=0;j<h/18;j++) for(let i=-1;i<w/52;i++){
    c.fillStyle=palette[(j*7+i*i+j*i)%4];
    c.fillRect(i*52+(j%2)*26,j*18,50.6,16.7);
  }
}

function recessedBar(scene) {
  const {z,levels,opening,top}=barShelves;
  const bay=mount(scene,-10.88,0,z);
  bay.rotation.y=Math.PI/2;
  // Moldura de madeira com intradorso curvo e acabamento de latão.
  const frame=new T.Shape();
  frame.moveTo(-6.2,0);frame.lineTo(6.2,0);frame.lineTo(6.2,top);
  frame.lineTo(-6.2,top);frame.closePath();
  const openingPath=new T.Path();
  openingPath.moveTo(-6,1.21);openingPath.lineTo(-6,3.57);
  openingPath.bezierCurveTo(-6,5.02,6,5.02,6,3.57);
  openingPath.lineTo(6,1.21);openingPath.closePath();
  frame.holes.push(openingPath);
  const geo=new T.ExtrudeGeometry(frame,{depth:.74,bevelEnabled:false,curveSegments:64});
  geo.translate(0,0,-.75);
  const wood=new T.MeshStandardMaterial({color:walnut});
  bay.add(new T.Mesh(geo,wood));
  const outline=openingPath.getSpacedPoints(320).slice(0,-1).map(v=>new T.Vector3(v.x,v.y,0));
  const curve=new T.CatmullRomCurve3(outline,true);
  const border=new T.Mesh(new T.TubeGeometry(curve,320,.025,8,true),
    new T.MeshStandardMaterial({color:brass}));
  bay.add(border);
  const back=surface(bay,opening,top,top/2,-.754,(c,h)=>{
    brickwork(c,960,h);
    for(const level of [...levels,3.78]){
      const y=h*(1-level/top);
      const light=c.createLinearGradient(0,y,0,y+68);
      light.addColorStop(0,'#ffcb6cce');
      light.addColorStop(.37,'#f69e3655');
      light.addColorStop(1,'#ffab3400');
      c.fillStyle=light;c.fillRect(0,y,960,68);
    }
  });
  back.material.color.setHex(0xffe6c5);
  for(const y of levels){
    box(bay,walnut,12.12,.09,.77,0,y-.045,-.365);
    box(bay,brass,12.1,.012,.012,0,y-.042,.025);
    if(y>levels[0]) box(bay,bone,11.98,.016,.046,0,y-.1,-.18).material=new T.MeshBasicMaterial({color:0xffce79});
  }
  for(const s of [-1,1]) box(bay,walnut,.085,1.53,.72,2*s,1.985,-.38);
  for(let k=0;k<80;k++)box(bay,oak,.119,.95,.04,-5.925+.15*k,.616,.005);
  batchBoxes(bay);
}

// Fraturas fixas para que o piso não mude ao recarregar a sala.
function wornTiles(parent,{holes,tile}) {
  let seed=742;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  const chips=[];
  for(const hole of holes) {
    const z=hole.front-tile/2;
    const mortar=surface(parent,tile,tile,hole.top+.001,z,c=>{
      c.fillStyle='#89857d';
      c.fillRect(0,0,960,960);
      for(let i=0;i<960;i+=24) {
        c.fillStyle='#716d6655';
        c.fillRect(i,0,7,960);
      }
      for(let i=0;i<35000;i++) {
        c.fillStyle=random()<.5?'#302d2840':'#ede8d944';
        c.fillRect(random()*960,random()*960,random()*9,random()*7);
      }
      c.strokeStyle='#413e3955';
      c.lineWidth=20;
      c.strokeRect(0,0,960,960);
    });
    mortar.position.x=hole.x;
    mortar.rotation.x=-Math.PI/2;
    const cracks=surface(parent,3*tile,3*tile,.003,z,c=>{
      c.lineJoin='round';
      function fracture(x,y,angle,length,width) {
        c.beginPath();
        c.moveTo(x,y);
        for(let i=0;i<length;i++) {
          const a=angle+random()*1.35-.675;
          x+=Math.cos(a)*14;
          y+=Math.sin(a)*14;
          c.lineTo(x,y);
        }
        c.strokeStyle='#565452';
        c.lineWidth=width;
        c.stroke();
        if(width>1.5) for(const side of [-1,1])
          fracture(x,y,angle+side*random(),length*.54,width*.6);
      }
      for(let i=0;i<7;i++) {
        const angle=i*Math.PI/2;
        c.save();
        c.translate(480,480);
        c.rotate(angle);
        const y=random()*270-135;
        fracture(158,y,random()-.5,5+random()*10,2+random()*2);
        c.fillStyle='#88847c';
        c.beginPath();
        c.moveTo(159,y-15);
        c.lineTo(168+random()*27,y-4);
        c.lineTo(171,y+6);
        c.lineTo(159,y+24);
        c.fill();
        c.restore();
      }
      c.clearRect(320,320,320,320);
    });
    cracks.position.x=hole.x;
    cracks.rotation.x=-Math.PI/2;
    cracks.material.transparent=true;
    cracks.material.depthWrite=false;
    // Lascas de cerâmica sobre a argamassa e junto às bordas.
    for(let i=0;i<52;i++) {
      const a=random()*Math.PI*2;
      const r=(i<35?.34:.62)+random()*.22;
      const x=r*Math.cos(a),d=r*Math.sin(a);
      const y=Math.max(Math.abs(x),Math.abs(d))<tile/2?hole.top:0;
      const size=i<4 ? .105+random()*.105 : .014+random()**3*.095;
      const shape=new T.Shape();
      shape.moveTo(-size,0);
      shape.lineTo(size*.72,size*.45);
      shape.lineTo(size,-size*.3);
      shape.lineTo(-size*.27,-size*.8);
      const geo=new T.ExtrudeGeometry(shape,{depth:.009+size*.14,bevelEnabled:false});
      geo.rotateX(-Math.PI/2);
      geo.rotateY(a*3);
      geo.translate(hole.x+x,y+.002,z+d);
      chips.push(...geo.attributes.position.array);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(chips,3));
  geometry.computeVertexNormals();
  parent.add(new T.Mesh(geometry,new T.MeshStandardMaterial({color:0xc6cdd2})));
}
