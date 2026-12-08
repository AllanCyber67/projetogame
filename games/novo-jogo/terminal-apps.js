import * as THREE from "./vendor/three.module.js";
import { createIconLayout } from "./desktop-icons.js";

export function createDesktopApps(display,canvas,storage=null) {
  const key="campo-terminal-icons-v1";
  let saved=[];try{saved=JSON.parse(storage?.getItem(key)??"[]");}catch{}
  const layout=createIconLayout(saved,value=>{try{storage?.setItem(key,JSON.stringify(value));}catch{}});
  canvas.width=1024;canvas.height=640;
  const ctx=canvas.getContext("2d");
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const layer=new THREE.Mesh(new THREE.PlaneGeometry(1.16,.72),new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false}));
  layer.name="Ícones da área de trabalho";layer.position.z=.0004;layer.renderOrder=3;display.add(layer);
  let revision=-1;
  function drawIcon(id,x,y) {
    ctx.lineWidth=1.5;
    if(id==="trash") {
      ctx.fillStyle="#bbc9cf";ctx.fillRect(x+5,y+7,24,29);
      ctx.strokeStyle="#596f79";ctx.strokeRect(x+5,y+7,24,29);
      ctx.fillStyle="#eaf6f8";ctx.fillRect(x+8,y+10,3,23);ctx.fillRect(x+24,y+10,2,23);
      ctx.fillStyle="#cddde1";ctx.beginPath();ctx.ellipse(x+17,y+7,15,5,0,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.strokeStyle="#43844e";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x+18,y+16);ctx.lineTo(x+24,y+26);ctx.lineTo(x+12,y+26);ctx.lineTo(x+16,y+19);ctx.stroke();
    } else if(id==="macronet") {
      ctx.fillStyle="#267dc9";ctx.beginPath();ctx.arc(x+17,y+20,17,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle="#b4f2f5";ctx.lineWidth=1.2;
      for(const w of [7,15]){ctx.beginPath();ctx.ellipse(x+17,y+20,w,17,0,0,Math.PI*2);ctx.stroke();}
      for(const offset of [-8,0,8]){ctx.beginPath();ctx.moveTo(x+3,y+20+offset);ctx.lineTo(x+31,y+20+offset);ctx.stroke();}
      ctx.strokeStyle="#eddc83";ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(x+17,y+20,23,7,-.4,0,Math.PI*2);ctx.stroke();
    } else {
      ctx.fillStyle="#d6dfeb";ctx.fillRect(x-1,y+3,37,32);ctx.strokeStyle="#374c68";ctx.strokeRect(x-1,y+3,37,32);
      ctx.fillStyle="#335d9d";ctx.fillRect(x+1,y+5,33,6);ctx.fillStyle="#172c3c";ctx.fillRect(x+3,y+14,29,18);
      ctx.strokeStyle="#64d7cb";ctx.lineWidth=2;ctx.strokeRect(x+11,y+16,13,13);
      for(let i=0;i<4;i++){ctx.fillStyle="#d7e0a7";ctx.fillRect(x+13+i*3,y+13,1,3);ctx.fillRect(x+13+i*3,y+29,1,3);}
      ctx.fillStyle="#e4faff";ctx.font="bold 12px monospace";ctx.textAlign="center";ctx.fillText("C",x+17.5,y+27);
    }
  }
  return {layout,
    down(x,y){layout.down(x,y);},move(x,y){layout.move(x,y);},up(){layout.up();},cancel(){layout.cancel();},
    update(){
      if(revision===layout.revision)return;revision=layout.revision;
      ctx.clearRect(0,0,1024,640);
      const icons=layout.icons.sort((a,b)=>Number(a.selected)-Number(b.selected));
      for(const icon of icons) {
        if(icon.selected){ctx.fillStyle="#598dd866";ctx.fillRect(icon.x+2,icon.y,84,80);ctx.strokeStyle="#c6e1ff";ctx.lineWidth=1;ctx.strokeRect(icon.x+2.5,icon.y+.5,83,79);}
        drawIcon(icon.id,icon.x+27,icon.y+5);
        ctx.textAlign="center";ctx.font="14px Arial, sans-serif";
        ctx.fillStyle="#162e49";ctx.fillText(icon.label,icon.x+45,icon.y+65);
        ctx.fillStyle="#fff";ctx.fillText(icon.label,icon.x+44,icon.y+64);
      }
      texture.needsUpdate=true;
    },
  };
}
