import test from 'node:test';import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import {createFileSystem} from '../desktop-files.js';
import {createDesktopApps} from '../terminal-apps.js';
import {createTextDocument} from '../text-document.js';
const storageFixture=()=>{const values=new Map();return {getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};};
function fixture(storage=storageFixture()){const ctx=new Proxy({}, {get:(target,key)=>target[key]??(()=>{})});return createDesktopApps(new THREE.Group(),{getContext:()=>ctx},storage);}
function click(apps,x,y,time=100){apps.down(x,y);apps.up(time);}
function menuAction(apps,x,y,index){apps.context(x,y);const m=apps.files.state.menu;assert.ok(m);click(apps,m.x+40,m.y+22+index*32);}
function create(apps,type,name,x=460,y=330){menuAction(apps,x,y,type==='folder'?0:1);assert.ok(apps.files.state.dialog);apps.files.nameField.setValue(name);click(apps,390,360);assert.equal(apps.files.state.dialog,null);return apps.files.fs.list().find(item=>item.name===(type==='txt'?name+'.txt':name));}

test('file system names, TXT extension, duplicate validation, empty folder deletion and persistent contents',()=>{
  const storage=storageFixture(),fs=createFileSystem(storage),folder=fs.create('folder','Relatórios'),txt=fs.create('txt','Clima',folder.id);
  assert.equal(txt.name,'Clima.txt');assert.throws(()=>fs.create('txt','clima.TXT',folder.id),/Já existe/);assert.throws(()=>fs.rename(txt.id,'a/b'),/caracteres/);assert.throws(()=>fs.create('folder','  '),/nome/);
  fs.write(txt.id,'Primeira linha\nSão Paulo 🌧️\nÚltima linha');assert.equal(fs.canDelete(folder.id),false);assert.throws(()=>fs.remove(folder.id),/Esvazie/);
  fs.rename(folder.id,'Turno 01');const restored=createFileSystem(storage);assert.equal(restored.get(folder.id).name,'Turno 01');assert.equal(restored.get(txt.id).content,'Primeira linha\nSão Paulo 🌧️\nÚltima linha');
  restored.remove(txt.id);assert.equal(restored.canDelete(folder.id),true);restored.remove(folder.id);assert.deepEqual(restored.list(),[]);
});

test('moving items preserves text, refuses duplicate names and forbids cycles at every depth',()=>{
  const fs=createFileSystem(),a=fs.create('folder','A'),b=fs.create('folder','B',a.id),c=fs.create('folder','C',b.id),text=fs.create('txt','nota');fs.write(text.id,'conteúdo');fs.move(text.id,c.id);assert.equal(fs.get(text.id).content,'conteúdo');
  assert.throws(()=>fs.move(a.id,c.id),/dela mesma/);assert.throws(()=>fs.move(b.id,b.id),/dela mesma/);assert.throws(()=>fs.move(c.id,text.id),/pasta/);
  fs.create('txt','nota');assert.throws(()=>fs.move(text.id,null),/Já existe/);assert.equal(fs.get(text.id).parent,c.id);
});

test('restore repairs unordered parents, ignores orphaned/cyclic records and creates unique ids',()=>{
  const storage=storageFixture();storage.setItem('campo-terminal-files-v1',JSON.stringify({items:[{id:'u2',type:'txt',name:'Filho',parent:'u1',content:'ok'},{id:'u1',type:'folder',name:'Pasta',parent:null},{id:'u3',type:'folder',name:'Ciclo',parent:'u3'},{id:'u4',type:'txt',name:'Órfão',parent:'u9'}]}));
  const fs=createFileSystem(storage);assert.equal(fs.list().length,1);assert.equal(fs.list('u1')[0].content,'ok');assert.equal(fs.get('u3'),null);assert.equal(fs.get('u4'),null);assert.equal(fs.create('txt','novo').id,'u5');
});

test('right-click menus create named icons, validate names, rename and delete without touching applications',()=>{
  const apps=fixture(),folder=create(apps,'folder','Documentos'),txt=create(apps,'txt','Notas',720,180);
  assert.ok(folder&&txt);assert.equal(apps.layout.icons.length,6);let icon=apps.layout.icons.find(i=>i.id==='file:'+txt.id);menuAction(apps,icon.x+30,icon.y+25,0);apps.files.nameField.setValue('Rascunho');click(apps,390,360);assert.equal(apps.files.fs.get(txt.id).name,'Rascunho.txt');assert.equal(apps.layout.icons.find(i=>i.id===icon.id).label,'Rascunho.txt');
  icon=apps.layout.icons.find(i=>i.id===icon.id);menuAction(apps,icon.x+30,icon.y+25,1);assert.equal(apps.files.fs.get(txt.id),null);assert.equal(apps.layout.icons.length,5);
  apps.context(40,30);assert.equal(apps.files.state.menu,null);assert.equal(apps.layout.icons[0].id,'trash');
  menuAction(apps,900,500,0);apps.files.nameField.setValue('Documentos');click(apps,390,360);assert.match(apps.files.state.dialog.error,/Já existe/);click(apps,570,360);assert.equal(apps.files.state.dialog,null);
});

test('desktop drag drops a TXT into a folder; delete remains disabled until its contents are moved out',()=>{
  const apps=fixture(),folder=create(apps,'folder','Pasta'),txt=create(apps,'txt','Teste',730,180);
  let f=apps.layout.icons.find(i=>i.id==='file:'+folder.id),t=apps.layout.icons.find(i=>i.id==='file:'+txt.id);
  apps.down(t.x+30,t.y+25);apps.move(f.x+30,f.y+25);apps.up();assert.equal(apps.files.fs.get(txt.id).parent,folder.id);assert.equal(apps.layout.icons.some(i=>i.id===t.id),false);
  apps.context(f.x+30,f.y+25);let m=apps.files.state.menu;assert.equal(m.rows[1].disabled,true);click(apps,m.x+40,m.y+54);assert.ok(apps.files.fs.get(folder.id));click(apps,1000,580);
  click(apps,f.x+30,f.y+25,100);click(apps,f.x+30,f.y+25,250);const entry=apps.files.entries()[0];assert.equal(entry.app.state.open,true);assert.equal(apps.runningApps.some(a=>a.id===f.id),true);
  const child=entry.app.state.items[0];apps.down(child.x+30,child.y+25);apps.move(950,550);apps.up();assert.equal(apps.files.fs.get(txt.id).parent,null);assert.ok(apps.layout.icons.some(i=>i.id===t.id));assert.equal(apps.files.fs.canDelete(folder.id),true);
  entry.app.close();f=apps.layout.icons.find(i=>i.id===f.id);menuAction(apps,f.x+30,f.y+25,1);assert.equal(apps.files.fs.get(folder.id),null);
});

test('folder context creates inside the folder; TXT editor saves text and obeys window/taskbar controls',()=>{
  const apps=fixture(),folder=apps.files.fs.create('folder','Arquivos');apps.files.open(folder.id);const folderEntry=apps.files.entries()[0],s=folderEntry.app.state;
  menuAction(apps,s.x+350,s.y+280,1);apps.files.nameField.setValue('Registro');click(apps,390,360);const txt=apps.files.fs.list(folder.id)[0];assert.equal(txt.name,'Registro.txt');assert.equal(apps.layout.icons.some(i=>i.id==='file:'+txt.id),false);
  apps.files.open(txt.id);const editor=apps.files.entries().find(e=>e.id==='file:'+txt.id);assert.equal(editor.app.state.open,true);assert.ok(editor.app.textDocument);apps.files.fs.write(txt.id,'Linha 1\nLinha 2');editor.app.close();editor.app.open();assert.equal(editor.app.textDocument.value,'Linha 1\nLinha 2');
  let t=editor.app.state;click(apps,t.x+t.width-65,t.y+20);assert.equal(editor.app.state.minimized,true);click(apps,250,610);assert.equal(editor.app.state.minimized,false);t=editor.app.state;click(apps,t.x+t.width-22,t.y+20);assert.equal(editor.app.state.open,false);apps.update();
});

test('multiline cursor selection handles newlines, wrapping, emoji and insertion without losing the draft',()=>{
  const field=createTextDocument({width:100,height:88,font:'10px monospace'});field.setValue('abc\ndef\n🌧️ clima',0);field.down(0,23);field.up(0,23);assert.equal(field.state.focus,4);const before=field.value;field.setValue(before.slice(0,4)+'X'+before.slice(4),5);assert.equal(field.value,'abc\nXdef\n🌧️ clima');
  field.down(0,0);field.move(100,50);field.up(100,50);assert.equal(field.value.slice(field.state.start,field.state.end),'abc\nXdef\n🌧️ clima');
  const long='texto '.repeat(40);field.setValue(long);assert.ok(field.state.rows.length>3);field.down(0,0);field.up(0,0);assert.ok(field.state.focus>=0);assert.equal(field.value,long);
});
