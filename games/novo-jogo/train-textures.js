import * as THREE from './vendor/three.module.js';
export const TRAIN_TEXTURE_SIZE=512;
const palettes={hull:[[47,50,53],[74,77,80]],frame:[[35,38,41],[66,70,72]],dark:[[19,22,24],[40,43,45]],concrete:[[63,65,63],[109,110,104]],gravel:[[40,43,40],[79,81,73]],chrome:[[81,89,92],[174,183,186]],glass:[[81,107,111],[134,158,160]],lamp:[[174,191,201],[216,232,240]],beacon:[[114,10,0],[255,34,0]]};
// Bitmap-scale grit is painted into a real canvas in browsers. The identical
// pixels remain available as a DataTexture for non-DOM model/unit tests.
export function createTrainTexture(kind,{seed=71431,canvasFactory=typeof document==='undefined'?null:()=>document.createElement('canvas')}={}){
 const size=TRAIN_TEXTURE_SIZE,data=new Uint8ClampedArray(size*size*4);let state=seed>>>0;
 const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const palette=palettes[kind]??palettes.hull,grate=kind==='grate',hazard=kind==='hazard';
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=(y*size+x)*4,n=(random()-.5)*23,edge=Math.min(x,y,size-1-x,size-1-y),seam=x%256<4||y%128<3;
  const ao=.63+.37*Math.min(1,edge/29),streak=Math.sin(x*.087+Math.sin(x*.023)*3)*4+Math.sin(x*.31+y*.009)*3;
  let rgb,alpha=255;
  if(grate){const gx=x%32,gy=y%32,bar=gx<6||gy<6||Math.abs(gx-gy)<2;rgb=bar?[97+n,105+n,107+n]:[12,15,17];alpha=bar?255:0;}
  else if(hazard){const yellow=(Math.floor((x+y)/56)%2)===0;rgb=yellow?[201+n,154+n,30+n]:[30+n*.4,30+n*.4,30+n*.4];const wear=random();if(wear>.988||edge<5)rgb=[61+n,56+n,43+n];}
  else {const t=Math.max(0,Math.min(1,.48+n/52+streak/30));rgb=palette[0].map((a,j)=>(a+(palette[1][j]-a)*t)*ao+(seam?-17:0));
   const rustZone=edge<13||x%128<5,oil=(x%173<13&&y>90)?Math.min(.27,(y-90)/1200):0;
   rgb=rgb.map(v=>v*(1-oil));if(rustZone&&random()>.57)rgb=rgb.map((v,j)=>v*.63+[107,62,33][j]*.37);
   if((x%128<2||y%128<2)&&kind!=='glass')rgb=rgb.map(v=>v*.70);
  }
  for(let j=0;j<3;j++)data[i+j]=Math.max(0,Math.min(255,rgb[j]));data[i+3]=alpha;
 }
 let texture;
 if(canvasFactory){const canvas=canvasFactory();canvas.width=canvas.height=size;const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(size,size);pixels.data.set(data);ctx.putImageData(pixels,0,0);texture=new THREE.CanvasTexture(canvas);}
 else texture=new THREE.DataTexture(new Uint8Array(data),size,size);
 texture.name='Bitmap industrial · '+kind;texture.userData={kind,size,seed};texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.anisotropy=8;texture.needsUpdate=true;return texture;
}
const sharedTextures=new Map();
export function createTrainMaterials(options={}){
 const key=(options.seed??71431)+':'+(typeof document==='undefined'?'data':'canvas');
 let textures=!options.canvasFactory?sharedTextures.get(key):null;
 if(!textures){textures={};for(const kind of['hull','frame','dark','hazard','grate','concrete','gravel','chrome','glass','lamp','beacon'])textures[kind]=createTrainTexture(kind,options);textures.grate.repeat.set(8,8);if(!options.canvasFactory)sharedTextures.set(key,textures);}
 const materials={};for(const [kind,map]of Object.entries(textures))materials[kind]=new THREE.MeshStandardMaterial({name:'Aço industrial · '+kind,map,color:0xffffff,roughness:kind==='chrome'?.26:kind==='hull'?.85:.80,metalness:kind==='chrome'?.82:.35,side:kind==='grate'?THREE.DoubleSide:THREE.FrontSide,alphaTest:kind==='grate'?.45:0});
 for(const kind of ['hull','frame','dark','concrete','gravel']){materials[kind].bumpMap=textures[kind];materials[kind].bumpScale=kind==='gravel'?.06:.018;}
 Object.assign(materials.glass,{transparent:true,opacity:.22,depthWrite:false});materials.lamp.emissive.set('#d8e8f0');materials.lamp.emissiveMap=textures.lamp;materials.lamp.emissiveIntensity=.9;
 materials.beacon.emissive.set('#ff2200');materials.beacon.emissiveMap=textures.beacon;materials.beacon.emissiveIntensity=2.0;
 for(const mat of Object.values(materials))mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying float trainFadeDistance;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\ntrainFadeDistance=length(mvPosition.xyz);');
  shader.fragmentShader='varying float trainFadeDistance;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <dithering_fragment>','if(trainFadeDistance>200.0){float f=1.0-smoothstep(200.0,260.0,trainFadeDistance);if(fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453)>f)discard;}\n#include <dithering_fragment>');
 };
 return{materials,textures};
}
