// Compact, authored pixel-art grip for the heavy case. The left grip mirrors
// this anatomy, while the inner thumb and curled fingers follow the handle.
export function paintCaseHand(ctx){
  const outline="#292638",shade="#b96e55",skin="#efa47d",light="#ffd0a3",deep="#854b45";
  ctx.clearRect(0,0,72,128);ctx.lineJoin="round";ctx.lineCap="round";
  function polygon(points,fill,stroke=outline,width=3){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}}
  polygon([[20,15],[33,18],[42,27],[47,40],[47,56],[41,73],[41,81],[49,99],[65,128],[22,128],[17,109],[11,89],[8,72],[9,56],[6,43],[11,28]],skin);
  polygon([[12,65],[20,69],[26,84],[26,99],[34,120],[38,128],[23,128],[17,108],[11,88]],shade,null);
  polygon([[36,74],[38,84],[47,102],[60,126],[48,126],[36,105],[29,85]],light,null);
  polygon([[33,27],[41,32],[44,45],[42,60],[36,71],[29,70],[33,53]],light,null);
  for(let i=0;i<4;i++){
    const y=30+i*11,x=i===3?3:0;
    polygon([[9+x,y],[17+x,y-2],[24+x,y+1],[28+x,y+5],[26+x,y+9],[17+x,y+11],[8+x,y+8],[6+x,y+4]],skin,deep,2);
    polygon([[10+x,y+1],[18+x,y],[23+x,y+2],[22+x,y+4],[11+x,y+5]],light,null);
    polygon([[9+x,y+7],[18+x,y+8],[25+x,y+6],[25+x,y+9],[17+x,y+11],[9+x,y+9]],shade,null);
  }
  polygon([[35,29],[28,24],[17,20],[8,16],[5,11],[7,7],[12,6],[22,10],[32,15],[39,22]],skin,outline,3);
  polygon([[9,8],[14,8],[22,12],[29,15],[27,18],[17,15],[9,12]],light,null);
  polygon([[29,26],[34,30],[33,37],[30,39]],shade,null);
  ctx.strokeStyle=shade;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(23,77);ctx.lineTo(28,88);ctx.moveTo(34,84);ctx.lineTo(42,101);ctx.stroke();
  // Quantize alpha at the logical pixel resolution; nearest sampling keeps the
  // stepped silhouette and strong outline even when the sprite is enlarged.
  const image=ctx.getImageData(0,0,72,128);for(let i=3;i<image.data.length;i+=4)image.data[i]=image.data[i]>=128?255:0;ctx.putImageData(image,0,0);
}
