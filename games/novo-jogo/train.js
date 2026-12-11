import {createTrainLadder} from './train-ladder.js';
import {createTrainDrive} from './train-drive.js';
import {footprintContact,surfaceHeightAt} from './world-motion.js';
import * as THREE from './vendor/three.module.js';
import {createTerminalComputer} from './terminal-computer.js';
import {createTrainMaterials} from './train-textures.js';
import {createIndustrialGeometryLibrary} from './train-geometry.js';
const rampLength=15.5,floor=7.2,hingeX=4.15,run=Math.sqrt(rampLength*rampLength-floor*floor);
export const TRAIN=Object.freeze({x:0,z:0,length:24,width:7.5,height:16,floor,gauge:2.8,wheelRadius:.85,entryX:hingeX,entryZ:0,frontX:3.75,rampWidth:4,rampLength,rampEndX:hingeX,rampStartX:hingeX+run,rampRun:run,streamRadius:12,spawn:{x:25,z:8},supply:{x:23,z:-5},ramp:{start:{x:hingeX+run+1,z:0},end:{x:hingeX+.4,z:0},inside:{x:1.4,z:0}}});
export function trainSegmentIndices(playerZ){const center=Math.round((playerZ-TRAIN.z)/TRAIN.length);return Array.from({length:TRAIN.streamRadius*2+1},(_,i)=>center+i-TRAIN.streamRadius);}
export function rampPose(progress){
 const p=THREE.MathUtils.clamp(progress,0,1),e=p*p*(3-2*p),angle=THREE.MathUtils.lerp(Math.PI/2,-Math.asin(TRAIN.floor/TRAIN.rampLength),e),segments=[];let x=TRAIN.entryX,y=TRAIN.floor,a=angle;
 for(let i=0;i<4;i++){if(i){const offset=(i%2?1:-1)*.14*(1-e);x-=Math.sin(a)*offset;y+=Math.cos(a)*offset;a+=(i%2?-1:1)*Math.PI*(1-e);}const start={x,y},end={x:x+Math.cos(a)*rampLength/4,y:y+Math.sin(a)*rampLength/4};segments.push({start,end,angle:a});x=end.x;y=end.y;}
 return{progress:p,fold:1-e,angle,segments,tip:{x,y,z:0}};
}
export function createTrain(scene,screenCanvas=null,{rampProgress=1,textureOptions={},withComputer=true}={}){
 const group=new THREE.Group();group.name='Trem industrial · estrutura sem fim';scene.add(group);
 const{materials,textures}=createTrainMaterials(textureOptions),geo=createIndustrialGeometryLibrary(),parts=[];
 const carriages=new THREE.Group();carriages.name='Vagões móveis';group.add(carriages);const drive=createTrainDrive();let positionZ=0;
 const systems={};for(const key of['track','bogies','hull','ribs','vents','pipes','catwalks','roof']){systems[key]=new THREE.Group();systems[key].name='Módulo · '+key;(key==='track'?group:carriages).add(systems[key]);}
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
  box('catwalks','Passarela de manutenção perfurada','grate',side*4.6,11.08,0,1.6,.14,24,{near:true,omitEntry:side===1});
  if(side===1)for(const[a,b]of[[-12,7.35],[8.65,12]])box('catwalks','Passarela com acesso da escada','grate',4.6,11.08,(a+b)/2,1.6,.14,b-a,{entryOnly:true});
  for(const z of[-10,-6,-2,2,6,10]){
   box('catwalks','Mão francesa do balanço','frame',side*4.15,10.62,z,.12,1.05,.12,{near:true,rotation:[0,0,side*-.72]});
   box('catwalks','Montante do guarda-corpo','frame',side*5.37,11.58,z,.055,.86,.055,{near:true});
  }
  for(const y of[11.6,12.0])box('catwalks','Guarda-corpo tubular','frame',side*5.37,y,0,.055,.055,23.5,{near:true});
  box('roof','Parapeito externo','hull',side*3.67,15.53,0,.17,.94,23.8);
 }
 // Opaque inner skin seals panel joints and vent recesses. Only the real
 // boarding doorway is cut out; no transparent shell or see-through seams.
 for(const side of[-1,1]){
  box('hull','Casco interno contínuo','dark',side*3.30,9.5,0,.18,13,24,{omitEntry:side===1});
  if(side===1){
   for(const sign of[-1,1])for(const[z,w]of[[2.75,1.3],[8.5,7]])box('hull','Casco interno ao lado das portas','dark',3.30,9.5,sign*z,.18,13,w,{entryOnly:true});
   box('hull','Casco interno abaixo da porta','dark',3.30,5.1,0,.18,4.2,4.2,{entryOnly:true});
   for(const sign of[-1,1]){box('hull','Casco interno sob a saída externa','dark',3.3,5.1,sign*4.2,.18,4.2,1.6,{entryOnly:true});box('hull','Casco interno sobre a saída externa','dark',3.3,13.5,sign*4.2,.18,5,1.6,{entryOnly:true});}
   for(const sign of[-1,1])box('hull','Lintel interno da saída externa','dark',3.3,10.5,sign*4.2,.18,1,1.6,{entryOnly:true});
   box('hull','Casco interno acima da porta','dark',3.30,13.5,0,.18,5,4.2,{entryOnly:true});
  }
 }
 for(const y of[2.9,7.1,11.1,15.1])box('hull','Cinta de piso estrutural','frame',0,y,0,7.5,.20,23.8);
 // Boarding car: the centre rib and adjacent deck-2 panels are replaced by a
 // deep, chamfered airlock reveal, with windows beside the 4.2 m clear opening.
 for(const sign of[-1,1]){
  const z=sign*4.2,o={entryOnly:true};
  box('hull','Lintel da saída lateral','frame',3.60,10.5,z,.30,1,1.65,o);
  for(const dz of[-1,1])box('hull','Jamba da saída lateral','frame',3.60,8.6,z+dz*.85,.30,2.8,.12,o);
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
 const colliders=[],wheelColliders=[],dummy=new THREE.Object3D();let lastCenter=null,lastLOD=null,lastTrackLOD=null,lastLocalZ=0;
 const solid=(minX,maxX,minZ,maxZ,bottom,top,walkable=false)=>{const c={minX,maxX,minZ,maxZ,bottom,top,walkable};colliders.push(c);return c;};
 for(let i=0;i<(TRAIN.streamRadius*2+1)*8;i++)wheelColliders.push(solid(0,0,0,0,.36,2.06));
 const huge=1e8;
 solid(-3.75,3.75,-huge,huge,1.25,3,true);solid(-3.75,3.75,-huge,huge,6.98,7.2,true);solid(-3.75,3.75,-huge,huge,11,11.2,true);solid(-3.75,3.75,-huge,huge,14.98,15.2,true);
 for(const side of[-1,1]){for(const[a,b]of(side===1?[[-huge,7.35],[8.65,huge]]:[[-huge,huge]]))solid(side===1?3.8:-5.4,side===1?5.4:-3.8,a,b,11.01,11.15,true);solid(side===1?5.33:-5.42,side===1?5.42:-5.33,-huge,huge,11.15,12.03);}
 solid(-3.9,-3.55,-huge,huge,3,16);for(const sign of[-1,1]){for(const[a,b]of[[2.1,3.4],[5,huge]])solid(3.55,4.2,sign===1?a:-b,sign===1?b:-a,3,16);solid(3.55,4.2,sign===1?3.4:-5,sign===1?5:-3.4,10,16);}solid(3.55,3.75,-2.1,2.1,3,7.2,true);solid(3.55,4.2,-2.1,2.1,11,16);
 for(const sign of[-1,1])solid(3.55,3.75,sign===1?3.4:-5,sign===1?5:-3.4,3,7.2,true);
 solid(3.4,hingeX-.32,-2.12,2.12,7.03,7.2,true);
 function stream(player){
  group.visible=Math.abs(player.x)<360;const localZ=player.z-positionZ,center=Math.round(localZ/TRAIN.length),lod=Math.round(localZ/6),trackLOD=Math.round(player.z/6);lastLocalZ=localZ;if(center===lastCenter&&lod===lastLOD&&trackLOD===lastTrackLOD)return;lastCenter=center;lastLOD=lod;lastTrackLOD=trackLOD;
  const indices=trainSegmentIndices(localZ),trackIndices=trainSegmentIndices(player.z);let wi=0;
  for(const index of indices)for(const dz of[-8.6,-6.6,6.6,8.6])for(const side of[-1,1]){const c=wheelColliders[wi++],z=positionZ+index*24+dz;Object.assign(c,{minX:side*1.4-.20,maxX:side*1.4+.20,minZ:z-.85,maxZ:z+.85});}
  for(const{mesh,definitions}of batches){let n=0;for(const index of (definitions[0].system==='track'?trackIndices:indices))for(const p of definitions){if(p.entryOnly&&index!==0||p.omitEntry&&index===0||p.near&&Math.abs(index*24-localZ)>108)continue;dummy.position.set(...p.position);dummy.position.z+=index*24;dummy.rotation.set(...p.rotation);dummy.scale.set(...p.scale);dummy.updateMatrix();mesh.setMatrixAt(n++,dummy.matrix);}mesh.count=n;mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();}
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
 const balconies=[];
 for(const sign of[-1,1]){
  const z=sign*6.95;
  meshBox(cabin,'Passarela externa habitável','grate',4.55,-.09,z,2.3,.18,7.3);
  const floor=solid(3.4,5.7,sign===1?3.3:-10.6,sign===1?10.6:-3.3,7.02,7.2,true);balconies.push(floor);
  for(const y of[.45,.85])meshBox(cabin,'Guarda-corpo da passarela','frame',5.7,y,z,.06,.06,7.3);
  for(let k=0;k<=6;k++)meshBox(cabin,'Pilar do guarda-corpo externo','frame',5.7,.43,sign*(3.3+k*7.3/6),.065,.86,.065);
  solid(5.66,5.75,floor.minZ,floor.maxZ,7.2,8.08);
  for(const edge of[sign*3.3,sign*10.6]){for(const y of[.45,.85])meshBox(cabin,'Fechamento da passarela','frame',4.9,y,edge,1.65,.06,.06);solid(4.08,5.75,edge-.045,edge+.045,7.2,8.08);}
 }
 const startPanel=new THREE.Group();startPanel.name='Comando de tração';startPanel.position.set(1.6,1.45,-5.43);cabin.add(startPanel);
 meshBox(startPanel,'Placa de comando','frame',0,0,0,.44,.64,.10);
 const button=new THREE.Mesh(new THREE.CylinderGeometry(.105,.105,.065,16),new THREE.MeshStandardMaterial({color:0xb44b30,emissive:0x441408,emissiveIntensity:.25,roughness:.75,metalness:.3}));button.name='Botão de partida';button.rotation.x=Math.PI/2;button.position.set(0,-.06,.085);startPanel.add(button);
 if(typeof document!=='undefined'){const c=document.createElement('canvas');c.width=256;c.height=64;const ctx=c.getContext('2d');ctx.fillStyle='#d0c59c';ctx.fillRect(0,0,256,64);ctx.fillStyle='#171d19';ctx.font='bold 32px monospace';ctx.textAlign='center';ctx.fillText('PARTIDA',128,44);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const label=new THREE.Mesh(new THREE.PlaneGeometry(.35,.09),new THREE.MeshBasicMaterial({map:t,toneMapped:false}));label.position.set(0,.20,.056);startPanel.add(label);}
 const ramp=new THREE.Group();ramp.name='Rampa dobrável blindada';ramp.position.set(hingeX,7.2,0);scene.add(ramp);
 const panels=[],panelLength=rampLength/4;let parent=ramp;
 for(let i=0;i<4;i++){
  const panel=new THREE.Group();panel.name='Seção dobrável '+(i+1);parent.add(panel);panels.push(panel);parent=panel;
  meshBox(panel,'Chapa antiderrapante da rampa','hull',panelLength/2,-.08,0,panelLength,.16,4.12);
  meshBox(panel,'Blindagem inferior da porta','frame',panelLength/2,-.18,0,panelLength,.045,4.12);
  for(let k=1;k<=7;k++)meshBox(panel,'Friso transversal antiderrapante','frame',k*panelLength/8,.012,0,.04,.022,3.85);
  for(const side of[-1,1])for(const y of[.015,-.21])meshBox(panel,'Faixa de risco da porta','hazard',panelLength/2,y,side*1.99,panelLength,.018,.10);
  meshBox(panel,'Dobradiça reforçada','chrome',0,-.05,0,.12,.12,4.16);
 }
 const hydraulics=[],Y=new THREE.Vector3(0,1,0),beamDirection=new THREE.Vector3(),direction=new THREE.Vector3(),midpoint=new THREE.Vector3();
 const cylinderMesh=(name,mat)=>{const m=new THREE.Mesh(geo.get(geo.cylinder(.1,1)),materials[mat]);m.name=name;m.castShadow=m.receiveShadow=true;scene.add(m);return m;};
 for(const side of[-1,1]){
  const anchor=new THREE.Vector3(3.85,10.7,side*2.25),attachment=new THREE.Vector3(),body=cylinderMesh('Cilindro do acionamento','frame'),rod=cylinderMesh('Haste telescópica cromada','chrome');
  const mount=meshBox(carriages,'Ancoragem da rampa dobrável','frame',3.85,10.7,side*2.25,.50,.50,.50),pin=cylinderMesh('Pino do acionamento','dark');pin.rotation.x=Math.PI/2;pin.scale.set(.16,.50,.16);hydraulics.push({anchor,localZ:side*2.25,attachment,body,rod,mount,pin});
 }
 const rampSurface=solid(hingeX,TRAIN.rampStartX,-2.06,2.06,-.18,7.2,true),panelColliders=panels.map(()=>solid(0,0,-2.06,2.06,-100,-100));
 let progress=THREE.MathUtils.clamp(rampProgress,0,1),targetProgress=progress;
 function beam(m,a,b,r){beamDirection.subVectors(b,a);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(Y,beamDirection.clone().normalize());m.scale.set(r,beamDirection.length(),r);}
 function inactive(wall){wall.bottom=wall.top=-100;wall.walkable=false;delete wall.slope;delete wall.thickness;}
 function updateRamp(){
  const pose=rampPose(progress);ramp.rotation.z=pose.angle;
  panels.forEach((panel,i)=>{panel.position.set(i?panelLength:0,i?(i%2?1:-1)*.14*pose.fold:0,0);panel.rotation.z=i?(i%2?-1:1)*Math.PI*pose.fold:0;});ramp.updateWorldMatrix(true,true);
  if(progress>.999){Object.assign(rampSurface,{minX:hingeX,maxX:TRAIN.rampStartX,bottom:-.18,top:7.2,walkable:true,thickness:.18,slope:{axis:'x',start:hingeX,end:TRAIN.rampStartX,from:7.2,to:0}});panelColliders.forEach(inactive);}
  else{inactive(rampSurface);pose.segments.forEach(({start:a,end:b},i)=>{const wall=panelColliders[i],dx=Math.abs(b.x-a.x);Object.assign(wall,{minX:Math.min(a.x,b.x)-.08,maxX:Math.max(a.x,b.x)+.08,bottom:Math.min(a.y,b.y)-.18,top:Math.max(a.y,b.y),walkable:false});if(dx>.08){wall.slope={axis:'x',start:a.x,end:b.x,from:a.y,to:b.y};wall.thickness=.18/Math.max(.2,dx/panelLength);}else{delete wall.slope;delete wall.thickness;}});}
  for(const h of hydraulics){h.anchor.z=h.localZ+positionZ;h.pin.position.copy(h.anchor);h.attachment.set(1.6,-.16,Math.sign(h.localZ)*2.10).applyMatrix4(ramp.matrixWorld);direction.subVectors(h.attachment,h.anchor).normalize();midpoint.copy(h.anchor).addScaledVector(direction,1.2);beam(h.body,h.anchor,midpoint,.16);const rodStart=h.anchor.clone().addScaledVector(direction,1.0);beam(h.rod,rodStart,h.attachment,.085);}
 }
 const ladder=createTrainLadder(carriages,()=>positionZ);
 const raycaster=new THREE.Raycaster();
 function onRamp(point,feet){return progress>.999&&Math.abs(surfaceHeightAt(rampSurface,point)-feet)<.08&&footprintContact(point,rampSurface).depth>=-.001;}
 function requestRamp(action,point=null,feet=0){
  const opening=action==='abrir';if(opening&&(drive.speed>.05||drive.requested))return {ok:false,message:'FREIE O TREM PRIMEIRO'};
  const inThreshold=point&&Math.abs(point.z-positionZ)<2.4&&point.x>3.35&&point.x<TRAIN.rampStartX+.35&&feet<11.3;
  if(point&&(onRamp(point,feet)||inThreshold))return {ok:false,message:'SAIA DA AREA DA RAMPA'};
  targetProgress=opening?1:0;return {ok:true,message:opening?'ABRINDO RAMPA':'RECOLHENDO RAMPA'};
 }
 function start(){drive.start();targetProgress=0;return true;}
 function tryInteract(camera){if(Math.abs(camera.position.x)>3.35||Math.abs(camera.position.z-positionZ)>5.5||camera.position.y<7.7||camera.position.y>10.8)return false;camera.updateMatrixWorld(true);button.updateWorldMatrix(true,false);raycaster.setFromCamera(new THREE.Vector2(),camera);const hit=raycaster.intersectObject(button)[0];if(!hit||hit.distance>2.7)return false;if(drive.requested)drive.stop();else start();return true;}
 function supports(point,feet){return colliders.some(wall=>surfaceHeightAt(wall,point)>0&&Math.abs(surfaceHeightAt(wall,point)-feet)<.045&&footprintContact(point,wall).depth>=-.001);}
 function spinWheels(){for(const{mesh,definitions}of batches){if(!definitions.some(p=>p.name.startsWith('Roda de ferro')||p.name==='Cubo da roda'))continue;let n=0;for(const index of trainSegmentIndices(lastCenter*24))for(const p of definitions){if(p.near&&Math.abs(index*24-lastLocalZ)>108)continue;dummy.position.set(...p.position);dummy.position.z+=index*24;dummy.rotation.set(...p.rotation);dummy.rotateY(drive.distance/TRAIN.wheelRadius);dummy.scale.set(...p.scale);dummy.updateMatrix();if(n<mesh.count)mesh.setMatrixAt(n++,dummy.matrix);}mesh.instanceMatrix.needsUpdate=true;}}
 updateRamp();stream(TRAIN.spawn);
 return{group,carriages,cabin,ramp,panels,colliders,terminal,...computer,batches,parts,materials,textures,hydraulics,button,balconies,drive,ladder,landmark:{x:0,z:0,ramp:TRAIN.ramp},
  get positionZ(){return positionZ;},get telemetry(){return {speedKmh:drive.speed*3.6,distanceM:drive.distance,brakes:!drive.requested||progress>.001,state:drive.state,ramp:progress<.001?'FECHADA':progress>.999?'ABERTA':'EM MOVIMENTO',positionZ};},
  get rampProgress(){return progress;},set rampProgress(value){progress=targetProgress=THREE.MathUtils.clamp(Number(value)||0,0,1);updateRamp();},setRampProgress(value){this.rampProgress=value;},animateRampTo(value){targetProgress=THREE.MathUtils.clamp(Number(value)||0,0,1);},getRampPose:()=>rampPose(progress),stream,supports,onRamp,requestRamp,start,stop:()=>drive.stop(),tryInteract,
  get segments(){return trainSegmentIndices(lastCenter*24);},
  update(dt,player,time){
   if(progress!==targetProgress){const delta=Math.sign(targetProgress-progress)*Math.min(Math.abs(targetProgress-progress),Math.max(0,dt)*.35);progress+=delta;}
   const deltaZ=drive.update(dt,{rampClosed:progress<.001});positionZ=drive.distance;
   if(deltaZ)for(const wall of colliders){wall.minZ+=deltaZ;wall.maxZ+=deltaZ;}
   carriages.position.z=cabin.position.z=ramp.position.z=positionZ;updateRamp();stream(player);if(deltaZ)spinWheels();
   const near=Math.hypot(player.x,player.z-positionZ)<280;cabin.visible=ramp.visible=near;for(const h of hydraulics)h.body.visible=h.rod.visible=h.pin.visible=near;
   button.material.color.setHex(drive.requested?0x72a35a:0xb44b30);
   if(computer){computer.apps.update(time,dt);computer.taskbar.update(time,computer.apps.runningApps,computer.apps.session.snapshot.unread);}return deltaZ;
  },
 };
}
