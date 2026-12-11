import * as THREE from './vendor/three.module.js';
import {createIndustrialGeometryLibrary} from './train-geometry.js';
import {createTrainMaterials} from './train-textures.js';
export const TABLET_MODEL=Object.freeze({width:1.4,height:1.18,screenWidth:.98,screenHeight:.84,contentHeight:.84,screenZ:.118});
export function createTabletModel(){
 const root=new THREE.Group();root.name='Monitor portátil blindado';
 const geo=createIndustrialGeometryLibrary(),{materials}=createTrainMaterials();
 const pixels=new Uint8Array(128*128*4);let seed=5831;for(let i=0;i<pixels.length;i+=4){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=(i/4)%128,y=Math.floor(i/512),patch=((x>>4)*31^(y>>4)*17)%7===0?-10:0,n=(seed/4294967296-.5)*11+patch;const chip=seed%317===0;pixels[i]=(chip?73:124)+n;pixels[i+1]=(chip?64:127)+n;pixels[i+2]=(chip?48:112)+n;pixels[i+3]=255;}
 const paint=new THREE.DataTexture(pixels,128,128);paint.colorSpace=THREE.SRGBColorSpace;paint.wrapS=paint.wrapT=THREE.RepeatWrapping;paint.magFilter=THREE.LinearFilter;paint.minFilter=THREE.LinearMipmapLinearFilter;paint.generateMipmaps=true;paint.needsUpdate=true;
 const coat=new THREE.MeshStandardMaterial({name:'Pintura oliva envelhecida',map:paint,roughness:.88,metalness:.22});
 const bumper=coat.clone();bumper.color.setRGB(.80,.85,.65);
 function box(name,mat,x,y,z,w,h,d){const m=new THREE.Mesh(geo.get(geo.box(w,h,d)),mat);m.name=name;m.scale.set(w,h,d);m.position.set(x,y,z);root.add(m);return m;}
 function outline(w,h,c){return [[-w/2+c,-h/2],[w/2-c,-h/2],[w/2,-h/2+c],[w/2,h/2-c],[w/2-c,h/2],[-w/2+c,h/2],[-w/2,h/2-c],[-w/2,-h/2+c]];}
 const bodyShape=new THREE.Shape(outline(1.4,1.18,.12).map(p=>new THREE.Vector2(...p))),body=new THREE.Mesh(new THREE.ExtrudeGeometry(bodyShape,{depth:.15,bevelEnabled:true,bevelSize:.005,bevelThickness:.005,bevelSegments:1,steps:1}),coat);body.name='Corpo 3D chanfrado';body.position.z=-.08;root.add(body);
 const face=new THREE.Shape(outline(1.38,1.16,.115).map(p=>new THREE.Vector2(...p))),hole=new THREE.Path(outline(1.06,.92,.035).reverse().map(p=>new THREE.Vector2(...p)));face.holes.push(hole);
 const armor=new THREE.Mesh(new THREE.ExtrudeGeometry(face,{depth:.035,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:1,steps:1}),coat);armor.name='Moldura blindada com rebaixo real';armor.position.z=.079;root.add(armor);
 const edge=coat.clone();edge.color.setRGB(1.18,1.18,1.15);
 function panel(name,points,z,mat=coat){const m=new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(points.map(p=>new THREE.Vector2(...p))),{depth:.012,bevelEnabled:true,bevelSize:.007,bevelThickness:.005,bevelSegments:2,steps:1}),mat);m.name=name;m.position.z=z;root.add(m);return m;}
 for(const side of[-1,1]){
  panel('Placa trapezoidal de acabamento',[[-.40,side*.555],[.40,side*.555],[.34,side*.503],[-.34,side*.503]],.12,edge);
  for(let i=0;i<5;i++)box('Desgaste de borda',edge,-.49+i*.24,side*.574,.131,.025,.004,.003);
 }
 const seal=new THREE.Shape(outline(1.055,.915,.035).map(p=>new THREE.Vector2(...p)));seal.holes.push(new THREE.Path(outline(.995,.855,.025).reverse().map(p=>new THREE.Vector2(...p))));const inner=new THREE.Mesh(new THREE.ExtrudeGeometry(seal,{depth:.012,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:2,steps:1}),edge);inner.name='Chanfro interno da moldura';inner.position.z=.108;root.add(inner);
 box('Rebaixo escuro da tela',materials.dark,0,0,.095,1.065,.925,.025);
 function cylinder(name,mat,x,y,z,r,length,rotationX=0,rotationZ=0){const m=new THREE.Mesh(geo.get(geo.cylinder(r,length)),mat);m.name=name;m.scale.set(r,length,r);m.position.set(x,y,z);m.rotation.set(rotationX,0,rotationZ);root.add(m);return m;}
 for(const side of[-1,1])for(const top of[-1,1]){
  const corners=[[.48,.59],[.58,.59],[.70,.47],[.70,.38],[.61,.38],[.61,.46],[.53,.51],[.48,.51]].map(([x,y])=>new THREE.Vector2(x*side,y*top));const shape=new THREE.Shape(corners),patch=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.035,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:1,steps:1}),bumper);patch.name='Protetor de canto diagonal';patch.position.z=.103;root.add(patch);
  cylinder('Arruela do parafuso',materials.dark,side*.61,top*.50,.157,.024,.008,Math.PI/2);
  cylinder('Parafuso de fixação',materials.chrome,side*.61,top*.50,.164,.016,.01,Math.PI/2);
  box('Fenda do parafuso',materials.dark,side*.61,top*.50,.171,.018,.003,.003);
 }
 for(const[x,y]of[[-.63,.27],[-.63,.19],[-.67,.23],[-.59,.23]])box('Tecla física',bumper,x,y,.127,.031,.031,.022);
 for(let i=0;i<4;i++)box('Ranhura do alto-falante',materials.dark,-.63+i*.014,.105,.127,.005,.037,.009);
 cylinder('Seletor lateral',bumper,.72,.225,.01,.065,.08,0,Math.PI/2);
 for(let i=0;i<8;i++){const a=i*Math.PI/4;box('Friso do seletor',materials.dark,.765,.225+Math.sin(a)*.06,.01+Math.cos(a)*.06,.012,.012,.012);}
 for(const[i,color]of[0xaf2825,0xc2aa42,0x80ab55].entries())box('Indicador de estado',new THREE.MeshBasicMaterial({color,toneMapped:false}),.585,.27-i*.045,.127,.016,.016,.008);
 cylinder('Base da antena curta',bumper,.37,.62,0,.027,.08);cylinder('Antena curta',materials.dark,.37,.683,0,.017,.055);
 box('Vidro escuro da tela',new THREE.MeshBasicMaterial({color:0x0c1410,toneMapped:false}),0,0,.115,.98,.84,.003);
 const display=new THREE.Group();display.name='Tela do monitor portátil';display.position.z=TABLET_MODEL.screenZ;display.scale.set(TABLET_MODEL.screenWidth/1.16,TABLET_MODEL.contentHeight/.72,1);root.add(display);
 return {root,display};
}
