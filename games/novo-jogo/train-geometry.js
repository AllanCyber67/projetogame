import * as THREE from './vendor/three.module.js';
export function createIndustrialGeometryLibrary(){
 const cache=new Map();
 function box(w,h,d,chamfer=Math.min(.045,w*.16,h*.12,d*.16)){
  const key=`bevel:${w}:${h}:${d}:${chamfer}`;if(cache.has(key))return key;
  const c=chamfer,s=new THREE.Shape(),x=w/2-c*.65,y=h/2-c*.65;
  s.moveTo(-x+c,-y);s.lineTo(x-c,-y);s.lineTo(x,-y+c);s.lineTo(x,y-c);s.lineTo(x-c,y);s.lineTo(-x+c,y);s.lineTo(-x,y-c);s.lineTo(-x,-y+c);s.closePath();
  const g=new THREE.ExtrudeGeometry(s,{depth:Math.max(.001,d-2*c),bevelEnabled:true,bevelSize:c*.65,bevelThickness:c,bevelSegments:1,steps:1,curveSegments:1});g.translate(0,0,-d/2+c);g.scale(1/w,1/h,1/d);
  // Crisp bitmap panels retain their own seams instead of stretching a smear.
  const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.25,uv.getY(i)*.25);
  cache.set(key,g);return key;
 }
 function cylinder(radius,length,segments=12){const key=`cylinder:${segments}`;if(!cache.has(key))cache.set(key,new THREE.CylinderGeometry(1,1,1,segments));return key;}
 function torus(radius,tube,arc=Math.PI*2){const key=`torus:${radius}:${tube}:${arc}`;if(!cache.has(key))cache.set(key,new THREE.TorusGeometry(radius,tube,6,20,arc));return key;}
 function pipeCluster(index,side){const key=`pipe:${index}:${side}`;if(cache.has(key))return key;
  const x=side*4.30,y=4.0+index*.48,z=7.2+index*.48,r=.40,endY=6.3+index*.48;
  const path=new THREE.CurvePath();path.add(new THREE.LineCurve3(new THREE.Vector3(x,y,2.7),new THREE.Vector3(x,y,z)));
  path.add(new THREE.QuadraticBezierCurve3(new THREE.Vector3(x,y,z),new THREE.Vector3(x,y,z+r),new THREE.Vector3(x,y+r,z+r)));
  path.add(new THREE.LineCurve3(new THREE.Vector3(x,y+r,z+r),new THREE.Vector3(x,endY,z+r)));
  path.add(new THREE.QuadraticBezierCurve3(new THREE.Vector3(x,endY,z+r),new THREE.Vector3(x,endY+.4,z+r),new THREE.Vector3(side*3.35,endY+.4,z+r)));
  cache.set(key,new THREE.TubeGeometry(path,36,.18,10,false));return key;
 }
 const dish='radar-dish';cache.set(dish,new THREE.LatheGeometry(Array.from({length:10},(_,i)=>{const r=i/9*.82;return new THREE.Vector2(r,r*r*.45);}),20));
 return{cache,box,cylinder,torus,pipeCluster,dish,get:key=>cache.get(key)};
}
