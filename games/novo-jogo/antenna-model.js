import * as THREE from "./vendor/three.module.js";
const smooth=(a,b,value)=>THREE.MathUtils.smoothstep(value,a,b);
export function createAntennaModel(){
  const root=new THREE.Group();root.name="ANTENA · maleta meteorológica articulada";
  const olive=new THREE.MeshStandardMaterial({color:0x858575,roughness:.78,metalness:.08});
  const dark=new THREE.MeshStandardMaterial({color:0x303b38,roughness:.7,metalness:.15});
  const metal=new THREE.MeshStandardMaterial({color:0xa3a698,roughness:.55,metalness:.22});
  const rubber=new THREE.MeshStandardMaterial({color:0x151f1c,roughness:1});
  const indicator=new THREE.MeshStandardMaterial({color:0x76916b,roughness:.65});
  function mesh(parent,geometry,material,x=0,y=0,z=0){const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;}
  function box(parent,x,y,z,w,h,d,material=olive){return mesh(parent,new THREE.BoxGeometry(w,h,d),material,x,y,z);}
  function cylinder(parent,x,y,z,r,h,material=metal){return mesh(parent,new THREE.CylinderGeometry(r,r,h,10),material,x,y,z);}
  function beam(parent,a=null,b=null,width=.075,material=dark){const m=box(parent,0,0,0,width,1,width,material);return {mesh:m,set(from,to){m.position.copy(from).add(to).multiplyScalar(.5);m.scale.y=from.distanceTo(to);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),to.clone().sub(from).normalize());}};}
  const shell=new THREE.Group();shell.name="Maleta reforçada";root.add(shell);
  const plateShape=new THREE.Shape([[-.44,-.34],[.44,-.34],[.49,-.29],[.49,.29],[.44,.34],[-.44,.34],[-.49,.29],[-.49,-.29]].map(([x,y])=>new THREE.Vector2(x,y)));
  const plate=mesh(shell,new THREE.ExtrudeGeometry(plateShape,{depth:.075,bevelEnabled:true,bevelSize:.012,bevelThickness:.008,bevelSegments:1}),olive);plate.rotation.x=-Math.PI/2;plate.position.y=.012;
  box(shell,0,.101,0,.85,.025,.55,rubber);
  box(shell,0,.12,.348,.88,.085,.025,olive);box(shell,0,.23,.348,.88,.065,.025,olive);
  for(const x of [-.28,.28])box(shell,x,.16,.376,.045,.25,.025,metal);
  box(shell,0,.15,.381,.10,.055,.025,dark);
  for(const side of [-1,1]){
    box(shell,side*.47,.18,0,.045,.27,.68);box(shell,0,.18,side*.32,.94,.27,.045);
    box(shell,side*.47,.32,0,.055,.035,.70,metal);box(shell,0,.32,side*.32,.95,.035,.055,metal);
    for(const z of [-.28,.28]){box(shell,side*.44,.19,z,.11,.29,.11,dark);cylinder(shell,side*.44,.345,z,.018,.015,metal);}
    for(const x of [-.28,.28]){box(shell,x,.17,side*.352,.085,.15,.025,dark);box(shell,x,.22,side*.37,.04,.035,.025,metal);}
    // Side handles coincide with the two viewmodel grip anchors.
    box(shell,side*.54,.10,.10,.11,.045,.06,dark);box(shell,side*.585,.22,.10,.045,.25,.06,dark);
    box(shell,side*.54,.34,.10,.11,.045,.06,dark);
  }
  const cover=box(shell,0,.342,0,.85,.028,.57,olive);cover.name="Painel deslizante da maleta";
  const bolts=[];for(const x of [-.38,.38])for(const z of [-.24,.24])bolts.push(cylinder(shell,x,.367,z,.015,.014,metal));
  const controls=new THREE.Group();shell.add(controls);box(controls,.30,.14,-.13,.16,.055,.27,dark);box(controls,.30,.174,-.15,.06,.018,.12,indicator);
  for(let i=0;i<4;i++)box(controls,.30,.18,.015+i*.035,.07,.012,.018,metal);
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
  const identity=new THREE.Quaternion(),v=(x,y,z)=>new THREE.Vector3(x,y,z);
  return {root,shell,mast,head,legs,update(progress,elapsed=0){
    const p=THREE.MathUtils.clamp(progress,0,1),spread=smooth(.02,.34,p),stand=smooth(.27,.65,p),extend=smooth(.52,.94,p),unfold=smooth(.66,1,p);
    cover.scale.z=Math.max(.001,stand);cover.position.z=-.285+.285*stand;bolts.forEach(bolt=>bolt.visible=stand>.85);controls.position.y=stand*.23;
    shell.position.set(0,stand*.57,stand*.35);shell.quaternion.slerpQuaternions(identity,caseTarget,stand);
    legs.forEach(({upper,lower,knee,foot,pin})=>{
      const a=v(0,THREE.MathUtils.lerp(.14,.85,spread),0),b=v(0,THREE.MathUtils.lerp(.14,.43,spread),THREE.MathUtils.lerp(.18,.64,spread)),c=v(0,THREE.MathUtils.lerp(.14,.035,spread),THREE.MathUtils.lerp(.32,1.30,spread));
      upper.set(a,b);lower.set(b,c);knee.position.copy(b);foot.position.copy(c);pin.position.copy(c).add(v(0,.09,0));
    });
    collar.position.y=THREE.MathUtils.lerp(.14,.85,spread);collar.scale.setScalar(.7+spread*.3);
    mast.position.set(THREE.MathUtils.lerp(-.40,0,stand),THREE.MathUtils.lerp(.16,.38,stand),0);mast.rotation.z=-(1-stand)*Math.PI/2;
    slide1.position.y=THREE.MathUtils.lerp(.035,.74,extend);slide2.position.y=THREE.MathUtils.lerp(.035,.74,extend);
    head.position.y=THREE.MathUtils.lerp(.35,.85,unfold);head.rotation.z=(1-stand)*Math.PI/2;head.scale.setScalar(.55+unfold*.45);
    rotor.rotation.y=elapsed*1.25*unfold;vane.rotation.y=Math.sin(elapsed*.19)*.32*unfold;
  }};
}
