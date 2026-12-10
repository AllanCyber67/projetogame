// Canvas fields share the native input's value and selection. Pointer hit tests,
// highlighting and caret drawing all use the same measured font advances.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
let measureContext;
export function measureFieldText(text,font){
  if(measureContext===undefined)measureContext=typeof document!=="undefined"?document.createElement("canvas").getContext("2d"):null;
  if(measureContext){measureContext.font=font;return measureContext.measureText(text).width;}
  return text.length*(parseFloat(font)||15)*.55;
}
export function createTextField({font="15px Arial, sans-serif",width=638,measure=text=>measureFieldText(text,font)}={}){
  let value="",anchor=0,focus=0,focused=false,dragging=false,scroll=0,revision=0,editor=null;
  const range=()=>({start:Math.min(anchor,focus),end:Math.max(anchor,focus),direction:focus<anchor?"backward":"forward"});
  function reveal(){const x=measure(value.slice(0,focus));scroll=clamp(scroll,0,Math.max(0,measure(value)-width+2));if(x<scroll)scroll=x;else if(x>scroll+width-2)scroll=x-width+2;}
  function position(x){
    const target=x+scroll,positions=[0];let length=0;for(const char of value){length+=char.length;positions.push(length);}
    let lo=0,hi=positions.length-1;while(lo<hi){const mid=Math.floor((lo+hi)/2);if(measure(value.slice(0,positions[mid]))<target)lo=mid+1;else hi=mid;}
    const right=positions[lo],left=positions[Math.max(0,lo-1)],l=measure(value.slice(0,left)),r=measure(value.slice(0,right));return target-l<r-target?left:right;
  }
  const api={
    get value(){return value;},get focused(){return focused;},get revision(){return revision;},
    get state(){return {value,anchor,focus,...range(),focused,scroll,font};},
    setEditor(value){editor=value;},focus(){focused=true;reveal();const r=range();editor?.focus(value,r.start,r.end,r.direction);revision++;},
    setValue(text,start=String(text).length,end=start,direction="none"){
      value=String(text);start=clamp(start??value.length,0,value.length);end=clamp(end??start,0,value.length);
      anchor=direction==="backward"?end:start;focus=direction==="backward"?start:end;reveal();revision++;
    },
    syncSelection(start,end=start,direction="none"){
      const a=clamp(start??value.length,0,value.length),b=clamp(end??a,0,value.length),nextAnchor=direction==="backward"?b:a,nextFocus=direction==="backward"?a:b;
      if(anchor!==nextAnchor||focus!==nextFocus){anchor=nextAnchor;focus=nextFocus;reveal();revision++;}
    },
    down(x){anchor=focus=position(x);focused=true;dragging=true;revision++;},
    move(x){if(!dragging)return;focused=true;focus=position(x);reveal();revision++;},
    up(x){if(!dragging)return;focus=position(x);dragging=false;focused=true;reveal();const r=range();editor?.focus(value,r.start,r.end,r.direction);revision++;},
    blur(){if(focused){focused=false;editor?.blur();revision++;}},
    cancel(){dragging=false;api.blur();},
  };return api;
}

export function bindTextField(field,{label,inputMode="text",onEdit,onEnter,onEscape,onTab,multiline=false}){
  const input=document.createElement(multiline?"textarea":"input");if(!multiline)input.type="text";input.inputMode=inputMode;input.autocomplete="off";input.setAttribute("aria-label",label);
  Object.assign(input.style,{position:"fixed",left:"0",bottom:"0",width:"1px",height:"1px",opacity:"0",pointerEvents:"none"});document.body.append(input);
  const sync=()=>field.syncSelection(input.selectionStart,input.selectionEnd,input.selectionDirection);
  input.addEventListener("input",()=>onEdit(input.value,input.selectionStart,input.selectionEnd,input.selectionDirection));
  input.addEventListener("blur",()=>field.blur());
  input.addEventListener("select",sync);input.addEventListener("keyup",sync);
  const selectionChanged=()=>{if(document.activeElement===input)sync();};document.addEventListener("selectionchange",selectionChanged);
  if(multiline)input.wrap="off";
  input.dispose=()=>{document.removeEventListener("selectionchange",selectionChanged);input.remove();field.setEditor(null);};
  input.addEventListener("keydown",event=>{event.stopPropagation();if(event.key==="Tab"&&onTab){event.preventDefault();onTab(event.shiftKey);return;}if(multiline&&["ArrowUp","ArrowDown"].includes(event.key)&&!event.ctrlKey&&!event.metaKey&&field.moveVertical){event.preventDefault();field.moveVertical(event.key==="ArrowUp"?-1:1,event.shiftKey);return;}if(multiline&&(event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="s"){event.preventDefault();return;}if(event.key==="Enter"&&!multiline){event.preventDefault();onEnter();}else if(event.key==="Escape"){event.preventDefault();onEscape();}else setTimeout(sync,0);});
  field.setEditor({focus(value,start,end,direction){if(input.value!==value)input.value=value;input.focus({preventScroll:true});input.setSelectionRange(start,end,direction);},blur(){input.blur();}});
  return input;
}

export function drawFieldText(ctx,state,{x,y,width,height,padding=13,color="#233c32",placeholder="",placeholderColor="#8b9c92"}){
  ctx.save();ctx.beginPath();ctx.rect(x+padding-1,y+3,width-padding*2+2,height-6);ctx.clip();ctx.font=state.font;ctx.textAlign="left";
  const origin=x+padding-state.scroll,baseline=y+height/2+6;
  const measure=text=>ctx.measureText(text)?.width??measureFieldText(text,state.font);
  if(state.focused&&state.end>state.start){ctx.fillStyle="#3578a6";const a=measure(state.value.slice(0,state.start)),b=measure(state.value.slice(0,state.end));ctx.fillRect(origin+a,y+height/2-10,b-a,20);}
  ctx.fillStyle=state.value?color:placeholderColor;ctx.fillText(state.value||placeholder,origin,baseline);
  if(state.focused&&state.start===state.end){ctx.fillStyle=color;ctx.fillRect(origin+measure(state.value.slice(0,state.focus)),y+height/2-10,1,20);}
  ctx.restore();
}
