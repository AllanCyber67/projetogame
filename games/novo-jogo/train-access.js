import * as THREE from './vendor/three.module.js';
// Looking into the boarding bay: left (+Z) goes up, right (-Z) goes down.
// Each gallery is a single straight route, with no parallel bypass or ground exit.
export const TRAIN_ACCESS=Object.freeze({upper:11.15,lower:1.8,x:4.9,minZ:-22,maxZ:18,upStart:6,upEnd:13.9,downStart:-6,downEnd:-16.8});
export function createTrainAccess(parent,materials,solid){
 const root=new THREE.Group();root.name='Passarelas laterais e escadas retas';parent.add(root);const geometry=new THREE.BoxGeometry(1,1,1),dummy=new THREE.Object3D(),defs=[];
 const x=TRAIN_ACCESS.x,width=1.6;
 function box(x,y,z,w,h,d,mat='frame',angle=0){defs.push({x,y,z,w,h,d,mat,angle});}
 function rail(rx,a,b,y){for(const h of[.45,.85])box(rx,y+h,(a+b)/2,.055,.055,Math.abs(b-a));for(let z=Math.min(a,b);z<=Math.max(a,b)+.01;z+=1.3)box(rx,y+.43,z,.06,.86,.06);solid(rx-.04,rx+.04,Math.min(a,b),Math.max(a,b),y,y+.88);}
 function landing(a,b,y){box(x,y-.08,(a+b)/2,width,.16,Math.abs(b-a),'grate');solid(x-width/2,x+width/2,Math.min(a,b),Math.max(a,b),y-.16,y,true);for(const side of[-1,1])rail(x+side*.83,a,b,y);const end=b;for(const h of[.45,.85])box(x,y+h,end,width,.055,.055);solid(x-width/2,x+width/2,end-.04,end+.04,y,y+.88);}
 function stairs(z0,z1,y0,y1){const run=z1-z0,rise=y1-y0,n=Math.ceil(Math.abs(rise)/.175);
  for(let i=0;i<n;i++){const t=(i+.5)/n;box(x,y0+rise*(i+1)/n-.06,z0+run*t,width,.12,Math.abs(run)/n+.018,'grate');}
  const c=solid(x-width/2,x+width/2,Math.min(z0,z1),Math.max(z0,z1),Math.min(y0,y1)-.22,Math.max(y0,y1),true);Object.assign(c,{thickness:.22,slope:{axis:'z',start:z0,end:z1,from:y0,to:y1}});
  for(const side of[-1,1]){const rx=x+side*.83;for(const h of[.45,.85])box(rx,(y0+y1)/2+h,(z0+z1)/2,.06,.06,Math.hypot(run,rise),'frame',-Math.atan2(rise,run));for(let i=0;i<=n;i+=4){const t=i/n;box(rx,y0+rise*t+.43,z0+run*t,.065,.86,.065);}
   const wall=solid(rx-.045,rx+.045,Math.min(z0,z1),Math.max(z0,z1),Math.min(y0,y1),Math.max(y0,y1)+.88);Object.assign(wall,{thickness:.9,slope:{axis:'z',start:z0,end:z1,from:y0+.88,to:y1+.88}});
  }
 }
 stairs(6,13.9,7.2,11.15);landing(13.9,18,11.15);
 stairs(-6,-16.8,7.2,1.8);landing(-16.8,-22,1.8);
 for(const mat of['frame','grate']){const pieces=defs.filter(p=>p.mat===mat),mesh=new THREE.InstancedMesh(geometry,materials[mat],pieces.length);mesh.name='Circulação limitada · '+mat;pieces.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(p.angle,0,0);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);}
 return {root};
}
