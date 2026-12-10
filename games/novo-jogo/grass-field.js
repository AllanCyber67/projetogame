import * as THREE from './vendor/three.module.js';
export const GRASS_TILE_SIZE=7;
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
export function grassLOD(profile){return profile.minHeight<.4?{ranges:[10,26,46,56],densities:[.20,.035],simpleAt:22}:{ranges:[12,30,60,78],densities:[.22,.025],simpleAt:32};}
export function grassDensity(distance,lod){const[a,b,c,d]=lod.ranges,[mid,far]=lod.densities;if(distance<b)return 1+(mid-1)*smooth(a,b,distance);if(distance<c)return mid+(far-mid)*smooth(b,c,distance);return far*(1-smooth(c,d,distance));}
function hash(x,z){let n=Math.imul(x|0,73856093)^Math.imul(z|0,19349663);n=Math.imul(n^(n>>>16),1274126177);return(n^(n>>>13))>>>0;}
export function createGrassGeometry(size,count,profile,{seed=32917,simple=false}={}){
 const g=new THREE.InstancedBufferGeometry(),short=profile.minHeight<.4;
 // A pointed tip is one vertex, removing the old zero-area final triangle.
 const widths=simple?(short?[.65,0]:[.18,1,0]):short?[.4,1,0]:[.18,1,.85,.45,0];
 const vertices=[],indices=[];let previous=0;
 for(let level=0;level<widths.length;level++){
  const y=level/(widths.length-1),offset=vertices.length/3;
  if(level===widths.length-1){vertices.push(0,y,0);indices.push(previous,previous+1,offset);}
  else {vertices.push(-widths[level]*.5,y,0,widths[level]*.5,y,0);if(level)indices.push(previous,previous+1,offset,previous+1,offset+1,offset);previous=offset;}
 }
 g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);
 let state=seed>>>0;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const plants=new Float32Array(count*4),variations=new Float32Array(count),ranks=new Float32Array(count);
 for(let i=0;i<count;i++){plants.set([(random()-.5)*size,(random()-.5)*size,profile.minHeight+random()*profile.heightRange,random()*Math.PI*2],i*4);variations[i]=random();ranks[i]=(i+.5)/count;}
 g.setAttribute('plant',new THREE.InstancedBufferAttribute(plants,4));g.setAttribute('variation',new THREE.InstancedBufferAttribute(variations,1));g.setAttribute('densityRank',new THREE.InstancedBufferAttribute(ranks,1));g.instanceCount=count;
 g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,profile.minHeight+profile.heightRange,0),size*Math.SQRT2/2+profile.minHeight+profile.heightRange+.5);return g;
}
export function createGrassField(scene,material,profile){
 const size=GRASS_TILE_SIZE,lod=grassLOD(profile),count=Math.round(profile.nearCount/4),radius=lod.ranges[3],extent=Math.ceil(radius/size)+1;
 const variants=Array.from({length:4},(_,i)=>createGrassGeometry(size,count,profile,{seed:32917+i*7919}));
 const shapes=[variants[0],createGrassGeometry(size,count,profile,{simple:true})];
 const frustum=new THREE.Frustum(),viewProjection=new THREE.Matrix4();
 function batchGeometry(shape){
  const source=shapes[shape],geometry=new THREE.InstancedBufferGeometry();
  // Each renderable batch owns its static attributes too: disposing an old
  // allocation must not invalidate another batch's vertex/index bindings.
  geometry.setAttribute('position',source.attributes.position.clone());geometry.setIndex(source.index.clone());geometry.instanceCount=0;return geometry;
 }
 const groups=[],meshes=[];let packedAt=null,packedOffset=null,snapshots=[],stats=null;
 // Sixteen angular sectors retain coarse frustum culling, with one instanced
 // draw per shape per sector rather than one draw for every little tile.
 for(let sector=0;sector<16;sector++)for(let shape=0;shape<2;shape++){
  const geometry=batchGeometry(shape);
  const mesh=new THREE.Mesh(geometry,material);mesh.name='Grama · lote setorial '+sector;mesh.visible=false;scene.add(mesh);meshes.push(mesh);
  groups.push({sector,shape,mesh,geometry,bounds:new THREE.Box3(),capacity:0,tiles:[],needed:0});
 }
 function reserve(g,n){if(g.capacity>=n)return;
  // Three.js caches the maximum instance count on the geometry/VAO. Replacing
  // attributes on that same geometry leaves the old cap active after growth,
  // cutting off the tail of the packed tiles. A fresh geometry rebuilds all
  // renderer bindings using the new capacity through the public lifecycle.
  const previous=g.geometry;g.geometry=batchGeometry(g.shape);g.mesh.geometry=g.geometry;previous.dispose();
  g.capacity=2**Math.ceil(Math.log2(Math.max(16,n)));
  g.geometry.setAttribute('plant',new THREE.InstancedBufferAttribute(new Float32Array(g.capacity*4),4).setUsage(THREE.DynamicDrawUsage));
  g.geometry.setAttribute('variation',new THREE.InstancedBufferAttribute(new Float32Array(g.capacity),1).setUsage(THREE.DynamicDrawUsage));
  g.geometry.setAttribute('densityRank',new THREE.InstancedBufferAttribute(new Float32Array(g.capacity),1).setUsage(THREE.DynamicDrawUsage));
 }
 return{lod,meshes,get tileSnapshots(){return snapshots.map(t=>({...t}));},update(position,fieldOffset={x:0,y:0}){
  if(packedAt&&Math.hypot(position.x-packedAt.x,position.z-packedAt.z)<1&&fieldOffset.x===packedOffset.x&&fieldOffset.y===packedOffset.y)return stats;
  packedAt={x:position.x,z:position.z};packedOffset={...fieldOffset};snapshots=[];
  for(const g of groups){g.tiles.length=0;g.needed=0;}
  const cx=Math.round((position.x+fieldOffset.x)/size),cz=Math.round((position.z+fieldOffset.y)/size);
  for(let z=cz-extent;z<=cz+extent;z++)for(let x=cx-extent;x<=cx+extent;x++){
   const px=x*size-fieldOffset.x-position.x,pz=z*size-fieldOffset.y-position.z;
   const nearest=Math.hypot(Math.max(0,Math.abs(px)-size/2),Math.max(0,Math.abs(pz)-size/2));
   // Conservative 1.1 m envelope: individual blades evaluate exact distance on
   // the GPU while the reusable buffers need rebuilding only after a metre.
   const n=Math.min(count,Math.ceil(count*grassDensity(Math.max(0,nearest-1.1),lod)));if(!n)continue;
   const h=hash(x,z),sector=Math.floor(((Math.atan2(pz,px)+Math.PI*2)%(Math.PI*2))/(Math.PI/8)),shape=nearest>lod.simpleAt?1:0,g=groups[sector*2+shape];
   const tile={x,z,px,pz,n,variant:h%4,rotation:((h>>>2)%4)*Math.PI/2};g.tiles.push(tile);g.needed+=n;snapshots.push({x,z,variant:tile.variant,rotation:tile.rotation});
  }
  let instances=0,triangles=0;
  for(const g of groups){const n=g.needed;g.mesh.visible=n>0;if(!n){g.geometry.instanceCount=0;continue;}reserve(g,n);g.geometry.instanceCount=n;g.mesh.position.set(position.x,0,position.z);
   const plant=g.geometry.attributes.plant.array,variation=g.geometry.attributes.variation.array,rank=g.geometry.attributes.densityRank.array;
   let index=0,minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
   for(const t of g.tiles){const source=variants[t.variant],p=source.attributes.plant.array,v=source.attributes.variation.array,r=source.attributes.densityRank.array,c=Math.cos(t.rotation),s=Math.sin(t.rotation);
    for(let i=0;i<t.n;i++,index++){const x=t.px+c*p[i*4]+s*p[i*4+1],z=t.pz-s*p[i*4]+c*p[i*4+1];plant[index*4]=x;plant[index*4+1]=z;plant[index*4+2]=p[i*4+2];plant[index*4+3]=p[i*4+3]-t.rotation;variation[index]=v[i];rank[index]=r[i];minX=Math.min(minX,x);maxX=Math.max(maxX,x);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);}
   }
   for(const name of['plant','variation','densityRank']){const a=g.geometry.attributes[name];a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true;}
   const height=profile.minHeight+profile.heightRange,center=new THREE.Vector3((minX+maxX)/2,height/2,(minZ+maxZ)/2);g.geometry.boundingSphere=new THREE.Sphere(center,Math.hypot((maxX-minX)/2,(maxZ-minZ)/2,height)+height+.5);
   g.bounds.min.set(position.x+minX-height,-.2,position.z+minZ-height);g.bounds.max.set(position.x+maxX+height,height,position.z+maxZ+height);
   instances+=n;triangles+=n*g.geometry.index.count/3;
  }
  stats={instances,triangles,tiles:snapshots.length,draws:groups.filter(g=>g.needed>0).length};return stats;
 },cull(camera){camera.updateMatrixWorld();frustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));let draws=0;for(const g of groups){g.mesh.visible=g.needed>0&&frustum.intersectsBox(g.bounds);if(g.mesh.visible)draws++;}return draws;},dispose(){for(const g of groups){scene.remove(g.mesh);g.geometry.dispose();}for(const v of new Set([...variants,...shapes]))v.dispose();}};
}
