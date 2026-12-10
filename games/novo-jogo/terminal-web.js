import {createCentralWindow,drawWindowFrame} from './central-window.js';
export function createBrowserWindow(){const base=createCentralWindow({x:148,y:48,width:744,height:496});return {...base,get state(){return base.state;},get revision(){return base.revision;},blur(){}};}
export function drawBrowserWindow(ctx,s){if(!s.open||s.minimized)return;drawWindowFrame(ctx,s,'macronet','◎');ctx.fillStyle='#141d25';ctx.fillRect(s.x+1,s.y+38,s.width-2,45);ctx.fillStyle='#0e151b';ctx.fillRect(s.x+22,s.y+47,s.width-44,27);ctx.fillStyle='#0d1116';ctx.fillRect(s.x+1,s.y+83,s.width-2,s.height-84);}
export function drawClimarWindow(ctx,s){if(!s.open||s.minimized)return;drawWindowFrame(ctx,s,'Clima_Ar.exe','☁');ctx.fillStyle='#0d1116';ctx.fillRect(s.x+1,s.y+38,s.width-2,s.height-39);}
