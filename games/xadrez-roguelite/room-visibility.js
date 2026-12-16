// Interior/exterior regions share floor connectivity, but never reveal across their boundary.
export function roomVisibility(cells,darkCells,pieces){const floor=new Set(cells),dark=new Set((darkCells??[]).filter(at=>floor.has(at)));if(!dark.size)return {visible:new Set(cells),hidden:new Set(),regions:[cells]};const unseen=new Set(cells),regions=[],visible=new Set(),exterior=cells.filter(at=>!dark.has(at)),allies=new Set(pieces.filter(p=>p.color==='w').map(p=>p.square));if(exterior.length){regions.push(exterior);for(const at of exterior)unseen.delete(at);if(exterior.some(at=>allies.has(at)))for(const at of exterior)visible.add(at);}while(unseen.size){const start=unseen.values().next().value,inside=dark.has(start),queue=[start],region=[];unseen.delete(start);for(let i=0;i<queue.length;i++){const at=queue[i];region.push(at);const file='abcdefgh'.indexOf(at[0]),rank=Number(at[1]);for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const f=file+dx,r=rank+dy;if(f<0||f>7||r<1||r>8)continue;const next='abcdefgh'[f]+r;if(floor.has(next)&&unseen.has(next)&&dark.has(next)===inside){unseen.delete(next);queue.push(next);}}}regions.push(region);if(region.some(at=>allies.has(at)))for(const at of region)visible.add(at);}return {visible,hidden:new Set(cells.filter(at=>!visible.has(at))),regions};}
// A single opaque surface hides internal grid lines and the field's exposed dirt trim.
export const FOG_COLOR='#15291f';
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
export function createFogLayer(board){
 const canvas=document.createElement('canvas');canvas.className='room-fog';canvas.setAttribute('aria-hidden','true');board.append(canvas);
 return {paint(cells,visible,files,rows){
  const rects=fogRects(cells,visible,files,rows);board.dataset.fogged=String(rects.length);canvas.hidden=!rects.length;if(!rects.length)return;
  const width=files.length*96,height=rows*96;
  canvas.width=width+16;canvas.height=height+16;
  canvas.style.left=(-8/width*100)+'%';canvas.style.top=(-8/height*100)+'%';
  canvas.style.width=((width+16)/width*100)+'%';canvas.style.height=((height+16)/height*100)+'%';
  const c=canvas.getContext('2d');c.fillStyle=FOG_COLOR;
  for(const r of rects)c.fillRect(r.x,r.y,r.width,r.height);
 }};
}
