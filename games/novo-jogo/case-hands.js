import * as THREE from './vendor/three.module.js';

// Asymmetric atlas poses: left palm supports the shell, right fingers wrap the
// handle. Only skin is in this texture; the case and handles are real meshes.
export function createCaseHands(parent){
  const materials=[],hands=[];
  const poses=[
    {side:'left',region:[0,260,440,605],pixels:[128,176],anchor:[.88,.34]},
    {side:'right',region:[1390,310,428,555],pixels:[128,166],anchor:[.33,.32]},
  ];
  const ready=new Promise((resolve,reject)=>{
    const image=new Image();
    image.onload=()=>{
      for(const pose of poses){
        const canvas=document.createElement('canvas');[canvas.width,canvas.height]=pose.pixels;
        const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(image,...pose.region,0,0,canvas.width,canvas.height);
        const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.minFilter=texture.magFilter=THREE.NearestFilter;texture.generateMipmaps=false;
        const material=new THREE.MeshBasicMaterial({map:texture,transparent:true,alphaTest:.5,depthWrite:false,depthTest:false,toneMapped:false});materials.push(material);
        const width=.36,height=width*canvas.height/canvas.width;
        const ox=(.5-pose.anchor[0])*width,oy=(pose.anchor[1]-.5)*height;
        const geometry=new THREE.PlaneGeometry(width,height);geometry.translate(ox,oy,0);
        const hand=new THREE.Mesh(geometry,material);hand.name=`Mão da maleta · ${pose.side}`;parent.add(hand);
        // Continue the actual last forearm row, behind the sprite, far below the
        // viewport. Looking down can no longer reveal a floating cut-off wrist.
        const armCanvas=document.createElement('canvas');armCanvas.width=canvas.width;armCanvas.height=8;
        const armCtx=armCanvas.getContext('2d');armCtx.imageSmoothingEnabled=false;armCtx.drawImage(canvas,0,canvas.height-2,canvas.width,1,0,0,canvas.width,8);
        const armTexture=new THREE.CanvasTexture(armCanvas);armTexture.colorSpace=THREE.SRGBColorSpace;armTexture.minFilter=armTexture.magFilter=THREE.NearestFilter;armTexture.generateMipmaps=false;
        const armMaterial=material.clone();armMaterial.map=armTexture;materials.push(armMaterial);
        const armGeometry=new THREE.PlaneGeometry(width,1.6);const armVertices=armGeometry.attributes.position;for(let i=0;i<armVertices.count;i++)if(armVertices.getY(i)<0)armVertices.setX(i,armVertices.getX(i)+(pose.side==='left'?-.65:.65));armGeometry.translate(ox,oy-height/2-.8+.006,0);
        const arm=new THREE.Mesh(armGeometry,armMaterial);arm.name=`Antebraço da maleta · ${pose.side}`;parent.add(arm);
        hands.push({hand,arm,side:pose.side});
      }
      resolve();
    };
    image.onerror=()=>reject(new Error('Não foi possível carregar as mãos da maleta.'));
    image.src=new URL('./assets/antenna-hands.png',import.meta.url).href;
  });
  return {ready,update(model,casePivot,darkness){
    casePivot.updateMatrix();
    for(const {hand,arm,side} of hands){
      hand.position.copy(model.grips[side]).applyMatrix4(casePivot.matrix);
      hand.position.z+=.015;hand.position.y+=side==='right'?.05:.025;arm.position.copy(hand.position);arm.position.z-=.002;
    }
    for(const material of materials)material.color.setRGB(1-darkness*.96,1-darkness*.95,1-darkness*.93);
  }};
}
