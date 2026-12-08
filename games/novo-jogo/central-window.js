import {formatTrix} from "./central-session.js";
import {formatGameTime} from "./game-clock.js";
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
export const CENTRAL_TABS=["Trabalhos","Comércio","Suporte"];

export function createCentralWindow({x=132,y=32,width=760,height=520}={}) {
  const state={open:false,minimized:false,x,y,width,height,tab:0,hover:null};
  let revision=0,press=null,session=null,scroll=0,onReceive=()=>{},lastMessageCount=0,selection=null,onSelection=()=>{};
  function hit(x,y) {
    if(!state.open||state.minimized||x<state.x||x>=state.x+state.width||y<state.y||y>=state.y+state.height)return null;
    const px=x-state.x,py=y-state.y;
    if(py<38)return px>=state.width-44?"close":px>=state.width-88?"minimize":"title";
    if(px<168&&py>=84&&py<240) return `tab:${Math.floor((py-84)/52)}`;
    if(state.tab===0&&!session?.snapshot.jobVisible)return "body";
    if(state.tab===0&&session?.snapshot.delivery)return "body";
    if(state.tab===0&&px>=196&&px<390&&py>=236&&py<276)return session?.snapshot.packageStatus!=="locked"&&session?"receive-package":"start-job";
    if(state.tab===2&&py>=108&&py<state.height-46){const file=centralAttachmentRects(api.state).find(r=>x>=r.x&&x<r.x+r.width&&y>=r.y&&y<r.y+r.height);if(file)return "download:"+file.id;if(px>=206&&px<state.width-44)return "text";}
    return "body";
  }
  const api={
    get state(){return {...state,scroll,selection:selection?{...selection}:null,data:session?.snapshot};},get revision(){return revision+(session?.revision??0);},
    get selectedText(){if(!selection)return "";const text=centralTextLayout(api.state).text;return text.slice(Math.min(selection.anchor,selection.focus),Math.max(selection.anchor,selection.focus));},
    setSelectionHandler(value){onSelection=value;},
    clearSelection(){if(selection){selection=null;onSelection("");revision++;}},
    selectAllText(){if(state.open&&!state.minimized&&state.tab===2){selection={anchor:0,focus:centralTextLayout(api.state).text.length};onSelection(api.selectedText);revision++;}},
    selectTab(index){api.clearSelection();state.tab=clamp(index,0,2);scroll=state.tab===2?chatLayout(null,api.state).maxScroll:0;revision++;},
    setSession(value){session=value;revision++;},setPackageHandler(value){onReceive=value;},
    tick(front=true){if(front&&state.open&&!state.minimized){
      if(state.tab===2){const count=session?.snapshot.messages.length??0;if(count!==lastMessageCount){if(!api.selectedText)scroll=chatLayout(null,api.state).maxScroll;lastMessageCount=count;revision++;}session?.markRead();}
      if(state.tab===0)session?.readWork();
    }},
    wheel(delta){if(state.open&&!state.minimized&&state.tab===2){scroll=clamp(scroll+delta,0,chatLayout(null,api.state).maxScroll);revision++;return true;}return false;},
    open(){state.open=true;state.minimized=false;revision++;},
    close(){api.clearSelection();state.open=false;state.minimized=false;press=null;revision++;},
    minimize(){api.clearSelection();state.minimized=true;press=null;revision++;},
    toggleTask(){if(!state.open)return;api.clearSelection();state.minimized=!state.minimized;press=null;revision++;},
    down(x,y){
      const target=hit(x,y);if(!target)return false;
      press={target,x,y,originalX:state.x,originalY:state.y,moving:false};
      if(target==="text"){const index=centralTextIndex(api.state,x,y);selection={anchor:index,focus:index};onSelection("");revision++;}
      return true;
    },
    move(x,y){
      const hover=hit(x,y);if(hover!==state.hover){state.hover=hover;revision++;}
      if(press?.target==="text"){
        const index=centralTextIndex(api.state,x,y);if(selection.focus!==index){selection.focus=index;onSelection(api.selectedText);revision++;}return;
      }
      if(press?.target!=="title")return;
      if(!press.moving&&Math.hypot(x-press.x,y-press.y)<3)return;
      const px=clamp(press.originalX+x-press.x,0,1024-state.width),py=clamp(press.originalY+y-press.y,0,592-state.height);
      if(px!==state.x||py!==state.y){state.x=px;state.y=py;revision++;}
      press.moving=true;
    },
    up(x,y){
      if(!press)return;
      const target=press.target,moving=press.moving;press=null;
      if(target==="text"){selection.focus=centralTextIndex(api.state,x,y);onSelection(api.selectedText);revision++;return;}
      if(moving||hit(x,y)!==target)return;
      if(target==="close")api.close();
      else if(target==="minimize")api.minimize();
      else if(target.startsWith("tab:")){api.clearSelection();state.tab=Number(target.slice(4));scroll=state.tab===2?chatLayout(null,api.state).maxScroll:0;revision++;}
      else if(target==="start-job"){session?.startJob();revision++;}
      else if(target==="receive-package")onReceive();
      else if(target.startsWith("download:")){session?.downloadClimar();revision++;}
    },
    cancel(){api.clearSelection();if(press?.moving){state.x=press.originalX;state.y=press.originalY;revision++;}press=null;},
  };
  return api;
}

export function drawWindowFrame(ctx,state,title="CENTRAL.exe",badge="C") {
  if(!state.open||state.minimized)return;
  const {x,y,width:w,height:h,tab,hover}=state;
  ctx.fillStyle="#0007";ctx.fillRect(x+5,y+7,w,h);
  ctx.fillStyle="#171d26";ctx.fillRect(x,y,w,h);
  ctx.strokeStyle="#596270";ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,w-1,h-1);
  ctx.fillStyle="#252d39";ctx.fillRect(x+1,y+1,w-2,37);
  ctx.fillStyle="#80d5ce";ctx.font="bold 15px Arial, sans-serif";ctx.textAlign="left";ctx.fillText(badge,x+15,y+25);
  ctx.fillStyle="#edf1f5";ctx.font="14px Arial, sans-serif";ctx.fillText(title,x+37,y+25);
  for(const [offset,name] of [[88,"minimize"],[44,"close"]]) {
    if(hover===name){ctx.fillStyle=name==="close"?"#ad3c4d":"#3b4657";ctx.fillRect(x+w-offset,y+1,43,36);}
  }
  ctx.strokeStyle="#e5eaf0";ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(x+w-71,y+23);ctx.lineTo(x+w-59,y+23);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x+w-27,y+13);ctx.lineTo(x+w-16,y+24);ctx.moveTo(x+w-16,y+13);ctx.lineTo(x+w-27,y+24);ctx.stroke();
}

export function drawCentralWindow(ctx,state) {
  if(!state.open||state.minimized)return;
  drawWindowFrame(ctx,state);
  const {x,y,width:w,height:h,tab,hover}=state;
  ctx.fillStyle="#10161e";ctx.fillRect(x+1,y+38,166,h-39);
  ctx.fillStyle="#8b9aa9";ctx.font="bold 12px Arial, sans-serif";ctx.fillText("CENTRAL",x+22,y+68);
  CENTRAL_TABS.forEach((label,index)=>{
    const top=y+84+index*52;
    if(index===tab||hover===`tab:${index}`){ctx.fillStyle=index===tab?"#243a44":"#1b2733";ctx.fillRect(x+10,top+3,146,43);}
    if(index===tab){ctx.fillStyle="#73d2c7";ctx.fillRect(x+10,top+8,3,33);}
    ctx.strokeStyle=index===tab?"#8de4d7":"#8191a3";ctx.lineWidth=1.4;
    if(index===0){ctx.strokeRect(x+25,top+18,16,12);ctx.strokeRect(x+30,top+14,6,4);}
    if(index===1){ctx.beginPath();ctx.moveTo(x+24,top+15);ctx.lineTo(x+28,top+15);ctx.lineTo(x+31,top+28);ctx.lineTo(x+41,top+28);ctx.lineTo(x+44,top+19);ctx.lineTo(x+29,top+19);ctx.stroke();ctx.fillStyle=ctx.strokeStyle;ctx.fillRect(x+32,top+32,2,2);ctx.fillRect(x+40,top+32,2,2);}
    if(index===2){ctx.beginPath();ctx.arc(x+34,top+24,9,Math.PI,Math.PI*2);ctx.stroke();ctx.strokeRect(x+23,top+24,4,7);ctx.strokeRect(x+41,top+24,4,7);}
    ctx.fillStyle=index===tab?"#edf9f8":"#afbbc8";ctx.font="14px Arial, sans-serif";ctx.fillText(label,x+54,top+29);
  });
  const left=x+196;
  if(state.data?.unread)drawBadge(ctx,x+143,y+194,state.data.unread);
  if(state.data?.workUnread)drawBadge(ctx,x+143,y+90,1);
  if(tab===2){drawChat(ctx,state);return;}
  ctx.fillStyle="#edf2f8";ctx.font="bold 25px Arial, sans-serif";ctx.fillText(CENTRAL_TABS[tab],left,y+86);
  if(tab===1){
    ctx.fillStyle="#1d3435";ctx.fillRect(left,y+106,w-224,64);
    ctx.fillStyle="#8ba5a8";ctx.font="11px Arial, sans-serif";ctx.fillText("SALDO DISPONÍVEL",left+16,y+127);
    ctx.fillStyle="#9ae4c5";ctx.font="bold 24px Arial, sans-serif";ctx.fillText(formatTrix(state.data?.balance??0),left+16,y+154);
    ctx.fillStyle="#8695a4";ctx.font="14px Arial, sans-serif";ctx.fillText("Nenhum item disponível no momento.",left,y+212);
  } else {
    ctx.fillStyle="#92a0b0";ctx.font="13px Arial, sans-serif";ctx.fillText("Acompanhe os trabalhos disponíveis.",left,y+111);
    if(!state.data?.jobVisible){
      ctx.fillStyle="#8695a4";ctx.font="14px Arial, sans-serif";ctx.fillText("Nenhum trabalho disponível no momento.",left,y+166);
      ctx.textAlign="left";return;
    }
    ctx.fillStyle="#202c36";ctx.fillRect(left,y+140,w-224,158);
    ctx.fillStyle="#94dfce";ctx.font="11px Arial, sans-serif";ctx.fillText(state.data?.delivery?"CONCLUÍDO":state.data?.job==="active"?"EM ANDAMENTO":"PRIMEIRO TRABALHO",left+18,y+166);
    ctx.fillStyle="#edf2f8";ctx.font="bold 21px Arial, sans-serif";ctx.fillText(state.data?.delivery?"VISTORIA 01 — Concluída":state.data?.packageStatus&&state.data.packageStatus!=="locked"?"VISTORIA 01 — Receber pacote":"Vistoria #01",left+18,y+196);
    ctx.fillStyle="#b1bfca";ctx.font="13px Arial, sans-serif";ctx.fillText(state.data?.delivery?(state.data.packageStatus==="delivered"?"Pacote entregue no heliporto.":"Entrega confirmada para o heliporto."):state.data?.packageStatus==="available"?"Confirme o código de localização da Central.":"Monitoramento ambiental · Setor 04",left+18,y+221);
    ctx.fillStyle=state.data?.job==="active"?"#2d4545":"#3b8070";ctx.fillRect(left,y+236,194,40);
    ctx.fillStyle="#e9fff7";ctx.font="bold 13px Arial, sans-serif";ctx.fillText(state.data?.delivery?"Concluído":state.data?.packageStatus==="available"?"Receber pacote":state.data?.job==="active"?"Vistoria iniciada":"Iniciar Vistoria #01",left+16,y+261);
  }
  ctx.textAlign="left";
}

export function drawBadge(ctx,x,y,count){
  ctx.fillStyle="#da6165";ctx.beginPath();ctx.arc(x,y,10,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#fff";ctx.font="bold 11px Arial, sans-serif";ctx.textAlign="center";ctx.fillText(count>99?"99+":String(count),x,y+4);ctx.textAlign="left";
}
function wrap(ctx,text,width){
  return text.split("\n").flatMap(line=>{
    if(!line)return [""];const result=[];let row="";
    for(const word of line.split(" ")){const next=row?row+" "+word:word;const measured=next.length*7.2;if(row&&measured>width){result.push(row);row=word;}else row=next;}
    result.push(row);return result;
  });
}
function chatLayout(ctx,state){
  const width=state.width-250;
  const messages=state.data?.messages??[];
  const items=messages.map(message=>{const lines=wrap(ctx,message.text,width-32);return {message,lines,height:lines.length*17+42+(message.attachment?62:0)};});
  const total=items.reduce((sum,item)=>sum+item.height+18,12),view=state.height-156;
  return {items,total,view,maxScroll:Math.max(0,total-view)};
}
function drawChat(ctx,state){
  const {x,y,width:w,height:h,scroll=0}=state,left=x+180,top=y+108,width=w-194;
  ctx.fillStyle="#172b30";ctx.fillRect(left,y+44,width,58);
  ctx.fillStyle="#36675f";ctx.beginPath();ctx.arc(left+26,y+72,17,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#defbf0";ctx.font="bold 13px Arial, sans-serif";ctx.fillText("C",left+21,y+77);
  ctx.fillStyle="#edf7f4";ctx.font="bold 15px Arial, sans-serif";ctx.fillText("Central",left+55,y+68);
  ctx.fillStyle="#8ea9a5";ctx.font="11px Arial, sans-serif";ctx.fillText("Canal oficial · Setor 04",left+55,y+86);
  ctx.fillStyle="#101d23";ctx.fillRect(left,top,width,h-154);
  ctx.font="12px monospace";
  const layout=chatLayout(ctx,state),offset=Math.min(scroll,layout.maxScroll);
  ctx.save();ctx.beginPath();ctx.rect(left,top,width,h-154);ctx.clip();
  let cy=top+12-offset,textOffset=0;
  const selected=state.selection?{start:Math.min(state.selection.anchor,state.selection.focus),end:Math.max(state.selection.anchor,state.selection.focus)}:null;
  for(const {message,lines,height} of layout.items){
    ctx.fillStyle="#203a3b";ctx.fillRect(left+12,cy,w-250,height);
    ctx.beginPath();ctx.moveTo(left+6,cy);ctx.lineTo(left+15,cy+12);ctx.lineTo(left+15,cy);ctx.fill();
    ctx.fillStyle="#edf2eb";ctx.font="12px monospace";
    lines.forEach((line,index)=>{
      if(selected){const a=Math.max(0,selected.start-textOffset),b=Math.min(line.length,selected.end-textOffset);if(b>a){ctx.fillStyle="#3578a6";ctx.fillRect(left+26+a*7.2,cy+11+index*17,(b-a)*7.2,17);}}
      ctx.fillStyle="#edf2eb";ctx.fillText(line,left+26,cy+23+index*17);textOffset+=line.length+1;
    });textOffset++;
    ctx.fillStyle="#91aba8";ctx.font="10px Arial, sans-serif";ctx.textAlign="right";ctx.fillText(formatGameTime(message.time).time,left+w-254,cy+height-10);ctx.textAlign="left";
    if(message.attachment){
      const fy=cy+height-76;ctx.fillStyle="#315350";ctx.fillRect(left+26,fy,w-286,48);
      ctx.fillStyle="#d9f3e9";ctx.font="bold 13px Arial, sans-serif";ctx.fillText(message.attachment.name,left+40,fy+20);
      ctx.fillStyle="#9acbbc";ctx.font="11px Arial, sans-serif";ctx.fillText(state.data?.locationCode?"Instalado na área de trabalho":state.data?.installed?"Instalado · Receber código":"↓ Baixar aplicativo",left+40,fy+37);
    }
    cy+=height+18;
  }
  ctx.restore();
  if(layout.maxScroll>0){const track=h-158,thumb=Math.max(28,track*layout.view/layout.total);ctx.fillStyle="#436060";ctx.fillRect(x+w-21,top+offset/layout.maxScroll*(track-thumb),3,thumb);}
  ctx.fillStyle="#718d90";ctx.font="11px Arial, sans-serif";ctx.fillText("Selecione para copiar (Ctrl+C) · Cole nos campos (Ctrl+V)",left+12,y+h-22);
}

export function centralAttachmentRects(state){
  const layout=chatLayout(null,state);let y=state.y+120-Math.min(state.scroll??0,layout.maxScroll);const rects=[];
  for(const item of layout.items){if(item.message.attachment)rects.push({id:item.message.id,x:state.x+206,y:y+item.height-76,width:state.width-286,height:48});y+=item.height+18;}
  return rects;
}

export function centralTextLayout(state){
  const layout=chatLayout(null,state),lines=[];let y=state.y+120-Math.min(state.scroll??0,layout.maxScroll),text="";
  for(const item of layout.items){for(let i=0;i<item.lines.length;i++){const line=item.lines[i];lines.push({text:line,start:text.length,end:text.length+line.length,x:state.x+206,y:y+23+i*17});text+=line+"\n";}text+="\n";y+=item.height+18;}
  return {text,lines};
}
export function centralTextIndex(state,x,y){
  const layout=centralTextLayout(state);if(!layout.lines.length)return 0;
  y=clamp(y,state.y+108,state.y+state.height-47);
  const line=layout.lines.reduce((best,line)=>Math.abs(y-(line.y-5))<Math.abs(y-(best.y-5))?line:best);
  return line.start+clamp(Math.round((x-line.x)/7.2),0,line.text.length);
}
