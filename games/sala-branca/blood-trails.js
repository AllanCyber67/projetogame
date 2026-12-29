import * as T from '../novo-jogo/vendor/three.module.js';
import {pieces,gates,surface,liftStops,hallStops} from './room.js';

const V=T.Vector3,front=new V(0,0,1);
function blot() {
  const shape=new T.Shape();
  for(let i=0;i<60;i++) {
    const a=i*Math.PI/30,r=.88+.065*Math.sin(7*a)+.06*Math.sin(12*a)+.05*Math.sin(21*a);
    const x=Math.cos(a)*r,y=Math.sin(a)*r;
    if(i) shape.lineTo(x,y);
    else shape.moveTo(x,y);
  }
  return new T.ShapeGeometry(shape);
}
function sole() {
  const marks=[];
  for(let i=0;i<10;i++) {
    if(i===3) continue;
    const y=(i-4.5)*.028,w=.051-.002*(i-6)**2*.39;
    const tread=new T.Shape();
    tread.moveTo(-w,y);
    tread.lineTo(0,y+.01);
    tread.lineTo(w,y);
    tread.lineTo(w,y+.019);
    tread.lineTo(0,y+.026);
    tread.lineTo(-w,y+.019);
    marks.push(tread);
  }
  return new T.ShapeGeometry(marks);
}

export function bloodTrails(scene) {
  const tile=new T.Object3D(),tint=new T.Color();
  function batch(geo,count,color,transparent=false) {
    const material=new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
    const mesh=new T.InstancedMesh(geo,material,count);
    mesh.renderOrder=transparent?2:1;
    mesh.count=0;
    mesh.frustumCulled=false;
    scene.add(mesh);
    return mesh;
  }
  const spots=batch(blot(),1400,0x81101b);
  const pools=batch(blot(),32,0x690914);
  const tracks=batch(sole(),96,0x80141d,true);
  const puddles=[],steps=[];
  let index=0,wet=0,side=1,previous=null,stride=0;
  // Faixas de profundidade limitam os testes aos sólidos próximos da gota.
  const bands=new Map();
  function nearby(z){
    const k=Math.floor(z/16);
    if(!bands.has(k))bands.set(k,pieces.filter(b=>!b.bodyOnly &&
      b.front>=16*k-4 && b.back<=16*k+20 && !liftStops.includes(b) && !hallStops.includes(b)));
    return bands.get(k);
  }
  function support(p){
    let floor=-Infinity;
    for(const b of nearby(p.z)){
      if(p.x<b.left || p.x>b.right || p.z<b.back || p.z>b.front)continue;
      if(b.roundRadius && Math.hypot(p.x-b.x,p.z-(b.front+b.back)/2)>b.roundRadius)continue;
      const y=surface(b,p.z,p.x);
      if(y<=p.y+.12 && y>floor)floor=y;
    }
    return floor;
  }
  const ray=new T.Ray(),normal=new V(),point=new V();
  const bounds=new T.Box3();
  const leaves=new Set(gates.flatMap(g=>g.leaves));
  function splash(p,n,r) {
    tile.position.copy(p).addScaledVector(n,.005);
    tile.quaternion.setFromUnitVectors(front,n);
    tile.rotateZ(Math.random()*Math.PI*2);
    tile.scale.set(r*(1+Math.random()),r,1);
    tile.updateMatrix();
    spots.setColorAt(index,tint.setScalar(.48+.52*Math.random()));
    spots.instanceColor.needsUpdate=true;
    spots.setMatrixAt(index,tile.matrix);
    index=(index+1)%spots.instanceMatrix.count;
    spots.count=Math.min(spots.count+1,spots.instanceMatrix.count);
    spots.instanceMatrix.needsUpdate=true;
  }
  // Testa o segmento inteiro percorrido pela gota, inclusive em quadros longos.
  function collide(p,next,r) {
    ray.origin.copy(p);
    const delta=ray.direction.subVectors(next,p);
    let limit=delta.length(),hit=false;
    if(!limit) return false;
    delta.normalize();
    for(const b of nearby(p.z)) {
      if(b.slope || b.railX){
        const a=p.y-surface(b,p.z,p.x),d=next.y-surface(b,next.z,next.x);
        if(a>=0 && d<0){
          const dist=a/(a-d)*p.distanceTo(next);
          ray.at(dist,point);
          if(dist<=limit && point.x>=b.left && point.x<=b.right && point.z>=b.back && point.z<=b.front){
            limit=dist;hit=b;normal.set(-(b.railX||0),1,b.slope);
          }
        }
        continue;
      }
      if(Math.min(p.x,next.x)>b.right || Math.max(p.x,next.x)<b.left ||
         Math.min(p.z,next.z)>b.front || Math.max(p.z,next.z)<b.back ||
         Math.min(p.y,next.y)>b.top || Math.max(p.y,next.y)<b.top-b.thickness) continue;
      bounds.min.set(b.left,b.top-b.thickness,b.back);
      bounds.max.set(b.right,b.top,b.front);
      if(!ray.intersectBox(bounds,point)) continue;
      const distance=p.distanceTo(point);
      if(distance>limit) continue;
      limit=distance;
      hit=b;
      normal.set(0,0,0);
      for(const axis of ['x','y','z']) {
        if(Math.abs(point[axis]-bounds.min[axis])<.0001) normal[axis]=-1;
        if(Math.abs(point[axis]-bounds.max[axis])<.0001) normal[axis]=1;
      }
    }
    if(hit && !leaves.has(hit)) splash(ray.at(limit,point),normal.normalize(),r*(.55+1.18*Math.random()**2));
    return !!hit;
  }
  function pool(g,head) {
    // Marca no tampo visível mesmo quando o corpo cai atrás do balcão.
    if(g.reception && !g.room) {
      g.deskStain=new V(g.home.x-1.23,.91,g.home.z);
      splash(g.deskStain,new V(0,1,0),.28);
    }
    if(puddles.length>=pools.instanceMatrix.count)puddles.shift();
    puddles.push({g,head,age:0,at:new V(),radius:0});
  }
  function update(dt,player,yaw) {
    for(const [i,p] of puddles.entries()) {
      p.age+=dt;
      if(p.age<.8) continue;
      if(!p.radius || p.age<1.4) {
        const anchor=p.head?p.g.head:p.g.coat;
        if(anchor) anchor.localToWorld(p.at.set(0,p.head?0:1.2,0));
        else p.g.root.getWorldPosition(p.at);
        const floor=support(p.at);
        if(!Number.isFinite(floor))continue;
        p.at.y=floor+.009;
      }
      p.g.poolPoint=p.at;
      p.radius=(p.head ? .99 : .83)*Math.min(1,Math.sqrt((p.age-.8)/5));
      tile.rotation.set(-Math.PI/2,0,i*1.7);
      tile.scale.set(p.radius,p.radius*.86,1);
      tile.position.copy(p.at);
      tile.updateMatrix();
      pools.setMatrixAt(i,tile.matrix);
      pools.count=i+1;
      pools.instanceMatrix.needsUpdate=true;
    }
    if(!player || !puddles.length) return;
    const {x,z}=player;
    const distance=previous?Math.hypot(x-previous.x,z-previous.z):0;
    previous={x,z};
    const combatFloor=puddles.some(p=>Math.abs(z-p.at.z)<36);
    if(distance>2 || !combatFloor) wet=stride=0;
    if(combatFloor && player.grounded && !player.impact) {
      if(puddles.some(p=>Math.abs(player.y-p.at.y)<.12 && Math.hypot(x-p.at.x,z-p.at.z)<p.radius*.82)) wet=10;
      if(wet) stride+=distance;
      if(wet && stride>.51 && distance>0 && distance<2) {
        stride=0;
        side=-side;
        steps.push({y:player.y+.012,x:x+side*.106*Math.cos(yaw),z:z-side*.106*Math.sin(yaw),
          yaw:yaw-side*.08,age:0,opacity:wet--/10});
        if(steps.length>96) steps.shift();
      }
    }
    tracks.count=0;
    for(const step of steps) {
      step.age+=dt;
      if(step.age>=36) continue;
      tile.position.set(step.x,step.y,step.z);
      tile.rotation.set(-Math.PI/2,step.yaw,0,'YXZ');
      tile.scale.setScalar(1);
      tile.updateMatrix();
      opacity.setX(tracks.count,step.opacity*Math.min(1,(36-step.age)/4));
      tracks.setMatrixAt(tracks.count++,tile.matrix);
    }
    if(tracks.count) {
      tracks.instanceMatrix.needsUpdate=true;
      tracks.geometry.attributes.printAlpha.needsUpdate=true;
    }
  }
  const opacity=new T.InstancedBufferAttribute(new Float32Array(96),1);
  tracks.geometry.setAttribute('printAlpha',opacity);
  tracks.material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float printAlpha; varying float fade;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n fade=printAlpha;');
    shader.fragmentShader='varying float fade;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>','#include <color_fragment>\n diffuseColor.a*=fade;');
  };
  return {collide,pool,update};
}
