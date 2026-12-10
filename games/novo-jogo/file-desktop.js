import {WORKAREA_HEIGHT} from "./desktop-metrics.js";
import {createFileSystem} from './desktop-files.js';
import {createCentralWindow,drawWindowFrame} from './central-window.js';
import {createTextField,bindTextField,drawFieldText} from './text-field.js';
import {createTextDocument,drawTextDocument} from './text-document.js';
const inside=(x,y,r)=>x>=r.x&&x<r.x+r.width&&y>=r.y&&y<r.y+r.height;
const clipName=(name,length=16)=>name.length>length?name.slice(0,length-1)+'…':name;
export function drawFileIcon(ctx,type,x,y){
  ctx.lineWidth=1;
  if(type==='folder'){
    ctx.fillStyle='#b98a2e';ctx.fillRect(x+1,y+6,15,9);ctx.fillRect(x+1,y+12,35,24);ctx.fillStyle='#e8bb57';ctx.fillRect(x+3,y+8,13,7);ctx.fillStyle='#f1cc75';ctx.fillRect(x+2,y+16,34,21);ctx.strokeStyle='#9d7629';ctx.strokeRect(x+2.5,y+16.5,33,20);
  }else{
    ctx.fillStyle='#e2e8ed';ctx.fillRect(x+5,y+3,25,34);ctx.fillStyle='#abbcc9';ctx.fillRect(x+23,y+3,7,7);ctx.fillStyle='#598296';for(let i=0;i<4;i++)ctx.fillRect(x+10,y+14+i*5,15,1);ctx.fillStyle='#264c68';ctx.font='bold 8px monospace';ctx.textAlign='left';ctx.fillText('TXT',x+10,y+34);
  }
}
export function createFileDesktop({layout,storage=null,onOpen=()=>{},onChange=()=>{}}){
  const fs=createFileSystem(storage),windows=new Map(),nameField=createTextField({width:336});
  let revision=0,menu=null,dialog=null,press=null,pointer={x:0,y:0},drag=null,errorToast='',surfaces=()=>[];
  const idFor=id=>'file:'+id;
  function sync(){
    const roots=fs.list();for(const icon of layout.icons)if(icon.id.startsWith('file:')&&!roots.some(item=>idFor(item.id)===icon.id))layout.removeApp(icon.id);
    for(const item of roots){const id=idFor(item.id),existing=layout.icons.find(i=>i.id===id);if(!existing)layout.addApp({id,label:item.name,type:item.type});else if(existing.label!==item.name||existing.type!==item.type)layout.updateApp(id,{label:item.name,type:item.type});}
    for(const [id,window] of windows){if(!fs.get(id)){window.dispose();windows.delete(id);}else if(window.folderId!==null&&!fs.get(window.folderId))window.close();}revision++;onChange();
  }
  fs.subscribe(sync);sync();
  function open(id){const item=fs.get(id);if(!item)return;let app=windows.get(id);if(!app){app=createFileWindow(id);windows.set(id,app);}app.open();onOpen(idFor(id));revision++;}
  function entryAt(x,y){return surfaces().find(entry=>entry.app.state.open&&!entry.app.state.minimized&&inside(x,y,entry.app.state));}
  function targetAt(x,y,movingId){
    if(y>=WORKAREA_HEIGHT)return {blocked:true};
    const entry=entryAt(x,y);
    if(entry){if(!entry.id.startsWith('file:')||entry.app.kind!=='folder')return {blocked:true};const s=entry.app.state;if(y<s.y+86)return {blocked:true};const child=entry.app.itemAt(x,y);return {parent:child?.type==='folder'&&child.id!==movingId?child.id:entry.app.folderId};}
    const icon=layout.icons.find(icon=>icon.id!==idFor(movingId)&&inside(x,y,{...icon,width:88,height:84}));
    if(icon?.type==='folder')return {parent:icon.id.slice(5)};
    return y<WORKAREA_HEIGHT?{parent:null}:{blocked:true};
  }
  function drop(id,x,y){const target=targetAt(x,y,id);if(target.blocked)return false;try{const moved=fs.move(id,target.parent);if(moved&&target.parent===null)layout.place(idFor(id),x-44,y-32);errorToast='';return moved;}catch(error){errorToast=error.message;revision++;return false;}}
  function itemMenu(item,x,y){return {x,y,width:232,rows:[{id:'rename',label:'Renomear',itemId:item.id},{id:'delete',label:'Deletar',itemId:item.id,disabled:!fs.canDelete(item.id)}],hint:fs.canDelete(item.id)?'':'Esvazie a pasta para deletar.'};}
  function showMenu(next){next.origin={x:next.x,y:next.y};next.height=next.rows.length*32+12+(next.hint?28:0);next.x=Math.max(0,Math.min(1024-next.width,next.x));next.y=Math.max(0,Math.min(WORKAREA_HEIGHT-next.height,next.y));menu=next;press=null;revision++;}
  function menuRow(x,y){if(!menu||!inside(x,y,menu)||y<menu.y+6)return null;return menu.rows[Math.floor((y-menu.y-6)/32)]??null;}
  function beginName(action,item=null,parent=null,position=pointer){
    errorToast='';dialog={action,itemId:item?.id??null,type:item?.type??action,parent,position:{...position},error:''};menu=null;press=null;
    const text=item?.name??'';nameField.setValue(text);nameField.down(0);nameField.move(9999);nameField.up(9999);revision++;
  }
  function submit(){if(!dialog)return false;try{if(dialog.action==='rename')fs.rename(dialog.itemId,nameField.value);else{const item=fs.create(dialog.type,nameField.value,dialog.parent);if(dialog.parent===null)layout.place(idFor(item.id),dialog.position.x-44,dialog.position.y-32);}dialog=null;nameField.blur();revision++;return true;}catch(error){dialog.error=error.message;revision++;return false;}}
  function closeDialog(){dialog=null;nameField.cancel();revision++;}
  if(typeof document!=='undefined')bindTextField(nameField,{label:'Nome da pasta ou arquivo TXT',onEdit:(value,start,end,direction)=>{nameField.setValue(value,start,end,direction);if(dialog)dialog.error='';revision++;},onEnter:submit,onEscape:closeDialog});
  function createFileWindow(initialId){
    const kind=fs.get(initialId).type,base=createCentralWindow({x:170+windows.size%4*20,y:58+windows.size%4*16,width:680,height:456});
    const text=kind==='txt'?createTextDocument({width:644,height:356}):null;
    let input=null,folderId=kind==='folder'?initialId:null,pending=null,selected=null,lastClick=null,scroll=0,localRevision=0;
    const list=()=>fs.list(folderId),bounds=()=>{const s=base.state;return {x:s.x+18,y:s.y+94,width:s.width-36,height:s.height-122};};
    function icons(){const s=base.state,cols=6;return list().map((item,i)=>({...item,x:s.x+14+(i%cols)*104,y:s.y+94+Math.floor(i/cols)*96-scroll,width:96,height:84}));}
    function itemAt(x,y){if(!inside(x,y,bounds()))return null;return icons().find(item=>inside(x,y,item))??null;}
    function blur(){text?.blur();}
    function navigate(id){folderId=id;selected=null;scroll=0;lastClick=null;localRevision++;}
    const app={kind,get folderId(){return kind==='folder'?folderId:null;},get state(){const item=fs.get(kind==='folder'?folderId:initialId);return {...base.state,title:item?.name??'Área de trabalho',kind,items:kind==='folder'?icons():[],selected,scroll,document:text?.state,folderId,bounds:bounds()};},get revision(){return base.revision+localRevision+fs.revision+(text?.revision??0);},itemAt,select(id){selected=id;localRevision++;},
      open(){if(kind==='folder')navigate(initialId);else if(!base.state.open)text.setValue(fs.get(initialId)?.content??'',0);base.open();},
      close(){base.close();blur();},toggleTask(){base.toggleTask();blur();},
      down(x,y){const s=base.state;if(!s.open||s.minimized||!inside(x,y,s))return false;if(y<s.y+38)return base.down(x,y);
        if(kind==='txt'){if(x>=s.x+18&&x<s.x+s.width-18&&y>=s.y+56&&y<s.y+s.height-44){pending={type:'text'};text.down(x-s.x-18,y-s.y-56);}else blur();return true;}
        const item=itemAt(x,y);selected=item?.id??null;pending={type:y<s.y+86&&x<s.x+100?'back':'icon',item,x,y};localRevision++;return true;
      },
      move(x,y){base.move(x,y);if(pending?.type==='text'){const s=base.state;text.move(x-s.x-18,y-s.y-56);}if(pending?.type==='icon'&&pending.item&&Math.hypot(x-pending.x,y-pending.y)>5){drag={id:pending.item.id,type:pending.item.type,name:pending.item.name,x,y};localRevision++;revision++;}},
      up(x,y){if(!pending){base.up(x,y);if(!base.state.open||base.state.minimized)blur();return;}const p=pending;pending=null;
        if(p.type==='text'){const s=base.state;text.up(x-s.x-18,y-s.y-56);return;}
        if(drag){drop(drag.id,x,y);drag=null;lastClick=null;localRevision++;revision++;return;}
        if(Math.hypot(x-p.x,y-p.y)>5)return;
        if(p.type==='back'){if(folderId!==null)navigate(fs.get(folderId)?.parent??null);return;}
        if(p.item&&itemAt(x,y)?.id===p.item.id){const now=typeof performance!=='undefined'?performance.now():Date.now();if(lastClick?.id===p.item.id&&now-lastClick.time<450){if(p.item.type==='folder')navigate(p.item.id);else open(p.item.id);lastClick=null;}else lastClick={id:p.item.id,time:now};}
      },
      wheel(delta){if(kind==='txt')return text.wheel(delta);scroll=Math.max(0,Math.min(Math.max(0,Math.ceil(list().length/6)*96-bounds().height),scroll+delta));localRevision++;return true;},
      dispose(){app.close();input?.dispose?.();},
      blur,cancel(){pending=null;drag=null;lastClick=null;base.cancel();text?.cancel();localRevision++;revision++;},
    };
    if(text&&typeof document!=='undefined')input=bindTextField(text,{label:'Conteúdo de '+fs.get(initialId).name,multiline:true,onEdit:(value,start,end,direction)=>{text.setValue(value,start,end,direction);fs.write(initialId,value);},onEnter:()=>{},onEscape:()=>text.blur()});
    app.textDocument=text;return app;
  }
  const api={fs,nameField,open,submit,beginName,drop,
    get state(){return {menu:menu?{...menu,rows:menu.rows.map(row=>({...row}))}:null,dialog:dialog?{...dialog}:null,error:errorToast};},
    get revision(){return revision+nameField.revision;},setSurfaces(value){surfaces=value;},
    entries(){return [...windows].map(([id,app])=>({id:idFor(id),label:app.state.title,app,draw:drawFileWindow}));},
    isFile(id){return id?.startsWith('file:')&&!!fs.get(id.slice(5));},
    context(x,y){if(dialog)return true;if(y>=WORKAREA_HEIGHT){menu=null;revision++;return false;}errorToast='';menu=null;const entry=entryAt(x,y);
      if(entry){if(entry.app.kind!=='folder'||y<entry.app.state.y+86){revision++;return false;}onOpen(entry.id);const item=entry.app.itemAt(x,y);entry.app.select(item?.id??null);showMenu(item?itemMenu(item,x,y):{x,y,width:232,parent:entry.app.folderId,rows:[{id:'folder',label:'Criar pasta'},{id:'txt',label:'Criar TXT'}]});return true;}
      if(y>=WORKAREA_HEIGHT){revision++;return false;}const icon=layout.icons.find(icon=>inside(x,y,{...icon,width:88,height:84}));
      layout.down(x,y);layout.cancel();
      if(icon){if(!api.isFile(icon.id)){revision++;return false;}showMenu(itemMenu(fs.get(icon.id.slice(5)),x,y));}
      else showMenu({x,y,width:232,parent:null,rows:[{id:'folder',label:'Criar pasta'},{id:'txt',label:'Criar TXT'}]});return true;
    },
    downOverlay(x,y){pointer={x,y};
      if(dialog){const field={x:344,y:258,width:336,height:42};press={id:inside(x,y,field)?'field':inside(x,y,{x:344,y:342,width:154,height:38})?'confirm':inside(x,y,{x:526,y:342,width:154,height:38})?'cancel':'body'};if(press.id==='field')nameField.down(x-field.x-13);return true;}
      if(menu){const row=menuRow(x,y);if(row){press={id:row.id,row,menu:{...menu}};return true;}menu=null;revision++;return true;}return false;
    },
    move(x,y){pointer={x,y};if(dialog&&press?.id==='field')nameField.move(x-357);if(menu){const row=menuRow(x,y);if(menu.hover!==row?.id){menu.hover=row?.id;revision++;}}},
    upOverlay(){const {x,y}=pointer,p=press;press=null;
      if(dialog){if(p?.id==='field'){nameField.up(x-357);return;}if(p?.id==='confirm'&&inside(x,y,{x:344,y:342,width:154,height:38}))submit();if(p?.id==='cancel'&&inside(x,y,{x:526,y:342,width:154,height:38}))closeDialog();return;}
      if(!p?.row||menuRow(x,y)?.id!==p.id||p.row.disabled)return;
      const item=fs.get(p.row.itemId);if(p.id==='delete'){try{fs.remove(p.row.itemId);errorToast='';}catch(error){errorToast=error.message;}menu=null;revision++;}
      else if(p.id==='rename')beginName('rename',item);else beginName(p.id,null,p.menu.parent,p.menu.origin);
    },
    dropDesktop(id,x,y){if(!api.isFile(id))return false;const target=targetAt(x,y,id.slice(5));if(target.blocked||target.parent===null)return false;drop(id.slice(5),x,y);return true;},
    blur(){for(const window of windows.values())window.blur();},
    cancel(){menu=null;closeDialog();drag=null;press=null;for(const window of windows.values())window.cancel();revision++;},
    drawOverlay(ctx){
      if(errorToast){ctx.fillStyle='#3e2931';ctx.fillRect(224,545,576,34);ctx.fillStyle='#ffced1';ctx.font='13px Arial';ctx.textAlign='center';ctx.fillText(errorToast,512,567);}
      if(drag){ctx.globalAlpha=.8;drawFileIcon(ctx,drag.type,drag.x-18,drag.y-20);ctx.globalAlpha=1;}
      if(menu){ctx.fillStyle='#0006';ctx.fillRect(menu.x+3,menu.y+4,menu.width,menu.height);ctx.fillStyle='#242d39';ctx.fillRect(menu.x,menu.y,menu.width,menu.height);ctx.strokeStyle='#697586';ctx.strokeRect(menu.x+.5,menu.y+.5,menu.width-1,menu.height-1);menu.rows.forEach((row,i)=>{const y=menu.y+6+i*32;if(menu.hover===row.id&&!row.disabled){ctx.fillStyle='#35516c';ctx.fillRect(menu.x+4,y,menu.width-8,32);}ctx.fillStyle=row.disabled?'#74808c':'#edf4fc';ctx.font='14px Arial';ctx.textAlign='left';ctx.fillText(row.label,menu.x+18,y+21);});if(menu.hint){ctx.font='11px Arial';ctx.fillStyle='#9da9b7';ctx.fillText(menu.hint,menu.x+12,menu.y+menu.height-12);}}
      if(dialog){ctx.fillStyle='#0006';ctx.fillRect(0,0,1024,WORKAREA_HEIGHT);ctx.fillStyle='#202a35';ctx.fillRect(316,188,392,216);ctx.strokeStyle='#69798c';ctx.strokeRect(316.5,188.5,391,215);ctx.fillStyle='#eff5fb';ctx.font='bold 17px Arial';ctx.textAlign='left';ctx.fillText(dialog.action==='rename'?'Renomear':dialog.type==='folder'?'Criar pasta':'Criar arquivo TXT',344,224);ctx.fillStyle='#111923';ctx.fillRect(344,258,336,42);ctx.strokeStyle='#6598bd';ctx.strokeRect(344.5,258.5,335,41);drawFieldText(ctx,nameField.state,{x:344,y:258,width:336,height:42,color:'#eef4fb',placeholder:dialog.type==='folder'?'Nome da pasta':'Nome do arquivo.txt'});ctx.font='12px Arial';ctx.textAlign='left';ctx.fillStyle='#ffadb3';ctx.fillText(clipName(dialog.error,54),344,324);for(const [x,label,color]of[[344,'Confirmar','#316782'],[526,'Cancelar','#3a4657']]){ctx.fillStyle=color;ctx.fillRect(x,342,154,38);ctx.fillStyle='#fff';ctx.font='14px Arial';ctx.fillText(label,x+36,366);}}
    },
  };return api;
}
export function drawFileWindow(ctx,s){
  if(!s.open||s.minimized)return;drawWindowFrame(ctx,s,clipName(s.title,57),s.kind==='folder'?'▰':'T');
  if(s.kind==='txt'){ctx.fillStyle='#101820';ctx.fillRect(s.x+1,s.y+38,s.width-2,s.height-39);drawTextDocument(ctx,s.document,s.x+18,s.y+56);ctx.fillStyle='#263443';ctx.fillRect(s.x+1,s.y+s.height-30,s.width-2,29);ctx.fillStyle='#adc4c9';ctx.font='12px Arial';ctx.textAlign='left';ctx.fillText('TXT · Salvo automaticamente',s.x+17,s.y+s.height-11);return;}
  ctx.fillStyle='#263443';ctx.fillRect(s.x+1,s.y+38,s.width-2,48);ctx.fillStyle=s.folderId===null?'#74828e':'#deebf6';ctx.font='14px Arial';ctx.textAlign='left';ctx.fillText('← Voltar',s.x+16,s.y+68);ctx.fillStyle='#c2d1dd';ctx.fillText(clipName(s.title,56),s.x+114,s.y+68);ctx.fillStyle='#17212c';ctx.fillRect(s.x+1,s.y+86,s.width-2,s.height-87);
  ctx.save();ctx.beginPath();ctx.rect(s.bounds.x,s.bounds.y,s.bounds.width,s.bounds.height);ctx.clip();for(const item of s.items){if(item.id===s.selected){ctx.fillStyle='#35516c';ctx.fillRect(item.x,item.y,96,82);}drawFileIcon(ctx,item.type,item.x+29,item.y+4);ctx.textAlign='center';ctx.fillStyle='#edf3fb';ctx.font='13px Arial';ctx.fillText(clipName(item.name,14),item.x+48,item.y+65);}if(!s.items.length){ctx.textAlign='center';ctx.fillStyle='#8093a4';ctx.font='14px Arial';ctx.fillText('Esta pasta está vazia.',s.x+s.width/2,s.y+155);}ctx.restore();ctx.fillStyle='#8fa7b8';ctx.font='12px Arial';ctx.textAlign='left';ctx.fillText(`${s.items.length} item${s.items.length===1?'':'s'}`,s.x+18,s.y+s.height-12);
}
