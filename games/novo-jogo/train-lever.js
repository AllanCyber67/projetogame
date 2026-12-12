import * as THREE from './vendor/three.module.js';
import {createIndustrialGeometryLibrary} from './train-geometry.js';
import {TRAIN_DRIVE} from './train-drive.js';
export const LEVER_VIEW=Object.freeze({x:-.65,y:9.4,z:4,targetY:8.34,targetZ:4.95});
export function createTrainLever(parent,materials,drive,trainZ,onThrottle){
 const root=new THREE.Group();root.name='Console de tração · seletor de 12 níveis';root.position.set(-.65,7.2,4.95);root.rotation.y=Math.PI;parent.add(root);
 const geo=createIndustrialGeometryLibrary(),rubber=materials.dark.clone();rubber.color.setHex(0x222721);rubber.metalness=.05;rubber.roughness=.95;
 function attach(parent,geometry,material,name,x,y,z){const m=new THREE.Mesh(geometry,material);m.name=name;m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;}
 function box(parent,name,mat,x,y,z,w,h,d){const m=attach(parent,geo.get(geo.box(w,h,d)),materials[mat],name,x,y,z);m.scale.set(w,h,d);return m;}
 function cylinder(parent,name,mat,x,y,z,r,h){return attach(parent,new THREE.CylinderGeometry(r,r,h,16),mat,name,x,y,z);}
 box(root,'Tampo chanfrado','frame',0,.92,0,.8,.14,1.15);
 for(const x of[-.32,.32])for(const z of[-.42,.42])box(root,'Pé reforçado','frame',x,.45,z,.085,.9,.085);
 box(root,'Travessa frontal','dark',0,.22,.42,.68,.06,.07);box(root,'Painel de parede','hull',0,1.3,-.59,.92,.60,.09);
 box(root,'Corpo do comando','frame',-.065,1.035,0,.49,.12,.90);
 box(root,'Rebaixo da guia','dark',-.065,1.104,0,.16,.018,.79);
 for(const x of[-.18,.05])box(root,'Trilho da alavanca','chrome',x,1.116,0,.035,.022,.79);
 for(const x of[-.27,.15])for(const z of[-.36,.36]){const bolt=cylinder(root,'Parafuso da base',materials.chrome,x,1.111,z,.022,.015);box(root,'Fenda do parafuso','dark',x,1.122,z,.022,.002,.005);}
 // Numbered detents and individual metal stops make the selected level legible
 // from the elevated view, without a speedometer or odometer.
 const stops=[];
 for(let i=0;i<=TRAIN_DRIVE.levels;i++){const z=.365-i/TRAIN_DRIVE.levels*.73;stops.push(box(root,'Batente '+i,'frame',.19,1.11,z,.065,.026,.015));}
 for(const x of[-.22,.09]){const bearing=cylinder(root,'Mancal do pivô',materials.frame,x,1.16,0,.065,.065);bearing.rotation.z=Math.PI/2;const axle=cylinder(root,'Eixo polido',materials.chrome,x,1.16,0,.028,.09);axle.rotation.z=Math.PI/2;}
 const pivot=new THREE.Group();pivot.name='Braço articulado do seletor';pivot.position.set(-.065,1.16,0);root.add(pivot);
 for(const x of[-.034,.034])box(pivot,'Haste dupla','chrome',x,.205,0,.025,.41,.04);
 box(pivot,'União da empunhadura','frame',0,.40,0,.18,.07,.085);
 const handle=cylinder(pivot,'Empunhadura ergonômica',rubber,0,.465,0,.067,.37);handle.rotation.z=Math.PI/2;
 for(const x of[-.198,.198]){const cap=cylinder(pivot,'Tampa da empunhadura',materials.frame,x,.465,0,.075,.03);cap.rotation.z=Math.PI/2;}
 for(let i=0;i<9;i++){const ring=cylinder(pivot,'Ranhura de aderência',rubber,-.145+i*.036,.465,0,.071,.008);ring.rotation.z=Math.PI/2;}
 let locked=false,dragging=false,dragPosition=0;const ray=new THREE.Raycaster();
 let ctx=null,texture=null,lastLevel=-1;
 if(typeof document!=='undefined'){const canvas=document.createElement('canvas');canvas.width=256;canvas.height=1024;ctx=canvas.getContext('2d');texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;const scale=new THREE.Mesh(new THREE.PlaneGeometry(.15,.80),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));scale.name='Escala graduada de níveis';scale.position.set(.30,1.112,0);scale.rotation.x=-Math.PI/2;root.add(scale);}
 function drawScale(){const level=drive.level;if(!ctx||level===lastLevel)return;lastLevel=level;ctx.fillStyle='#242b29';ctx.fillRect(0,0,256,1024);for(let i=0;i<=TRAIN_DRIVE.levels;i++){const y=965-i*73;ctx.fillStyle=i===level?'#cead58':'#86918a';if(i===level)ctx.fillRect(8,y-43,240,66);ctx.fillStyle=i===level?'#111b17':'#c2c7b5';ctx.font='bold 48px monospace';ctx.textAlign='center';ctx.fillText(i===0?'F':String(i).padStart(2,'0'),133,y+4);}texture.needsUpdate=true;}
 return {root,handle,pivot,stops,get level(){return drive.level;},get locked(){return locked;},get dragging(){return dragging;},
  hit(camera){camera.updateMatrixWorld(true);root.updateWorldMatrix(true,true);ray.setFromCamera(new THREE.Vector2(),camera);return ray.intersectObject(root,true).find(h=>h.distance<2.6)??null;},
  enter(camera){if(locked||!this.hit(camera))return false;locked=true;dragging=false;dragPosition=drive.throttle;return true;},
  exit(){locked=dragging=false;},down(){if(locked){dragging=true;dragPosition=drive.throttle;}},up(){dragging=false;},
  drag(dy){if(locked&&dragging){dragPosition=THREE.MathUtils.clamp(dragPosition-dy*.0045,0,1);onThrottle(Math.round(dragPosition*TRAIN_DRIVE.levels)/TRAIN_DRIVE.levels);}},
  update(dt,camera,body){pivot.rotation.x=THREE.MathUtils.lerp(.78,-.78,drive.throttle);drawScale();if(locked&&camera&&body){const t=1-Math.exp(-dt*12);camera.position.x=THREE.MathUtils.lerp(camera.position.x,LEVER_VIEW.x,t);camera.position.z=THREE.MathUtils.lerp(camera.position.z,trainZ()+LEVER_VIEW.z,t);body.climbTo(7.2);camera.position.y=THREE.MathUtils.lerp(camera.position.y,LEVER_VIEW.y,t);const before=camera.quaternion.clone();camera.lookAt(LEVER_VIEW.x,LEVER_VIEW.targetY,trainZ()+LEVER_VIEW.targetZ);const target=camera.quaternion.clone();camera.quaternion.copy(before).slerp(target,t);}},
 };
}
