import * as THREE from './vendor/three.module.js';
import {footprintContact,surfaceHeightAt,surfaceBottomAt} from './world-motion.js';
export function sampleSurface(position,ceiling,colliders){let height=0,wall=null;for(const c of colliders){const y=surfaceHeightAt(c,position);if(y>=height&&y<=ceiling+.001&&footprintContact(position,c,.02).depth>=0){height=y;wall=c;}}const normal=new THREE.Vector3(0,1,0);if(wall?.slope){const s=wall.slope;normal[s.axis]=-(s.to-s.from)/(s.end-s.start);normal.normalize();}return {height,wall,normal};}
function restingRotation(rotation,surfaceNormal,face=1){const normal=surfaceNormal.clone().multiplyScalar(face);const z=new THREE.Vector3(0,0,1).applyQuaternion(rotation);z.addScaledVector(normal,-z.dot(normal));if(z.lengthSq()<.01)z.set(1,0,0).addScaledVector(normal,-normal.x);z.normalize();const x=new THREE.Vector3().crossVectors(normal,z).normalize();return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,normal,z));}
// Rotate the actual model and lift only enough to keep every bounding corner
// above the supporting plane. Flat Y offsets cannot rest a rotated case on a ramp.
export function placeLooseModel(root,body,localBounds){root.position.copy(body.position);root.quaternion.copy(body.rotation);if(!body.grounded){const center=localBounds.getCenter(new THREE.Vector3());root.position.add(center).sub(center.clone().applyQuaternion(root.quaternion));return;}const normal=body.surface.normal;let lowest=Infinity;for(const x of[localBounds.min.x,localBounds.max.x])for(const y of[localBounds.min.y,localBounds.max.y])for(const z of[localBounds.min.z,localBounds.max.z])lowest=Math.min(lowest,new THREE.Vector3(x,y,z).applyQuaternion(root.quaternion).dot(normal));root.position.y+=Math.max(0,-lowest)/Math.max(.15,normal.y);}
export function createLooseItem(position,{radius=.35,height=.22,bounce=.18,mass=2.8,random=Math.random}={}){
 const velocity=new THREE.Vector3(),rotation=new THREE.Quaternion(),angularVelocity=new THREE.Vector3();let grounded=false,support=null,platformSpeed=0,surface={height:0,wall:null,normal:new THREE.Vector3(0,1,0)},spinAge=0,spinPhase=0,spinNoise=0,restFace=1;
 function impact(normal,speed){const impulse=Math.min(3,speed*.18)/Math.sqrt(mass);angularVelocity.multiplyScalar(.48).add(new THREE.Vector3(normal.z,random()-.5,-normal.x).multiplyScalar(impulse));}
 return {position,velocity,rotation,angularVelocity,get grounded(){return grounded;},get support(){return support;},get surface(){return surface;},
  launch(origin,direction,speed=6,inherited=0,context={}){position.copy(origin);velocity.copy(direction).multiplyScalar(speed);velocity.y+=2.2;velocity.z+=inherited;platformSpeed=inherited;grounded=false;support=null;rotation.setFromAxisAngle(new THREE.Vector3(0,1,0),context.yaw??Math.atan2(-direction.x,-direction.z));spinAge=0;spinPhase=random()*Math.PI*2;
   const grip=random(),motion=context.motion??{},look=context.look??{},release=grip<.28?.012+random()*.035:.65+random()*2.7,strength=(.7+speed*.18)*Math.sqrt(2.8/mass)*release,offset=(random()-.5)*1.3;
   angularVelocity.set(direction.z*strength+(look.y??0)*.006+(motion.z??0)*.035,offset*strength+(look.x??0)*.005, -direction.x*strength+(motion.x??0)*.035+offset*.3);
   spinNoise=strength*.10;surface={height:position.y,wall:null,normal:new THREE.Vector3(0,1,0)};
  },
  release(inherited=0,orientation=null){grounded=false;support=null;velocity.set(0,0,inherited);platformSpeed=inherited;angularVelocity.set(0,0,0);if(orientation)rotation.copy(orientation);},
  settle(floor,orientation=null){position.y=floor;velocity.set(0,0,0);angularVelocity.set(0,0,0);grounded=true;if(orientation)rotation.copy(orientation);restFace=new THREE.Vector3(0,1,0).applyQuaternion(rotation).dot(surface.normal)<0?-1:1;},
  translate(dz,speed=0){position.z+=dz;platformSpeed=speed;},
  update(seconds,colliders){const n=Math.max(1,Math.ceil(seconds/(1/120))),dt=seconds/n;for(let i=0;i<n;i++){
   const before=position.clone();surface=sampleSurface(position,position.y+.08,colliders);
   if(grounded&&Math.abs(position.y-surface.height)>.12){grounded=false;velocity.z+=platformSpeed;support=null;}
   if(grounded){position.y=surface.height;support=surface.wall;const friction=Math.exp(-9*dt);velocity.x*=friction;velocity.z*=friction;}
   else velocity.y-=9.8*dt;
   position.x+=velocity.x*dt;position.z+=velocity.z*dt;
   for(const c of colliders){const contact=footprintContact(position,c,radius),top=surfaceHeightAt(c,position),bottom=surfaceBottomAt(c,position);if(contact.depth<=0||position.y>=top-.015||position.y+height<=bottom+.001||c===support)continue;
    if(c.slope&&c.walkable&&before.y>=surfaceHeightAt(c,before)-.06)continue;
    position.x+=contact.nx*contact.depth;position.z+=contact.nz*contact.depth;const dot=velocity.x*contact.nx+velocity.z*contact.nz;if(dot<0){velocity.x-=(1+bounce)*dot*contact.nx;velocity.z-=(1+bounce)*dot*contact.nz;impact(new THREE.Vector3(contact.nx,0,contact.nz),-dot);}
   }
   const nextY=position.y+velocity.y*dt;let floor=0,hit=null;
   if(!grounded)for(const c of colliders){const top=surfaceHeightAt(c,position);if(footprintContact(position,c,.02).depth<0||before.y<surfaceHeightAt(c,before)-.03||nextY>top+.001)continue;if(top>=floor){floor=top;hit=c;}}
   if(!grounded&&nextY<=floor){position.y=floor;support=hit;const normal=sampleSurface(position,floor+.01,colliders).normal,relative=velocity.dot(normal);impact(normal,Math.max(0,-relative));if(relative< -2.5){velocity.addScaledVector(normal,-relative*(1+bounce));velocity.x*=.65;velocity.z*=.65;}else{velocity.y=0;grounded=true;restFace=new THREE.Vector3(0,1,0).applyQuaternion(rotation).dot(normal)<0?-1:1;velocity.z=0;velocity.x*=.4;}}
   else if(!grounded&&velocity.y>0){let ceiling=Infinity;for(const c of colliders)if(footprintContact(position,c,radius).depth>0){const bottom=surfaceBottomAt(c,position);if(before.y+height<=bottom+.001&&nextY+height>=bottom)ceiling=Math.min(ceiling,bottom-height);}if(ceiling<Infinity){position.y=ceiling;impact(new THREE.Vector3(0,-1,0),velocity.y);velocity.y=-Math.abs(velocity.y)*bounce;}else position.y=nextY;}
   else if(!grounded)position.y=nextY;
   else{const under=sampleSurface(position,position.y+.12,colliders);position.y=under.height;support=under.wall;}
   surface=sampleSurface(position,position.y+.02,colliders);
   spinAge+=dt;if(grounded){rotation.slerp(restingRotation(rotation,surface.normal,restFace),1-Math.exp(-18*dt));angularVelocity.multiplyScalar(Math.exp(-16*dt));}
   else{angularVelocity.addScaledVector(new THREE.Vector3(Math.sin(spinAge*3.1+spinPhase),Math.cos(spinAge*2.3+spinPhase),Math.sin(spinAge*1.7-spinPhase)),spinNoise*dt);angularVelocity.multiplyScalar(Math.exp(-.22*dt));const rate=angularVelocity.length();if(rate>.0001)rotation.premultiply(new THREE.Quaternion().setFromAxisAngle(angularVelocity.clone().divideScalar(rate),rate*dt));}
  }return surface;},
 };
}
