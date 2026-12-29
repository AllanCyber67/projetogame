import * as T from '../novo-jogo/vendor/three.module.js';
import {pipes} from './ducts.js';
const V=T.Vector3,up=new V(0,1,0);
export function pipeKit(root,solids) {
  const data=new Uint8Array(128*128*4);
  for(let i=0;i<data.length;i+=4) {
    const tone=222+Math.sin(i*19.323)*9+Math.sin(i*.137)*5;
    data.fill(tone,i,i+3);data[i+3]=255;
  }
  const map=new T.DataTexture(data,128,128);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;
  map.needsUpdate=true;
  const [iron,band,bolt,red]=[0x687e7b,0x475453,0x817f70,0x873e2b].map(color=>
    new T.MeshStandardMaterial({color,map,metalness:.09,roughness:.94}));
  function mesh(geo,mat,point,axis=up,solid=true) {
    const m=new T.Mesh(geo,mat);
    m.position.copy(point);
    m.quaternion.setFromUnitVectors(up,axis);
    m.castShadow=m.receiveShadow=true;
    root.add(m);
    if(solid) solids.push(m);
    return m;
  }
  function tube(a,b,r=.125,mat=iron,n=32,solid=true) {
    const dir=b.clone().sub(a);
    return mesh(new T.CylinderGeometry(r,r,dir.length(),n),mat,a.clone().lerp(b,.5),dir.normalize(),solid);
  }
  function flange(center,axis=up) {
    const at=d=>center.clone().addScaledVector(axis,d);
    tube(at(-.064),at(.064),.144,band);
    for(const s of [-1,1]) tube(at(s*.005),at(s*.04),.188,iron);
    const q=new T.Quaternion().setFromUnitVectors(up,axis);
    for(let i=0;i<8;i++) {
      const t=i*Math.PI/4,v=new V(.163*Math.cos(t),0,.163*Math.sin(t)).applyQuaternion(q);
      tube(at(-.055).add(v),at(.055).add(v),.016,bolt,6,false);
    }
  }
  function elbow(a,corner,b) {
    const path=new T.QuadraticBezierCurve3(a,corner,b);
    mesh(new T.TubeGeometry(path,20,.125,32),iron,new V());
  }
  function tee(center,branch) {
    tube(center,branch);
    flange(branch,branch.clone().sub(center).normalize());
  }
  function valve(p) {
    const at=z=>p.clone().add(new V(0,0,z));
    mesh(new T.SphereGeometry(.194,24,18),band,p);
    tube(at(.1),at(.38),.037,bolt);
    tube(at(.17),at(.25),.085,band);
    mesh(new T.TorusGeometry(.218,.019,10,40),red,at(.38));
    for(let i=0;i<3;i++) {
      const d=new V(Math.cos(i*Math.PI/3),Math.sin(i*Math.PI/3),0).multiplyScalar(.218);
      tube(at(.38).sub(d),at(.38).add(d),.013,red,10,false);
    }
  }
  return {tube,flange,elbow,tee,valve};
}
export function lobbyPipes(root,solids) {
  const {tube,flange,elbow,tee,valve}=pipeKit(root,solids);
  const [a,b]=pipes;
  for(const p of pipes) {
    const {x,z,top}=p,s=p===a?1:-1;
    tube(new V(x,0,z),new V(x,top,z));
    for(const y of [.065,2.75,5.55,top-.1]) flange(new V(x,y,z));
    elbow(new V(x,top,z),new V(x,top+.46,z),new V(x+s*.46,top+.46,z));
  }
  const at=x=>new V(x,a.top+.46,a.z);
  tube(at(a.x+.46),at(b.x-.46));
  for(const x of [3.08,5.82]) flange(at(x),new V(1,0,0));
  valve(at(4.45));
  tee(at(5.28),at(5.28).add(new V(0,.49,0)));
}
