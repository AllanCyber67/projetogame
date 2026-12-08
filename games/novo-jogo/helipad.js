import * as THREE from "./vendor/three.module.js";
import {HELIPAD} from "./landmarks.js";
export {HELIPAD};

export function createHelipad(scene) {
  const group=new THREE.Group();group.name="Área de pouso · demarcação amarela";group.position.set(HELIPAD.x,0,HELIPAD.z);
  // Mown turf, not a raised concrete platform. Both feet and creatures cross freely.
  const size=64,pixels=new Uint8Array(size*size*4);let seed=2481;
  for(let i=0;i<size*size;i++){
    seed=Math.imul(seed,1664525)+1013904223|0;const n=((seed>>>0)/4294967296-.5)*24;
    pixels[i*4]=83+n;pixels[i*4+1]=104+n;pixels[i*4+2]=47+n*.5;pixels[i*4+3]=255;
  }
  const texture=new THREE.DataTexture(pixels,size,size);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(14,14);texture.needsUpdate=true;
  const turf=new THREE.Mesh(new THREE.CircleGeometry(HELIPAD.clearingRadius,96),new THREE.MeshStandardMaterial({map:texture,roughness:1}));
  turf.rotation.x=-Math.PI/2;turf.position.y=.006;turf.receiveShadow=true;group.add(turf);
  const paint=new THREE.MeshStandardMaterial({color:0xe2bb2e,roughness:.95,polygonOffset:true,polygonOffsetFactor:-1});
  const ring=new THREE.Mesh(new THREE.RingGeometry(HELIPAD.radius-.5,HELIPAD.radius,128),paint);
  ring.name="Círculo amarelo";ring.rotation.x=-Math.PI/2;ring.position.y=.016;ring.receiveShadow=true;group.add(ring);
  for(const [x,z,w,h] of [[-2.15,0,.65,7],[2.15,0,.65,7],[0,0,4.3,.65]]){
    const stroke=new THREE.Mesh(new THREE.PlaneGeometry(w,h),paint);stroke.name="H amarelo";stroke.rotation.x=-Math.PI/2;stroke.position.set(x,.017,z);stroke.receiveShadow=true;group.add(stroke);
  }
  scene.add(group);return {group,colliders:[]};
}
