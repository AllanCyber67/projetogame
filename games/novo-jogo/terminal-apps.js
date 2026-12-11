import {createWindEditor,drawWindEditor} from "./wind-editor.js";
import {createClimateWindow,drawClimateWindow} from "./climate-window.js";
import {cube} from "./central-theme.js";
import {WORKAREA_HEIGHT,DESKTOP_WIDTH} from "./desktop-metrics.js";
import {createFileDesktop,drawFileIcon} from "./file-desktop.js";
import {bindTextField} from "./text-field.js";
import {taskbarButton} from "./terminal-desktop.js";
import {createBrowserWindow,drawBrowserWindow} from "./terminal-web.js";
import {createCentralSession} from "./central-session.js";
import {GAME_START} from "./game-clock.js";
import * as THREE from "./vendor/three.module.js";
import {createEditorWindow,drawEditorWindow} from "./editor-window.js";
import { createCentralWindow, drawCentralWindow, drawBadge } from "./central-window.js";
import { createIconLayout } from "./desktop-icons.js";

export function createDesktopApps(display,canvas,storage=null,{tablet=false}={}) {
  const layout=createIconLayout();
  if(tablet)layout.removeApp("trash");
  canvas.width=1024;canvas.height=640;
  const ctx=canvas.getContext("2d");
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const layer=new THREE.Mesh(new THREE.PlaneGeometry(1.16,.72),new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false}));
  layer.name="Ícones da área de trabalho";layer.position.z=.0004;layer.renderOrder=3;display.add(layer);
  let gameTime=GAME_START;
  const session=createCentralSession({now:()=>gameTime});
  const central=createCentralWindow({x:12,y:8,width:1000,height:592}),cmd=createEditorWindow(),macronet=createBrowserWindow(),climar=createClimateWindow(),windEditor=createWindEditor();
  if(session.snapshot.installed)layout.addApp({id:"climar",label:"Clima_Ar.exe"});
  central.setSession(session);cmd.setSession(session);
  if(typeof document!=="undefined"){
    bindTextField(cmd.balanceField,{label:"Saldo em Trix no CMD",inputMode:"decimal",onEdit:cmd.editBalance,onEnter:()=>cmd.applyBalance(),onEscape:()=>cmd.blurBalance()});
  }
  let front="central",surfaceRevision=0,viewed=true;
  if(typeof document!=="undefined"){
    const selection=document.createElement("textarea");selection.readOnly=true;selection.setAttribute("aria-label","Texto selecionado do Suporte");
    Object.assign(selection.style,{position:"fixed",left:"0",bottom:"0",width:"1px",height:"1px",opacity:"0",pointerEvents:"none"});document.body.append(selection);
    central.setSelectionHandler(text=>{selection.value=text;if(text){selection.focus({preventScroll:true});selection.select();}else if(document.activeElement===selection)selection.blur();});
    document.addEventListener("keydown",event=>{
      if(!(event.ctrlKey||event.metaKey)||!viewed||front!=="central"||!central.state.open||central.state.minimized||central.state.tab!==2||event.target?.matches?.("input,textarea"))return;
      if(event.key.toLowerCase()==="a"){event.preventDefault();event.stopPropagation();central.selectAllText();}
      else if(event.key.toLowerCase()==="c"&&central.selectedText){selection.focus({preventScroll:true});selection.select();event.stopPropagation();}
    });
    selection.addEventListener("copy",event=>{
      // The canvas range is authoritative; browser focus/DOM selection may have
      // changed since the drag ended. Never copy only a leftover DOM fragment.
      const text=central.selectedText;
      if(text&&event.clipboardData){event.clipboardData.setData("text/plain",text);event.preventDefault();event.stopPropagation();}
    });
    selection.addEventListener("keydown",event=>{
      if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="a"){event.preventDefault();event.stopPropagation();central.selectAllText();}
      else if((event.ctrlKey||event.metaKey)&&["c","x","v"].includes(event.key.toLowerCase()))event.stopPropagation();
    });
  }
  if(typeof document!=="undefined"){
    for(const [id,field]of Object.entries(central.reportFields))bindTextField(field,{label:central.reportLabels[id],onEdit:(value,start,end,direction)=>central.editReport(id,value,start,end,direction),onEnter:()=>central.submitReport(),onTab:backward=>central.focusNext(id,backward),onEscape:()=>field.blur()});
  }
  cmd.setWindHandler(()=>{windEditor.open();front="wind-editor";surfaceRevision++;});
  const files=createFileDesktop({layout,storage:null,onOpen:id=>{front=id;surfaceRevision++;},onChange:()=>{surfaceRevision++;}});
  const entries=()=>[{id:"central",label:"CENTRAL.exe",app:central,draw:drawCentralWindow},{id:"cmd",label:"CMD",app:cmd,draw:drawEditorWindow},{id:"macronet",label:"macronet",app:macronet,draw:drawBrowserWindow},{id:"climar",label:"Clima_Ar.exe",app:climar,draw:drawClimateWindow},{id:"wind-editor",label:"Ventos",app:windEditor,draw:drawWindEditor},...files.entries()];
  files.setSurfaces(()=>entries().sort((a,b)=>Number(b.id===front)-Number(a.id===front)));
  const running=()=>entries().filter(entry=>entry.app.state.open);
  let revision=-1,windowRevision=-1,route=null,pressIcon=null,lastClick=null,pointer={x:0,y:0},titleCapture=null;
  function drawIcon(id,x,y) {
    if(files.isFile(id)){drawFileIcon(ctx,files.fs.get(id.slice(5)).type,x,y);return;}
    if(tablet){
      ctx.strokeStyle="#c1cbb0";ctx.fillStyle="#18251e";ctx.lineWidth=2;ctx.strokeRect(x-3,y,40,40);
      ctx.font="bold 19px monospace";ctx.textAlign="center";ctx.fillStyle="#d0d9b8";ctx.fillText(id==='cmd'?'>_':id==='central'?'[C]':id==='macronet'?'(@)':'[~]',x+17,y+27);return;
    }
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
    } else if(id==="climar") {
      ctx.fillStyle="#d3ebef";ctx.beginPath();ctx.arc(x+10,y+23,9,0,Math.PI*2);ctx.arc(x+20,y+17,11,0,Math.PI*2);ctx.arc(x+29,y+23,8,0,Math.PI*2);ctx.fill();ctx.fillRect(x+10,y+23,20,8);
      ctx.strokeStyle="#56a9dc";ctx.lineWidth=3;for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(x+9+i*9,y+33);ctx.lineTo(x+6+i*9,y+39);ctx.stroke();}
    } else if(id==="cmd") {
      ctx.fillStyle="#c3ccd3";ctx.fillRect(x-1,y+3,37,32);ctx.fillStyle="#12181d";ctx.fillRect(x+1,y+10,33,23);
      ctx.fillStyle="#67858b";ctx.fillRect(x+1,y+5,33,5);ctx.fillStyle="#e4f0e6";ctx.font="bold 13px monospace";ctx.textAlign="left";ctx.fillText(">_",x+5,y+27);
    } else {cube(ctx,x+17,y+20,30);
    }
  }
  return {layout,central,cmd,session,macronet,climar,files,windEditor,
    get revision(){return texture.version;},
    launch(id){const entry=entries().find(entry=>entry.id===id);if(!entry)return false;entry.app.open();front=id;surfaceRevision++;return true;},
    get cursorBounds(){return titleCapture?{maxY:WORKAREA_HEIGHT-.5}:null;},
    get titleCapture(){return titleCapture?{...titleCapture}:null;},
    context(x,y){if(tablet)return false;titleCapture=null;layout.cancel();for(const entry of entries())entry.app.cancel();route=null;pressIcon=null;lastClick=null;central.clearSelection();central.blurFields();cmd.blurBalance();macronet.blur();files.blur();return files.context(x,y);},
    setViewed(value){viewed=value;if(!value){cmd.blurBalance();macronet.blur();central.clearSelection();central.blurFields();files.cancel();}},
    wheel(delta){return entries().find(entry=>entry.id===front)?.app.wheel?.(delta)??false;},
    get runningApps(){return running().map(entry=>({id:entry.id,label:entry.label,unread:entry.id==="central"?session.snapshot.unread:0,...entry.app.state}));},
    setWindSource(source){windEditor.setSource(source);surfaceRevision++;},
    setClimateSource(source){climar.setSource(source);surfaceRevision++;},
    setEditorWorld(source){cmd?.setSource(source);},
    down(x,y){
      pointer={x,y};pressIcon=null;titleCapture=null;
      if(files.downOverlay(x,y)){route="files-overlay";return;}
      files.blur();
      const tasks=running(),index=tasks.findIndex((entry,i)=>{const r=taskbarButton(i,tasks.length);return x>=r.x&&x<r.x+r.width;}),task=tasks[index];
      if(!tablet&&y>=WORKAREA_HEIGHT){route=task?`task:${task.id}`:null;lastClick=null;return;}
      const order=entries().sort((a,b)=>Number(b.id===front)-Number(a.id===front));
      for(const entry of order)if(entry.app.down(x,y)){const s=entry.app.state;if(y<s.y+38&&x<s.x+s.width-(s.brandCentral?132:88))titleCapture={id:entry.id,offsetX:x-s.x,offsetY:y-s.y};if(entry.id!=="central"){central.clearSelection();central.blurFields();}if(entry.id!=="cmd")cmd.blurBalance();if(entry.id!=="macronet")macronet.blur();route=entry.id;front=entry.id;surfaceRevision++;lastClick=null;return;}
      central.clearSelection();central.blurFields();cmd.blurBalance();macronet.blur();route="icons";layout.down(x,y);pressIcon=layout.icons.find(icon=>icon.selected)?.id??null;
    },
    move(x,y){if(titleCapture){x=Math.max(0,Math.min(DESKTOP_WIDTH,x));y=Math.max(0,Math.min(WORKAREA_HEIGHT-.5,y));}pointer={x,y};files.move(x,y);for(const entry of entries())entry.app.move(x,y);if(route==="icons")layout.move(x,y);},
    up(now=typeof performance!=="undefined"?performance.now():Date.now()){
      const {x,y}=pointer;titleCapture=null;
      if(route==="files-overlay"){files.upOverlay();route=null;return;}
      if(route?.startsWith("task:")){
        const id=route.slice(5),index=running().findIndex(entry=>entry.id===id),entry=running()[index];
        const r=taskbarButton(index,running().length);
        if(entry&&y>=WORKAREA_HEIGHT&&x>=r.x&&x<r.x+r.width){if(entry.app.state.minimized||front!==id)entry.app.open();else entry.app.toggleTask();front=id;if(id!=="central"){central.clearSelection();central.blurFields();}if(id!=="cmd")cmd.blurBalance();if(id!=="macronet")macronet.blur();surfaceRevision++;}
      } else if(entries().some(entry=>entry.id===route))entries().find(entry=>entry.id===route).app.up(x,y);
      else if(route==="icons") {
        const dragged=layout.dragging;if(dragged&&files.dropDesktop(pressIcon,x,y))layout.cancel();else layout.up();
        if(!dragged&&pressIcon) {
          if(lastClick?.id===pressIcon && now-lastClick.time<=450 && Math.hypot(x-lastClick.x,y-lastClick.y)<5) {
            if(files.isFile(pressIcon)){files.open(pressIcon.slice(5));}
            const entry=entries().find(entry=>entry.id===pressIcon);if(entry&&!files.isFile(pressIcon)){entry.app.open();front=entry.id;surfaceRevision++;}lastClick=null;
          } else lastClick={id:pressIcon,time:now,x,y};
        } else lastClick=null;
      }
      route=null;pressIcon=null;
    },
    cancel(){titleCapture=null;files.cancel();layout.cancel();for(const entry of entries())entry.app.cancel();route=null;lastClick=null;pressIcon=null;},
    update(now=gameTime,seconds=0){
      gameTime=now;session.update(seconds);central.tick(front==="central"&&viewed);cmd.tick();climar.tick(gameTime);windEditor.tick(gameTime);
      if(session.snapshot.installed)layout.addApp({id:"climar",label:"Clima_Ar.exe"});
      const combined=entries().reduce((sum,entry)=>sum+entry.app.revision,0)+surfaceRevision+session.revision+files.revision+Math.floor(gameTime/86400000);
      if(revision===layout.revision&&windowRevision===combined)return;revision=layout.revision;windowRevision=combined;
      ctx.clearRect(0,0,1024,640);
      if(tablet){ctx.fillStyle="#101a16";ctx.fillRect(0,0,1024,640);}
      const icons=layout.icons.sort((a,b)=>Number(a.selected)-Number(b.selected));
      for(const icon of icons) {
        if(icon.selected){ctx.fillStyle="#598dd866";ctx.fillRect(icon.x+2,icon.y,84,80);ctx.strokeStyle="#c6e1ff";ctx.lineWidth=1;ctx.strokeRect(icon.x+2.5,icon.y+.5,83,79);}
        drawIcon(icon.id,icon.x+27,icon.y+5);
        if(icon.id==="central"&&session.snapshot.unread)drawBadge(ctx,icon.x+65,icon.y+16,session.snapshot.unread);
        ctx.textAlign="center";ctx.font=tablet?"14px monospace":"14px Arial, sans-serif";
        ctx.fillStyle="#162e49";ctx.fillText(icon.label.length>14?icon.label.slice(0,13)+"…":icon.label,icon.x+45,icon.y+65);
        ctx.fillStyle="#fff";ctx.fillText(icon.label.length>14?icon.label.slice(0,13)+"…":icon.label,icon.x+44,icon.y+64);
      }
      ctx.save();ctx.beginPath();ctx.rect(0,0,1024,WORKAREA_HEIGHT);ctx.clip();
      for(const entry of entries().sort((a,b)=>Number(a.id===front)-Number(b.id===front)))entry.draw(ctx,entry.app.state);
      ctx.restore();
      const toast=session.snapshot.toast;
      if(toast){
        ctx.textAlign="left";
        ctx.fillStyle="#1d343b";ctx.fillRect(690,492,322,88);ctx.fillStyle="#95e0c9";ctx.font="bold 13px Arial, sans-serif";ctx.fillText("CENTRAL · Novo comunicado",706,516);
        ctx.fillStyle="#e1ece9";ctx.font="12px Arial, sans-serif";const preview=toast.text.split("\n")[0];ctx.fillText(preview.length>42?preview.slice(0,39)+"…":preview,706,542);ctx.fillStyle="#8ba9a4";ctx.fillText("Abra Suporte para ler.",706,563);
      }
      files.drawOverlay(ctx);
      texture.needsUpdate=true;
    },
  };
}
