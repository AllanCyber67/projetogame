const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
export const CENTRAL_TABS=["Trabalhos","Comércio","Suporte"];

export function createCentralWindow({x=180,y=74,width=664,height=428}={}) {
  const state={open:false,minimized:false,x,y,width,height,tab:0,hover:null};
  let revision=0,press=null;
  function hit(x,y) {
    if(!state.open||state.minimized||x<state.x||x>=state.x+state.width||y<state.y||y>=state.y+state.height)return null;
    const px=x-state.x,py=y-state.y;
    if(py<38)return px>=state.width-44?"close":px>=state.width-88?"minimize":"title";
    if(px<168&&py>=84&&py<240) return `tab:${Math.floor((py-84)/52)}`;
    return "body";
  }
  const api={
    get state(){return {...state};},get revision(){return revision;},
    open(){state.open=true;state.minimized=false;revision++;},
    close(){state.open=false;state.minimized=false;press=null;revision++;},
    minimize(){state.minimized=true;press=null;revision++;},
    toggleTask(){if(!state.open)return;state.minimized=!state.minimized;press=null;revision++;},
    down(x,y){
      const target=hit(x,y);if(!target)return false;
      press={target,x,y,originalX:state.x,originalY:state.y,moving:false};return true;
    },
    move(x,y){
      const hover=hit(x,y);if(hover!==state.hover){state.hover=hover;revision++;}
      if(press?.target!=="title")return;
      if(!press.moving&&Math.hypot(x-press.x,y-press.y)<3)return;
      const px=clamp(press.originalX+x-press.x,0,1024-state.width),py=clamp(press.originalY+y-press.y,0,592-state.height);
      if(px!==state.x||py!==state.y){state.x=px;state.y=py;revision++;}
      press.moving=true;
    },
    up(x,y){
      if(!press)return;
      const target=press.target,moving=press.moving;press=null;
      if(moving||hit(x,y)!==target)return;
      if(target==="close")api.close();
      else if(target==="minimize")api.minimize();
      else if(target.startsWith("tab:")){state.tab=Number(target.slice(4));revision++;}
    },
    cancel(){if(press?.moving){state.x=press.originalX;state.y=press.originalY;revision++;}press=null;},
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
  ctx.fillStyle="#edf2f8";ctx.font="bold 25px Arial, sans-serif";ctx.fillText(CENTRAL_TABS[tab],left,y+86);
  ctx.fillStyle="#92a0b0";ctx.font="13px Arial, sans-serif";
  ctx.fillText(["Acompanhe os trabalhos disponíveis.","Consulte os itens do comércio.","Acompanhe suas solicitações de suporte."][tab],left,y+111);
  ctx.fillStyle="#1e2733";ctx.fillRect(left,y+140,w-224,156);
  ctx.strokeStyle="#303e4e";ctx.strokeRect(left+.5,y+140.5,w-225,155);
  ctx.fillStyle="#78899b";ctx.font="14px Arial, sans-serif";ctx.textAlign="center";
  ctx.fillText(["Nenhum trabalho no momento.","Nenhum item disponível.","Nenhuma solicitação de suporte."][tab],left+(w-224)/2,y+224);
  ctx.textAlign="left";
}
