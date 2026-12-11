import * as THREE from './vendor/three.module.js';

// Feet travel through the real opening in the upper gallery. Endpoints exit
// beside that opening, onto a floor, rather than inside its edge or guardrail.
export const TRAIN_LADDER=Object.freeze({x:4.78,z:8,bottom:7.2,top:11.15,speed:2.1,exitZ:6.85,topExitZ:9.15});
export function createTrainLadder(parent,trainZ){
 const l=TRAIN_LADDER,ray=new THREE.Raycaster();let attached=false;
 const target=new THREE.Mesh(new THREE.BoxGeometry(.24,4.5,1.1),new THREE.MeshBasicMaterial({visible:false}));
 target.name='Escada interativa da passarela';target.position.set(4.28,9.35,l.z);parent.add(target);
 function detach(body,jump=false){if(!attached)return false;attached=false;body.leaveClimb(jump);return true;}
 return {target,get attached(){return attached;},
  tryAttach(camera,body){
   if(attached)return false;
   const p=camera.position,feet=body.height;
   if(feet<l.bottom-.25||feet>l.top+.25||Math.hypot(p.x-l.x,p.z-trainZ()-l.z)>2.3)return false;
   camera.updateMatrixWorld(true);target.updateWorldMatrix(true,false);ray.setFromCamera(new THREE.Vector2(),camera);
   const hit=ray.intersectObject(target)[0];if(!hit||hit.distance>2.7)return false;
   attached=true;p.x=l.x;p.z=trainZ()+l.z;body.climbTo(THREE.MathUtils.clamp(feet,l.bottom,l.top));return true;
  },
  update(dt,direction,position,body){
   if(!attached)return false;
   const feet=THREE.MathUtils.clamp(body.height+THREE.MathUtils.clamp(direction,-1,1)*Math.max(0,dt)*l.speed,l.bottom,l.top);
   position.x=l.x;position.z=trainZ()+l.z;body.climbTo(feet);
   if(direction>0&&feet>=l.top||direction<0&&feet<=l.bottom){position.z=trainZ()+(direction>0?l.topExitZ:l.exitZ);detach(body);}
   return true;
  },detach,
 };
}
