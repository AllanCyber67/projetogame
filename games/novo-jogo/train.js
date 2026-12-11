import * as THREE from './vendor/three.module.js';
import {createTerminalComputer} from './terminal-computer.js';
import {createTrainMaterials} from './train-textures.js';
import {createIndustrialGeometryLibrary} from './train-geometry.js';
const rampLength=15.5,floor=7.2,hingeX=4.15,run=Math.sqrt(rampLength*rampLength-floor*floor);
export const TRAIN=Object.freeze({x:0,z:0,length:24,width:7.5,height:16,floor,gauge:2.8,wheelRadius:.85,entryX:hingeX,entryZ:0,frontX:3.75,rampWidth:4,rampLength,rampEndX:hingeX,rampStartX:hingeX+run,rampRun:run,streamRadius:12,spawn:{x:25,z:8},supply:{x:23,z:-5},ramp:{start:{x:hingeX+run+1,z:0},end:{x:hingeX+.4,z:0},inside:{x:1.4,z:0}}});
export function trainSegmentIndices(playerZ){const center=Math.round((playerZ-TRAIN.z)/TRAIN.length);return Array.from({length:TRAIN.streamRadius*2+1},(_,i)=>center+i-TRAIN.streamRadius);}
export function rampPose(progress){const p=THREE.MathUtils.clamp(progress,0,1),e=p*p*(3-2*p),angle=THREE.MathUtils.lerp(Math.PI/2,-Math.asin(TRAIN.floor/TRAIN.rampLength),e);return{progress:p,angle,tip:{x:TRAIN.entryX+Math.cos(angle)*TRAIN.rampLength,y:TRAIN.floor+Math.sin(angle)*TRAIN.rampLength,z:0}};}
export function createTrain(scene,screenCanvas=null,{rampProgress=1,textureOptions={},withComputer=true}={}){
 const group=new THREE.Group();group.name='Trem industrial · estrutura sem fim';scene.add(group);
 const{materials,textures}=createTrainMaterials(textureOptions),geo=createIndustrialGeometryLibrary(),parts=[];
 const systems={};for(const key of['track','bogies','hull','ribs','vents','pipes','catwalks','roof']){systems[key]=new THREE.Group();systems[key].name='Módulo · '+key;group.add(systems[key]);}
 function part(system,name,material,position,scale,{geometry=null,rotation=[0,0,0],near=false,entryOnly=false,omitEntry=false}={}){
  geometry??=geo.box(...scale);parts.push({system,name,material,geometry,position,scale,rotation,near,entryOnly,omitEntry});
 }
 const box=(sys,name,mat,x,y,z,w,h,d,opts={})=>part(sys,name,mat,[x,y,z],[w,h,d],opts);
 const cyl=(sys,name,mat,x,y,z,r,len,opts={})=>part(sys,name,mat,[x,y,z],[r,len,r],{geometry:geo.cylinder(r,len),...opts});
 // Track gauge is measured between rail centres; every 24 m segment meets its
 // neighbours exactly. No finite train nose or rear end is generated.
 box('track','Balastro de brita','gravel',0,.035,0,8.4,.07,24);
 for(let z=-11;z<12;z+=1.5)box('track','Dormente de concreto','concrete',0,.12,z,4.6,.18,.34);
 for(const x of[-1.4,1.4]){box('track','Base do trilho','frame',x,.235,0,.26,.09,24);box('track','Cabeça do trilho','chrome',x,.315,0,.14,.09,24);}
 box('bogies','Blindagem contínua do ventre','dark',0,1.8,0,6.9,1.1,24);
 box('bogies','Longarina inferior','dark',0,2.25,0,6.3,.50,23.5);box('bogies','Chassi de transição','frame',0,2.87,0,7.25,.25,23.7);
 for(const z of[-8.6,-6.6,6.6,8.6]){
  cyl('bogies','Eixo pesado','dark',0,1.21,z,.22,3.5,{rotation:[0,0,Math.PI/2]});
  for(const side of[-1,1]){cyl('bogies','Roda de ferro Ø1,70 m','dark',side*1.4,1.21,z,.85,.36,{rotation:[0,0,Math.PI/2]});cyl('bogies','Cubo da roda','frame',side*1.61,1.21,z,.37,.13,{rotation:[0,0,Math.PI/2],near:true});}
 }
 for(const z of[-7.6,7.6])box('bogies','Caixa do bogie','frame',0,1.66,z,3.5,.65,3.6);
 for(const side of[-1,1]){
  for(const z of[-9,-3,3,9]){
   box('hull','Saia blindada inclinada','hull',side*3.56,2.12,z,.42,1.56,5.65,{rotation:[0,0,side*-.15]});
   box('hull','Faixa de risco desgastada','hazard',side*3.82,1.52,z,.035,.32,5.55);
  }
  // Three decks have recessed vent wells, not black rectangles over solid wall.
  for(const y of[5,9,13])for(const z of[-9,-3,3,9]){
   const doorBay=y===9&&Math.abs(z)===3,opts={omitEntry:doorBay};
   for(const dz of[-1,1])box('hull','Painel lateral chanfrado','hull',side*3.60,y,z+dz*1.965,.30,3.6,1.63,opts);
   for(const dy of[-1,1])box('hull','Travessa do painel','hull',side*3.60,y+dy*1.55,z,.30,.50,2.3,opts);
   box('vents','Fundo recuado da veneziana','dark',side*3.32,y,z,.12,2.60,2.2,opts);
   for(const dz of[-1,1])box('vents','Moldura da veneziana','frame',side*3.77,y,z+dz*1.16,.18,2.78,.12,opts);
   for(const dy of[-1,1])box('vents','Moldura da veneziana','frame',side*3.77,y+dy*1.36,z,.18,.12,2.43,opts);
   for(let l=0;l<9;l++)box('vents','Lâmina da veneziana','frame',side*3.62,y-1.12+l*.28,z,.28,.12,2.08,{near:true,omitEntry:doorBay,rotation:[0,0,side*-.24]});
  }
  // True I sections: an inner flange, a web, and an outer flange 0.45 m out.
  for(const z of[-12,-6,0,6,12])for(const [cy,h,only,omit]of[[9,12,false,side===1&&z===0],[5.1,4.2,true,false],[13.2,4,true,false]]){
   if(only&&!(side===1&&z===0))continue;const o={entryOnly:only,omitEntry:omit};
   box('ribs','Mesa interna da viga I','frame',side*3.79,cy,z,.08,h,.58,o);box('ribs','Alma da viga I','frame',side*3.98,cy,z,.34,h,.13,o);box('ribs','Mesa externa da viga I','frame',side*4.15,cy,z,.10,h,.58,o);
  }
  for(let i=0;i<3;i++)part('pipes','Tubulação Ø0,36 com curvas','frame',[0,0,0],[1,1,1],{geometry:geo.pipeCluster(i,side),near:true});
  box('catwalks','Passarela de manutenção perfurada','grate',side*4.43,11.08,0,1.22,.14,23.5,{near:true});
  for(const z of[-10,-6,-2,2,6,10]){
   box('catwalks','Mão francesa do balanço','frame',side*4.15,10.62,z,.12,1.05,.12,{near:true,rotation:[0,0,side*-.72]});
   box('catwalks','Montante do guarda-corpo','frame',side*5.01,11.7,z,.055,1.15,.055,{near:true});
  }
  for(const y of[11.65,12.25])box('catwalks','Guarda-corpo tubular','frame',side*5.01,y,0,.055,.055,23.5,{near:true});
  box('roof','Parapeito externo','hull',side*3.67,15.53,0,.17,.94,23.8);
 }
 // Opaque inner skin seals panel joints and vent recesses. Only the real
 // boarding doorway is cut out; no transparent shell or see-through seams.
 for(const side of[-1,1]){
  box('hull','Casco interno contínuo','dark',side*3.30,9.5,0,.18,13,24,{omitEntry:side===1});
  if(side===1){
   for(const z of[-7.05,7.05])box('hull','Casco interno ao lado da porta','dark',3.30,9.5,z,.18,13,9.9,{entryOnly:true});
   box('hull','Casco interno abaixo da porta','dark',3.30,5.1,0,.18,4.2,4.2,{entryOnly:true});
   box('hull','Casco interno acima da porta','dark',3.30,13.5,0,.18,5,4.2,{entryOnly:true});
  }
 }
 for(const y of[2.9,7.1,11.1,15.1])box('hull','Cinta de piso estrutural','frame',0,y,0,7.5,.20,23.8);
 // Boarding car: the centre rib and adjacent deck-2 panels are replaced by a
 // deep, chamfered airlock reveal, with windows beside the 4.2 m clear opening.
 for(const sign of[-1,1]){
  const z=sign*4.15,o={entryOnly:true};
  for(const dy of[-1,1])box('hull','Painel da janela da baia','hull',3.60,9+dy*1.35,z,.30,.9,3.3,o);
  for(const dz of[-1,1])box('hull','Montante da janela da baia','frame',3.6,9,z+dz*1.24,.30,1.8,.78,o);
  box('hull','Vidro da baia','glass',3.56,9,z,.035,1.8,1.7,o);
  box('hull','Jamba blindada da eclusa','frame',3.92,9.1,sign*2.37,.78,4.20,.52,o);
  box('hull','Moldura de risco da eclusa','hazard',4.325,9.1,sign*2.37,.035,4.05,.23,o);
  box('hull','Parede profunda do recesso','dark',3.35,9.1,sign*2.08,1.5,3.80,.12,o);
 }
 box('hull','Lintel chanfrado da eclusa','frame',3.92,11.17,0,.78,.42,5.25,{entryOnly:true});
 box('hull','Faixa de risco do lintel','hazard',4.325,11.17,0,.035,.22,4.8,{entryOnly:true});
 box('hull','Soleira da baia','grate',3.52,7.12,0,1.35,.16,4.25,{entryOnly:true});
 // Caged service ladder and a compact roof-service kit on the boarding car.
 for(const side of[-1,1]){
  for(const z of[7.5,8.5])cyl('catwalks','Longarina da escada gaiola','frame',side*4.28,11.0,z,.045,8.0,{entryOnly:true});
  for(let y=7.3;y<15.2;y+=.34)cyl('catwalks','Degrau da escada gaiola','frame',side*4.28,y,8,.035,1.0,{rotation:[Math.PI/2,0,0],entryOnly:true});
  for(const y of[8.3,10.3,12.3,14.3])part('catwalks','Anel da gaiola','frame',[side*4.66,y,8],[1,1,1],{geometry:geo.torus(.48,.035),rotation:[Math.PI/2,0,0],entryOnly:true});
  for(const dz of[-.45,0,.45])cyl('catwalks','Barra da gaiola','frame',side*(dz===0?5.14:4.66),11.3,8+dz,.035,6.0,{entryOnly:true});
 }
 box('roof','Base do guindaste','frame',-.7,15.4,8,1.3,.35,1.3,{entryOnly:true});cyl('roof','Coluna do guindaste','frame',-.7,16.35,8,.23,1.9,{entryOnly:true});
 box('roof','Lança do pequeno guindaste','frame',.45,17.25,8,3.25,.23,.26,{rotation:[0,0,-.1],entryOnly:true});cyl('roof','Cabo do guindaste','dark',1.9,16.55,8,.025,1.25,{entryOnly:true});
 cyl('roof','Mastro do radar','frame',-1.1,15.9,-7.5,.10,1.45,{entryOnly:true});part('roof','Antena parabólica','hull',[-1.1,16.6,-7.5],[1,1,1],{geometry:geo.dish,rotation:[0,0,-.55],entryOnly:true});
 cyl('roof','Receptor do radar','frame',-.8,16.9,-7.5,.055,.65,{rotation:[0,0,-.55],entryOnly:true});
 cyl('roof','Base do sinalizador','dark',3.2,15.95,-10.8,.17,.18,{entryOnly:true});cyl('roof','Único sinalizador vermelho','beacon',3.2,16.17,-10.8,.115,.27,{entryOnly:true});
 const batches=[];
 for(const key of new Set(parts.map(p=>`${p.system}|${p.geometry}|${p.material}`))){const[system,geometry,material]=key.split('|'),definitions=parts.filter(p=>p.system===system&&p.geometry===geometry&&p.material===material),mesh=new THREE.InstancedMesh(geo.get(geometry),materials[material],definitions.length*(TRAIN.streamRadius*2+1));mesh.name=system+' · '+definitions[0].name;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.castShadow=material!=='glass';mesh.receiveShadow=true;systems[system].add(mesh);batches.push({mesh,definitions});}
 const colliders=[],wheelColliders=[],dummy=new THREE.Object3D();let lastCenter=null,lastLOD=null;
 const solid=(minX,maxX,minZ,maxZ,bottom,top,walkable=false)=>{const c={minX,maxX,minZ,maxZ,bottom,top,walkable};colliders.push(c);return c;};
 for(let i=0;i<(TRAIN.streamRadius*2+1)*8;i++)wheelColliders.push(solid(0,0,0,0,.36,2.06));
 const huge=1e8;
 solid(-3.75,3.75,-huge,huge,1.25,3,true);solid(-3.75,3.75,-huge,huge,6.98,7.2,true);solid(-3.75,3.75,-huge,huge,11,11.2,true);solid(-3.75,3.75,-huge,huge,14.98,15.2,true);
 solid(-3.9,-3.55,-huge,huge,3,16);solid(3.55,4.2,-huge,-2.1,3,16);solid(3.55,4.2,2.1,huge,3,16);solid(3.55,3.75,-2.1,2.1,3,7.2,true);solid(3.55,4.2,-2.1,2.1,11,16);
 solid(3.4,hingeX-.32,-2.12,2.12,7.03,7.2,true);
 function stream(player){
  group.visible=Math.abs(player.x)<360;const center=Math.round(player.z/TRAIN.length),lod=Math.round(player.z/6);if(center===lastCenter&&lod===lastLOD)return;lastCenter=center;lastLOD=lod;
  const indices=trainSegmentIndices(player.z);let wi=0;
  for(const index of indices)for(const dz of[-8.6,-6.6,6.6,8.6])for(const side of[-1,1]){const c=wheelColliders[wi++],z=index*24+dz;Object.assign(c,{minX:side*1.4-.20,maxX:side*1.4+.20,minZ:z-.85,maxZ:z+.85});}
  for(const{mesh,definitions}of batches){let n=0;for(const index of indices)for(const p of definitions){if(p.entryOnly&&index!==0||p.omitEntry&&index===0||p.near&&Math.abs(index*24-player.z)>108)continue;dummy.position.set(...p.position);dummy.position.z+=index*24;dummy.rotation.set(...p.rotation);dummy.scale.set(...p.scale);dummy.updateMatrix();mesh.setMatrixAt(n++,dummy.matrix);}mesh.count=n;mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();}
 }
 const cabin=new THREE.Group();cabin.name='Cabine de operação · segundo nível';cabin.position.y=7.2;scene.add(cabin);
 function meshBox(parent,name,mat,x,y,z,w,h,d,rotation=[0,0,0]){const key=geo.box(w,h,d),m=new THREE.Mesh(geo.get(key),materials[mat]);m.name=name;m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(...rotation);m.castShadow=mat!=='glass'&&mat!=='lamp';m.receiveShadow=true;parent.add(m);return m;}
 meshBox(cabin,'Piso industrial da cabine','dark',0,-.07,0,7.1,.14,11.4);meshBox(cabin,'Teto da cabine','hull',0,3.88,0,7.1,.18,11.4);
 for(const z of[-5.6,5.6]){meshBox(cabin,'Parede de compartimento','hull',0,1.9,z,7.1,3.8,.16);solid(-3.55,3.55,z-.08,z+.08,7.2,11.08);}
 meshBox(cabin,'Parede de fundo','hull',-3.50,1.9,0,.12,3.8,11.2);
 for(const z of[-4.4,0,4.4])meshBox(cabin,'Viga interna chanfrada','frame',0,3.65,z,7.1,.22,.20);
 for(const z of[-3.55,3.55]){
  meshBox(cabin,'Armário de sistemas','frame',-2.45,1.15,z,1.55,2.3,1.5);meshBox(cabin,'Porta do armário','dark',-1.65,1.15,z,.04,1.7,1.2);solid(-3.25,-1.65,z-.75,z+.75,7.2,9.5);
 }
 for(const x of[-1.7,1.7])for(const z of[-3.7,0,3.7])meshBox(cabin,'Chapa de piso antiderrapante','frame',x,.015,z,3.32,.03,3.6);
 const terminal=new THREE.Group();terminal.name='Terminal da cabine';terminal.position.set(-1.8,0,0);terminal.rotation.y=Math.PI/2;cabin.add(terminal);
 let computer=null;
 if(withComputer){
 meshBox(terminal,'Console de comando','frame',0,.50,0,1.8,1,.85);meshBox(terminal,'Painel inclinado do console','dark',0,1.02,.1,2,.13,1.0);meshBox(terminal,'Teclado integrado','frame',0,1.11,.35,.72,.035,.22);
 computer=createTerminalComputer(terminal,{canvas:screenCanvas,position:[0,1.61,-.12],tilt:-.08,color:0x303537});computer.screenRig.getObjectByName('Computador').material=materials.frame;solid(-2.35,-1.2,-1,1,7.2,8.4);
 }
 meshBox(cabin,'Fluorescente da baia','lamp',3.12,3.48,0,.18,.09,2.5);const cabinLight=new THREE.PointLight('#d8e8f0',80,12,2);cabinLight.position.set(1.2,2.9,0);cabin.add(cabinLight);
 const ramp=new THREE.Group();ramp.name='Rampa hidráulica articulada';ramp.position.set(hingeX,7.2,0);scene.add(ramp);
 meshBox(ramp,'Grelha de aço perfurada','grate',rampLength/2,-.08,0,rampLength,.16,4);
 for(const side of[-1,1]){
  meshBox(ramp,'Longarina chanfrada da rampa','frame',rampLength/2,-.23,side*1.91,rampLength,.40,.16);
  meshBox(ramp,'Corrimão tubular da rampa','frame',rampLength/2,1.16,side*2.07,rampLength,.075,.075);
  meshBox(ramp,'Travessa lateral da rampa','frame',rampLength/2,.62,side*2.07,rampLength,.055,.055);
  for(let i=0;i<=8;i++)meshBox(ramp,'Montante preso à rampa','frame',i/8*rampLength,.60,side*2.07,.07,1.2,.07);
 }
 meshBox(ramp,'Borda de risco da rampa','hazard',rampLength/2,.015,-1.91,rampLength,.025,.13);meshBox(ramp,'Borda de risco da rampa','hazard',rampLength/2,.015,1.91,rampLength,.025,.13);
 const hydraulics=[];const Y=new THREE.Vector3(0,1,0),beamDirection=new THREE.Vector3(),direction=new THREE.Vector3(),midpoint=new THREE.Vector3();
 const cylinderMesh=(name,mat,r)=>{const key=geo.cylinder(r,1),m=new THREE.Mesh(geo.get(key),materials[mat]);m.name=name;m.castShadow=m.receiveShadow=true;scene.add(m);return m;};
 for(const side of[-1,1]){
  const anchor=new THREE.Vector3(4.15,11.2,side*2.45),attachment=new THREE.Vector3(),body=cylinderMesh('Cilindro hidráulico superior','frame',.24),rod=cylinderMesh('Haste telescópica cromada','chrome',.125);
  const mount=meshBox(group,'Ancoragem do pistão no casco','frame',4.0,11.2,side*2.45,.75,.62,.62);
  const pin=cylinderMesh('Pino de articulação do pistão','dark',.20);pin.position.copy(anchor);pin.rotation.x=Math.PI/2;pin.scale.set(.20,.85,.20);
  hydraulics.push({anchor,attachment,body,rod,mount,pin});
 }
 const rampSurface=solid(hingeX,TRAIN.rampStartX,-2,2,-.2,7.2,true),railColliders=[];
 for(const side of[-1,1])railColliders.push({side,wall:solid(0,0,side*2.07-.06,side*2.07+.06,0,0)});
 let progress=THREE.MathUtils.clamp(rampProgress,0,1),targetProgress=progress;
 function beam(m,a,b,r){beamDirection.subVectors(b,a);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(Y,beamDirection.clone().normalize());m.scale.set(r,beamDirection.length(),r);}
 function updateRamp(){
  const pose=rampPose(progress);ramp.rotation.z=pose.angle;ramp.updateWorldMatrix(true,true);
  if(Math.abs(Math.cos(pose.angle))>.08){Object.assign(rampSurface,{minX:hingeX,maxX:pose.tip.x,bottom:Math.min(7.2,pose.tip.y)-.18,top:Math.max(7.2,pose.tip.y),walkable:true,thickness:.18,slope:{axis:'x',start:hingeX,end:pose.tip.x,from:7.2,to:pose.tip.y}});}
  else {Object.assign(rampSurface,{minX:hingeX-.16,maxX:hingeX+.16,bottom:7.05,top:pose.tip.y,walkable:false});delete rampSurface.slope;delete rampSurface.thickness;}
  // Continuous sloped barriers replace overlapping stair-shaped boxes.
  // Their lower edge follows the deck, leaving the space underneath empty.
  for(const{wall}of railColliders){
   const cosine=Math.cos(pose.angle),offset=1.25/Math.max(.08,cosine),shift=-.6*Math.sin(pose.angle),rise=Math.tan(pose.angle)*shift;
   Object.assign(wall,{minX:hingeX+shift,maxX:pose.tip.x+shift,bottom:Math.min(7.2,pose.tip.y),top:Math.max(7.2,pose.tip.y)+offset,thickness:Math.max(.08,offset),slope:{axis:'x',start:hingeX+shift,end:pose.tip.x+shift,from:7.2+rise+offset,to:pose.tip.y+rise+offset}});
   if(Math.abs(Math.cos(pose.angle))<=.08){wall.maxX=wall.minX+.08;wall.bottom=7.2;wall.top=pose.tip.y+.1;delete wall.slope;delete wall.thickness;}
  }
  for(const h of hydraulics){h.attachment.set(13.8,-.15,Math.sign(h.anchor.z)*2.22).applyMatrix4(ramp.matrixWorld);direction.subVectors(h.attachment,h.anchor).normalize();midpoint.copy(h.anchor).addScaledVector(direction,8.8);beam(h.body,h.anchor,midpoint,.24);const rodStart=h.anchor.clone().addScaledVector(direction,8.45);beam(h.rod,rodStart,h.attachment,.125);}
 }
 updateRamp();stream(TRAIN.spawn);
 return{group,cabin,ramp,colliders,terminal,...computer,batches,parts,materials,textures,hydraulics,landmark:{x:0,z:0,ramp:TRAIN.ramp},get rampProgress(){return progress;},set rampProgress(value){progress=targetProgress=THREE.MathUtils.clamp(Number(value)||0,0,1);updateRamp();},setRampProgress(value){this.rampProgress=value;},animateRampTo(value){targetProgress=THREE.MathUtils.clamp(Number(value)||0,0,1);},getRampPose:()=>rampPose(progress),stream,get segments(){return trainSegmentIndices(lastCenter*24);},update(dt,player,time){if(progress!==targetProgress){const delta=Math.sign(targetProgress-progress)*Math.min(Math.abs(targetProgress-progress),Math.max(0,dt)*.45);progress+=delta;updateRamp();}stream(player);const near=Math.hypot(player.x,player.z)<280;cabin.visible=ramp.visible=near;for(const h of hydraulics){h.body.visible=h.rod.visible=h.pin.visible=near;}if(computer){computer.apps.update(time,dt);computer.taskbar.update(time,computer.apps.runningApps,computer.apps.session.snapshot.unread);}}};
}
