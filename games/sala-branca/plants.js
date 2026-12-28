import * as T from '../novo-jogo/vendor/three.module.js';
import {box} from './pistol.js';
import {nursery} from './room.js';

const V=T.Vector3, {sin,cos,PI}=Math;
const radial=(a,r,h)=>new V(sin(a)*r,h,cos(a)*r);
const greens=[0x204c39,0x37674a,0x60804c,0x739753,0x396953,0x97aa61];
const foliage=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.66});

// Compartilha uma malha por planta, inclusive caules e nervuras.
function grow(parent,index) {
  const positions=[],colors=[],indices=[];
  let seed=111+index;
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  function vertex(v,c,k){
    positions.push(v.x,v.y,v.z);
    colors.push(c.r*k,c.g*k,c.b*k);
  }
  function join(a,b,stride){
    indices.push(a,b,a+stride,b,b+stride,a+stride);
  }
  function stem(a,b,r,color=0x516038) {
    const c=new T.Color(color),axis=b.clone().sub(a).normalize();
    const u=axis.clone().cross(Math.abs(axis.y)>.95?new V(1,0,0):new V(0,1,0)).normalize();
    const v=axis.clone().cross(u);
    for(let j=0;j<=5;j++){
      const angle=2*PI*j/5,n=positions.length/3;
      const off=u.clone().multiplyScalar(r*cos(angle)).addScaledVector(v,r*sin(angle));
      vertex(a.clone().add(off),c,.75);
      vertex(b.clone().add(off),c,1);
      if(j) join(n-2,n-1,2);
    }
  }
  function leaf(base,delta,width,bow,tint,steps=6) {
    const c=new T.Color(greens[tint%greens.length]);
    const side=new V(delta.z,0,-delta.x).normalize();
    side.y=(random()-.5)*.8;
    const twist=(random()-.5)*.48;
    for(let j=0;j<=steps;j++){
      const t=j/steps,mid=base.clone().addScaledVector(delta,t);
      mid.y+=4*bow*t*(1-t);
      const w=width*sin(PI*t)**.7*(1.24-.52*t);
      const n=positions.length/3;
      for(const k of [-1,-.045,0,.045,1]){
        const pt=mid.clone().addScaledVector(side,k*w);
        pt.y+=w*(twist*k*t-.32*Math.abs(k));
        vertex(pt,c,(.5+.62*t)*(k===0?1.85:k<0 ? .83:1));
      }
      if(j) for(let k=0;k<4;k++) join(n-5+k,n-4+k,5);
    }
  }
  function frond(base,a,r,rise,arch,count) {
    let prev=base;
    const tint=Math.floor(random()*4);
    for(let j=1;j<=count;j++){
      const t=j/count,pt=base.clone().add(radial(a,r*t,rise*t+arch*4*t*(1-t)));
      stem(prev,pt,.011*(1.1-t)+.002);
      const len=(.09+.27*sin(PI*t)**.67)*r;
      for(const s of [-1,1]) leaf(pt,radial(a+s*1.06,len,-len*(.35+random()*.45)),len*.125,.042,tint+(j%3===0?1:0),4);
      prev=pt;
    }
  }
  if(index===0) {
    for(let j=0;j<16;j++) {
      const a=2.4*j,r=.38+random()*.85,h=3.22-1.66*r+random()*.44;
      const foot=radial(a,.14,0),tip=radial(a,r*.36,h*.56);
      stem(foot,tip,.023);
      leaf(tip,radial(a,r*.64,h*.44-r*.32),.145+random()*.11,.18+r*.24,j%5,18);
    }
  } else if(index===1) {
    for(let j=0;j<4;j++) {
      const a=j*2.4,top=radial(a,.36,1.12+.43*j);
      stem(radial(a,.14,0),top,.036,0x736348);
      for(let k=0;k<6;k++) frond(top,a+k*PI/3,.7+random()*.42,random()*.91-.52,.28,16);
    }
  } else if(index===2) {
    for(let j=0;j<10;j++) for(let k=0;k<8;k++){
      const base=new V((k-3.5)*.27,.19+j*.26,0);
      for(let m=0;m<8;m++) {
        const a=m*2.4+j,len=.14+.19*random();
        leaf(base,new V(len*sin(a),len*cos(a),.08+random()*.29),len*.31,.06,(k+j+m%3)%6);
      }
    }
  } else if(index===3) {
    for(let j=0;j<7;j++) {
      let prev=new V((j-3)*.272,0,0);
      for(let k=1;k<=15;k++) {
        const pt=new V((j-3)*.272+.093*sin(k+j),k*.18,.05);
        stem(prev,pt,.012);
        leaf(pt,new V((k%2?1:-1)*(.12+.15*random()),random()*.31-.1,.16),.104,.06,(k+j)%5);
        prev=pt;
      }
    }
  } else if(index===4) {
    for(let j=0;j<16;j++){
      const a=j*2.4,steps=6+Math.floor(random()*11);
      let prev=radial(a,.18,0);
      for(let k=0;k<steps;k++){
        const pt=radial(a+.12*sin(k),.47+.08*sin(j+k*.4),.109-.115*k);
        stem(prev,pt,.008);
        leaf(pt,radial(a+(k%2?1:-1)*.86,.16,-.196),.088,.059,(k+j)%6);
        prev=pt;
      }
      leaf(radial(a,.07,0),radial(a,.35,.14),.115,.13,j);
    }
  } else if(index===6) {
    for(let j=0;j<23;j++) {
      const a=j*2.4,t=j/23;
      leaf(radial(a,.15,0),radial(a,.24+.64*t,2.9-1.7*t),.11,.21,j%5,18);
    }
  } else if(index===7) {
    for(let j=0;j<6;j++) {
      const a=j*2.4,top=radial(a,.34,1.35+.21*j);
      stem(radial(a,.08,0),top,.027);
      for(let k=0;k<7;k++)
        leaf(top,radial(a+k*.9,.56,.44-.11*k),.18,.27,k%5,12);
    }
  } else {
    for(let j=0;j<26;j++) frond(radial(j*2.4,.08,0),j*2.4,.52+random()*.55,.39-1.52*j/26,.27+random()*.2,14);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  parent.add(new T.Mesh(geo,foliage));
}

export function floorPlant(base,i,{mount,turn,disc}) {
  const stone=0xe6e2d7,wood=0x977752,soil=0x393831;
  disc(base,soil,.349,.012,.063);
  turn(base,i?0xa6a59b:stone,[[.335,.072],[.399,.14],[.451,.71],[.449,.78],[.412,.78],[.401,.71]]);
  disc(base,soil,.412,.72,.018);
  disc(base,wood,.39,.115,.028);
  grow(mount(base,0,.73,0),i);
}

export function nurseryPlants(scene,{mount,label,shadow,turn,disc}) {
  const names=['Estrelícia','Areca','Jardim vertical','Trepadeira','Jiboia','Samambaia'];
  const stone=0xe6e2d7,wood=0x977752,soil=0x393831;
  nursery.forEach((x,i)=>{
    const bay=mount(scene,x,0,-24);
    const id='V0'+(i+4);
    bay.name=id;
    const caption=id+"    /    "+names[i];
    if(i<2) {
      box(bay,soil,.69,.096,.033,0,.475,1.715);
      label(bay,caption,.68,.475,1.734);
    } else label(bay,caption,2.12,i<4 ? 4.02 : .34,.066);
    if(i===2){
      verticalGarden(bay,mount,wood);
    } else if(i===3){
      box(bay,stone,2.1,.59,.61,0,.325,.33);
      box(bay,soil,1.98,.04,.52,0,.61,.33);
      for(let n=-4;n<=4;n++) box(bay,wood,.036,2.96,.04,n*.25,2,.159);
      for(let j=0;j<7;j++) box(bay,wood,2.12,.038,.045,0,.88+j*.423,.193);
      grow(mount(bay,0,.625,.237),i);
    } else if(i<2){
      const base=mount(bay,0,0,1.28);
      base.add(shadow.clone());
      floorPlant(base,i,{mount,turn,disc});
    } else {
      box(bay,stone,3.18,.13,2,0,4.585,1);
      const pot=mount(bay,0,3.03,1.1);
      disc(pot,soil,.095,1.43,.06);
      disc(pot,wood,.013,.96,.49);
      for(let k=0;k<3;k++) {
        const arm=mount(pot,0,.96,0);
        arm.rotation.y=2*PI*k/3;
        box(arm,soil,.012,.671,.012,.18,-.266,0).rotation.z=.594;
      }
      turn(pot,stone,[[0,0],[.19,.034],[.305,.129],[.38,.29],[.38,.445],[.345,.445],[.345,.382]]);
      disc(pot,wood,.385,.388,.035);
      disc(pot,soil,.35,.412,.014);
      grow(mount(pot,0,.413,0),i);
    }
  });
}

function verticalGarden(parent,mount,wood) {
  box(parent,wood,2.34,2.8,.25,0,2.08,.135);
  box(parent,0x233a2b,2.23,2.69,.084,0,2.08,.296);
  grow(mount(parent,0,.7,.34),2);
}
