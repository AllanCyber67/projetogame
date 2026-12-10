import {formatTrix,reportErrors} from './central-session.js';
import {formatGameTime,GAME_START} from './game-clock.js';
import {createTextField,drawFieldText,measureFieldText} from './text-field.js';
import {THEME,rounded,cube,centralTabIcon} from './central-theme.js';
import {WORKAREA_HEIGHT} from './desktop-metrics.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const inside=(x,y,r)=>r&&x>=r.x&&x<r.x+r.width&&y>=r.y&&y<r.y+r.height;
export const CENTRAL_TABS=['TRABALHOS','COMÉRCIO','SUPORTE'];
export const REPORT_LABELS={date:'Data de inicialização do questionário',temperature:'Temperatura',humidity:'Umidade do Ar',wind:'Vento'};
const CHAT_FONT='14px Arial, sans-serif',LINE=21;
export function centralLayout(s){
  const side=Math.max(168,Math.min(216,Math.round(s.width*.22))),left=s.x+side,cw=s.width-side;
  const reportWidth=Math.min(s.data?.job==='active'?480:352,cw-44),height=s.data?.job==='active'?386:s.data?.job==='completed'?76:114;
  const card={x:left+(cw-reportWidth)/2,y:s.y+38+(s.height-38-height)/2,width:reportWidth,height};
  const fields=Object.keys(REPORT_LABELS).map((id,i)=>({id,x:card.x+20,y:card.y+72+i*61,width:card.width-40,height:36}));
  return {side,left,cw,card,fields,tabs:CENTRAL_TABS.map((_,i)=>({x:s.x+16,y:s.y+56+i*44,width:side-32,height:36})),start:{x:card.x+20,y:card.y+57,width:card.width-40,height:38},submit:{x:card.x+20,y:card.y+330,width:card.width-40,height:38},chat:{x:left+22,y:s.y+132,width:cw-44,height:s.height-218},message:{x:left+22,y:s.y+s.height-55,width:cw-44,height:38}};
}
export function createCentralWindow({x=132,y=32,width=760,height=520}={}){
  const state={open:false,minimized:false,x,y,width,height,tab:0,hover:null,brandCentral:false,maximized:false,replyMenuOpen:false};
  const reportFields=Object.fromEntries(Object.keys(REPORT_LABELS).map(id=>[id,createTextField({font:'14px Arial, sans-serif',width:414})]));
  let revision=0,press=null,session=null,scroll=0,selection=null,onSelection=()=>{},lastMessageCount=0,invalid=[],restore=null;
  function snapshot(){return {...state,scroll,selection:selection?{...selection}:null,data:session?.snapshot,reportEditing:Object.fromEntries(Object.entries(reportFields).map(([id,field])=>[id,field.state])),invalid};}
  function hit(x,y){
    if(!state.open||state.minimized||!inside(x,y,state))return null;const px=x-state.x,py=y-state.y,s=snapshot(),l=centralLayout(s);
    if(py<38)return px>=state.width-44?'close':state.brandCentral&&px>=state.width-88?'maximize':px>=state.width-(state.brandCentral?132:88)?'minimize':'title';
    const tab=l.tabs.findIndex(r=>inside(x,y,r));if(tab>=0)return 'tab:'+tab;
    if(state.tab===0){if(session?.snapshot.job==='available'&&inside(x,y,l.start))return 'start-job';if(session?.snapshot.job==='active'){const field=l.fields.find(r=>inside(x,y,r));if(field)return 'field:'+field.id;if(inside(x,y,l.submit))return 'submit';}}
    if(state.tab===2){const reply=centralReplyRects(s).find(r=>inside(x,y,r));if(reply)return 'reply:'+reply.id;if(inside(x,y,{...l.message,x:l.message.x+l.message.width-44,width:44}))return 'send';if(inside(x,y,l.message))return 'message';const attachment=centralAttachmentRects(s).find(r=>inside(x,y,r)&&inside(x,y,l.chat));if(attachment&&!s.data?.installed)return 'download';if(inside(x,y,l.chat))return 'text';}
    return 'body';
  }
  const api={reportFields,reportLabels:REPORT_LABELS,
    get state(){return snapshot();},get revision(){return revision+(session?.revision??0)+Object.values(reportFields).reduce((sum,field)=>sum+field.revision,0);},
    get selectedText(){const text=centralTextLayout(snapshot()).text;return selection?text.slice(Math.min(selection.anchor,selection.focus),Math.max(selection.anchor,selection.focus)):'';},
    setSelectionHandler(value){onSelection=value;},clearSelection(){if(selection){selection=null;onSelection('');revision++;}},selectAllText(){if(state.open&&!state.minimized&&state.tab===2){selection={anchor:0,focus:centralTextLayout(snapshot()).text.length};onSelection(api.selectedText);revision++;}},
    selectTab(index){api.clearSelection();api.blurFields();state.tab=clamp(index,0,2);scroll=0;revision++;},
    setSession(value){session=value;state.brandCentral=true;revision++;},
    editReport(id,value,start,end,direction){reportFields[id].setValue(value,start,end,direction);invalid=invalid.filter(key=>key!==id);revision++;},
    focusNext(id,backward=false){const keys=Object.keys(reportFields),next=(keys.indexOf(id)+(backward?-1:1)+keys.length)%keys.length;api.blurFields();reportFields[keys[next]].focus();},
    submitReport(){if(session?.snapshot.job!=='active')return false;const values=Object.fromEntries(Object.entries(reportFields).map(([id,f])=>[id,f.value]));invalid=reportErrors(values);revision++;if(invalid.length)return false;const sent=session.submitReport(values);if(sent)api.blurFields();return sent;},
    toggleReplies(){api.clearSelection();api.blurFields(false);state.replyMenuOpen=!!session?.snapshot.replyOptions.length&&!state.replyMenuOpen;revision++;return state.replyMenuOpen;},
    chooseReply(id){if(!session?.chooseReply(id))return false;state.replyMenuOpen=false;scroll=chatLayout(snapshot()).maxScroll;revision++;return true;},
    blurFields(closeReplies=true){if(closeReplies&&state.replyMenuOpen){state.replyMenuOpen=false;revision++;}for(const field of Object.values(reportFields))field.blur();},
    tick(front=true){if(front&&state.open&&!state.minimized){if(state.tab===2){const count=session?.snapshot.messages.length??0;if(count!==lastMessageCount){if(lastMessageCount&&!api.selectedText)scroll=chatLayout(snapshot()).maxScroll;lastMessageCount=count;revision++;}session?.markRead();}if(state.tab===0)session?.readWork();}},
    wheel(delta){if(state.open&&!state.minimized&&state.tab===2){scroll=clamp(scroll+delta,0,chatLayout(snapshot()).maxScroll);revision++;return true;}return false;},
    open(){state.open=true;state.minimized=false;revision++;},close(){api.clearSelection();api.blurFields();state.open=false;state.minimized=false;press=null;revision++;},minimize(){api.clearSelection();api.blurFields();state.minimized=true;press=null;revision++;},toggleTask(){if(!state.open)return;api.blurFields();api.clearSelection();state.minimized=!state.minimized;press=null;revision++;},
    toggleMaximize(){if(!state.maximized){restore={x:state.x,y:state.y,width:state.width,height:state.height};Object.assign(state,{x:0,y:0,width:1024,height:WORKAREA_HEIGHT,maximized:true});}else{Object.assign(state,restore,{maximized:false});restore=null;}revision++;},
    down(x,y){const target=hit(x,y);if(!target)return false;press={target,x,y,originalX:state.x,originalY:state.y,moving:false};
      if(target==='text'){api.blurFields();selection={anchor:centralTextIndex(snapshot(),x,y),focus:centralTextIndex(snapshot(),x,y)};onSelection('');revision++;}
      else if(target.startsWith('field:')){api.clearSelection();api.blurFields();const r=centralLayout(snapshot()).fields.find(r=>r.id===target.slice(6));reportFields[r.id].down(x-r.x-13);}
      else if(target==='message'||target==='send'||target.startsWith('reply:')){api.clearSelection();api.blurFields(false);}
      else api.blurFields();return true;
    },
    move(x,y){const hover=hit(x,y);if(hover!==state.hover){state.hover=hover;revision++;}if(!press)return;
      if(press.target==='text'){selection.focus=centralTextIndex(snapshot(),x,y);onSelection(api.selectedText);revision++;return;}
      if(press.target.startsWith('field:')){const r=centralLayout(snapshot()).fields.find(r=>r.id===press.target.slice(6));reportFields[r.id].move(x-r.x-13);return;}
      if(press.target==='title'){const px=press.originalX+x-press.x,py=press.originalY+y-press.y;if(px!==state.x||py!==state.y){state.x=px;state.y=py;revision++;}press.moving=true;}
    },
    up(x,y){if(!press)return;const {target,moving}=press;press=null;
      if(target==='text'){selection.focus=centralTextIndex(snapshot(),x,y);onSelection(api.selectedText);revision++;return;}
      if(target.startsWith('field:')){const r=centralLayout(snapshot()).fields.find(r=>r.id===target.slice(6));reportFields[r.id].up(x-r.x-13);return;}
      if(moving||hit(x,y)!==target)return;
      if(target==='close')api.close();else if(target==='minimize')api.minimize();else if(target==='maximize')api.toggleMaximize();else if(target.startsWith('tab:'))api.selectTab(+target.slice(4));
      else if(target==='start-job'){if(session?.startJob()){if(!reportFields.date.value)reportFields.date.setValue(formatGameTime(session.snapshot.now).date);revision++;}}
      else if(target==='submit')api.submitReport();else if(target==='message'||target==='send')api.toggleReplies();else if(target.startsWith('reply:'))api.chooseReply(target.slice(6));else if(target==='download')session?.downloadClimar();
    },
    cancel(){api.clearSelection();api.blurFields();for(const f of Object.values(reportFields))f.cancel();if(press?.moving){state.x=press.originalX;state.y=press.originalY;revision++;}press=null;},
  };return api;
}
export function drawWindowFrame(ctx,s,title='CENTRAL',badge='C'){
  if(!s.open||s.minimized)return;const{x,y,width:w,height:h}=s;
  const gradient=ctx.createLinearGradient?.(x,y,x+w,y+h);if(gradient?.addColorStop){gradient.addColorStop(0,'#12191f');gradient.addColorStop(.5,'#0d1116');gradient.addColorStop(1,'#0b1015');}
  rounded(ctx,x+4,y+5,w,h,10,'#0005');rounded(ctx,x,y,w,h,10,gradient?.addColorStop?gradient:THEME.background,THEME.border);
  ctx.save();rounded(ctx,x+1,y+1,w-2,h-2,9);ctx.clip();ctx.fillStyle='#131a20';ctx.fillRect(x+1,y+1,w-2,37);ctx.restore();
  ctx.strokeStyle=THEME.border;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y+38);ctx.lineTo(x+w,y+38);ctx.stroke();
  if(s.brandCentral)cube(ctx,x+24,y+19,17);else{ctx.fillStyle='#9eb8c4';ctx.font='bold 14px Arial';ctx.textAlign='left';ctx.fillText(badge,x+15,y+25);}
  ctx.fillStyle=THEME.text;ctx.font='bold 12px Arial';ctx.textAlign='left';ctx.fillText(s.brandCentral?'CENTRAL':title,x+40,y+24);
  const minOffset=s.brandCentral?132:88;
  for(const[offset,name]of[[minOffset,'minimize'],...(s.brandCentral?[[88,'maximize']]:[]),[44,'close']]){if(s.hover===name)rounded(ctx,x+w-offset+3,y+5,38,28,4,name==='close'?'#6c3542':'#25333e');}
  ctx.strokeStyle='#8295a2';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(x+w-minOffset+16,y+20);ctx.lineTo(x+w-minOffset+27,y+20);ctx.stroke();
  if(s.brandCentral)ctx.strokeRect(x+w-72,y+14,9,9);
  ctx.beginPath();ctx.moveTo(x+w-27,y+14);ctx.lineTo(x+w-18,y+23);ctx.moveTo(x+w-18,y+14);ctx.lineTo(x+w-27,y+23);ctx.stroke();
}
export function drawBadge(ctx,x,y,count){ctx.fillStyle='#0caf88';ctx.beginPath();ctx.arc(x,y,8,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.font='bold 10px Arial';ctx.textAlign='center';ctx.fillText(count>99?'99+':String(count),x,y+3);ctx.textAlign='left';}
export function drawCentralWindow(ctx,s){
  if(!s.open||s.minimized)return;drawWindowFrame(ctx,s);ctx.save();rounded(ctx,s.x+1,s.y+1,s.width-2,s.height-2,9);ctx.clip();drawCentralContents(ctx,s);ctx.restore();
}
function drawCentralContents(ctx,s){
  const l=centralLayout(s),{x,y,width:w,height:h}=s;
  ctx.fillStyle='#131a20';ctx.fillRect(x+1,y+39,l.side-1,h-40);ctx.strokeStyle=THEME.border;ctx.beginPath();ctx.moveTo(l.left,y+38);ctx.lineTo(l.left,y+h);ctx.moveTo(x,y+h-42);ctx.lineTo(l.left,y+h-42);ctx.stroke();
  l.tabs.forEach((r,i)=>{rounded(ctx,r.x,r.y,r.width,r.height,6,i===s.tab?'#202b34':'#131a20',THEME.border);if(i===s.tab){rounded(ctx,r.x,r.y,3,r.height,2,THEME.accent);}centralTabIcon(ctx,i,r.x+20,r.y+18,i===s.tab?THEME.accent:THEME.muted);ctx.fillStyle=i===s.tab?THEME.text:THEME.muted;ctx.font='12px Arial';ctx.textAlign='left';ctx.fillText(CENTRAL_TABS[i],r.x+39,r.y+23);if(i===2&&s.data?.unread)drawBadge(ctx,r.x+r.width-14,r.y+18,s.data.unread);if(i===0&&s.data?.workUnread)drawBadge(ctx,r.x+r.width-14,r.y+18,1);});
  ctx.fillStyle=THEME.muted;ctx.font='10px Arial';ctx.fillText('CONEXÃO: ESTÁVEL',x+16,y+h-17);ctx.fillStyle='#24b992';ctx.beginPath();ctx.arc(l.left-22,y+h-21,3.5,0,Math.PI*2);ctx.fill();
  if(s.tab===2){drawChat(ctx,s);return;}
  if(s.tab===1){const label='TRIX: '+formatTrix(s.data?.balance??0).replace(' Trix','');const pillWidth=Math.max(88,measureFieldText(label,'bold 12px Arial')+24),box={x:x+w-pillWidth-23,y:y+60,width:pillWidth,height:31};rounded(ctx,box.x,box.y,box.width,box.height,7,'#1c252e',THEME.border);ctx.fillStyle=THEME.muted;ctx.font='12px Arial';ctx.textAlign='left';ctx.fillText('TRIX:',box.x+12,box.y+20);ctx.fillStyle=THEME.text;ctx.font='bold 12px Arial';ctx.textAlign='right';ctx.fillText(label.slice(6),box.x+box.width-10,box.y+20);ctx.textAlign='left';return;}
  if(!s.data?.jobVisible)return;
  const c=l.card,done=s.data?.job==='completed',active=s.data?.job==='active';rounded(ctx,c.x,c.y,c.width,c.height,10,done?'#20262b':'#192229',THEME.border);
  ctx.fillStyle=done?'#87929a':THEME.text;ctx.font='bold 16px Arial';ctx.textAlign='left';ctx.fillText(done?'Relatório enviado':'Relatório 1.',c.x+20,c.y+(done?45:32));if(done)return;
  ctx.fillStyle=THEME.muted;ctx.font='13px Arial';ctx.textAlign='right';ctx.fillText(formatGameTime(s.data?.now??GAME_START).date,c.x+c.width-20,c.y+32);ctx.textAlign='left';
  if(active){for(const r of l.fields){ctx.fillStyle=THEME.muted;ctx.font='12px Arial';ctx.fillText(REPORT_LABELS[r.id],r.x,r.y-8);rounded(ctx,r.x,r.y,r.width,r.height,5,'#0e151b',s.invalid?.includes(r.id)?'#b55b68':THEME.border);drawFieldText(ctx,s.reportEditing[r.id],{...r,color:THEME.text,placeholder:{date:'dd/mm/aaaa',temperature:'°C',humidity:'%',wind:'km/h'}[r.id]});}button(ctx,l.submit,'ENVIAR RELATÓRIO',s.hover==='submit');}
  else button(ctx,l.start,'Começar vistoria',s.hover==='start-job');
}
function button(ctx,r,label,hover=false,disabled=false){rounded(ctx,r.x,r.y,r.width,r.height,6,disabled?'#2d3b40':hover?'#13c699':THEME.accent);ctx.fillStyle=disabled?'#8a9b9f':'#effff9';ctx.font='bold 13px Arial';ctx.textAlign='center';ctx.fillText(label,r.x+r.width/2,r.y+r.height/2+5);ctx.textAlign='left';}
function wrapped(text,width){const lines=[];for(const paragraph of text.split('\n')){let row='';for(const word of paragraph.split(' ')){const next=row?row+' '+word:word;if(row&&measureFieldText(next,CHAT_FONT)>width){lines.push(row);row=word;}else row=next;}lines.push(row);}return lines;}
function chatLayout(s){const l=centralLayout(s),maxBubbleWidth=Math.min(558,l.chat.width*.80);let top=l.chat.y-scrollFor(s),text='';const items=[];
  for(const message of s.data?.messages??[]){const lines=wrapped(message.text,maxBubbleWidth-30),bubbleWidth=Math.min(maxBubbleWidth,Math.max(72,...lines.map(line=>measureFieldText(line,CHAT_FONT)+30))),height=lines.length*LINE+24,x=message.kind==='operator'?l.chat.x+l.chat.width-bubbleWidth:l.chat.x;const item={message,lines,x,y:top,width:bubbleWidth,height,textStart:text.length};text+=lines.join('\n')+'\n\n';top+=height+29;if(message.attachment){item.attachment={id:message.id,x:l.chat.x,y:top,width:Math.min(380,l.chat.width),height:122};top+=140;}items.push(item);}
  const total=top-l.chat.y+scrollFor(s);return {items,text,total,maxScroll:Math.max(0,total-l.chat.height),view:l.chat.height};
}
function scrollFor(s){return Math.max(0,s.scroll??0);}
function drawChat(ctx,s){const l=centralLayout(s),{x,y,width:w,height:h}=s;ctx.fillStyle='#131b22';ctx.fillRect(l.left+1,y+39,l.cw-2,77);ctx.strokeStyle=THEME.border;ctx.beginPath();ctx.moveTo(l.left,y+116);ctx.lineTo(x+w,y+116);ctx.moveTo(l.left,y+h-76);ctx.lineTo(x+w,y+h-76);ctx.stroke();
  ctx.fillStyle='#202e38';ctx.beginPath();ctx.arc(l.left+39,y+76,20,0,Math.PI*2);ctx.fill();cube(ctx,l.left+39,y+76,22);ctx.fillStyle=THEME.text;ctx.font='bold 14px Arial';ctx.textAlign='left';ctx.fillText('ATENDENTE: CLARA // PESQUISA & CAMPO',l.left+72,y+71);ctx.fillStyle='#25bc98';ctx.beginPath();ctx.arc(l.left+75,y+91,3.5,0,Math.PI*2);ctx.fill();ctx.fillStyle=THEME.muted;ctx.font='11px Arial';ctx.fillText('ONLINE',l.left+85,y+95);
  const layout=chatLayout(s),selected=s.selection?{start:Math.min(s.selection.anchor,s.selection.focus),end:Math.max(s.selection.anchor,s.selection.focus)}:null;
  ctx.save();ctx.beginPath();ctx.rect(l.chat.x,l.chat.y,l.chat.width,l.chat.height);ctx.clip();
  for(const item of layout.items){rounded(ctx,item.x,item.y,item.width,item.height,15,item.message.kind==='operator'?'#163830':'#19232a');let offset=item.textStart;ctx.font=CHAT_FONT;item.lines.forEach((line,i)=>{if(selected){const a=Math.max(0,selected.start-offset),b=Math.min(line.length,selected.end-offset);if(b>a){ctx.fillStyle='#356b82';ctx.fillRect(item.x+15+measureFieldText(line.slice(0,a),CHAT_FONT),item.y+12+i*LINE,measureFieldText(line.slice(a,b),CHAT_FONT),LINE);}}ctx.fillStyle=THEME.text;ctx.textAlign='left';ctx.fillText(line,item.x+15,item.y+28+i*LINE);offset+=line.length+1;});ctx.font='10px Arial';ctx.fillStyle='#6e808c';ctx.fillText(formatGameTime(item.message.time).time,item.x,item.y+item.height+17);
    if(item.attachment){const r=item.attachment;rounded(ctx,r.x,r.y,r.width,r.height,9,'#19232a',THEME.border);rounded(ctx,r.x+16,r.y+15,34,34,5,'#24313b',THEME.border);ctx.strokeStyle=THEME.muted;ctx.lineWidth=1.4;ctx.strokeRect(r.x+25,r.y+25,16,13);ctx.beginPath();ctx.moveTo(r.x+33,r.y+23);ctx.lineTo(r.x+33,r.y+33);ctx.lineTo(r.x+29,r.y+29);ctx.moveTo(r.x+33,r.y+33);ctx.lineTo(r.x+37,r.y+29);ctx.stroke();ctx.font='bold 14px Arial';ctx.fillStyle=THEME.text;ctx.fillText('Clima_Ar.exe (v1.0)',r.x+64,r.y+29);ctx.font='12px Arial';ctx.fillStyle=THEME.muted;ctx.fillText('Módulo de Telemetria Atmosférica — 12.4 MB',r.x+64,r.y+49);button(ctx,{x:r.x+16,y:r.y+72,width:r.width-32,height:35},s.data?.installed?'INSTALADO':'BAIXAR UPDATE',s.hover==='download',s.data?.installed);}
  }ctx.restore();
  if(layout.maxScroll){const thumb=Math.max(24,l.chat.height*l.chat.height/layout.total);ctx.fillStyle='#394954';ctx.fillRect(x+w-8,l.chat.y+Math.min(1,scrollFor(s)/layout.maxScroll)*(l.chat.height-thumb),2,thumb);}
  const hasReplies=!!s.data?.replyOptions?.length;
  rounded(ctx,l.message.x,l.message.y,l.message.width,l.message.height,7,'#1a242c',stateMenuBorder(s));
  ctx.fillStyle=hasReplies?THEME.muted:'#53616c';ctx.font=CHAT_FONT;ctx.textAlign='left';ctx.fillText('Digite uma mensagem...',l.message.x+13,l.message.y+25);
  ctx.fillStyle=hasReplies?(s.hover==='send'?THEME.accent:'#7c8e99'):'#53616c';const sx=l.message.x+l.message.width-26,sy=l.message.y+19;ctx.beginPath();ctx.moveTo(sx-7,sy-8);ctx.lineTo(sx+10,sy);ctx.lineTo(sx-7,sy+8);ctx.lineTo(sx-3,sy);ctx.closePath();ctx.fill();
  const options=centralReplyRects(s);if(options.length){const top=options[0].y;rounded(ctx,l.message.x,top-5,l.message.width,options.length*44+6,8,'#19242d',THEME.border);for(const option of options){if(s.hover==='reply:'+option.id)rounded(ctx,option.x+4,option.y,option.width-8,option.height,5,'#294438');ctx.fillStyle=THEME.text;ctx.font=CHAT_FONT;ctx.textAlign='left';ctx.fillText(option.text,option.x+16,option.y+25);}}

}
export function centralAttachmentRects(s){return chatLayout(s).items.filter(item=>item.attachment).map(({attachment:r})=>({...r,x:r.x+16,y:r.y+72,width:r.width-32,height:35}));}
export function centralTextLayout(s){const layout=chatLayout(s),lines=[];for(const item of layout.items){let start=item.textStart;for(let i=0;i<item.lines.length;i++){const text=item.lines[i];lines.push({text,start,end:start+text.length,x:item.x+15,y:item.y+28+i*LINE});start+=text.length+1;}}return {text:layout.text,lines};}
export function centralTextIndex(s,x,y){const layout=centralTextLayout(s),l=centralLayout(s);if(!layout.lines.length)return 0;y=clamp(y,l.chat.y,l.chat.y+l.chat.height);const line=layout.lines.reduce((best,line)=>Math.abs(y-(line.y-6))<Math.abs(y-(best.y-6))?line:best);let previous=0,index=0;for(const char of line.text){const next=measureFieldText(line.text.slice(0,index+char.length),CHAT_FONT);if(x-line.x<(previous+next)/2)break;previous=next;index+=char.length;}return line.start+index;}

function stateMenuBorder(s){return s.replyMenuOpen?THEME.accent:THEME.border;}
export function centralReplyRects(s){if(!s.replyMenuOpen||s.tab!==2)return [];const l=centralLayout(s),options=s.data?.replyOptions??[];return options.map((option,index)=>({...option,x:l.message.x,y:l.message.y-options.length*44-8+index*44,width:l.message.width,height:40}));}
