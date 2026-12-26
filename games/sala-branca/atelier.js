import * as T from '../novo-jogo/vendor/three.module.js';
import {box,group} from './pistol.js';
import {atelier} from './room.js';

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
    c.fillStyle='#ffe4af'; c.fillText(text,480,62);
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

export function showroom(scene) {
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
}
