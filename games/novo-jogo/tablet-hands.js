import * as THREE from './vendor/three.module.js';
// A dedicated reference-pose sprite: no legacy gripping sprites or 3D hands.
export function createTabletHands(root){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=246;
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.minFilter=texture.magFilter=THREE.NearestFilter;texture.generateMipmaps=false;
 const material=new THREE.MeshBasicMaterial({map:texture,transparent:true,alphaTest:.5,depthWrite:true,toneMapped:false});
 const sprite=new THREE.Mesh(new THREE.PlaneGeometry(4.126,1.981),material);sprite.name='Mãos do tablet · pose da referência';sprite.position.set(.008,.04,.17);root.add(sprite);
 const materials=[material];
 const ready=new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>{const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(image,0,0,canvas.width,canvas.height);texture.needsUpdate=true;
 for(const side of[-1,1]){
  const strip=document.createElement('canvas');strip.width=256;strip.height=8;const armCtx=strip.getContext('2d');armCtx.imageSmoothingEnabled=false;armCtx.drawImage(canvas,side<0?0:256,243,256,1,0,0,256,8);
  const map=new THREE.CanvasTexture(strip);map.colorSpace=THREE.SRGBColorSpace;map.minFilter=map.magFilter=THREE.NearestFilter;map.generateMipmaps=false;
  const mat=material.clone();mat.map=map;materials.push(mat);const geometry=new THREE.PlaneGeometry(2.063,1.8),positions=geometry.attributes.position;for(let i=0;i<positions.count;i++)if(positions.getY(i)<0)positions.setX(i,positions.getX(i)+side*.5);
  const arm=new THREE.Mesh(geometry,mat);arm.name='Antebraço contínuo do tablet';arm.position.set(.008+side*1.0315,.04-.9905-.9+.008,.168);root.add(arm);
 }
 resolve();};image.onerror=()=>reject(new Error('Não foi possível carregar as mãos do tablet.'));image.src=new URL('./assets/tablet-hands.png',import.meta.url).href;});ready.catch(console.error);
 return {sprite,ready,update(darkness){for(const mat of materials)mat.color.setScalar(1-darkness*.7);}};
}
