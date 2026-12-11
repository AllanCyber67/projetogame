import * as THREE from './vendor/three.module.js';
export const TRAIN_ACCESS=Object.freeze({upper:11.15,lower:1.8,x:6.65,minZ:-14.4,maxZ:14.4});
export function createTrainAccess(parent,materials,solid){
 const root=new THREE.Group();root.name='Escadas e plataformas de circulação';parent.add(root);const geometry=new THREE.BoxGeometry(1,1,1),dummy=new THREE.Object3D(),defs=[];
 function box(x,y,z,w,h,d,mat='frame',angle=0){defs.push({x,y,z,w,h,d,mat,angle});}
 function deck(x,z,w,d,y){box(x,y-.08,z,w,.16,d,'grate');solid(x-w/2,x+w/2,z-d/2,z+d/2,y-.16,y,true);}
 function rail(x,z,w,d,y){box(x,y+.45,z,w,.05,d);box(x,y+.85,z,w,.05,d);solid(x-w/2,x+w/2,z-d/2,z+d/2,y,y+.88);}
 function stairs(z0,z1,y0,y1){const x=6.65,width=1.6,run=z1-z0,rise=y1-y0,n=Math.ceil(Math.abs(rise)/.175),angle=Math.atan2(rise,Math.abs(run));
  for(let i=0;i<n;i++){const t=(i+.5)/n,y=y0+(y1-y0)*(i+1)/n;box(x,y-.06,z0+run*t,width,.12,Math.abs(run)/n+.018,'grate');}
  const c=solid(x-width/2,x+width/2,Math.min(z0,z1),Math.max(z0,z1),Math.min(y0,y1)-.22,Math.max(y0,y1),true);Object.assign(c,{thickness:.22,slope:{axis:'z',start:z0,end:z1,from:y0,to:y1}});
  for(const side of[-1,1]){const rx=x+side*.83;for(const h of[.45,.85])box(rx,(y0+y1)/2+h,(z0+z1)/2,.06,.06,Math.hypot(run,rise),'frame',-Math.atan2(rise,run));for(let i=0;i<=n;i+=4){const t=i/n;box(rx,y0+rise*t+.43,z0+run*t,.065,.86,.065);}
   const wall=solid(rx-.045,rx+.045,Math.min(z0,z1),Math.max(z0,z1),Math.min(y0,y1),Math.max(y0,y1)+.88);Object.assign(wall,{thickness:.9,slope:{axis:'z',start:z0,end:z1,from:y0+.88,to:y1+.88}});
  }return c;
 }
 deck(6.2,3.6,2.5,2.2,7.2);stairs(4.7,12.2,7.2,11.15);
 for(const z of[-13.3,13.3]){deck(5.85,z,3.3,2.2,11.15);rail(z<0?4.9:5.85,z<0?-14.4:14.4,z<0?1.4:3.3,.06,11.15);}
 stairs(-14.4,-33.1,11.15,1.8);deck(5.85,-34.4,3.3,2.6,1.8);stairs(-35.7,-39.3,1.8,0);
 rail(7.5,-34.4,.06,2.6,1.8);rail(7.5,3.6,.06,2.2,7.2);
 for(const sign of[-1,1])rail(4.6,sign*14.4,1.6,.06,11.15);
 for(const mat of['frame','grate']){const pieces=defs.filter(p=>p.mat===mat),mesh=new THREE.InstancedMesh(geometry,materials[mat],pieces.length);mesh.name='Escadas industriais · '+mat;pieces.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(p.angle,0,0);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);}
 return {root};
}
