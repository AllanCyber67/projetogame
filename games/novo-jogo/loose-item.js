import * as THREE from './vendor/three.module.js';
import {footprintContact,surfaceHeightAt,surfaceBottomAt} from './world-motion.js';
export function sampleSurface(position,ceiling,colliders){let height=0,wall=null;for(const c of colliders){const y=surfaceHeightAt(c,position);if(y>=height&&y<=ceiling+.001&&footprintContact(position,c,.02).depth>=0){height=y;wall=c;}}const normal=new THREE.Vector3(0,1,0);if(wall?.slope){const s=wall.slope;normal[s.axis]=-(s.to-s.from)/(s.end-s.start);normal.normalize();}return {height,wall,normal};}
export function createLooseItem(position,{radius=.35,height=.22,bounce=.18}={}){
 const velocity=new THREE.Vector3();let grounded=false,support=null,platformSpeed=0;
 return {position,velocity,get grounded(){return grounded;},get support(){return support;},
  launch(origin,direction,speed=6,inherited=0){position.copy(origin);velocity.copy(direction).multiplyScalar(speed);velocity.y+=2.2;velocity.z+=inherited;platformSpeed=inherited;grounded=false;support=null;},
  release(inherited=0){grounded=false;support=null;velocity.set(0,0,inherited);platformSpeed=inherited;},
  settle(floor){position.y=floor;velocity.set(0,0,0);grounded=true;},
  translate(dz,speed=0){position.z+=dz;platformSpeed=speed;},
  update(seconds,colliders){const n=Math.max(1,Math.ceil(seconds/(1/120))),dt=seconds/n;for(let i=0;i<n;i++){
   const before=position.clone(),surface=sampleSurface(position,position.y+.08,colliders);
   if(grounded&&Math.abs(position.y-surface.height)>.12){grounded=false;velocity.z+=platformSpeed;support=null;}
   if(grounded){position.y=surface.height;support=surface.wall;const friction=Math.exp(-9*dt);velocity.x*=friction;velocity.z*=friction;}
   else velocity.y-=9.8*dt;
   position.x+=velocity.x*dt;position.z+=velocity.z*dt;
   for(const c of colliders){const contact=footprintContact(position,c,radius),top=surfaceHeightAt(c,position),bottom=surfaceBottomAt(c,position);if(contact.depth<=0||position.y>=top-.015||position.y+height<=bottom+.001||c===support)continue;
    if(c.slope&&c.walkable&&before.y>=surfaceHeightAt(c,before)-.06)continue;
    position.x+=contact.nx*contact.depth;position.z+=contact.nz*contact.depth;const dot=velocity.x*contact.nx+velocity.z*contact.nz;if(dot<0){velocity.x-=(1+bounce)*dot*contact.nx;velocity.z-=(1+bounce)*dot*contact.nz;}
   }
   const nextY=position.y+velocity.y*dt;
   if(!grounded&&velocity.y>0){let ceiling=Infinity;for(const c of colliders)if(footprintContact(position,c,radius).depth>0){const bottom=surfaceBottomAt(c,position);if(before.y+height<=bottom+.001&&nextY+height>=bottom)ceiling=Math.min(ceiling,bottom-height);}if(ceiling<Infinity){position.y=ceiling;velocity.y=-Math.abs(velocity.y)*bounce;}else position.y=nextY;}
   else if(!grounded){const floor=sampleSurface(position,Math.max(before.y,nextY)+.001,colliders);if(nextY<=floor.height){position.y=floor.height;support=floor.wall;if(velocity.y< -2.5){velocity.y=-velocity.y*bounce;}else{velocity.y=0;grounded=true;velocity.z=0;velocity.x*=.4;}}else position.y=nextY;}
  }return sampleSurface(position,position.y+.15,colliders);},
 };
}
