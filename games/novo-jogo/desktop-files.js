const ROOT_LIMIT=55;
export function createFileSystem(storage=null){
  const key='campo-terminal-files-v1';let items=[],serial=0,revision=0;
  const listeners=new Set();
  const get=id=>items.find(item=>item.id===id);
  const children=parent=>items.filter(item=>item.parent===parent);
  const normalized=name=>name.normalize('NFC').toLocaleLowerCase('pt-BR');
  function nameFor(name,type,parent,except=null){
    name=String(name).normalize('NFC').trim();
    if(type==='txt'&&!/\.txt$/i.test(name)&&name)name+='.txt';
    if(!name||name==='.'||name==='..'||name.toLowerCase()==='.txt')throw new Error('Digite um nome.');
    if(/[\\/:*?"<>|\u0000-\u001f]/.test(name)||[...name].length>64)throw new Error('Use até 64 caracteres, sem \\ / : * ? " < > |.');
    if(children(parent).some(item=>item.id!==except&&normalized(item.name)===normalized(name)))throw new Error('Já existe um item com esse nome nesta pasta.');
    return name;
  }
  function parentOK(parent){if(parent!==null&&get(parent)?.type!=='folder')throw new Error('A pasta não existe.');}
  function rootRoom(parent,except=null){if(parent===null&&children(null).filter(item=>item.id!==except).length>=ROOT_LIMIT)throw new Error('A área de trabalho está cheia. Crie o item dentro de uma pasta.');}
  function changed(){revision++;try{storage?.setItem(key,JSON.stringify({serial,items}));}catch{}for(const callback of listeners)callback();}
  try{
    const saved=JSON.parse(storage?.getItem(key)??'null');
    if(Array.isArray(saved?.items)){
      for(const item of saved.items){
        if(!item||!/^u\d+$/.test(item.id)||get(item.id)||!['folder','txt'].includes(item.type))continue;
        serial=Math.max(serial,Number(item.id.slice(1)));
        // Restore parents before children; a second pass below accepts saved
        // order changes without admitting cycles, orphans or duplicate names.
      }
      let pending=saved.items.slice();for(let pass=0;pending.length&&pass<saved.items.length;pass++){
        const next=[];let accepted=0;
        for(const item of pending){if(!item||!/^u\d+$/.test(item.id)||get(item.id)||!['folder','txt'].includes(item.type))continue;
          const parent=item.parent??null;if(parent!==null&&!get(parent)){next.push(item);continue;}
          try{parentOK(parent);rootRoom(parent);const name=nameFor(item.name,item.type,parent);items.push({id:item.id,parent,type:item.type,name,content:item.type==='txt'?String(item.content??''):''});accepted++;}catch{}
        }
        pending=next;if(!accepted)break;
      }
    }
  }catch{}
  return {
    get revision(){return revision;},get(id){const item=get(id);return item?{...item}:null;},list(parent=null){return children(parent).map(item=>({...item}));},
    subscribe(callback){listeners.add(callback);return()=>listeners.delete(callback);},
    create(type,name,parent=null){if(!['folder','txt'].includes(type))throw new Error('Tipo inválido.');parentOK(parent);rootRoom(parent);name=nameFor(name,type,parent);const item={id:`u${++serial}`,parent,type,name,content:''};items.push(item);changed();return {...item};},
    rename(id,name){const item=get(id);if(!item)throw new Error('O item não existe.');item.name=nameFor(name,item.type,item.parent,id);changed();return {...item};},
    canDelete(id){return !!get(id)&&!children(id).length;},
    remove(id){if(!get(id))throw new Error('O item não existe.');if(children(id).length)throw new Error('Esvazie a pasta antes de deletar.');items=items.filter(item=>item.id!==id);changed();},
    move(id,parent=null){const item=get(id);if(!item)throw new Error('O item não existe.');parentOK(parent);for(let current=parent;current!==null;current=get(current)?.parent??null)if(current===id)throw new Error('Não é possível mover uma pasta para dentro dela mesma.');if(item.parent===parent)return false;rootRoom(parent,id);nameFor(item.name,item.type,parent,id);item.parent=parent;changed();return true;},
    write(id,content){const item=get(id);if(item?.type!=='txt')throw new Error('O arquivo TXT não existe.');content=String(content);if(item.content!==content){item.content=content;changed();}},
  };
}
