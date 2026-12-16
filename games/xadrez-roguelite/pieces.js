import {outlinePixels} from './sprite-outline.js';
// Crops of the supplied twelve-piece sheet, with its green background removed.
// All crops share one scale. Their visible bounds are centred in a 48px buffer;
// only this buffer is rendered with nearest-neighbour filtering.
export const SPRITE_SIZE=48;
export const SPRITE_RECTS=Object.freeze({
 wk:[115,160,217,273],wq:[371,171,207,262],wr:[640,171,168,262],wb:[890,171,167,262],wn:[1133,168,176,265],wp:[1391,199,167,234],
 bk:[115,507,217,274],bq:[371,519,207,262],br:[640,518,167,263],bb:[890,518,166,263],bn:[1133,515,176,266],bp:[1391,547,167,234]
});
const sprites=new Map(),debris=new Map();let ready=null;
export function loadPieces(){return ready??=(async()=>{const sheet=new Image();sheet.src=new URL('./assets/pieces-reference.png',import.meta.url).href;await sheet.decode();for(const [id,[sx,sy,sw,sh]] of Object.entries(SPRITE_RECTS)){const c=document.createElement('canvas');c.width=c.height=SPRITE_SIZE;const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;const scale=40/274,w=Math.round(sw*scale),h=Math.round(sh*scale),x=Math.floor((SPRITE_SIZE-w)/2),y=Math.floor((SPRITE_SIZE-h)/2);ctx.drawImage(sheet,sx,sy,sw,sh,x,y,w,h);const image=ctx.getImageData(0,0,SPRITE_SIZE,SPRITE_SIZE);image.data.set(outlinePixels(image.data,SPRITE_SIZE,SPRITE_SIZE,id[0]==='w'?[43,49,40]:[18,25,21]));ctx.putImageData(image,0,0);sprites.set(id,c.toDataURL('image/png'));if(id[1]==='k'){const patches=[];for(let y=0;y<48;y+=6)for(let x=0;x<48;x+=6){let opaque=false;for(let yy=y;yy<y+6;yy++)for(let xx=x;xx<x+6;xx++)if(image.data[(yy*48+xx)*4+3])opaque=true;if(opaque)patches.push({x,y,width:6,height:6});}debris.set(id,{image:c,patches});}}return sprites;})();}
export function pieceImage(type,color='w'){const src=sprites.get(color+type);if(!src)throw new Error('Sprite não carregado: '+color+type);return `<img src="${src}" alt="" draggable="false" width="48" height="48">`;}

export function pieceFragments(type,color){return debris.get(color+type);}
