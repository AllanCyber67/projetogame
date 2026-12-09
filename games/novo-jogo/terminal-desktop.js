import * as THREE from "./vendor/three.module.js";
import {GAME_START,formatGameTime} from "./game-clock.js";

export function taskbarButton(index,count){const step=Math.min(196,742/Math.max(1,count));return {x:12+index*step,width:step-6};}

export function createTaskbar(display, canvas) {
  canvas.width=1024;canvas.height=48;
  const ctx=canvas.getContext("2d");
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const bar=new THREE.Mesh(new THREE.PlaneGeometry(1.16,.054),new THREE.MeshBasicMaterial({map:texture,toneMapped:false,depthTest:true,depthWrite:false}));
  bar.name="Barra de tarefas";bar.position.set(0,-.333,.002);bar.renderOrder=5;display.add(bar);
  let lastMinute=-1,lastAppState="";
  return {update(now=GAME_START,app=null,unread=0) {
    const apps=Array.isArray(app)?app:(app?.open?[{...app,id:"central",label:"CENTRAL.exe"}]:[]);
    const minute=Math.floor(now/60000),appState=apps.map(item=>`${item.id}:${item.label}:${item.minimized}:${item.unread??0}`).join("|")+`:${unread}`;
    if(minute===lastMinute&&appState===lastAppState)return;lastMinute=minute;lastAppState=appState;
    ctx.fillStyle="#454440";ctx.fillRect(0,0,1024,48);
    ctx.fillStyle="#555450";ctx.fillRect(0,0,1024,1);
    apps.forEach((item,index)=>{
      const {x,width}=taskbarButton(index,apps.length);
      ctx.fillStyle=item.minimized?"#535656":"#283c46";ctx.fillRect(x,4,width,40);
      if(!item.minimized){ctx.fillStyle="#78d0c4";ctx.fillRect(x,44,width,3);}
      ctx.textAlign="left";ctx.font="bold 16px Arial, sans-serif";ctx.fillStyle="#8bdfd1";ctx.fillText(item.id==="cmd"?">":item.kind==="folder"?"▰":item.kind==="txt"?"T":"C",x+12,30);
      ctx.font="14px Arial, sans-serif";ctx.fillStyle="#edf5f8";ctx.save();ctx.beginPath();ctx.rect(x+34,4,Math.max(0,width-40),36);ctx.clip();ctx.fillText(item.label,x+35,30);ctx.restore();
    });
    ctx.strokeStyle="#f4f4f4";ctx.fillStyle="#f4f4f4";ctx.lineWidth=1.4;
    // Capture indicator.
    ctx.strokeRect(769,18,11,13);ctx.strokeRect(766,15,17,19);
    ctx.beginPath();ctx.moveTo(779,20);ctx.lineTo(785,17);ctx.lineTo(785,32);ctx.lineTo(779,29);ctx.stroke();
    // Muted speaker, then wired network monitor.
    ctx.strokeRect(799,22,5,7);
    ctx.beginPath();ctx.moveTo(804,22);ctx.lineTo(810,17);ctx.lineTo(810,34);ctx.lineTo(804,29);ctx.stroke();
    ctx.beginPath();ctx.moveTo(814,22);ctx.lineTo(821,29);ctx.moveTo(821,22);ctx.lineTo(814,29);ctx.stroke();
    ctx.strokeRect(834,19,19,12);ctx.fillRect(842,31,3,5);ctx.fillRect(837,36,13,1);
    // Two aligned text rows match the reference's language and date layout.
    ctx.font="14px Arial, sans-serif";ctx.textAlign="center";
    ctx.fillText("POR",876,19);ctx.fillText("PTB2",876,37);
    const clock=formatGameTime(now);
    ctx.fillText(clock.time,938,19);ctx.fillText(clock.date,938,37);
    // Notification panel and its count, as shown in the reference.
    ctx.strokeRect(992,18,15,14);ctx.fillRect(995,21,9,1);ctx.fillRect(995,25,9,1);
    ctx.beginPath();ctx.arc(1008,34,9,0,Math.PI*2);ctx.fillStyle="#777671";ctx.fill();
    ctx.fillStyle="#fff";ctx.font="12px Arial, sans-serif";ctx.fillText(unread>99?"99+":String(unread),1008,38);
    ctx.strokeStyle="#777671";ctx.beginPath();ctx.moveTo(1022,0);ctx.lineTo(1022,48);ctx.stroke();
    texture.needsUpdate=true;
  }};
}
