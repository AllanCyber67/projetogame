import * as THREE from "./vendor/three.module.js";
import {HELIPAD} from "./landmarks.js";
const clamp=value=>Math.max(0,Math.min(1,value));
const smooth=value=>{const t=clamp(value);return t*t*(3-2*t);};

export function createAirdrop(scene,colliders=[]) {
  const root=new THREE.Group();root.name="Entrega da Vistoria 01 · caixa com paraquedas";root.visible=false;scene.add(root);
  const crate=new THREE.Group();crate.name="Caixa de suprimentos";root.add(crate);
  const shell=new THREE.MeshStandardMaterial({color:0x6c7256,roughness:.88});
  const frame=new THREE.MeshStandardMaterial({color:0x303b37,roughness:.65,metalness:.25});
  const yellow=new THREE.MeshStandardMaterial({color:0xd6ae42,roughness:.8});
  function box(parent,x,y,z,w,h,d,material){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;}
  box(crate,0,.575,0,1.4,1.15,1.4,shell);
  for(const side of [-1,1]){
    box(crate,side*.49,.58,0,.09,1.18,1.43,frame);
    box(crate,0,.58,side*.49,1.43,1.18,.09,frame);
    box(crate,0,side<0?.07:1.10,0,1.46,.10,1.46,frame);
  }
  box(crate,0,1.165,0,.13,.02,1.38,yellow);box(crate,0,1.166,0,1.38,.02,.13,yellow);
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
  const collider={minX:HELIPAD.x-.73,maxX:HELIPAD.x+.73,minZ:HELIPAD.z-.73,maxZ:HELIPAD.z+.73,bottom:0,top:1.18,walkable:true};
  const shadow=new THREE.Mesh(new THREE.CircleGeometry(1,48),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
  shadow.name="Sombra de contato da entrega";shadow.rotation.x=-Math.PI/2;shadow.visible=false;scene.add(shadow);
  let landed=false;
  return {root,crate,chute,get landed(){return landed;},
    update(now,delivery){
      if(!delivery||now<delivery.descentAt){root.visible=false;shadow.visible=false;return;}
      root.visible=true;shadow.visible=true;
      const t=clamp((now-delivery.descentAt)/(delivery.dueAt-delivery.descentAt)),endBlend=1-smooth((t-.82)/.18);
      root.position.set(HELIPAD.x+Math.sin(t*Math.PI)*2.1,35*(1-t),HELIPAD.z+Math.sin(t*Math.PI*2)*.65);
      shadow.position.set(root.position.x,.021,root.position.z);shadow.scale.setScalar(1.0+(1-t)*2.2);shadow.material.opacity=.035+.18*t*t;
      const phase=(now-delivery.descentAt)/60000;
      crate.rotation.set(Math.sin(phase*1.7)*.025*endBlend,Math.sin(phase*.35)*.12*endBlend,Math.sin(phase*1.3)*.025*endBlend);
      const collapse=smooth((now-delivery.dueAt)/180000),fade=1-smooth((now-delivery.dueAt-180000)/120000);
      chute.visible=t<1||fade>0;
      const opening=.65+.35*smooth(t/.10);
      chute.scale.set(opening*(1-collapse*.18),1-collapse*.94,opening*(1-collapse*.18));
      chute.position.set(collapse*4.3,0,collapse*.9);chute.rotation.z=Math.sin(phase*1.4)*.045*endBlend;
      cloth.forEach(material=>material.opacity=fade);ropeMaterial.opacity=(1-collapse)*fade;
      if(t>=1&&!landed){landed=true;colliders.push(collider);}
    },
  };
}
