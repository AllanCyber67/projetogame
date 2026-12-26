import * as T from '../novo-jogo/vendor/three.module.js';
import {booths,reception} from './room.js';

const {sin,cos,PI}=Math;
const span=10.68;
function wave(x) {
  const y=3.97+.78*sin(.65*x+.3)+.39*cos(.98*x-.3)+.27*sin(.31*x);
  const radius=1.38+.33*sin(.85*x+1)+.18*cos(1.26*x);
  const cap=Math.max(0,(Math.abs(x)-9.32)/1.36);
  return [y,radius*Math.sqrt(Math.max(0,1-cap*cap))];
}

// Uma malha com cores pré-calculadas, sem luzes pontuais por módulo.
export function gardenWave(scene) {
  const wall=new T.Group();
  wall.position.set(booths.wall,0,reception.desk.z);
  wall.rotation.y=-PI/2;
  scene.add(wall);
  let seed=89;
  function rand() {
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  }
  const vertices=[],colors=[],indices=[];
  function vertex(x,y,z,c,k=1) {
    vertices.push(x,y,z);
    colors.push(c.r*k,c.g*k,c.b*k);
    return vertices.length/3-1;
  }
  const moss=new T.Color(0x20371c),gold=new T.Color(0xffcf75);
  const halo=document.createElement('canvas');
  halo.width=1536;halo.height=512;
  const ctx=halo.getContext('2d');
  ctx.scale(halo.width/22,halo.height/8.5);
  ctx.beginPath();
  for(let j=0;j<=512;j++) {
    const x=-span*cos(2*PI*j/512);
    const [y,r]=wave(x);
    ctx.lineTo(x+11,8.5-y+(j<256?r:-r));
    if(j>256) continue;
    const n=vertex(x,y-r,.06,moss);
    vertex(x,y+r,.06,moss);
    if(j) indices.push(n-2,n,n+1,n-2,n+1,n-1);
  }
  ctx.closePath();
  ctx.shadowColor='#ffc24d';ctx.shadowBlur=31;
  ctx.strokeStyle='#ffdb88';ctx.lineWidth=.054;
  ctx.stroke();ctx.stroke();
  const light=new T.Mesh(new T.PlaneGeometry(22,8.5),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(halo),transparent:true,opacity:.28,depthWrite:false,blending:T.AdditiveBlending
  }));
  light.position.set(0,4.25,.035);wall.add(light);

  const palette=[0x396441,0x55753b,0x204931,0x769249,0x385936,0x899e55].map(c=>new T.Color(c));
  for(let i=0;i<3400;i++) {
    const x=(rand()*2-1)*span;
    const [mid,r]=wave(x);
    const t=rand()*2-1,y=mid+t*r,z=.07+rand()*.14;
    const a=rand()*2*PI,dx=cos(a),dy=sin(a);
    const len=(.18+.23*rand())*Math.min(1,r*2),w=len*(.19+.17*rand());
    const c=palette[Math.floor(rand()*palette.length)].clone();
    c.lerp(gold,.05*Math.abs(t)**5);
    const k=.36+.35*rand();
    const b=vertex(x,y,z,c,.34*k);
    vertex(x+dx*len*.46-dy*w,y+dy*len*.46+dx*w,z+.074,c,k);
    vertex(x+dx*len*.46,y+dy*len*.46,z+.12,c,1.36*k);
    vertex(x+dx*len*.46+dy*w,y+dy*len*.46-dx*w,z+.074,c,.7*k);
    vertex(x+dx*len,y+dy*len,z+.05,c,1.12*k);
    indices.push(b,b+2,b+1,b,b+3,b+2,b+1,b+2,b+4,b+2,b+3,b+4);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  wall.add(new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})));
}
