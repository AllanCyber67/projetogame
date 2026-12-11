import * as THREE from './vendor/three.module.js';
import {hasWatcherSight} from './watcher-ai.js';
export function createInteractionOutline(scene,camera,colliders){
 const group=new THREE.Group();group.name='Contorno branco de interação';scene.add(group);const ray=new THREE.Raycaster(),material=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.BackSide,depthWrite:false,toneMapped:false});let current=null,copies=[];
 function clear(){for(const c of copies)group.remove(c.mesh);copies=[];current=null;}
 return {get selected(){return current;},clear,
  update(candidates){camera.updateMatrixWorld(true);ray.setFromCamera(new THREE.Vector2(),camera);let best=null;
   for(const candidate of candidates){if(!candidate.object?.visible)continue;candidate.object.updateWorldMatrix(true,true);const hit=ray.intersectObject(candidate.object,true)[0];if(!hit||hit.distance>(candidate.range??2.7)||best&&hit.distance>=best.hit.distance)continue;
    const ignored=candidate.ownColliders??[];if(!hasWatcherSight(hit.point,camera.position,colliders.filter(c=>!ignored.includes(c))))continue;best={...candidate,hit};}
   if(current?.id!==best?.id){clear();current=best;if(best)best.object.traverse(source=>{if(!source.isMesh||source.isInstancedMesh||!source.visible)return;const mesh=new THREE.Mesh(source.geometry,material);mesh.matrixAutoUpdate=false;group.add(mesh);copies.push({source,mesh});});}else current=best;
   for(const {source,mesh}of copies){source.updateWorldMatrix(true,false);mesh.matrix.copy(source.matrixWorld);mesh.matrix.scale(new THREE.Vector3(1.035,1.035,1.035));mesh.visible=source.visible;}group.visible=!!best;return best;
  },
 };
}
