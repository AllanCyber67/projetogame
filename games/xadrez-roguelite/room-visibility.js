// Each room has two visibility zones: all marked dark floor and all exterior floor.
export function roomVisibility(cells,darkCells,pieces){
 const floor=new Set(cells),dark=new Set((darkCells??[]).filter(at=>floor.has(at)));
 if(!dark.size)return {visible:new Set(cells),hidden:new Set(),regions:[cells]};
 const regions=[cells.filter(at=>!dark.has(at)),cells.filter(at=>dark.has(at))].filter(region=>region.length);
 const allies=new Set(pieces.filter(p=>p.color==='w').map(p=>p.square)),visible=new Set();
 for(const region of regions)if(region.some(at=>allies.has(at)))for(const at of region)visible.add(at);
 return {visible,hidden:new Set(cells.filter(at=>!visible.has(at))),regions};
}
// A single opaque surface hides internal grid lines and the field's exposed dirt trim.
export const FOG_COLOR='#102219';
export function fogRects(cells,visible,files,rows){
 const floor=new Set(cells),unit=96,pad=8,edge=6;
 return cells.filter(at=>!visible.has(at)).map(at=>{
  const file=files.indexOf(at[0]),rank=Number(at[1]),x=pad+file*unit,y=pad+(rows-rank)*unit;
  const left=floor.has(String.fromCharCode(at.charCodeAt(0)-1)+rank)?0:edge;
  const right=floor.has(String.fromCharCode(at.charCodeAt(0)+1)+rank)?0:edge;
  const top=floor.has(at[0]+(rank+1))?0:edge;
  const bottom=floor.has(at[0]+(rank-1))?0:edge;
  return {x:x-left,y:y-top,width:unit+left+right,height:unit+top+bottom};
 });
}
export function createFogLayer(board,{reduced=false}={}){
 const canvas=document.createElement('canvas');canvas.className='room-fog';canvas.setAttribute('aria-hidden','true');board.append(canvas);
 let context=null,layout='',target=new Map(),current=new Map(),frame=null;
 function cancel(){if(frame!==null)cancelAnimationFrame(frame);frame=null;}
 function draw(rects){
  const c=canvas.getContext('2d');c.clearRect(0,0,canvas.width,canvas.height);c.fillStyle=FOG_COLOR;let painted=false;
  for(const [at,r] of rects){const alpha=current.get(at)??0;if(alpha<=0)continue;painted=true;c.globalAlpha=alpha;
   c.fillRect(r.x,r.y,r.width,r.height);
  }
  c.globalAlpha=1;canvas.hidden=!painted;
 }
 return {paint(cells,visible,files,rows,{animate=true,context:nextContext=null}={}){
  const nextLayout=files+':'+rows+':'+cells.join(','),reset=context!==nextContext||layout!==nextLayout;
  const next=new Map(cells.map(at=>[at,visible.has(at)?0:1])),rects=new Map(fogRects(cells,new Set(),files,rows).map((r,i)=>[cells[i],r]));
  const revealed=new Set(reset?[]:cells.filter(at=>target.get(at)===1&&next.get(at)===0));
  board.dataset.fogged=String(cells.filter(at=>next.get(at)).length);
  if(!reset&&cells.every(at=>target.get(at)===next.get(at)))return {revealed};
  cancel();context=nextContext;layout=nextLayout;target=next;
  const width=files.length*96,height=rows*96;
  canvas.width=width+16;canvas.height=height+16;
  canvas.style.left=(-8/width*100)+'%';canvas.style.top=(-8/height*100)+'%';
  canvas.style.width=((width+16)/width*100)+'%';canvas.style.height=((height+16)/height*100)+'%';
  if(reset||reduced||!animate){current=new Map(target);canvas.dataset.transition='false';draw(rects);return {revealed:new Set()};}
  const from=new Map(current),start=performance.now(),duration=560;canvas.dataset.transition='true';
  function tick(now){const t=Math.min(1,(now-start)/duration),eased=t*t*(3-2*t);
   for(const at of cells)current.set(at,(from.get(at)??target.get(at))+(target.get(at)-(from.get(at)??target.get(at)))*eased);
   draw(rects);if(t<1)frame=requestAnimationFrame(tick);else{frame=null;canvas.dataset.transition='false';}
  }
  draw(rects);frame=requestAnimationFrame(tick);return {revealed};
 },clear(){cancel();context=null;layout='';target.clear();current.clear();canvas.hidden=true;}};
}
