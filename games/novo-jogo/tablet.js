import * as THREE from './vendor/three.module.js';
import {createTabletCommandDisplay} from './tablet-command.js';
import {createTabletModel} from './tablet-model.js';
import {createTabletHands} from './tablet-hands.js';
import {createTabletMotion,tabletPresentation} from './tablet-motion.js';
import {createViewmodelFollow} from './viewmodel-follow.js';
export function createTablet(camera,{landmarks,onChange=()=>{}}={}){
 const scene=new THREE.Scene(),viewCamera=new THREE.PerspectiveCamera(50,camera.aspect,.01,8);scene.add(viewCamera);
 const aimRig=new THREE.Group();viewCamera.add(aimRig);
 const {root,display}=createTabletModel();aimRig.add(root);root.visible=false;
 const desktop=createTabletCommandDisplay(display,{landmarks}),hands=createTabletHands(root),motion=createTabletMotion(),follow=createViewmodelFollow();
 const ambient=new THREE.HemisphereLight(0xe0dfcc,0x3d4035,2.8),light=new THREE.DirectionalLight(0xffffff,2.0);light.position.set(-2,4,3);scene.add(ambient,light);
 const targetRotation=new THREE.Euler(0,0,0,'YXZ'),targetQuaternion=new THREE.Quaternion(),inverseCamera=new THREE.Quaternion();
 function transforms(){if(viewCamera.aspect!==camera.aspect){viewCamera.aspect=camera.aspect;viewCamera.updateProjectionMatrix();}const frame=tabletPresentation(camera.aspect),pose=motion.pose();root.position.set(0,frame.y-pose.drop,-frame.distance);root.rotation.x=pose.tilt;viewCamera.updateMatrixWorld(true);}
 transforms();
 const api={...desktop,root,display,aimRig,viewCamera,hands,
  get locked(){return motion.locked;},get phase(){return motion.phase;},get raiseProgress(){return motion.progress;},get typing(){return desktop.apps.typing;},
  beginInput(){return motion.phase==='focused'&&desktop.apps.begin();},
  tryEnter(){if(!motion.open())return false;root.visible=true;desktop.apps.setViewed(true);transforms();onChange(true);return true;},
  exit(){if(!motion.locked||motion.phase==='leaving')return;motion.close();desktop.apps.cancel();desktop.apps.setViewed(false);if(!motion.locked){root.visible=false;onChange(false);}},
  pointerDown(){},pointerUp(){},contextMenu(){return false;},cancelDrag(){desktop.apps.cancel();},apply(){},
  update(seconds,elapsed,now,player,heading,darkness=0){
   const before=motion.phase;motion.update(seconds);if(before!==motion.phase){if(motion.phase==='focused')desktop.apps.setViewed(true);if(motion.phase==='idle')onChange(false);}
   root.visible=motion.locked;
   const pose=follow.update(seconds,heading,camera.rotation.x,true);targetRotation.set(pose.pitch,pose.yaw,0,'YXZ');targetQuaternion.setFromEuler(targetRotation);inverseCamera.copy(camera.quaternion).invert();aimRig.quaternion.copy(inverseCamera).multiply(targetQuaternion);transforms();
   hands.update(darkness);ambient.intensity=2.8*(1-darkness*.75);light.intensity=2*(1-darkness*.85);desktop.apps.update(now,seconds,{player,heading,elapsed});
  },
  render(renderer){if(!root.visible)return;const auto=renderer.autoClear;renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,viewCamera);renderer.autoClear=auto;},
 };
 return api;
}
