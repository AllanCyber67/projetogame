import {measureFieldText} from './text-field.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function createTextDocument({width=610,height=305,font='15px monospace',lineHeight=22}={}){
  let value='',anchor=0,focus=0,focused=false,drag=false,scroll=0,revision=0,editor=null,cachedValue=null,cachedRows=[];
  const measure=text=>measureFieldText(text,font);
  function rows(){if(cachedValue===value)return cachedRows;const result=[];let start=0,text='';for(let i=0;i<value.length;){const char=String.fromCodePoint(value.codePointAt(i));if(char==='\n'){result.push({start,end:i,text});i++;start=i;text='';}else if(text&&measure(text+char)>width){result.push({start,end:i,text});start=i;text='';}else{text+=char;i+=char.length;}}result.push({start,end:value.length,text});cachedValue=value;cachedRows=result;return result;}
  function caret(){const lines=rows();let row=lines.findIndex((r,i)=>focus>=r.start&&(focus<r.end||focus===r.end&&(i===lines.length-1||lines[i+1].start>focus)));if(row<0)row=lines.length-1;return {row,x:measure(value.slice(lines[row].start,focus))};}
  function reveal(){const {row}=caret();scroll=clamp(scroll,0,Math.max(0,rows().length*lineHeight-height));const y=row*lineHeight;if(y<scroll)scroll=y;else if(y+lineHeight>scroll+height)scroll=y+lineHeight-height;}
  function indexAt(x,y){const lines=rows(),row=clamp(Math.floor((y+scroll)/lineHeight),0,lines.length-1),line=lines[row];let previous=0,index=line.start;for(const char of line.text){const next=measure(value.slice(line.start,index+char.length));if(x<(previous+next)/2)return index;previous=next;index+=char.length;}return line.end;}
  const api={get value(){return value;},get revision(){return revision;},get state(){return {value,anchor,focus,start:Math.min(anchor,focus),end:Math.max(anchor,focus),direction:focus<anchor?'backward':'forward',focused,scroll,font,lineHeight,rows:rows(),caret:caret(),width,height};},
    setEditor(value){editor=value;},setValue(text,start=String(text).length,end=start,direction='none'){value=String(text);api.syncSelection(start,end,direction);revision++;},
    syncSelection(start,end=start,direction='none'){start=clamp(start??value.length,0,value.length);end=clamp(end??start,0,value.length);anchor=direction==='backward'?end:start;focus=direction==='backward'?start:end;reveal();revision++;},
    down(x,y){anchor=focus=indexAt(x,y);focused=drag=true;revision++;},move(x,y){if(drag){focus=indexAt(x,y);reveal();revision++;}},up(x,y){if(!drag)return;focus=indexAt(x,y);drag=false;reveal();editor?.focus(value,Math.min(anchor,focus),Math.max(anchor,focus),focus<anchor?'backward':'forward');revision++;},
    moveVertical(delta,extend=false){const c=caret();focus=indexAt(c.x,(c.row+delta)*lineHeight-scroll+1);if(!extend)anchor=focus;reveal();editor?.focus(value,Math.min(anchor,focus),Math.max(anchor,focus),focus<anchor?"backward":"forward");revision++;},
    wheel(delta){scroll=clamp(scroll+delta,0,Math.max(0,rows().length*lineHeight-height));revision++;return true;},blur(){if(focused){focused=false;editor?.blur();revision++;}},cancel(){drag=false;api.blur();},
  };return api;
}
export function drawTextDocument(ctx,state,x,y){
  ctx.save();ctx.beginPath();ctx.rect(x,y,state.width,state.height);ctx.clip();ctx.font=state.font;ctx.textAlign='left';
  state.rows.forEach((row,i)=>{const top=y+i*state.lineHeight-state.scroll;if(top+state.lineHeight<y||top>y+state.height)return;
    const start=Math.max(state.start,row.start),end=Math.min(state.end,row.end);if(state.focused&&state.end>state.start&&state.end>=row.start&&state.start<=row.end){const a=ctx.measureText(state.value.slice(row.start,start))?.width??0,b=ctx.measureText(state.value.slice(row.start,Math.max(start,end)))?.width??0;ctx.fillStyle='#3474ab';ctx.fillRect(x+a,top,Math.max(b-a,state.end>row.end?6:0),state.lineHeight);}
    ctx.fillStyle='#e5ecef';ctx.fillText(row.text,x,top+17);
  });
  if(state.focused&&state.start===state.end){ctx.fillStyle='#fff';ctx.fillRect(x+state.caret.x,y+state.caret.row*state.lineHeight-state.scroll,1,state.lineHeight-2);}ctx.restore();
}
