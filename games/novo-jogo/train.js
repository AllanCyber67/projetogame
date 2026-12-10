import * as THREE from './vendor/three.module.js';
import {FIELD} from './world-motion.js';
import {createTerminalComputer} from './terminal-computer.js';
export const TRAIN=Object.freeze({x:FIELD.spawnX+14,z:FIELD.spawnZ-31,length:32,width:9.6,height:16,floor:5.4,entryX:FIELD.spawnX+10,frontZ:FIELD.spawnZ-26.2,rampStartZ:FIELD.spawnZ,rampEndZ:FIELD.spawnZ-24.2,rampWidth:3.8,streamRadius:14,supply:{x:FIELD.spawnX+4,z:FIELD.spawnZ-3},ramp:{start:{x:FIELD.spawnX+10,z:FIELD.spawnZ+1},end:{x:FIELD.spawnX+10,z:FIELD.spawnZ-25.2},inside:{x:FIELD.spawnX+10,z:FIELD.spawnZ-31}}});
export function trainSegmentIndices(playerX){const center=Math.round((playerX-TRAIN.x)/TRAIN.length);return Array.from({length:TRAIN.streamRadius*2+1},(_,i)=>center+i-TRAIN.streamRadius);}
function weatheredTexture(){const size=128,data=new Uint8Array(size*size*4);let seed=93181;for(let y=0;y<size;y++)for(let x=0;x<size;x++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const noise=(seed/4294967296-.5)*22,streak=Math.sin(x*.31)*5+Math.sin(x*.09+y*.018)*7,edge=Math.min(x,y,size-1-x,size-1-y)<3?-25:0,n=Math.max(0,Math.min(255,193+noise+streak+edge)),i=(y*size+x)*4;data.set([n+2,n+1,n-4,255],i);}const texture=new THREE.DataTexture(data,size,size);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.needsUpdate=true;return texture;}
function hazardTexture(){const w=128,h=32,data=new Uint8Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const yellow=(Math.floor((x+y*.20)/8)%2)===0;data.set(yellow?[191,156,57,255]:[36,39,35,255],(y*w+x)*4);}const t=new THREE.DataTexture(data,w,h);t.colorSpace=THREE.SRGBColorSpace;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;}
export function createTrain(scene,screenCanvas=null){
 const group=new THREE.Group();group.name='Trem industrial · estrutura sem fim';scene.add(group);
 const texture=weatheredTexture();const materials={body:new THREE.MeshStandardMaterial({color:0xb4b3a4,map:texture,metalness:.28,roughness:.86}),frame:new THREE.MeshStandardMaterial({color:0x6a6d65,map:texture,metalness:.6,roughness:.72}),dark:new THREE.MeshStandardMaterial({color:0x222a28,metalness:.55,roughness:.85}),rail:new THREE.MeshStandardMaterial({color:0x6b7470,metalness:.85,roughness:.48}),ballast:new THREE.MeshStandardMaterial({color:0x444a3a,map:texture,roughness:1}),hazard:new THREE.MeshStandardMaterial({map:hazardTexture(),roughness:.85}),glass:new THREE.MeshStandardMaterial({color:0x7f9f9b,metalness:.1,roughness:.18,transparent:true,opacity:.18,depthWrite:false})};
 // Dissolve completely before the last streamed car. Fog alone would leave
 // an opaque, haze-coloured rectangle against the sky at the pool boundary.
 for(const material of Object.values(materials))material.onBeforeCompile=shader=>{
  shader.vertexShader='varying float trainFadeDistance;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\ntrainFadeDistance=length(mvPosition.xyz);');
  shader.fragmentShader='varying float trainFadeDistance;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <dithering_fragment>','if(trainFadeDistance>320.0){float visible=1.0-smoothstep(320.0,420.0,trainFadeDistance);float grain=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);if(grain>visible)discard;}\n#include <dithering_fragment>');
 };
 const geometries={box:new THREE.BoxGeometry(1,1,1),wheel:new THREE.CylinderGeometry(1,1,1,18),pipe:new THREE.CylinderGeometry(1,1,1,10)};
 const parts=[];
 function part(material,x,y,z,w,h,d,{geometry='box',rotation=[0,0,0],near=false,omitEntry=false,entryOnly=false}={}){parts.push({material,geometry,position:[x,y,z],scale:[w,h,d],rotation,near,omitEntry,entryOnly});}
 // Ballast, ties and the two broad-gauge steel rails meet exactly at joins.
 part('ballast',0,.025,0,32,.05,11.1);
 for(const z of[-3.65,3.65]){part('rail',0,.27,z,32,.18,.20);part('frame',0,.16,z,32,.10,.34);}
 for(let x=-15;x<16;x+=2)part('frame',x,.10,0,.35,.16,9.1);
 part('dark',0,2.15,0,31.4,.55,8.6);part('frame',0,2.48,0,31.65,.22,9.3);
 for(const x of[-11.5,-8,8,11.5])for(const side of[-1,1]){
  part('dark',x,1.35,side*3.85,1.05,.65,1.05,{geometry:'wheel',rotation:[Math.PI/2,0,0]});
  part('frame',x,1.35,side*4.22,.64,.10,.64,{geometry:'wheel',rotation:[Math.PI/2,0,0],near:true});
 }
 part('dark',0,9.1,-4.7,31.65,12.95,.25);part('frame',0,15.75,0,31.75,.5,9.8);
 part('dark',0,5.26,0,31.8,.28,9.3);part('frame',0,10.45,0,31.8,.26,9.3);
 for(const x of[-15.8,-8,0,8,15.8]){
  part('frame',x,9.1,4.77,.42,13.2,.62);part('body',x,13.9,4.94,.65,3.5,.85);
 }
 for(const x of[-12,-4,4,12]){
  const entry=x===-4;
  part('body',x,3.9,4.78,7.5,2.55,.72,{rotation:[.08,0,0]});part('hazard',x,3.25,5.11,7.25,.36,.025);
  part('body',x,7.8,4.62,7.5,4.9,.32,{omitEntry:entry});
  part('body',x,12.75,4.62,7.5,4.7,.32);
  // Recesses and broad louvres read at a distance without tiny machinery.
  for(const y of[7.7,12.4]){
   part('dark',x,y,4.86,3.1,1.9,.20,{near:true,omitEntry:entry&&y<9});
   for(let l=0;l<6;l++)part('frame',x,y-.75+l*.30,5.00,2.9,.11,.16,{near:true,omitEntry:entry&&y<9});
  }
  part('frame',x,10.35,5.25,7.55,.18,1.45,{near:true});part('rail',x,11.45,5.88,7.55,.07,.07,{near:true});
  for(const offset of[-3.4,0,3.4])part('frame',x+offset,10.92,5.88,.07,1.1,.07,{near:true});
  part('frame',x,14.75,4.99,6.4,.15,.22,{near:true,rotation:[0,0,.17]});
 }
 // The entry is cut into an ordinary car bay, never a locomotive/front end.
 for(const x of[-6.82,-1.18]){part('body',x,5.95,4.64,1.86,1.1,.35,{entryOnly:true});part('body',x,8.45,4.64,1.86,.7,.35,{entryOnly:true});for(const side of[-1,1])part('frame',x+side*.78,7.3,4.64,.30,1.6,.35,{entryOnly:true});}
 part('body',-4,9.6,4.64,7.5,1.3,.35,{entryOnly:true});
 for(const x of[-6.0,-2.0])part('frame',x,7.1,5.03,.32,3.65,.5,{entryOnly:true});
 part('frame',-4,8.96,5.03,4.3,.32,.5,{entryOnly:true});
 part('dark',-4,5.32,5.24,4.35,.16,1.2,{entryOnly:true});
 // Big external pipes, raised roof housings and couplers complete the mass.
 for(const x of[2,3]){part('frame',x,6.3,5.05,.16,5.2,.16,{geometry:'pipe',near:true});part('frame',x+1.1,4.45,5.05,.16,2.2,.16,{geometry:'pipe',rotation:[0,0,Math.PI/2],near:true});}
 for(const x of[-11,9])part('frame',x,16.5,0,5.3,1.0,4.0,{near:true});
 part('dark',16,2.3,0,.7,.45,2.0);
 const batches=[];
 for(const key of new Set(parts.map(p=>p.geometry+':'+p.material))){const [geometry,material]=key.split(':'),definitions=parts.filter(p=>p.geometry===geometry&&p.material===material),mesh=new THREE.InstancedMesh(geometries[geometry],materials[material],definitions.length*(TRAIN.streamRadius*2+1));mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.name='Trem · '+material+' / '+geometry;mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);batches.push({mesh,definitions});}
 const wheelColliders=[];
 const dummy=new THREE.Object3D();let lastCenter=null,lastLOD=null;
 function stream(player){
  group.visible=Math.abs(player.z-TRAIN.z)<520;
  const center=Math.round((player.x-TRAIN.x)/TRAIN.length),lod=Math.round(player.x/8);if(center===lastCenter&&lod===lastLOD)return;lastCenter=center;lastLOD=lod;
  const indices=trainSegmentIndices(player.x);
  let wi=0;for(const index of indices)for(const offset of[-11.5,-8,8,11.5])for(const side of[-1,1]){const c=wheelColliders[wi++];if(!c)continue;const wx=TRAIN.x+index*32+offset,wz=TRAIN.z+side*3.85;Object.assign(c,{minX:wx-1.05,maxX:wx+1.05,minZ:wz-.35,maxZ:wz+.35});}
  for(const{mesh,definitions}of batches){let n=0;for(const index of indices)for(const p of definitions){if(p.entryOnly&&index!==0||p.omitEntry&&index===0||p.near&&Math.abs(TRAIN.x+index*32-player.x)>150)continue;dummy.position.set(TRAIN.x+index*32+p.position[0],p.position[1],TRAIN.z+p.position[2]);dummy.rotation.set(...p.rotation);dummy.scale.set(...p.scale);dummy.updateMatrix();mesh.setMatrixAt(n++,dummy.matrix);}mesh.count=n;mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();}
 }
 const colliders=[];
 function solid(minX,maxX,minZ,maxZ,bottom,top,walkable=false){const wall={minX,maxX,minZ,maxZ,bottom,top,walkable};colliders.push(wall);return wall;}
 for(let i=0;i<(TRAIN.streamRadius*2+1)*8;i++)wheelColliders.push(solid(0,0,0,0,.30,2.4));
 const big=1e8,x=TRAIN.entryX,z=TRAIN.z,f=TRAIN.floor,front=TRAIN.frontZ;
 solid(-big,big,z-4.7,z+4.7,2.0,f,true);
 solid(-big,big,z-4.85,z-4.55,f,16);
 solid(-big,x-1.8,front-.2,front+.22,f,16);solid(x+1.8,big,front-.2,front+.22,f,16);solid(x-1.8,x+1.8,front-.2,front+.22,8.8,16);
 solid(-big,big,z-4.8,z+4.8,15.45,16,true);
 const cabin=new THREE.Group();cabin.name='Cabine de operação · segundo nível';cabin.position.set(x,f,z);scene.add(cabin);
 function box(parent,name,px,py,pz,w,h,d,material=materials.frame){const m=new THREE.Mesh(geometries.box,material);m.name=name;m.position.set(px,py,pz);m.scale.set(w,h,d);m.castShadow=!material.transparent;m.receiveShadow=true;parent.add(m);return m;}
 box(cabin,'Piso da cabine',0,-.10,0,11.4,.2,9.25,materials.dark);
 box(cabin,'Teto da cabine',0,3.8,0,11.4,.24,9.25,materials.body);solid(x-5.7,x+5.7,z-4.65,z+4.65,f+3.68,f+3.92);
 for(const side of[-1,1]){box(cabin,'Parede de compartimento',side*5.65,1.9,0,.20,3.8,9.25,materials.body);solid(x+side*5.65-.1,x+side*5.65+.1,z-4.65,z+4.65,f,f+3.8);}
 box(cabin,'Painel interno traseiro',0,1.85,-4.51,11.2,3.7,.16,materials.body);
 for(const side of[-1,1]){box(cabin,'Viga interna',side*4.3,1.9,0,.18,3.75,.24);box(cabin,'Viga do teto',0,3.60,side*2.2,11.2,.18,.18);}
 for(const px of[-2.82,2.82]){box(cabin,'Janela industrial',px,1.9,4.47,1.45,1.6,.025,materials.glass);for(const y of[1.06,2.74])box(cabin,'Moldura da janela',px,y,4.49,1.65,.13,.14);}
 for(let ix=-1;ix<=1;ix++)for(let iz=-1;iz<=1;iz++)box(cabin,'Chapa de piso',ix*3.55,.018,iz*2.85,3.48,.035,2.78,materials.frame);
 for(const side of[-1,1]){
  box(cabin,'Armário de equipamento',side*4.65,1.2,-2.0,1.15,2.4,2.4,materials.frame);box(cabin,'Painel de inspeção',side*4.65,1.35,-.77,.95,1.5,.04,materials.dark);
  box(cabin,'Eletrocalha do teto',side*3.6,3.35,0,.16,.16,8.0,materials.frame);
  solid(x+side*4.65-.575,x+side*4.65+.575,z-3.2,z-.8,f,f+2.4);
 }
 box(cabin,'Faixa de segurança do piso',0,.012,2.75,3.2,.012,.25,materials.hazard);
 const console=new THREE.Group();console.name='Terminal da cabine';console.position.set(0,0,-2.3);cabin.add(console);
 box(console,'Base metálica do console',0,.48,0,1.75,.96,.80);box(console,'Painel do console',0,1.0,.1,1.95,.16,.95,materials.dark);box(console,'Teclado integrado',0,1.10,.32,.67,.035,.23,materials.body);
 const computer=createTerminalComputer(console,{canvas:screenCanvas,position:[0,1.61,-.12],tilt:-.08,color:0x303a38});
 solid(x-.98,x+.98,z-2.85,z-1.7,f,f+1.15);
 const lampMaterial=new THREE.MeshStandardMaterial({color:0xd3decc,emissive:0xd3decc,emissiveIntensity:.7,roughness:.5});
 box(cabin,'Luminária industrial',0,3.53,-.5,2.5,.07,.28,lampMaterial);
 const lamp=new THREE.PointLight(0xd3dfce,24,11,2);lamp.position.set(0,3.15,0);cabin.add(lamp);
 // Real sloping surface, with a small level landing at the doorway.
 const ramp=new THREE.Group();ramp.name='Rampa de acesso ao segundo nível';scene.add(ramp);
 const run=TRAIN.rampStartZ-TRAIN.rampEndZ,angle=Math.atan2(f,run),length=Math.hypot(run,f),midZ=(TRAIN.rampStartZ+TRAIN.rampEndZ)/2;
 const deck=box(ramp,'Passarela inclinada',x,f/2-.08,midZ,TRAIN.rampWidth,.16,length,materials.frame);deck.rotation.x=angle;
 // Broad cross-bars read as steel grating rather than a flat painted slab.
 for(let i=0;i<=48;i++){const t=i/48,grate=box(ramp,'Travessa da grelha',x,f*t+.025,TRAIN.rampStartZ-run*t,TRAIN.rampWidth,.025,.055,materials.rail);grate.rotation.x=angle;}
 const rampSurface=solid(x-TRAIN.rampWidth/2,x+TRAIN.rampWidth/2,TRAIN.rampEndZ,TRAIN.rampStartZ,-.2,f,true);rampSurface.slope={axis:'z',start:TRAIN.rampStartZ,end:TRAIN.rampEndZ,from:0,to:f};
 box(ramp,'Patamar da entrada',x,f-.10,(front+TRAIN.rampEndZ)/2,4.2,.2,TRAIN.rampEndZ-front+.3,materials.frame);solid(x-2.1,x+2.1,front-.15,TRAIN.rampEndZ-.32,f-.2,f,true);
 for(const side of[-1,1]){
  const rail=box(ramp,'Corrimão contínuo',x+side*1.96,f/2+1.08,midZ,.07,.07,length,materials.rail);rail.rotation.x=angle;
  for(let i=0;i<=8;i++){const t=i/8,zz=TRAIN.rampStartZ-run*t,yy=f*t;box(ramp,'Poste do corrimão',x+side*1.96,yy+.56,zz,.07,1.12,.07);if(i>0&&i<8)box(ramp,'Apoio da rampa',x+side*1.7,yy/2,zz,.12,Math.max(.08,yy),.12);}
  for(let i=0;i<16;i++){const t=(i+.5)/16,zz=TRAIN.rampStartZ-run*t,yy=f*t;solid(x+side*1.96-.06,x+side*1.96+.06,zz-run/32,zz+run/32,yy+.4,yy+1.17);}
 }
 stream({x:FIELD.spawnX,z:FIELD.spawnZ});
 return{group,cabin,ramp,colliders,terminal:console,...computer,batches,landmark:{x:TRAIN.entryX,z:TRAIN.z,ramp:TRAIN.ramp},update(seconds,player,gameTime){stream(player);cabin.visible=ramp.visible=Math.hypot(player.x-TRAIN.entryX,player.z-TRAIN.z)<250;computer.apps.update(gameTime,seconds);computer.taskbar.update(gameTime,computer.apps.runningApps,computer.apps.session.snapshot.unread);},stream,get segments(){return trainSegmentIndices(TRAIN.x+lastCenter*TRAIN.length);}};
}
