import * as THREE from './vendor/three.module.js';
export function createTrainLever(parent,materials,drive,trainZ,onThrottle){
 const root=new THREE.Group();root.name='Mesa industrial de tração e freio';root.position.set(-.65,7.2,4.95);root.rotation.y=Math.PI;parent.add(root);
 function box(x,y,z,w,h,d,mat='frame'){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),materials[mat]);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;root.add(m);return m;}
 box(0,.92,0,.8,.14,1.15);for(const x of[-.32,.32])for(const z of[-.32,.32])box(x,.45,z,.09,.9,.09);box(0,1.35,-.6,1.1,.7,.10,'hull');box(0,1.035,0,.38,.09,.82,'dark');
 const pivot=new THREE.Group();pivot.position.y=1.08;root.add(pivot);const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.45,10),materials.chrome);shaft.position.y=.225;pivot.add(shaft);const handle=new THREE.Mesh(new THREE.CylinderGeometry(.085,.085,.32,12),materials.dark);handle.rotation.z=Math.PI/2;handle.position.y=.46;pivot.add(handle);
 let locked=false,dragging=false,blend=0;const ray=new THREE.Raycaster();
 let speedCanvas=null,speedTexture=null,speedCtx=null,lastSpeed=-1;
 if(typeof document!=='undefined'){speedCanvas=document.createElement('canvas');speedCanvas.width=256;speedCanvas.height=96;speedCtx=speedCanvas.getContext('2d');speedTexture=new THREE.CanvasTexture(speedCanvas);const screen=new THREE.Mesh(new THREE.PlaneGeometry(.47,.18),new THREE.MeshBasicMaterial({map:speedTexture}));screen.position.set(.28,1.06,-.29);screen.rotation.x=-Math.PI/2;root.add(screen);}
 return {root,handle,pivot,get locked(){return locked;},get dragging(){return dragging;},
  hit(camera){camera.updateMatrixWorld(true);root.updateWorldMatrix(true,true);ray.setFromCamera(new THREE.Vector2(),camera);return ray.intersectObject(root,true).find(h=>h.distance<2.6)??null;},
  enter(camera){if(locked||!this.hit(camera))return false;locked=true;dragging=false;blend=0;return true;},
  exit(){locked=dragging=false;},down(){if(locked)dragging=true;},up(){dragging=false;},
  drag(dy){if(locked&&dragging)onThrottle(THREE.MathUtils.clamp(drive.throttle-dy*.006,0,1));},
  update(dt,camera,body){pivot.rotation.x=THREE.MathUtils.lerp(.65,-.65,drive.throttle);if(locked&&camera&&body){blend=Math.min(1,blend+dt*3.5);const t=1-Math.exp(-dt*12);camera.position.x=THREE.MathUtils.lerp(camera.position.x,-.65,t);camera.position.z=THREE.MathUtils.lerp(camera.position.z,trainZ()+3.45,t);body.climbTo(7.2);camera.position.y=THREE.MathUtils.lerp(camera.position.y,8.86,t);const q=camera.quaternion.clone();camera.lookAt(-.65,8.5,trainZ()+4.95);const target=camera.quaternion.clone();camera.quaternion.copy(q).slerp(target,t);}
   const speed=Math.round(drive.speed*3.6);if(speedCtx&&speed!==lastSpeed){lastSpeed=speed;speedCtx.fillStyle='#101913';speedCtx.fillRect(0,0,256,96);speedCtx.fillStyle='#e5bb77';speedCtx.font='bold 36px monospace';speedCtx.fillText(speed+' km/h',12,38);speedCtx.font='18px monospace';speedCtx.fillText('FREIO     TRACAO',10,78);speedTexture.needsUpdate=true;}
  },
 };
}
