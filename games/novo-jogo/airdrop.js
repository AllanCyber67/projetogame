import {createWindMotion,moveWindObject,windExposure} from "./wind-effects.js";
import {findSupport} from "./character-controller.js";
import * as THREE from "./vendor/three.module.js";
import {HELIPAD} from "./landmarks.js";
const clamp=value=>Math.max(0,Math.min(1,value));
const smooth=value=>{const t=clamp(value);return t*t*(3-2*t);};

export function createAirdrop(scene,colliders=[],{destination=HELIPAD}={}) {
  const root=new THREE.Group();root.name="Entrega da Vistoria 01 · caixa com paraquedas";root.visible=false;scene.add(root);
  const crate=new THREE.Group();crate.name="Caixa de suprimentos";root.add(crate);
  const shell=new THREE.MeshStandardMaterial({color:0x6c7256,roughness:.88});
  const frame=new THREE.MeshStandardMaterial({color:0x303b37,roughness:.65,metalness:.25});
  const yellow=new THREE.MeshStandardMaterial({color:0xd6ae42,roughness:.8});
  function box(parent,x,y,z,w,h,d,material){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;}
  box(crate,0,.07,0,1.4,.14,1.4,shell);
  box(crate,0,.155,0,1.22,.04,1.22,frame);
  for(const side of [-1,1]){
    box(crate,side*.655,.59,0,.09,1.04,1.4,shell);box(crate,0,.59,side*.655,1.4,1.04,.09,shell);
    box(crate,side*.715,.58,side*.49,.035,1.05,.09,frame);box(crate,side*.49,.58,side*.715,.09,1.05,.035,frame);
  }
  // Reinforcement rails follow the walls instead of filling the interior.
  // The top is a real hinged lid, with the portable case in the hollow cavity.
  const lid=new THREE.Group();lid.name="Tampa articulada do caixote";lid.position.set(0,1.10,-.73);crate.add(lid);
  box(lid,0,.04,.73,1.46,.12,1.46,shell);
  box(lid,0,.105,.73,.13,.02,1.38,yellow);box(lid,0,.106,.73,1.38,.02,.13,yellow);
  for(const x of [-.49,.49])box(lid,x,.10,.73,.09,.04,1.45,frame);
  box(crate,0,.65,.712,.53,.33,.018,yellow);
  for(const side of [-1,1])box(crate,side*.13,.65,.725,.04,.22,.015,frame);
  const chute=new THREE.Group();chute.name="Paraquedas articulado";root.add(chute);
  const cloth=[new THREE.MeshStandardMaterial({color:0xd0cdb5,roughness:1,side:THREE.DoubleSide,transparent:true}),new THREE.MeshStandardMaterial({color:0xb98f3d,roughness:1,side:THREE.DoubleSide,transparent:true})];
  const positions=[],indices=[],segments=32,rings=8;
  for(let row=0;row<=rings;row++)for(let col=0;col<=segments;col++){
    const phi=row/rings*Math.PI/2,a=col/segments*Math.PI*2,r=2.8*Math.sin(phi)*(1+.025*Math.sin(a*8));
    positions.push(Math.cos(a)*r,5.3+1.5*Math.cos(phi),Math.sin(a)*r);
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
  for(let row=0;row<rings;row++)for(let col=0;col<segments;col++){
    const a=row*(segments+1)+col,start=indices.length;indices.push(a,a+segments+1,a+1,a+1,a+segments+1,a+segments+2);geometry.addGroup(start,6,Math.floor(col/4)%2);
  }
  geometry.setIndex(indices);geometry.computeVertexNormals();
  const canopy=new THREE.Mesh(geometry,cloth);canopy.name="Vela do paraquedas";canopy.castShadow=true;chute.add(canopy);
  const ropes=new THREE.Group();chute.add(ropes);
  const ropeMaterial=new THREE.MeshStandardMaterial({color:0xd5d3ba,roughness:1,transparent:true});
  for(let i=0;i<8;i++){
    const a=i/8*Math.PI*2,top=new THREE.Vector3(Math.cos(a)*2.8,5.3,Math.sin(a)*2.8),bottom=new THREE.Vector3(Math.cos(a)>=0?.64:-.64,1.08,Math.sin(a)>=0?.64:-.64);
    const curve=new THREE.LineCurve3(bottom,top),rope=new THREE.Mesh(new THREE.TubeGeometry(curve,1,.013,5,false),ropeMaterial);ropes.add(rope);
  }
  const collider={minX:destination.x-.73,maxX:destination.x+.73,minZ:destination.z-.73,maxZ:destination.z+.73,bottom:0,top:1.18,walkable:true};
  const shadow=new THREE.Mesh(new THREE.CircleGeometry(1,48),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
  shadow.name="Sombra de contato da entrega";shadow.rotation.x=-Math.PI/2;shadow.visible=false;scene.add(shadow);
  let landed=false,lidProgress=0,lidTarget=0,lastNow=null,hollow=false,landedAt=null,landingX=destination.x,landingZ=destination.z,groundY=0,fallVelocity=0;
  const airMotion=createWindMotion({factor:1.25,maxSpeed:5,response:2}),groundMotion=createWindMotion({factor:.10,maxSpeed:3}),drift={x:0,z:0},groundShift={x:0,z:0},solidOffset={x:0,y:0,z:0},crateParts=[];
  function addSolid(part){if(part.minX!==undefined){part.minX+=solidOffset.x;part.maxX+=solidOffset.x;part.minZ+=solidOffset.z;part.maxZ+=solidOffset.z;}else{part.x+=solidOffset.x;part.z+=solidOffset.z;}part.bottom+=solidOffset.y;part.top+=solidOffset.y;crateParts.push(part);colliders.push(part);}
  function syncSolids(){const next={x:root.position.x-destination.x,z:root.position.z-destination.z,y:root.position.y};for(const part of crateParts){const dx=next.x-solidOffset.x,dz=next.z-solidOffset.z,dy=next.y-solidOffset.y;if(part.minX!==undefined){part.minX+=dx;part.maxX+=dx;part.minZ+=dz;part.maxZ+=dz;}else{part.x+=dx;part.z+=dz;}part.bottom+=dy;part.top+=dy;}Object.assign(solidOffset,next);}

  const raycaster=new THREE.Raycaster();
  return {root,crate,chute,lid,get landed(){return landed;},get opened(){return lidProgress>.85;},
    tryOpen(camera){
      if(!landed)return false;camera.updateMatrixWorld(true);root.updateWorldMatrix(true,true);raycaster.setFromCamera(new THREE.Vector2(),camera);
      const hit=raycaster.intersectObject(lid,true)[0];if(!hit||hit.distance>2.7)return false;lidTarget=1;return true;
    },
    update(now,delivery,wind={level:0,speedKmh:0}){
      const dt=lastNow===null?0:Math.max(0,Math.min(.1,(now-lastNow)/60000));lastNow=now;
      lidProgress=Math.min(lidTarget,lidProgress+dt*2.4);lid.rotation.x=-1.92*smooth(lidProgress);
      if(lidProgress>.1&&landed&&!hollow){
        hollow=true;const index=colliders.indexOf(collider);if(index>=0)colliders.splice(index,1);const own=crateParts.indexOf(collider);if(own>=0)crateParts.splice(own,1);
        const x=destination.x,z=destination.z;
        addSolid({minX:x-.70,maxX:x+.70,minZ:z-.70,maxZ:z+.70,bottom:0,top:.17,walkable:true});
        for(const side of [-1,1]){
          addSolid({minX:x+(side<0?-.73:.61),maxX:x+(side<0?-.61:.73),minZ:z-.73,maxZ:z+.73,bottom:.10,top:1.11,walkable:true});
          addSolid({minX:x-.61,maxX:x+.61,minZ:z+(side<0?-.73:.61),maxZ:z+(side<0?-.61:.73),bottom:.10,top:1.11,walkable:true});
        }
      }
      if(!delivery||now<delivery.descentAt){root.visible=false;shadow.visible=false;return;}
      root.visible=true;shadow.visible=true;
      const t=clamp((now-delivery.descentAt)/(delivery.dueAt-delivery.descentAt)),external=colliders.filter(w=>!crateParts.includes(w));
      if(!landed){
        const delta=airMotion.step(dt,wind);drift.x+=delta.dx;drift.z+=delta.dz;
        root.position.set(destination.x+Math.sin(t*Math.PI)*2.1+drift.x,35*(1-t),destination.z+Math.sin(t*Math.PI*2)*.65+drift.z);
        const floor=findSupport(root.position,Infinity,external);
        if(t>=1||root.position.y<=floor&&t>.2){landed=true;landedAt=Math.min(now,delivery.dueAt);landingX=root.position.x;landingZ=root.position.z;groundY=floor;root.position.y=floor;addSolid(collider);}
      }else{
        const body={x:landingX+groundShift.x,y:groundY,z:landingZ+groundShift.z},exposure=windExposure(body,wind,external,{height:.6}),delta=groundMotion.step(dt,wind,{exposure});
        moveWindObject(body,delta.dx,delta.dz,external,{radius:.73,height:1.18});groundShift.x=body.x-landingX;groundShift.z=body.z-landingZ;
        const floor=findSupport(body,Math.max(groundY,body.y)+.001,external);if(floor>groundY)groundY=floor;if(groundY>floor+.001){groundY=Math.max(floor,groundY+fallVelocity*dt-4.9*dt*dt);fallVelocity-=9.8*dt;}else fallVelocity=0;
        root.position.set(body.x,groundY,body.z);
      }
      syncSolids();const endBlend=landed?0:1-smooth((t-.82)/.18);
      shadow.position.set(root.position.x,groundY+.021,root.position.z);shadow.scale.setScalar(1.0+(1-t)*2.2);shadow.material.opacity=.035+.18*t*t;
      const phase=(now-delivery.descentAt)/60000;
      crate.rotation.set(Math.sin(phase*1.7)*.025*endBlend,Math.sin(phase*.35)*.12*endBlend,(Math.sin(phase*1.3)*.025+(wind.worldVector?.x??0)*.08*(wind.forceMultiplier??0))*endBlend);
      const impact=landedAt??delivery.dueAt,collapse=smooth((now-impact)/180000),fade=1-smooth((now-impact-180000)/120000);
      chute.visible=!landed||fade>0;
      const opening=.65+.35*smooth(t/.10);chute.scale.set(opening*(1-collapse*.18),1-collapse*.94,opening*(1-collapse*.18));
      chute.position.set(collapse*4.3,0,collapse*.9);chute.rotation.z=Math.sin(phase*1.4)*.045*endBlend;
      cloth.forEach(material=>material.opacity=fade);ropeMaterial.opacity=(1-collapse)*fade;

    },
  };
}
