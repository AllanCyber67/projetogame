import * as THREE from './vendor/three.module.js';
import {createTabletDesktop} from './tablet-desktop.js';
import {createTabletModel} from './tablet-model.js';
import {createTabletHands} from './tablet-hands.js';
import {createTabletMotion,tabletPresentation} from './tablet-motion.js';
import {createViewmodelFollow} from './viewmodel-follow.js';
export function createTablet(camera,{landmarks,onChange=()=>{}}={}){
 const scene=new THREE.Scene(),viewCamera=new THREE.PerspectiveCamera(50,camera.aspect,.01,8);scene.add(viewCamera);
 const aimRig=new THREE.Group();viewCamera.add(aimRig);
 const {root,display}=createTabletModel();aimRig.add(root);root.visible=false;
 const desktop=createTabletDesktop(display,{landmarks}),hands=createTabletHands(root),motion=createTabletMotion(),follow=createViewmodelFollow();
 const cursor=new THREE.Mesh(new THREE.CircleGeometry(.0055,16),new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false,depthWrite:false,toneMapped:false}));cursor.name='Ponto branco do tablet';cursor.position.z=.009;cursor.renderOrder=20;display.add(cursor);
 cursor.material.onBeforeCompile=shader=>{shader.uniforms.hotspot={value:cursor.position};shader.vertexShader='varying vec2 screenPoint;\nuniform vec3 hotspot;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nscreenPoint=hotspot.xy+position.xy;');shader.fragmentShader='varying vec2 screenPoint;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('void main() {','void main() {\nif(abs(screenPoint.x)>.58||abs(screenPoint.y)>.36)discard;');};
 const ambient=new THREE.HemisphereLight(0xe0dfcc,0x3d4035,2.8),light=new THREE.DirectionalLight(0xffffff,2.0);light.position.set(-2,4,3);scene.add(ambient,light);
 const raycaster=new THREE.Raycaster(),plane=new THREE.Plane(),hit=new THREE.Vector3(),normal=new THREE.Vector3(),center=new THREE.Vector3(),orientation=new THREE.Quaternion();
 const targetRotation=new THREE.Euler(0,0,0,'YXZ'),targetQuaternion=new THREE.Quaternion(),inverseCamera=new THREE.Quaternion();
 function point(){return {x:(cursor.position.x+.58)/1.16*1024,y:(.36-cursor.position.y)/.72*640};}
 function clamp(x,y){cursor.position.x=THREE.MathUtils.clamp(x,-.5794,.5794);cursor.position.y=THREE.MathUtils.clamp(y,-.3594,.3594);const p=point();desktop.apps.move(p.x,p.y);}
 function transforms(){if(viewCamera.aspect!==camera.aspect){viewCamera.aspect=camera.aspect;viewCamera.updateProjectionMatrix();}const frame=tabletPresentation(camera.aspect),pose=motion.pose();root.position.set(0,frame.y-pose.drop,-frame.distance);root.rotation.x=pose.tilt;viewCamera.updateMatrixWorld(true);}
 transforms();
 const api={...desktop,root,display,aimRig,viewCamera,cursor,hands,
  get locked(){return motion.locked;},get phase(){return motion.phase;},get raiseProgress(){return motion.progress;},
  tryEnter(){if(!motion.open())return false;root.visible=true;cursor.visible=false;desktop.apps.setViewed(true);clamp(0,0);transforms();onChange(true);return true;},
  exit(){if(!motion.locked||motion.phase==='leaving')return;motion.close();cursor.visible=false;desktop.apps.cancel();desktop.apps.setViewed(false);if(!motion.locked){root.visible=false;onChange(false);}},
  moveCursor(x,y,width,height){if(!motion.locked)return;transforms();raycaster.setFromCamera(new THREE.Vector2(x/width*2-1,1-y/height*2),viewCamera);display.getWorldPosition(center);display.getWorldQuaternion(orientation);normal.set(0,0,1).applyQuaternion(orientation);plane.setFromNormalAndCoplanarPoint(normal,center);if(raycaster.ray.intersectPlane(plane,hit)){display.worldToLocal(hit);clamp(hit.x,hit.y);}},
  moveRelative(dx,dy,height){if(!motion.locked)return;transforms();hit.set(cursor.position.x,cursor.position.y,0);display.localToWorld(hit);hit.project(viewCamera);const width=height*viewCamera.aspect;api.moveCursor((hit.x+1)*width/2+dx,(1-hit.y)*height/2+dy,width,height);},
  pointerDown(){if(motion.phase==='focused'){const p=point();desktop.apps.down(p.x,p.y);}},pointerUp(){if(motion.phase==='focused')desktop.apps.up();},contextMenu(){return false;},cancelDrag(){desktop.apps.cancel();},apply(){},
  update(seconds,elapsed,now,player,heading,darkness=0){
   const before=motion.phase;motion.update(seconds);if(before!==motion.phase){if(motion.phase==='focused')desktop.apps.setViewed(true);if(motion.phase==='idle')onChange(false);}
   root.visible=motion.locked;cursor.visible=motion.phase==='focused';
   const pose=follow.update(seconds,heading,camera.rotation.x,true);targetRotation.set(pose.pitch,pose.yaw,0,'YXZ');targetQuaternion.setFromEuler(targetRotation);inverseCamera.copy(camera.quaternion).invert();aimRig.quaternion.copy(inverseCamera).multiply(targetQuaternion);transforms();
   hands.update(darkness);ambient.intensity=2.8*(1-darkness*.75);light.intensity=2*(1-darkness*.85);desktop.apps.update(now,seconds,{player,heading,elapsed});
  },
  render(renderer){if(!root.visible)return;const auto=renderer.autoClear;renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,viewCamera);renderer.autoClear=auto;},
 };
 return api;
}
