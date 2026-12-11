import * as THREE from './vendor/three.module.js';
import {createTabletModel} from './tablet-model.js';
import {createLooseItem,placeLooseModel} from './loose-item.js';
export function createWorldTablet(scene,camera,tablet,colliders){
 const {root}=createTabletModel();root.name='Tablet físico';root.scale.setScalar(.6);root.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});root.visible=false;scene.add(root);const position=new THREE.Vector3(),body=createLooseItem(position,{radius:.34,height:.15,mass:2.3});let owned=true;
 const flat=new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI/2,0,0));const bounds=new THREE.Box3();root.quaternion.copy(flat);root.updateMatrixWorld(true);bounds.setFromObject(root);root.quaternion.identity();
 return {root,body,get owned(){return owned;},get thrown(){return !owned;},get grounded(){return body.grounded;},get feet(){return position.y;},
  throw(inherited=0,context={}){if(!owned||!tablet.locked)return false;const d=camera.getWorldDirection(new THREE.Vector3());const origin=camera.position.clone().addScaledVector(d,.65);body.launch(origin,d,6.8,inherited,{...context,yaw:camera.rotation.y});root.position.copy(origin);root.visible=true;owned=false;tablet.exit();return true;},
  pickup(){if(owned)return false;owned=true;root.visible=false;tablet.tryEnter();return true;},
  translate(dz,speed){if(!owned){body.translate(dz,speed);root.position.z+=dz;}},
  update(dt){if(owned)return;body.update(dt,colliders);const pose={position:body.position,rotation:body.rotation,surface:body.surface,grounded:body.grounded};placeLooseModel(root,pose,bounds);root.quaternion.multiply(flat);},
 };
}
