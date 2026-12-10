import * as THREE from './vendor/three.module.js';
import {windVisualState} from './wind-visuals.js';
// A small world-lit cloth strip; its attachment is fixed to the model while its
// free end responds in world space, even on a rotating or toppled antenna.
export function createWindRibbon(parent,{length=.75,width=.09,color=0xb9a47a,phase=0}={}) {
  const root=new THREE.Group();root.name='Fita de tecido · indicador de vento';parent.add(root);
  const segments=12,positions=new Float32Array((segments+1)*6),indices=[];
  for(let i=0;i<segments;i++){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));geometry.setIndex(indices);
  const material=new THREE.MeshStandardMaterial({color,roughness:1,side:THREE.DoubleSide});
  const cloth=new THREE.Mesh(geometry,material);cloth.frustumCulled=false;root.add(cloth);
  const rotation=new THREE.Quaternion(),local=new THREE.Vector3(),side=new THREE.Vector3(),direction=new THREE.Vector3(0,0,-1);
  let extension=0,flutterPhase=phase;
  return {root,cloth,update(dt,elapsed,wind={}){
    const s=windVisualState(wind),blend=1-Math.exp(-Math.max(0,dt)*7),v=s.direction;
    if(Math.hypot(v.x,v.z)>.01)direction.lerp(new THREE.Vector3(v.x,0,v.z),blend).normalize();
    const target=s.level===2?.7+.28*s.pulse:s.level===1?.58:0;
    extension+=(target-extension)*blend;flutterPhase+=dt*(s.level===2?8+12*s.pulse:s.level===1?4:.3);
    root.updateWorldMatrix(true,false);root.getWorldQuaternion(rotation).invert();
    side.set(-direction.z,0,direction.x);
    for(let i=0;i<=segments;i++){
      const t=i/segments,flutter=Math.sin(flutterPhase-t*8+phase)*s.flutter*t*t*.9;
      const vertical=-length*t*(1-extension)*(.8+.2*t)+flutter*.6;
      const forward=length*t*extension;
      for(let j=0;j<2;j++){
        const across=(j-.5)*width*(1-.22*t)+flutter;
        local.set(direction.x*forward+side.x*across,vertical,direction.z*forward+side.z*across).applyQuaternion(rotation);
        positions.set([local.x,local.y,local.z],(i*2+j)*3);
      }
    }
    geometry.attributes.position.needsUpdate=true;geometry.computeVertexNormals();
  },dispose(){geometry.dispose();material.dispose();root.removeFromParent();}};
}
