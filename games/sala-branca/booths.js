import * as T from '../novo-jogo/vendor/three.module.js';
import {booths} from './room.js';

const {start,wall,radius,half,centers}=booths;
const run=wall-radius-start, bend=radius*Math.PI/2, back=half-radius;
const length=2*(run+bend+back);

// Distância ao longo da curva externa e recuo em direção ao assento.
function along(t,inset,y) {
  const s=t>length/2?1:-1;
  const d=Math.min(t,length-t);
  if(d<=run) return [start+d,y,s*(half-inset)];
  if(d>=run+bend) return [wall-inset,y,s*(length/2-d)];
  const a=(d-run)/radius,r=radius-inset;
  return [wall-radius+r*Math.sin(a),y,s*(back+r*Math.cos(a))];
}

function upholstery(parent,color,profile,{flutes=false,metal=false}={}) {
  const positions=[],indices=[],colors=[];
  const count=profile.length, steps=flutes?384:128;
  for(let i=0;i<=steps;i++) {
    const seam=flutes?Math.cos(i*Math.PI/8)**12:0;
    for(let j=0;j<count;j++) {
      const [u,y]=profile[j];
      const inset=u-(u>.13 ? .023*seam:0);
      positions.push(...along(length*i/steps,inset,y));
      const light=1-.35*seam;
      colors.push(light,light,light);
      if(i) {
        const a=i*count+j,b=i*count+(j+1)%count;
        indices.push(a-count,a,b,b,b-count,a-count);
      }
    }
  }
  // Tampas independentes mantêm a quina definida nas pontas abertas.
  const ends=T.ShapeUtils.triangulateShape(profile.map(([u,y])=>new T.Vector2(u,y)),[]);
  for(const end of [0,steps]) {
    const base=positions.length/3;
    positions.push(...positions.slice(end*count*3,(end+1)*count*3));
    for(let j=0;j<count;j++) colors.push(.91,.91,.91);
    for(const [a,b,c] of ends) indices.push(base+a,base+(end?c:b),base+(end?b:c));
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const material=new T.MeshStandardMaterial({color,vertexColors:true,side:T.DoubleSide,
    metalness:metal ? .52:.03,roughness:metal ? .32:.43});
  const row=new T.InstancedMesh(geo,material,centers.length);
  centers.forEach((z,i)=>row.setMatrixAt(i,new T.Matrix4().makeTranslation(0,0,z)));
  parent.add(row);
}

export function buildBooths(scene) {
  const red=0xaf2927, trim=0xd3a46e;
  const band=(u,y,w,h,color)=>upholstery(scene,color,[[u,y],[u+w,y],[u+w,y+h],[u,y+h]],{metal:true});
  band(.045,.01,.73,.15,0x302523);
  upholstery(scene,0x642523,[[.008,.14],[.81,.14],[.848,.18],[.848,.34],[.806,.37],[.008,.37]]);
  band(.84,.199,.014,.021,trim);
  upholstery(scene,red,[[.14,.36],[.817,.36],[.856,.376],[.884,.412],[.887,.46],[.873,.493],[.836,.514],[.72,.522],[.16,.506]]);
  band(.884,.435,.007,.009,0xe19a78);
  upholstery(scene,red,[[.003,.35],[.17,.35],[.22,.49],[.22,.56],[.166,1.12],[.005,1.12]]);
  upholstery(scene,0xb93730,[[.145,.51],[.218,.514],[.253,.55],[.259,.61],[.224,.941],[.205,.973],[.14,.98]],{flutes:true});
  upholstery(scene,0xffe7c3,[[.091,.974],[.19,.974],[.225,.995],[.231,1.042],[.214,1.163],[.194,1.202],[.15,1.22],[.088,1.22]]);
  upholstery(scene,red,[[.003,1.1],[.096,1.1],[.124,1.213],[.1,1.225],[.04,1.221],[.003,1.19]]);
  band(.192,.969,.023,.018,trim);
}
