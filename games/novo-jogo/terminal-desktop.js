import {cube} from "./central-theme.js";
import {DESKTOP_HEIGHT,TASKBAR_HEIGHT} from "./desktop-metrics.js";
import * as THREE from "./vendor/three.module.js";
import {GAME_START,formatGameTime} from "./game-clock.js";

export function taskbarButton(index,count){const step=Math.min(196,742/Math.max(1,count));return {x:12+index*step,width:step-6};}

export function createTaskbar(display, canvas) {
  canvas.width=1024;canvas.height=TASKBAR_HEIGHT;
  const ctx=canvas.getContext("2d");
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const bar=new THREE.Mesh(new THREE.PlaneGeometry(1.16,.72*TASKBAR_HEIGHT/DESKTOP_HEIGHT),new THREE.MeshBasicMaterial({map:texture,toneMapped:false,depthTest:true,depthWrite:false}));
  bar.name="Barra de tarefas";bar.position.set(0,-.36+.72*TASKBAR_HEIGHT/DESKTOP_HEIGHT/2,.002);bar.renderOrder=5;display.add(bar);
  let lastMinute=-1,lastAppState="";
  return {update(now=GAME_START,app=null,unread=0) {
    const apps=Array.isArray(app)?app:(app?.open?[{...app,id:"central",label:"CENTRAL.exe"}]:[]);
    const minute=Math.floor(now/60000),appState=apps.map(item=>`${item.id}:${item.label}:${item.minimized}:${item.unread??0}`).join("|")+`:${unread}`;
    if(minute===lastMinute&&appState===lastAppState)return;lastMinute=minute;lastAppState=appState;
    ctx.fillStyle="#454440";ctx.fillRect(0,0,1024,TASKBAR_HEIGHT);
    ctx.fillStyle="#555450";ctx.fillRect(0,0,1024,1);
    apps.forEach((item,index)=>{
      const {x,width}=taskbarButton(index,apps.length);
      ctx.fillStyle=item.minimized?"#535656":"#283c46";ctx.fillRect(x,3,width,26);
      if(!item.minimized){ctx.fillStyle="#78d0c4";ctx.fillRect(x,29,width,2);}
      ctx.textAlign="left";ctx.font="bold 14px Arial, sans-serif";ctx.fillStyle="#8bdfd1";if(item.id==="central")cube(ctx,x+19,16,15);else ctx.fillText(item.id==="cmd"?">":item.kind==="folder"?"▰":item.kind==="txt"?"T":"☁",x+12,22);
      ctx.font="12px Arial, sans-serif";ctx.fillStyle="#edf5f8";ctx.save();ctx.beginPath();ctx.rect(x+34,3,Math.max(0,width-40),26);ctx.clip();ctx.fillText(item.label,x+35,22);ctx.restore();
    });
    ctx.strokeStyle="#f4f4f4";ctx.fillStyle="#f4f4f4";ctx.lineWidth=1;
    ctx.strokeRect(769,10,8,10);ctx.strokeRect(766,8,13,15);
    ctx.beginPath();ctx.moveTo(777,12);ctx.lineTo(782,10);ctx.lineTo(782,21);ctx.lineTo(777,19);ctx.stroke();
    ctx.strokeRect(799,14,4,5);
    ctx.beginPath();ctx.moveTo(803,14);ctx.lineTo(808,10);ctx.lineTo(808,23);ctx.lineTo(803,19);ctx.stroke();
    ctx.beginPath();ctx.moveTo(812,13);ctx.lineTo(818,20);ctx.moveTo(818,13);ctx.lineTo(812,20);ctx.stroke();
    ctx.strokeRect(834,11,17,10);ctx.fillRect(841,21,2,4);ctx.fillRect(837,25,11,1);
    ctx.font="11px Arial, sans-serif";ctx.textAlign="center";
    ctx.fillText("POR",876,12);ctx.fillText("PTB2",876,27);
    const clock=formatGameTime(now);ctx.fillText(clock.time,938,12);ctx.fillText(clock.date,938,27);
    ctx.strokeRect(992,9,13,12);ctx.fillRect(995,12,7,1);ctx.fillRect(995,15,7,1);
    ctx.beginPath();ctx.arc(1008,23,7,0,Math.PI*2);ctx.fillStyle="#777671";ctx.fill();
    ctx.fillStyle="#fff";ctx.font="10px Arial, sans-serif";ctx.fillText(unread>99?"99+":String(unread),1008,27);
    ctx.strokeStyle="#777671";ctx.beginPath();ctx.moveTo(1022,0);ctx.lineTo(1022,TASKBAR_HEIGHT);ctx.stroke();
    texture.needsUpdate=true;
  }};
}
