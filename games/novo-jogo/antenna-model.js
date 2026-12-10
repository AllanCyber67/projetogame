import {createWindRibbon} from './wind-ribbon.js';
import * as THREE from "./vendor/three.module.js";
const smooth=(a,b,value)=>THREE.MathUtils.smoothstep(value,a,b);
export function createAntennaModel(){
  const root=new THREE.Group();root.name="ANTENA · maleta meteorológica articulada";
  const olive=new THREE.MeshStandardMaterial({color:0x999886,roughness:.78,metalness:.08});
  const dark=new THREE.MeshStandardMaterial({color:0x303b38,roughness:.7,metalness:.15});
  const metal=new THREE.MeshStandardMaterial({color:0xa3a698,roughness:.55,metalness:.22});
  const rubber=new THREE.MeshStandardMaterial({color:0x151f1c,roughness:1});
  // Fine deterministic wear stays in the material, never a picture of the case.
  const grainPixels=new Uint8Array(64*64*4);let grainSeed=381;
  for(let i=0;i<64*64;i++){grainSeed=Math.imul(grainSeed,1664525)+1013904223|0;const value=238+((grainSeed>>>24)%18);grainPixels.set([value,value,value,255],i*4);}
  const grain=new THREE.DataTexture(grainPixels,64,64);grain.colorSpace=THREE.SRGBColorSpace;grain.wrapS=grain.wrapT=THREE.RepeatWrapping;grain.repeat.set(9,9);grain.needsUpdate=true;olive.map=metal.map=grain;
  const indicator=new THREE.MeshStandardMaterial({color:0x76916b,roughness:.65});
  function mesh(parent,geometry,material,x=0,y=0,z=0){const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;}
  function box(parent,x,y,z,w,h,d,material=olive){return mesh(parent,new THREE.BoxGeometry(w,h,d),material,x,y,z);}
  function cylinder(parent,x,y,z,r,h,material=metal){return mesh(parent,new THREE.CylinderGeometry(r,r,h,10),material,x,y,z);}
  function beam(parent,a=null,b=null,width=.075,material=dark){const m=box(parent,0,0,0,width,1,width,material);return {mesh:m,set(from,to){m.position.copy(from).add(to).multiplyScalar(.5);m.scale.y=from.distanceTo(to);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),to.clone().sub(from).normalize());}};}
  // Reinforced shallow instrument case: every panel, clamp and rail is geometry.
  function bevel(parent,x,y,z,w,h,d,material=olive,r=.012){
    const shape=new THREE.Shape([[-w/2+r,-d/2],[w/2-r,-d/2],[w/2,-d/2+r],[w/2,d/2-r],[w/2-r,d/2],[-w/2+r,d/2],[-w/2,d/2-r],[-w/2,-d/2+r]].map(([px,py])=>new THREE.Vector2(px,py)));
    const m=mesh(parent,new THREE.ExtrudeGeometry(shape,{depth:h-2*r,bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:1}),material,x,y-h/2+r,z);m.rotation.x=-Math.PI/2;return m;
  }
  const shell=new THREE.Group();shell.name="Maleta reforçada · painéis e ferragens 3D";root.add(shell);
  bevel(shell,0,.065,0,.98,.12,.68,olive);
  bevel(shell,0,.133,0,.97,.022,.67,rubber,.004);
  box(shell,0,.173,0,.85,.025,.55,rubber);
  for(const side of [-1,1]){
    bevel(shell,side*.466,.225,0,.065,.18,.66,olive,.008);
    bevel(shell,0,.225,side*.313,.91,.18,.054,olive,.008);
    bevel(shell,side*.469,.323,0,.058,.035,.66,metal,.006);
    bevel(shell,0,.323,side*.315,.91,.035,.05,metal,.006);
    for(const z of [-.28,.28]){
      bevel(shell,side*.44,.207,z,.105,.30,.10,dark,.008);
      bevel(shell,side*.44,.345,z,.10,.025,.10,olive,.006);
      cylinder(shell,side*.44,.365,z,.014,.012,metal);
    }
    // Raised handle brackets and rubber grip; identical anchor for world/carry.
    bevel(shell,side*.54,.115,.10,.11,.045,.065,dark,.006);
    bevel(shell,side*.585,.22,.10,.045,.25,.065,dark,.008);
    bevel(shell,side*.54,.325,.10,.11,.045,.065,dark,.006);
    bevel(shell,0,.075,side*.353,.85,.035,.045,metal,.005);
    for(const x of [-.28,.28]){
      bevel(shell,x,.18,side*.352,.065,.24,.038,olive,.006);
      bevel(shell,x,.18,side*.377,.044,.12,.026,dark,.004);
      box(shell,x,.205,side*.394,.033,.022,.015,metal);
      box(shell,x,.14,side*.394,.033,.018,.015,metal);
      cylinder(shell,x,.307,side*.28,.011,.008,metal);
    }
  }
  const cover=box(shell,0,.342,0,.85,.028,.57,olive);cover.name="Painel deslizante da maleta";
  const bolts=[];for(const x of [-.38,.38])for(const z of [-.24,.24])bolts.push(cylinder(shell,x,.367,z,.015,.014,metal));
  const controls=new THREE.Group();shell.add(controls);box(controls,.36,.19,-.11,.10,.055,.28,olive);box(controls,.36,.223,-.15,.034,.012,.10,dark);box(controls,.36,.231,-.17,.024,.008,.025,indicator);
  for(let i=0;i<2;i++)box(controls,.36,.232,-.105+i*.05,.031,.012,.023,metal);
  const packedInstruments=new THREE.Group();packedInstruments.name="Trilhos e sensores recolhidos · 3D";shell.add(packedInstruments);
  bevel(packedInstruments,-.32,.319,-.04,.23,.045,.47,olive,.009);
  bevel(packedInstruments,.04,.275,.215,.63,.08,.16,olive,.008);
  bevel(packedInstruments,.065,.238,-.16,.48,.045,.25,rubber,.005);
  bevel(packedInstruments,-.32,.351,-.06,.17,.022,.33,metal,.004);
  for(const z of [-.20,.07])for(const x of [-.375,-.265])cylinder(packedInstruments,x,.369,z,.009,.008,dark);
  box(packedInstruments,-.32,.365,-.06,.016,.014,.19,dark);
  // Parallel telescopic rails with saddles, retaining clamps and screw heads.
  for(const z of [.06,.12]){
    bevel(packedInstruments,.04,.355,z,.78,.045,.036,metal,.004);
    for(const x of [-.30,.32]){
      bevel(packedInstruments,x,.34,z,.08,.045,.08,dark,.005);
      bevel(packedInstruments,x,.39,z,.065,.028,.064,olive,.004);
      cylinder(packedInstruments,x,.409,z,.009,.008,metal);
    }
  }
  const motor=cylinder(packedInstruments,.18,.325,-.17,.064,.29,olive);motor.rotation.z=Math.PI/2;
  for(let rib=0;rib<7;rib++){const ring=cylinder(packedInstruments,.08+rib*.026,.325,-.17,.073,.012,metal);ring.rotation.z=Math.PI/2;}
  bevel(packedInstruments,-.055,.326,-.17,.12,.085,.10,dark,.007);
  const socket=cylinder(packedInstruments,-.13,.326,-.17,.031,.065,metal);socket.rotation.z=Math.PI/2;
  const horn=mesh(packedInstruments,new THREE.SphereGeometry(.055,20,12,0,Math.PI*2,Math.PI/2,Math.PI/2),new THREE.MeshStandardMaterial({color:0x697064,roughness:.6,side:THREE.DoubleSide}),-.11,.392,-.23);horn.rotation.x=.3;
  cylinder(packedInstruments,-.11,.342,-.22,.012,.08,metal);
  const caseTarget=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI/2).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),Math.PI/2));
  const legs=[];
  for(let i=0;i<3;i++){
    const rig=new THREE.Group();rig.rotation.y=i/3*Math.PI*2+Math.PI/3;root.add(rig);
    const upper=beam(rig),lower=beam(rig);const knee=cylinder(rig,0,0,0,.055,.10,dark);knee.rotation.z=Math.PI/2;
    const foot=box(rig,0,0,0,.22,.045,.21,dark),pin=cylinder(rig,0,0,0,.018,.18,metal);
    legs.push({upper,lower,knee,foot,pin});
  }
  const collar=box(root,0,.85,0,.19,.14,.19,dark);
  const mast=new THREE.Group();mast.name="Mastro telescópico";root.add(mast);
  cylinder(mast,0,.41,0,.055,.82);for(let rib=0;rib<8;rib++)cylinder(mast,0,.22+rib*.045,0,.070,.020,olive);box(mast,0,.78,0,.12,.10,.12,dark);
  const slide1=new THREE.Group();mast.add(slide1);cylinder(slide1,0,.41,0,.042,.82);box(slide1,0,.78,0,.105,.08,.105,dark);
  const slide2=new THREE.Group();slide1.add(slide2);cylinder(slide2,0,.41,0,.033,.82);box(slide2,0,.78,0,.08,.06,.08,dark);
  const head=new THREE.Group();head.name="Sensores meteorológicos";slide2.add(head);
  box(head,0,0,0,.95,.055,.08,metal);cylinder(head,0,.06,0,.065,.14,dark);
  cylinder(head,-.40,.14,0,.042,.25);cylinder(head,.40,.14,0,.042,.25);
  const rotor=new THREE.Group();rotor.position.set(-.40,.30,0);head.add(rotor);
  for(let i=0;i<3;i++){
    const a=i/3*Math.PI*2,arm=beam(rotor,null,null,.015,metal);arm.set(new THREE.Vector3(),new THREE.Vector3(Math.cos(a)*.17,0,Math.sin(a)*.17));
    const cup=mesh(rotor,new THREE.SphereGeometry(.071,12,8,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0x626b61,roughness:.65,side:THREE.DoubleSide}),Math.cos(a)*.17,0,Math.sin(a)*.17);cup.rotation.x=Math.PI/2;cup.rotation.z=-a;
  }
  const vane=new THREE.Group();vane.position.set(.40,.30,0);head.add(vane);
  box(vane,0,0,0,.65,.025,.025,metal);
  const arrow=mesh(vane,new THREE.ConeGeometry(.043,.14,5),metal,-.36,0,0);arrow.rotation.z=Math.PI/2;
  const finShape=new THREE.Shape([new THREE.Vector2(.15,-.04),new THREE.Vector2(.36,-.04),new THREE.Vector2(.36,.21),new THREE.Vector2(.27,.21)]);
  mesh(vane,new THREE.ShapeGeometry(finShape),new THREE.MeshStandardMaterial({color:0x939784,roughness:.6,side:THREE.DoubleSide}));
  for(const side of [-1,1]){
    const points=[new THREE.Vector3(side*.38,-.04,0),new THREE.Vector3(side*.32,-.24,.07),new THREE.Vector3(side*.10,-.29,.08),new THREE.Vector3(0,-.08,0)];
    mesh(head,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),16,.012,5,false),dark);
  }
  box(head,0,.16,0,.035,.12,.035,metal);
  const windRibbon=createWindRibbon(head,{length:.56,width:.075,color:0xd0ad69,phase:1.3});windRibbon.root.position.set(0,.22,0);
  let rotorPhase=0,lastWindTime=0;
  const identity=new THREE.Quaternion(),v=(x,y,z)=>new THREE.Vector3(x,y,z);
  return {root,shell,mast,head,legs,windRibbon,grips:{left:new THREE.Vector3(-.585,.10,.10),right:new THREE.Vector3(.585,.22,.10)},update(progress,elapsed=0,wind={speedKmh:0,directionDegrees:null},anchored=false){
    const p=THREE.MathUtils.clamp(progress,0,1),spread=smooth(.02,.34,p),stand=smooth(.27,.65,p),extend=smooth(.52,.94,p),unfold=smooth(.66,1,p);
    cover.scale.z=Math.max(.001,stand);cover.position.z=-.285+.285*stand;bolts.forEach(bolt=>bolt.visible=stand>.85);controls.position.y=stand*.23;
    packedInstruments.scale.setScalar(Math.max(.001,1-stand));mast.scale.setScalar(Math.max(.001,smooth(.14,.50,p)));
    shell.position.set(0,stand*.57,stand*.35);shell.quaternion.slerpQuaternions(identity,caseTarget,stand);
    legs.forEach(({upper,lower,knee,foot,pin})=>{
      const a=v(0,THREE.MathUtils.lerp(.14,.85,spread),0),b=v(0,THREE.MathUtils.lerp(.14,.43,spread),THREE.MathUtils.lerp(.18,.64,spread)),c=v(0,THREE.MathUtils.lerp(.14,.035,spread),THREE.MathUtils.lerp(.32,1.30,spread));
      upper.set(a,b);lower.set(b,c);knee.position.copy(b);foot.position.copy(c);pin.position.copy(c).add(v(0,anchored?-.005:.09,0));
    });
    collar.position.y=THREE.MathUtils.lerp(.14,.85,spread);collar.scale.setScalar(.7+spread*.3);
    mast.position.set(THREE.MathUtils.lerp(-.40,0,stand),THREE.MathUtils.lerp(.16,.38,stand),0);mast.rotation.z=-(1-stand)*Math.PI/2;
    slide1.position.y=THREE.MathUtils.lerp(.035,.74,extend);slide2.position.y=THREE.MathUtils.lerp(.035,.74,extend);
    head.position.y=THREE.MathUtils.lerp(.35,.85,unfold);head.rotation.z=(1-stand)*Math.PI/2;head.scale.setScalar(.55+unfold*.45);
    const windDt=Math.max(0,Math.min(.1,elapsed-lastWindTime));windRibbon.root.visible=unfold>.8;windRibbon.update(windDt,elapsed,wind);
    rotorPhase+=windDt*Math.max(0,wind.speedKmh??0)*.12;lastWindTime=elapsed;rotor.rotation.y=rotorPhase*unfold;vane.rotation.y=wind.speedKmh>0&&Number.isFinite(wind.directionDegrees)?(-Math.PI/2-wind.directionDegrees*Math.PI/180-root.rotation.y)*unfold:0;
  }};
}
