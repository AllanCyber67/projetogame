import {NAMES} from './engine.js';
import {pieceImage} from './pieces.js';
import {OBJECT_NAMES,objectImage} from './objects.js';
export function createTestPalette({onChange}){const toggle=document.querySelector('#test-toggle'),panel=document.querySelector('#test-palette');let selected=null,open=false;
 toggle.setAttribute('aria-label','Abrir peças e objetos de teste');toggle.title='Peças e objetos';
 for(const color of['w','b'])for(const type of['k','q','r','b','n','p']){const b=document.createElement('button');b.dataset.tool=color+type;b.title=b.ariaLabel=NAMES[type]+(color==='w'?' branco':' preto');b.innerHTML=pieceImage(type,color);panel.append(b);}
 for(const[type,label]of Object.entries(OBJECT_NAMES)){const b=document.createElement('button');b.dataset.tool=type;b.title=b.ariaLabel=label;b.innerHTML=objectImage(type);panel.append(b);}
 const remove=document.createElement('button');remove.dataset.tool='remove';remove.textContent='×';remove.title=remove.ariaLabel='Remover peça ou objeto';panel.append(remove);
 const done=document.createElement('button');done.className='test-done';done.textContent='Concluir';panel.append(done);
 function update(){panel.hidden=!open;toggle.setAttribute('aria-expanded',String(open));toggle.classList.toggle('active',open||!!selected);toggle.textContent=selected?'✓':'＋';toggle.title=selected?'Concluir posicionamento':'Peças e objetos';toggle.setAttribute('aria-label',toggle.title);for(const b of panel.querySelectorAll('[data-tool]'))b.setAttribute('aria-pressed',String(b.dataset.tool===selected));onChange({selected,paused:open||!!selected});}
 function finish(){open=false;selected=null;update();}
 toggle.onclick=()=>{if(selected&&!open){finish();return;}open=!open;update();};panel.onclick=e=>{if(e.target.closest('.test-done')){finish();return;}const b=e.target.closest('[data-tool]');if(!b)return;selected=b.dataset.tool;open=false;update();};window.addEventListener('keydown',e=>{if(e.key==='Escape'&&(open||selected)){e.preventDefault();finish();}});
 return {finish,show(){open=true;selected=null;update();},get selected(){return selected;},get paused(){return open||!!selected;}};
}
