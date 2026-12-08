import * as THREE from "./vendor/three.module.js";

export function createTaskbar(display, canvas) {
  canvas.width=1024;canvas.height=48;
  const ctx=canvas.getContext("2d");
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const bar=new THREE.Mesh(new THREE.PlaneGeometry(1.16,.054),new THREE.MeshBasicMaterial({map:texture,toneMapped:false,depthTest:true,depthWrite:false}));
  bar.name="Barra de tarefas";bar.position.set(0,-.333,.002);bar.renderOrder=5;display.add(bar);
  let lastMinute=-1;
  function gradient(top,bottom) {
    const fill=ctx.createLinearGradient(0,0,0,48);
    if(!fill?.addColorStop)return bottom;
    fill.addColorStop(0,top);fill.addColorStop(.16,bottom);fill.addColorStop(.85,bottom);fill.addColorStop(1,top);return fill;
  }
  return {update(now=Date.now()) {
    const minute=Math.floor(now/60000);if(minute===lastMinute)return;lastMinute=minute;
    ctx.fillStyle=gradient("#5596f7","#245bd5");ctx.fillRect(0,0,1024,48);
    ctx.fillStyle="#79b2ff";ctx.fillRect(0,0,1024,2);
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(134,0);ctx.quadraticCurveTo(151,0,151,16);
    ctx.lineTo(151,48);ctx.lineTo(0,48);ctx.closePath();ctx.fillStyle=gradient("#74b75f","#32852d");ctx.fill();
    for(const [x,y,color] of [[16,12,"#ef5c42"],[30,12,"#75c358"],[16,26,"#53a2ef"],[30,26,"#f2d857"]]) {
      ctx.fillStyle=color;ctx.fillRect(x,y,11,11);
    }
    ctx.font="italic bold 24px Tahoma, Arial, sans-serif";ctx.fillStyle="#1f5424";ctx.fillText("Iniciar",53,33);
    ctx.fillStyle="#fff";ctx.fillText("Iniciar",52,32);
    ctx.fillStyle=gradient("#51c4e9","#1599cf");ctx.fillRect(866,0,158,48);
    ctx.fillStyle="#0c6eaa";ctx.fillRect(865,0,2,48);
    // Small speaker and connection indicators, followed by the local clock.
    ctx.fillStyle="#e5f8ff";ctx.fillRect(884,21,5,9);
    ctx.beginPath();ctx.moveTo(889,21);ctx.lineTo(896,16);ctx.lineTo(896,35);ctx.lineTo(889,30);ctx.closePath();ctx.fill();
    ctx.strokeStyle="#e5f8ff";ctx.lineWidth=2;ctx.beginPath();ctx.arc(896,25,10,-.7,.7);ctx.stroke();
    ctx.strokeRect(914,17,14,10);ctx.fillRect(920,28,3,5);
    ctx.font="18px Tahoma, Arial, sans-serif";
    ctx.fillText(new Intl.DateTimeFormat("pt-BR",{hour:"2-digit",minute:"2-digit",timeZone:"America/Sao_Paulo"}).format(new Date(now)),948,31);
    texture.needsUpdate=true;
  }};
}
