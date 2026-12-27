import * as T from '../novo-jogo/vendor/three.module.js';
import {forearm,fabric,gloveCloth,gripLeather} from './outfit.js';

const V=T.Vector3, thread=0x8a8880;
// A trama segue as coordenadas da luva, inclusive nas dobras dos dedos.
function weave(color,ribbed=false) {
  const n=256,data=new Uint8Array(n*n);
  for(let i=0;i<data.length;i++) {
    const x=i%n,y=Math.floor(i/n),a=Math.PI/4;
    const yarn=Math.cos(a*(y+(ribbed?0:x)));
    const cross=Math.cos(a*(x-y));
    const grain=Math.sin(i*1543.12)*Math.cos(i*74.6);
    data[i]=176+(ribbed?59:36)*yarn+(ribbed?4:23)*cross+15*grain;
  }
  const rgba=new Uint8Array(n*n*4);
  data.forEach((value,i)=>{
    rgba.fill(value,i*4,i*4+3);
    rgba[i*4+3]=255;
  });
  const map=new T.DataTexture(rgba,n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.anisotropy=4;
  map.needsUpdate=true;
  return new T.MeshStandardMaterial({color,roughness:.82,map,bumpMap:map,bumpScale:.001});
}
const knit=weave(0x69696c),elastic=weave(0x49494c,true);
function mesh(parent,geometry,color) {
  const m=new T.Mesh(geometry,color===gloveCloth?knit:color===gripLeather?elastic:fabric(color));
  parent.add(m);
  return m;
}

// Superfície contínua de seções ovais, com bordas arredondadas.
function loft(parent,color,rows) {
  const g=new T.BufferGeometry(),pos=[],uv=[],indices=[],n=32;
  for(const [z,x,y,w,h] of rows) {
    const base=pos.length/3;
    for(let j=0;j<=n;j++) {
      const a=j*2*Math.PI/n,u=base+j,v=u+1;
      pos.push(x+w*Math.cos(a),y+h*Math.sin(a),z);
      uv.push(3*j/n,z*12);
      if(base && j<n) indices.push(u-n-1,v-n-1,u,v-n-1,v,u);
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  g.computeVertexNormals();
  // As duas bordas da trama compartilham a normal para não marcar o cilindro.
  const normals=g.attributes.normal;
  for(let i=0;i<pos.length/3;i+=n+1) {
    const v=new V().fromBufferAttribute(normals,i)
      .add(new V().fromBufferAttribute(normals,i+n)).normalize();
    normals.setXYZ(i,v.x,v.y,v.z);
    normals.setXYZ(i+n,v.x,v.y,v.z);
  }
  return mesh(parent,g,color);
}

function curve(points) {
  return new T.CatmullRomCurve3(points.map(p=>new V(...p)));
}
function seam(parent,points) {
  mesh(parent,new T.TubeGeometry(curve(points),16,.00065,5),thread);
}

// A malha segue a curva das falanges. As duas pregas estreitam o tecido.
function digit(parent,points,r,thumb=false) {
  const path=curve(points),steps=36,n=12;
  const g=new T.TubeGeometry(path,steps,1,n);
  const pos=g.attributes.position,p=new V();
  for(let j=0;j<=steps;j++) {
    const t=j/steps,center=path.getPointAt(t);
    const fold=x=>Math.exp(-(((t-x)/.026)**2));
    const taper=1.08-.24*t-.09*fold(.43)-(thumb?0:.08*fold(.71));
    const tip=t===1 ? 0 : Math.sqrt(1-Math.max(0,(t-.84)/.16)**2);
    for(let k=0;k<=n;k++) {
      const i=j*(n+1)+k;
      p.fromBufferAttribute(pos,i).sub(center).multiplyScalar(r*taper*tip).add(center);
      pos.setXYZ(i,p.x,p.y,p.z);
    }
  }
  g.computeVertexNormals();
  return mesh(parent,g,gloveCloth);
}

export function glove(parent,side,open=false) {
  const root=new T.Group();
  parent.add(root);
  const x=side*.052;
  root.userData.wrist=new V(x,-.118,.07);
  loft(root,gloveCloth,[
    [-.019,side*.04,-.089,0,0],[-.012,side*.04,-.09,.016,.034],
    [.003,side*.039,-.091,.024,.044],[.024,side*.038,-.093,.027,.047],
    [.043,side*.04,-.097,.028,.045],[.058,side*.047,-.107,.029,.041],
    [.072,x,-.118,.03,.035],[.083,x,-.118,.023,.026],[.088,x,-.118,0,0]
  ]);
  for(const edge of [-1,1]) seam(root,[
    [side*.059,-.091+edge*.021,.003],[side*.061,-.093+edge*.025,.025],
    [side*.063,-.098+edge*.025,.045],[side*.072,-.114+edge*.021,.067]
  ]);
  // Reforço flexível sobre os nós dos dedos e costura do dorso.
  const guard=loft(root,gripLeather,[
    [-.009,.051,-.091,0,0],[.001,.053,-.091,.01,.035],
    [.013,.055,-.093,.014,.039],[.026,.056,-.096,.012,.036],
    [.038,.054,-.1,.009,.029],[.044,.052,-.102,0,0]
  ]);
  guard.scale.x=side;
  seam(root,[[side*.058,-.073,.038],[side*.066,-.097,.041],
    [side*.061,-.12,.039],[side*.055,-.132,.03]]);
  root.userData.fingers=[];
  for(let i=0;i<4;i++) {
    const finger=new T.Group();
    root.add(finger);
    root.userData.fingers.push(finger);
    finger.position.set(side*(.043-.002*i),-.059-i*.021,.009+i*.003);
    const length=[.082,.089,.082,.067][i],r=[.011,.0115,.0106,.0094][i];
    const spread=(1.3-i)*.006;
    const reach=(!i && side>0) ? .077 : [.055,.059,.052,.043][i];
    const points=open ? [[0,0,0],[.003,spread*.3,-length*.36],
      [.002,spread*.65,-length*.69],[-.004,spread,-length]] :
      [[0,0,0],[.001,0,-reach*.49],[-.006,0,-reach*.86],
       [-.026,0,-reach],[-.046,spread*.25,-reach+.005],[-.055,spread*.4,-reach+.02]];
    digit(finger,points.map(([a,b,c])=>[side*a,b,c]),r);
  }
  if(!open && side>0) {
    // Volume tenar entre a base do polegar e a palma, atrás da empunhadura.
    loft(root,gloveCloth,[
      [.039,.031,-.091,0,0],[.05,.027,-.088,.028,.033],
      [.065,.019,-.088,.037,.04],[.078,.021,-.092,.034,.035],
      [.087,.026,-.096,.023,.025],[.093,.029,-.098,0,0]
    ]);
  }
  const thumb=open?[[.031,-.083,.048],[.018,-.053,.022],[.012,-.029,-.008],[.006,-.015,-.036]]:
    side>0?[[.029,-.087,.069],[.006,-.07,.069],[-.023,-.064,.061],
      [-.036,-.06,.036],[-.038,-.057,-.008]]:
    [[.043,-.083,.042],[.024,-.063,.043],[.002,-.049,.034],[-.027,-.043,.024],[-.038,-.043,-.02]];
  digit(root,thumb.map(([a,b,c])=>[side*a,b,c]),.0155,true);
  return root;
}

export function sleeve(parent) {
  const arm=forearm(parent);
  arm.geometry.scale(1,.5,1);
  arm.geometry.rotateX(Math.PI/2);
  // A braçadeira mantém a largura mesmo quando o cotovelo se afasta.
  const cuff=new T.Group();
  arm.add(cuff);
  arm.userData.cuff=cuff;
  loft(cuff,gloveCloth,[
    [-.032,0,0,0,0],[-.022,0,0,.03,.028],[-.008,0,0,.037,.034],
    [.009,0,0,.038,.035],[.034,0,0,.039,.035],[.039,0,0,.037,.033],
    [.04,0,0,.032,.027],[.035,0,0,0,0]
  ]);
  loft(cuff,gripLeather,[[.006,0,0,.037,.034],[.009,0,0,.039,.036],
    [.029,0,0,.04,.036],[.032,0,0,.038,.034]]);
  for(const z of [.011,.027]) loft(cuff,thread,[[z,0,0,.04,.0364],[z+.0009,0,0,.04,.0364]]);
  return arm;
}

export function connectArm(arm,hand,end) {
  const wrist=hand.localToWorld(hand.userData.wrist.clone());
  arm.position.lerpVectors(wrist,end,.5);
  arm.scale.z=wrist.distanceTo(end)+.025;
  arm.lookAt(end);
  const cuff=arm.userData.cuff;
  cuff.scale.z=1/arm.scale.z;
  cuff.position.z=-.5+.0125*cuff.scale.z;
}
