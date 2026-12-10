import {WORKAREA_HEIGHT} from "./desktop-metrics.js";
export const DESKTOP_GRID=Object.freeze({width:1024,height:WORKAREA_HEIGHT,margin:8,cellWidth:96,cellHeight:96,iconWidth:88,iconHeight:84,columns:10,rows:6});
const APPS=[{id:"trash",label:"Lixeira"},{id:"macronet",label:"macronet"},{id:"central",label:"CENTRAL.exe"},{id:"cmd",label:"CMD"}];
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));

export function createIconLayout(saved=[],onSave=()=>{}) {
  const grid=DESKTOP_GRID;
  const icons=APPS.map(app=>({...app,column:-1,row:-1}));
  let selected=null,drag=null,revision=0;
  const point=icon=>({x:grid.margin+icon.column*grid.cellWidth,y:grid.margin+icon.row*grid.cellHeight});
  function freeCell(column,row,id) {
    const cells=[];
    for(let y=0;y<grid.rows;y++)for(let x=0;x<grid.columns;x++) {
      if(icons.some(icon=>icon.id!==id&&icon.column===x&&icon.row===y))continue;
      cells.push({column:x,row:y,distance:(x-column)**2+(y-row)**2});
    }
    cells.sort((a,b)=>a.distance-b.distance||a.row-b.row||a.column-b.column);
    return cells[0];
  }
  icons.forEach((icon,index)=>{
    const item=Array.isArray(saved)?saved.find(item=>item?.id===icon.id):null;
    const valid=item&&Number.isInteger(item.column)&&Number.isInteger(item.row);
    const cell=freeCell(valid?clamp(item.column,0,grid.columns-1):0,valid?clamp(item.row,0,grid.rows-1):index,icon.id);
    icon.column=cell.column;icon.row=cell.row;
  });
  return {
    addApp(app){if(icons.some(icon=>icon.id===app.id))return false;
      const item=Array.isArray(saved)?saved.find(item=>item?.id===app.id):null;
      const cell=freeCell(Number.isInteger(item?.column)?clamp(item.column,0,grid.columns-1):0,Number.isInteger(item?.row)?clamp(item.row,0,grid.rows-1):icons.length,app.id);
      if(!cell)return false;icons.push({...app,...cell});revision++;onSave(icons.map(({id,column,row})=>({id,column,row})));return true;
    },
    updateApp(id,changes){const icon=icons.find(i=>i.id===id);if(!icon)return false;Object.assign(icon,changes);revision++;return true;},
    removeApp(id){const index=icons.findIndex(i=>i.id===id);if(index<0)return false;icons.splice(index,1);if(selected===id)selected=null;if(drag?.id===id)drag=null;revision++;onSave(icons.map(({id,column,row})=>({id,column,row})));return true;},
    place(id,x,y){const icon=icons.find(i=>i.id===id);if(!icon)return;const cell=freeCell(clamp(Math.round((x-grid.margin)/grid.cellWidth),0,grid.columns-1),clamp(Math.round((y-grid.margin)/grid.cellHeight),0,grid.rows-1),id);if(cell)Object.assign(icon,cell);revision++;onSave(icons.map(({id,column,row})=>({id,column,row})));},
    get revision(){return revision;},
    get dragging(){return !!drag?.moving;},
    get icons(){return icons.map(icon=>({...icon,...(drag?.id===icon.id&&drag.moving?drag.position:point(icon)),selected:icon.id===selected}));},
    snapshot(){return icons.map(({id,column,row})=>({id,column,row}));},
    down(x,y) {
      const icon=icons.find(icon=>{const p=point(icon);return x>=p.x&&x<p.x+grid.iconWidth&&y>=p.y&&y<p.y+grid.iconHeight;});
      selected=icon?.id??null;drag=null;revision++;
      if(icon){const p=point(icon);drag={id:icon.id,start:{x,y},offset:{x:x-p.x,y:y-p.y},position:p,moving:false};}
    },
    move(x,y) {
      if(!drag)return;
      if(!drag.moving&&Math.hypot(x-drag.start.x,y-drag.start.y)<5)return;
      const position={x:clamp(x-drag.offset.x,grid.margin,grid.width-grid.margin-grid.iconWidth),y:clamp(y-drag.offset.y,grid.margin,grid.height-grid.margin-grid.iconHeight)};
      if(drag.moving&&position.x===drag.position.x&&position.y===drag.position.y)return;
      drag.moving=true;drag.position=position;revision++;
    },
    up() {
      if(drag?.moving) {
        const icon=icons.find(icon=>icon.id===drag.id);
        const column=clamp(Math.round((drag.position.x-grid.margin)/grid.cellWidth),0,grid.columns-1);
        const row=clamp(Math.round((drag.position.y-grid.margin)/grid.cellHeight),0,grid.rows-1);
        const cell=freeCell(column,row,icon.id);icon.column=cell.column;icon.row=cell.row;
        onSave(icons.map(({id,column,row})=>({id,column,row})));
      }
      drag=null;revision++;
    },
    cancel(){drag=null;revision++;},
  };
}
