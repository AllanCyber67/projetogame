import test from 'node:test';import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import {createGrassGeometry,createGrassField,grassDensity,grassLOD} from '../grass-field.js';
import {SCENARIOS} from '../scenarios.js';
for(const scenario of SCENARIOS){const profile=scenario.grass,lod=grassLOD(profile);
 test(`scenario ${scenario.id}: geometry preserves full nearby blades and removes zero-area tip triangles`,()=>{const g=createGrassGeometry(7,50,profile),p=g.attributes.position,ids=g.index.array;assert.equal(p.count,profile.minHeight<.4?5:9);for(let i=0;i<ids.length;i+=3){const a=new THREE.Vector3().fromBufferAttribute(p,ids[i]),b=new THREE.Vector3().fromBufferAttribute(p,ids[i+1]),c=new THREE.Vector3().fromBufferAttribute(p,ids[i+2]);assert.ok(b.sub(a).cross(c.sub(a)).length()>1e-6);}assert.equal(g.instanceCount,50);});
 test(`scenario ${scenario.id}: density stays full nearby, changes continuously and vanishes outside the field`,()=>{assert.equal(grassDensity(0,lod),1);assert.equal(grassDensity(lod.ranges[0],lod),1);let previous=1;for(let d=0;d<=lod.ranges[3]+10;d+=.01){const value=grassDensity(d,lod);assert.ok(value>=0&&value<=previous+1e-9);assert.ok(previous-value<.003);previous=value;}assert.equal(previous,0);});
 test(`scenario ${scenario.id}: simplified LOD uses the same rooted plants instead of replacing their positions`,()=>{const a=createGrassGeometry(7,50,profile,{seed:99}),b=createGrassGeometry(7,50,profile,{seed:99,simple:true});assert.deepEqual(a.attributes.plant.array,b.attributes.plant.array);assert.deepEqual(a.attributes.densityRank.array,b.attributes.densityRank.array);assert.ok(b.index.count<a.index.count);});
 test(`scenario ${scenario.id}: streamed tiles keep world identity, reuse a bounded pool and reduce triangle work`,()=>{const scene=new THREE.Scene(),field=createGrassField(scene,new THREE.MeshBasicMaterial(),profile),first=field.update({x:490,z:640}),pool=field.meshes.length;
 const stable=field.tileSnapshots.find(t=>t.x===70&&t.z===91);
 field.update({x:497.1,z:647.1});assert.deepEqual(field.tileSnapshots.find(t=>t.x===70&&t.z===91),stable);
 for(let x=500;x<900;x+=8)field.update({x,z:640});assert.equal(field.meshes.length,pool);field.update({x:490,z:640});assert.deepEqual(field.tileSnapshots.find(t=>t.x===70&&t.z===91),stable);assert.ok(first.draws<=32);
 const baseline=9*profile.nearCount*(profile.minHeight<.4?4:8)+40*profile.farCount*(profile.minHeight<.4?4:8)+131072;assert.ok(first.triangles<baseline*.7);field.dispose();assert.equal(scene.children.length,0);
 });
}
test('floating-origin changes preserve grass roots in field coordinates',()=>{const field=createGrassField(new THREE.Scene(),new THREE.MeshBasicMaterial(),SCENARIOS[1].grass);field.update({x:490,z:640});const tiles=field.tileSnapshots;field.update({x:390,z:440},{x:100,y:200});assert.deepEqual(field.tileSnapshots,tiles);for(const m of field.meshes)if(m.visible)assert.equal(m.position.x,390);});
test('sub-metre camera motion reuses packed instance buffers and keeps the draw budget bounded',()=>{const field=createGrassField(new THREE.Scene(),new THREE.MeshBasicMaterial(),SCENARIOS[1].grass);const a=field.update({x:490,z:640}),buffer=field.meshes.find(m=>m.visible).geometry.attributes.plant;const b=field.update({x:490.3,z:640.2});assert.equal(a,b);assert.equal(field.meshes.find(m=>m.visible).geometry.attributes.plant,buffer);assert.ok(a.draws<=32);});
test('repacking batches preserves nearby world-space roots instead of sliding them with the camera',()=>{
 const field=createGrassField(new THREE.Scene(),new THREE.MeshBasicMaterial(),SCENARIOS[1].grass),a={x:490,z:640},b={x:491.2,z:640.4};
 const roots=()=>{const out=new Map();for(const m of field.meshes){const p=m.geometry.attributes.plant?.array,v=m.geometry.attributes.variation?.array;if(!p)continue;for(let i=0;i<m.geometry.instanceCount;i++){const x=m.position.x+p[i*4],z=m.position.z+p[i*4+1];if(Math.hypot(x-a.x,z-a.z)>8||Math.hypot(x-b.x,z-b.z)>8)continue;const key=Math.round(x/7)+','+Math.round(z/7)+','+p[i*4+2]+','+v[i];out.set(key,{x,z});}}return out;};
 field.update(a);const first=roots();field.update(b);const second=roots();assert.equal(second.size,first.size);for(const[key,p]of first){const q=second.get(key);assert.ok(q);assert.ok(Math.hypot(q.x-p.x,q.z-p.z)<.0001);}
});
test('sector culling rejects offscreen batches and keeps the visible side when the view rotates',()=>{const field=createGrassField(new THREE.Scene(),new THREE.MeshBasicMaterial(),SCENARIOS[0].grass),camera=new THREE.PerspectiveCamera(72,16/9,.08,12000);camera.position.set(490,1.66,640);field.update(camera.position);const first=field.cull(camera),visible=field.meshes.map(m=>m.visible);assert.ok(first>0&&first<32);camera.rotation.y=Math.PI;const second=field.cull(camera);assert.ok(second>0&&second<32);assert.notDeepEqual(field.meshes.map(m=>m.visible),visible);});
for(const scenario of SCENARIOS)test(`scenario ${scenario.id}: renderer instance limits never truncate batches after walking and buffer growth`,()=>{
 const field=createGrassField(new THREE.Scene(),new THREE.MeshBasicMaterial(),scenario.grass);
 for(let step=0;step<80;step++){
  field.update({x:490+Math.sin(step*.71)*29+step*.43,z:640+Math.cos(step*.43)*31});
  for(const m of field.meshes){const g=m.geometry;if(!g.instanceCount)continue;
   // Three.js caches this bound when its instanced vertex bindings are built.
   const drawn=Math.min(g.instanceCount,g._maxInstanceCount??Infinity);
   assert.equal(drawn,g.instanceCount,`step ${step}: GPU would omit ${g.instanceCount-drawn} blades`);
   assert.ok(g.attributes.plant.count>=g.instanceCount);
   g._maxInstanceCount??=g.attributes.plant.count;
  }
 }
 field.dispose();
});
test('growing batches retire their own GPU resources without disposing shared neighbours',()=>{
 const field=createGrassField(new THREE.Scene(),new THREE.MeshBasicMaterial(),SCENARIOS[1].grass);field.update({x:490,z:640});
 const geometries=field.meshes.map(m=>m.geometry);let disposed=0;for(const g of geometries)g.addEventListener('dispose',()=>disposed++);
 assert.equal(new Set(geometries.map(g=>g.index)).size,32);assert.equal(new Set(geometries.map(g=>g.attributes.position)).size,32);
 field.update({x:519,z:671});assert.ok(disposed>0);
 for(const m of field.meshes)if(m.geometry.instanceCount){assert.ok(m.geometry.instanceCount<=m.geometry.attributes.plant.count);assert.equal(m.geometry.attributes.plant.count,m.geometry.attributes.densityRank.count);}
 field.dispose();
});
