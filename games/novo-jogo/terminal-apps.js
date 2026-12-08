import * as THREE from "./vendor/three.module.js";
import {createEditorWindow,drawEditorWindow} from "./editor-window.js";
import { createCentralWindow, drawCentralWindow } from "./central-window.js";
import { createIconLayout } from "./desktop-icons.js";

export function createDesktopApps(display,canvas,storage=null,{editor=false}={}) {
  const key=editor?"campo-terminal-editor-icons-v1":"campo-terminal-icons-v1";
  let saved=[];try{saved=JSON.parse(storage?.getItem(key)??"[]");}catch{}
  const layout=createIconLayout(saved,value=>{try{storage?.setItem(key,JSON.stringify(value));}catch{}},{editor});
  canvas.width=1024;canvas.height=640;
  const ctx=canvas.getContext("2d");
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const layer=new THREE.Mesh(new THREE.PlaneGeometry(1.16,.72),new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false}));
  layer.name="Ícones da área de trabalho";layer.position.z=.0004;layer.renderOrder=3;display.add(layer);
  const central=createCentralWindow(),cmd=editor?createEditorWindow():null;
  let front="central",surfaceRevision=0;
  const entries=()=>[{id:"central",label:"CENTRAL.exe",app:central},...(cmd?[{id:"cmd",label:"CMD",app:cmd}]:[])];
  const running=()=>entries().filter(entry=>entry.app.state.open);
  let revision=-1,windowRevision=-1,route=null,pressIcon=null,lastClick=null,pointer={x:0,y:0};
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
    } else if(id==="cmd") {
      ctx.fillStyle="#c3ccd3";ctx.fillRect(x-1,y+3,37,32);ctx.fillStyle="#12181d";ctx.fillRect(x+1,y+10,33,23);
      ctx.fillStyle="#67858b";ctx.fillRect(x+1,y+5,33,5);ctx.fillStyle="#e4f0e6";ctx.font="bold 13px monospace";ctx.textAlign="left";ctx.fillText(">_",x+5,y+27);
    } else {
      ctx.fillStyle="#d6dfeb";ctx.fillRect(x-1,y+3,37,32);ctx.strokeStyle="#374c68";ctx.strokeRect(x-1,y+3,37,32);
      ctx.fillStyle="#335d9d";ctx.fillRect(x+1,y+5,33,6);ctx.fillStyle="#172c3c";ctx.fillRect(x+3,y+14,29,18);
      ctx.strokeStyle="#64d7cb";ctx.lineWidth=2;ctx.strokeRect(x+11,y+16,13,13);
      for(let i=0;i<4;i++){ctx.fillStyle="#d7e0a7";ctx.fillRect(x+13+i*3,y+13,1,3);ctx.fillRect(x+13+i*3,y+29,1,3);}
      ctx.fillStyle="#e4faff";ctx.font="bold 12px monospace";ctx.textAlign="center";ctx.fillText("C",x+17.5,y+27);
    }
  }
  return {layout,central,cmd,
    get runningApps(){return running().map(entry=>({id:entry.id,label:entry.label,...entry.app.state}));},
    setEditorWorld(source){cmd?.setSource(source);},
    down(x,y){
      pointer={x,y};pressIcon=null;
      const index=Math.floor((x-12)/196),task=running()[index];
      if(task&&y>=592&&x>=12+index*196&&x<202+index*196){route=`task:${task.id}`;lastClick=null;return;}
      const order=entries().sort((a,b)=>Number(b.id===front)-Number(a.id===front));
      for(const entry of order)if(entry.app.down(x,y)){route=entry.id;front=entry.id;surfaceRevision++;lastClick=null;return;}
      route="icons";layout.down(x,y);pressIcon=layout.icons.find(icon=>icon.selected)?.id??null;
    },
    move(x,y){pointer={x,y};central.move(x,y);cmd?.move(x,y);if(route==="icons")layout.move(x,y);},
    up(now=typeof performance!=="undefined"?performance.now():Date.now()){
      const {x,y}=pointer;
      if(route?.startsWith("task:")){
        const id=route.slice(5),index=running().findIndex(entry=>entry.id===id),entry=running()[index];
        if(entry&&y>=592&&x>=12+index*196&&x<202+index*196){if(entry.app.state.minimized||front!==id)entry.app.open();else entry.app.toggleTask();front=id;surfaceRevision++;}
      } else if(route==="central")central.up(x,y);
      else if(route==="cmd")cmd?.up(x,y);
      else if(route==="icons") {
        const dragged=layout.dragging;layout.up();
        if(!dragged&&pressIcon) {
          if(lastClick?.id===pressIcon && now-lastClick.time<=450 && Math.hypot(x-lastClick.x,y-lastClick.y)<5) {
            const entry=entries().find(entry=>entry.id===pressIcon);if(entry){entry.app.open();front=entry.id;surfaceRevision++;}lastClick=null;
          } else lastClick={id:pressIcon,time:now,x,y};
        } else lastClick=null;
      }
      route=null;pressIcon=null;
    },
    cancel(){layout.cancel();central.cancel();cmd?.cancel();route=null;lastClick=null;pressIcon=null;},
    update(){
      cmd?.tick();
      const combined=central.revision+(cmd?.revision??0)+surfaceRevision;
      if(revision===layout.revision&&windowRevision===combined)return;revision=layout.revision;windowRevision=combined;
      ctx.clearRect(0,0,1024,640);
      const icons=layout.icons.sort((a,b)=>Number(a.selected)-Number(b.selected));
      for(const icon of icons) {
        if(icon.selected){ctx.fillStyle="#598dd866";ctx.fillRect(icon.x+2,icon.y,84,80);ctx.strokeStyle="#c6e1ff";ctx.lineWidth=1;ctx.strokeRect(icon.x+2.5,icon.y+.5,83,79);}
        drawIcon(icon.id,icon.x+27,icon.y+5);
        ctx.textAlign="center";ctx.font="14px Arial, sans-serif";
        ctx.fillStyle="#162e49";ctx.fillText(icon.label,icon.x+45,icon.y+65);
        ctx.fillStyle="#fff";ctx.fillText(icon.label,icon.x+44,icon.y+64);
      }
      ctx.save();ctx.beginPath();ctx.rect(0,0,1024,592);ctx.clip();
      if(front==="cmd"){drawCentralWindow(ctx,central.state);if(cmd)drawEditorWindow(ctx,cmd.state);}
      else {if(cmd)drawEditorWindow(ctx,cmd.state);drawCentralWindow(ctx,central.state);}
      ctx.restore();
      texture.needsUpdate=true;
    },
  };
}
