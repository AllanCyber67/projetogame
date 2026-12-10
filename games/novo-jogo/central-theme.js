export const THEME={background:'#0d1116',panel:'#141b21',border:'#2d3942',text:'#e4e9ed',muted:'#8b9ba7',accent:'#0db98b'};
export function rounded(ctx,x,y,width,height,r=8,fill=null,stroke=null){
  r=Math.min(r,width/2,height/2);ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+width-r,y);ctx.quadraticCurveTo(x+width,y,x+width,y+r);ctx.lineTo(x+width,y+height-r);ctx.quadraticCurveTo(x+width,y+height,x+width-r,y+height);ctx.lineTo(x+r,y+height);ctx.quadraticCurveTo(x,y+height,x,y+height-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}
}
export function cube(ctx,x,y,size=18,color='#adc3ce'){
  const s=size/2;ctx.strokeStyle=color;ctx.lineWidth=Math.max(1,size/9);ctx.beginPath();ctx.moveTo(x,y-s);ctx.lineTo(x+s*.86,y-s*.5);ctx.lineTo(x+s*.86,y+s*.5);ctx.lineTo(x,y+s);ctx.lineTo(x-s*.86,y+s*.5);ctx.lineTo(x-s*.86,y-s*.5);ctx.closePath();ctx.moveTo(x-s*.86,y-s*.5);ctx.lineTo(x,y);ctx.lineTo(x+s*.86,y-s*.5);ctx.moveTo(x,y);ctx.lineTo(x,y+s);ctx.moveTo(x-s*.42,y-s*.73);ctx.lineTo(x+s*.42,y-s*.25);ctx.lineTo(x+s*.42,y+s*.22);ctx.stroke();
}
export function centralTabIcon(ctx,index,x,y,color){
  ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=1.3;
  if(index===0){rounded(ctx,x-6,y-6,12,14,2,null,color);rounded(ctx,x-3,y-9,6,4,1,'#141b21',color);}
  if(index===1){ctx.beginPath();ctx.moveTo(x-9,y-8);ctx.lineTo(x-6,y-8);ctx.lineTo(x-3,y+4);ctx.lineTo(x+7,y+4);ctx.lineTo(x+9,y-5);ctx.lineTo(x-5,y-5);ctx.stroke();for(const dx of [-2,6]){ctx.beginPath();ctx.arc(x+dx,y+8,1,0,Math.PI*2);ctx.fill();}}
  if(index===2){ctx.beginPath();ctx.arc(x,y,7,Math.PI,Math.PI*2);ctx.stroke();rounded(ctx,x-8,y,4,7,1,null,color);rounded(ctx,x+4,y,4,7,1,null,color);ctx.beginPath();ctx.moveTo(x+6,y+7);ctx.lineTo(x+2,y+9);ctx.stroke();}
}
