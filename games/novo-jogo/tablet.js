import * as THREE from './vendor/three.module.js';
import {createTabletDesktop} from './tablet-desktop.js';
import {createPixelHands} from './pixel-hands.js';
import {createIndustrialGeometryLibrary} from './train-geometry.js';
import {createTrainMaterials} from './train-textures.js';
export function createTablet(camera,{landmarks,onChange=()=>{}}={}){
 const scene=new THREE.Scene(),viewCamera=new THREE.PerspectiveCamera(50,camera.aspect,.01,5);scene.add(viewCamera);
 const root=new THREE.Group();root.name='Tablet de campo portátil';viewCamera.add(root);root.visible=false;
 const geo=createIndustrialGeometryLibrary(),{materials}=createTrainMaterials();
 function box(name,mat,x,y,z,w,h,d){const m=new THREE.Mesh(geo.get(geo.box(w,h,d)),mat);m.name=name;m.scale.set(w,h,d);m.position.set(x,y,z);root.add(m);return m;}
 box('Carcaça metálica vintage',materials.hull,0,0,0,1.40,.96,.12);
 box('Borda interna da tela',materials.dark,0,0,.07,1.23,.79,.035);
 for(const x of[-.65,.65]){box('Proteção lateral',materials.frame,x,0,.015,.09,.94,.14);for(const y of[-.41,.41])box('Parafuso de fixação',materials.chrome,x,y,.094,.025,.025,.012);}
 box('Placa de identificação',materials.hazard,0,-.433,.071,.40,.025,.006);
 const display=new THREE.Group();display.position.z=.094;root.add(display);
 const desktop=createTabletDesktop(display,{landmarks,onClose:()=>api.exit()});
 const cursor=new THREE.Mesh(new THREE.CircleGeometry(.0055,16),new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false,depthWrite:false,toneMapped:false}));cursor.name='Ponto branco do tablet';cursor.position.z=.009;cursor.renderOrder=20;display.add(cursor);
 const hands=createPixelHands();for(const side of[-1,1]){const grip=new THREE.Group();grip.position.set(side*.70,-.10,.06);grip.scale.setScalar(1.4);root.add(grip);hands.attach(grip,side,0,0);}
 const ambient=new THREE.HemisphereLight(0xe0dfcc,0x3d4035,2.5),light=new THREE.DirectionalLight(0xffffff,1.8);light.position.set(-2,4,3);scene.add(ambient,light);
 const raycaster=new THREE.Raycaster(),plane=new THREE.Plane(),hit=new THREE.Vector3(),normal=new THREE.Vector3(0,0,1),center=new THREE.Vector3();
 let opened=false;
 function clamp(x,y){cursor.position.x=THREE.MathUtils.clamp(x,-.5794,.5794);cursor.position.y=THREE.MathUtils.clamp(y,-.3594,.3594);const p=point();desktop.apps.move(p.x,p.y);}
 function point(){return {x:(cursor.position.x+.58)/1.16*1024,y:(.36-cursor.position.y)/.72*640};}
 function resize(){if(viewCamera.aspect!==camera.aspect){viewCamera.aspect=camera.aspect;viewCamera.updateProjectionMatrix();}const distance=Math.max(.92,1.53/(2*Math.tan(25*Math.PI/180)*camera.aspect));root.position.set(0,-.015,-distance);viewCamera.updateMatrixWorld(true);}
 resize();
 const api={...desktop,root,viewCamera,cursor,
  get locked(){return opened;},get phase(){return opened?'focused':'idle';},
  tryEnter(){if(opened)return false;opened=true;root.visible=true;cursor.visible=true;desktop.apps.setViewed(true);clamp(0,0);resize();onChange(true);return true;},
  exit(){if(!opened)return;opened=false;root.visible=false;desktop.apps.cancel();desktop.apps.setViewed(false);onChange(false);},
  moveCursor(x,y,width,height){if(!opened)return;resize();raycaster.setFromCamera(new THREE.Vector2(x/width*2-1,1-y/height*2),viewCamera);display.getWorldPosition(center);plane.setFromNormalAndCoplanarPoint(normal,center);if(raycaster.ray.intersectPlane(plane,hit)){display.worldToLocal(hit);clamp(hit.x,hit.y);}},
  moveRelative(dx,dy,height){if(!opened)return;const distance=-root.position.z-.094,unit=2*distance*Math.tan(25*Math.PI/180)/height;clamp(cursor.position.x+dx*unit,cursor.position.y-dy*unit);},
  pointerDown(){if(opened){const p=point();desktop.apps.down(p.x,p.y);}},pointerUp(){if(opened)desktop.apps.up();},contextMenu(){return false;},cancelDrag(){desktop.apps.cancel();},
  apply(){},
  update(seconds,elapsed,now,player,heading,darkness=0){resize();hands.update(darkness*.65);ambient.intensity=2.5*(1-darkness*.75);light.intensity=1.8*(1-darkness*.85);desktop.apps.update(now,seconds,{player,heading,elapsed});},
  render(renderer){if(!opened)return;const auto=renderer.autoClear;renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,viewCamera);renderer.autoClear=auto;},
 };
 return api;
}
