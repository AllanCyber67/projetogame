export function createTransportCue({tiles,reduced}){const active=new Set();
 function clear(){for(const node of active){node.getAnimations().forEach(a=>a.cancel());node.remove();}active.clear();}
 function pulse(at,entry=false){const tile=tiles.get(at);if(!tile||tile.hidden)return;const node=document.createElement('span');node.className='transport-cue'+(entry?' entry-cue':'');node.setAttribute('aria-hidden','true');tile.append(node);active.add(node);const duration=reduced?350:entry?550:1100,frames=reduced?[{opacity:.5},{opacity:.5}]:[{opacity:0},{opacity:.8,offset:.3},{opacity:.35,offset:.7},{opacity:0}];const animation=node.animate(frames,{duration,easing:'ease-in-out'});animation.finished.catch(()=>{}).finally(()=>{node.remove();active.delete(node);});}
 function show(transport){clear();pulse(transport.entry,true);for(const at of transport.exits)pulse(at);}
 window.addEventListener('pagehide',clear);return {show,clear};
}
