import * as THREE from './vendor/three.module.js';
export function createTrainBrakeEffects(scene){
 const count=320,positions=new Float32Array(count*6),colors=new Float32Array(count*6),particles=Array.from({length:count},()=>({life:0,x:0,y:0,z:0,vx:0,vy:0,vz:0}));let next=0,emission=0,time=0;
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));geometry.setAttribute('color',new THREE.BufferAttribute(colors,3).setUsage(THREE.DynamicDrawUsage));const lines=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));lines.name='Faíscas de frenagem nas rodas';lines.frustumCulled=false;scene.add(lines);
 return {lines,get live(){return particles.filter(p=>p.life>0).length;},update(dt,drive,trainZ,player){time+=dt;const strength=drive.brakeIntensity;
  emission+=strength*dt*260;while(emission>=1){emission--;const p=particles[next++%count],car=Math.round((player.z-trainZ)/24),wheel=[-8.6,-6.6,6.6,8.6][next%4];Object.assign(p,{life:.18+Math.random()*.45,x:(next%2?1:-1)*1.6,y:.46,z:trainZ+car*24+wheel,vx:(next%2?1:-1)*(1+Math.random()*2),vy:1+Math.random()*3,vz:drive.speed*.35-2-Math.random()*3});}
  for(let i=0;i<count;i++){const p=particles[i],a=i*6;p.life-=dt;if(p.life<=0){positions.fill(0,a,a+6);colors.fill(0,a,a+6);continue;}p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy-=9.8*dt;positions.set([p.x,p.y,p.z,p.x-p.vx*.035,p.y-p.vy*.035,p.z-p.vz*.035],a);const fade=Math.min(1,p.life*7);colors.set([fade,.72*fade,.12*fade,fade,.18*fade,0],a);}
  geometry.attributes.position.needsUpdate=geometry.attributes.color.needsUpdate=true;lines.visible=this.live>0;
  return {roll:Math.sin(time*43)*strength*.024,y:Math.sin(time*57)*strength*.025};
 }};
}
