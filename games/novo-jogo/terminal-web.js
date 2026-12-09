import {createCentralWindow,drawWindowFrame} from "./central-window.js";
export function createPackageBrowser(session){
  const base=createCentralWindow({x:148,y:48,width:744,height:496});let revision=0,pending=null,editor=null,draft="",focused=false,error="",submitted=false,onComplete=()=>{};
  function bounds(){const s=base.state;return {field:{x:s.x+40,y:s.y+233,width:s.width-80,height:48},submit:{x:s.x+40,y:s.y+316,width:204,height:42}};}
  const inside=(x,y,r)=>x>=r.x&&x<r.x+r.width&&y>=r.y&&y<r.y+r.height;
  const api={
    get state(){return {...base.state,...bounds(),draft,focused,error,submitted};},get revision(){return base.revision+revision;},
    setEditor(value){editor=value;},setCompleteHandler(value){onComplete=value;},edit(value){draft=String(value);error="";submitted=false;revision++;},
    blur(){if(focused){focused=false;editor?.blur();revision++;}},
    submit(){if(!session.submitLocation(draft)){
      error=!session.snapshot.locationCode?"Baixe o arquivo e consulte o código enviado no Suporte.":draft.trim()?"Código incorreto. Confira a mensagem da Central.":"Digite o código de localização.";revision++;return false;
    }submitted=true;api.blur();base.close();onComplete();revision++;return true;},
    open(){base.open();draft=session.snapshot.packageLocation;submitted=!!session.snapshot.delivery;error="";revision++;},close(){base.close();api.blur();},toggleTask(){base.toggleTask();api.blur();},
    down(x,y){const s=base.state;if(!s.open||s.minimized||!inside(x,y,s))return false;if(y<s.y+38)return base.down(x,y);const r=bounds();pending={x,y,action:submitted?"body":inside(x,y,r.field)?"field":inside(x,y,r.submit)?"submit":"body"};return true;},
    move:base.move,
    up(x,y){if(!pending){base.up(x,y);if(!base.state.open||base.state.minimized)api.blur();return;}const press=pending;pending=null;if(Math.hypot(x-press.x,y-press.y)>5)return;const r=bounds();if(press.action==="field"&&inside(x,y,r.field)){focused=true;editor?.focus(draft);revision++;}else if(press.action==="submit"&&inside(x,y,r.submit))api.submit();},
    cancel(){pending=null;base.cancel();api.blur();},
  };return api;
}
export function drawPackageBrowser(ctx,s){
  if(!s.open||s.minimized)return;drawWindowFrame(ctx,s,"macronet · Central — Recebimento","◎");const {x,y,width:w,height:h,field:f,submit:b}=s;
  ctx.fillStyle="#dce4e8";ctx.fillRect(x+1,y+38,w-2,48);ctx.fillStyle="#fff";ctx.fillRect(x+36,y+47,w-58,28);ctx.fillStyle="#425562";ctx.font="12px Arial, sans-serif";ctx.fillText("central.local / vistoria-01 / recebimento",x+49,y+66);
  ctx.fillStyle="#f2f5f2";ctx.fillRect(x+1,y+86,w-2,h-87);
  ctx.fillStyle="#214d47";ctx.font="bold 12px Arial, sans-serif";ctx.fillText("CENTRAL · SETOR 04",x+40,y+121);
  ctx.fillStyle="#203c37";ctx.font="bold 25px Arial, sans-serif";ctx.fillText("Recebimento de pacote",x+40,y+160);
  ctx.fillStyle="#647770";ctx.font="14px Arial, sans-serif";ctx.fillText("Vistoria 01 — Confirme o código enviado pela Central.",x+40,y+187);
  if(s.submitted){ctx.fillStyle="#2d7662";ctx.font="bold 21px Arial, sans-serif";ctx.fillText("Solicitação concluída",x+40,y+254);ctx.fillStyle="#647770";ctx.font="14px Arial, sans-serif";ctx.fillText("A entrega foi confirmada para o heliporto.",x+40,y+286);return;}
  ctx.fillStyle="#334d43";ctx.font="bold 13px Arial, sans-serif";ctx.fillText("Código de localização",f.x,f.y-12);
  ctx.fillStyle="#fff";ctx.fillRect(f.x,f.y,f.width,f.height);ctx.strokeStyle=s.focused?"#29866c":"#b6c8bd";ctx.strokeRect(f.x+.5,f.y+.5,f.width-1,f.height-1);
  ctx.save();ctx.beginPath();ctx.rect(f.x+12,f.y+4,f.width-24,f.height-8);ctx.clip();ctx.fillStyle=s.draft?"#233c32":"#8b9c92";ctx.font="15px Arial, sans-serif";const content=s.draft+(s.focused?"|":"")||"Digite o código recebido no Suporte…",textWidth=ctx.measureText(content)?.width??content.length*8,offset=s.focused?Math.max(0,textWidth-f.width+26):0;ctx.fillText(content,f.x+13-offset,f.y+30);ctx.restore();
  ctx.fillStyle="#2d7662";ctx.fillRect(b.x,b.y,b.width,b.height);ctx.fillStyle="#fff";ctx.font="bold 14px Arial, sans-serif";ctx.fillText("Confirmar recebimento",b.x+20,b.y+26);
  ctx.fillStyle=s.error?"#a44338":"#30735e";ctx.font="13px Arial, sans-serif";ctx.fillText(s.error||(s.submitted?"Solicitação concluída.":"A Central envia o código após o download do arquivo."),x+40,y+396);
}
export function drawClimarWindow(ctx,s){if(!s.open||s.minimized)return;drawWindowFrame(ctx,s,"Climar_ar.exe","☁");ctx.fillStyle="#141e27";ctx.fillRect(s.x+1,s.y+38,s.width-2,s.height-39);}
