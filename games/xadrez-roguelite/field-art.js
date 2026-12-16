function seeded(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
export function paintField(canvas,columns=8,rows=8,cells=null){const width=150+columns*131.25,height=150+rows*131.25;canvas.width=width;canvas.height=height;const c=canvas.getContext('2d'),r=seeded(842011),S=height,edge=75,tile=131.25;
 const floor=cells?new Set(cells):null;c.fillStyle=floor?'#14271e':'#344e30';c.fillRect(0,0,width,S);
 function blade(x,y,size,tone,alpha=.6){c.strokeStyle=tone;c.globalAlpha=alpha;c.lineWidth=.8+size*.15;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+(r()-.5)*size,y-size*.55,x+(r()-.5)*size*1.2,y-size);c.stroke();c.globalAlpha=1;}
 // An irregular dirt footpath surrounds the battlefield rather than framing
 // the cells with hard graphic borders.
 if(!floor){c.strokeStyle='#766447';c.lineWidth=39;c.lineJoin='round';c.strokeRect(54,54,width-108,height-108);
 for(let i=0;i<2400;i++){const side=i%4,t=r()*(i%4<2?height-100:width-100),offset=(r()-.5)*35;const x=side===0?50+offset:side===1?width-50+offset:50+t,y=side===2?50+offset:side===3?height-50+offset:50+t;c.fillStyle=r()>.5?'#95805a':'#564d36';c.globalAlpha=.15+r()*.35;c.beginPath();c.ellipse(x,y,1+r()*6,1+r()*3,r()*3,0,Math.PI*2);c.fill();}c.globalAlpha=1;}
 for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){const at='abcdefgh'[col]+(rows-row);if(floor&&!floor.has(at))continue;const x=edge+col*tile,y=edge+row*tile,dark=(row+col)%2===1;if(floor){c.strokeStyle='#766447';c.lineWidth=12;for(const[neighbor,a,b]of[[String.fromCharCode(at.charCodeAt(0)-1)+at[1],[x,y],[x,y+tile]],[String.fromCharCode(at.charCodeAt(0)+1)+at[1],[x+tile,y],[x+tile,y+tile]],[at[0]+(Number(at[1])+1),[x,y],[x+tile,y]],[at[0]+(Number(at[1])-1),[x,y+tile],[x+tile,y+tile]]])if(!floor.has(neighbor)){c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();}}c.save();c.beginPath();c.rect(x,y,tile,tile);c.clip();c.fillStyle=dark?'#476940':'#a3b963';c.fillRect(x,y,tile,tile);
  for(let i=0;i<70;i++){const px=x+r()*tile,py=y+r()*tile,rad=8+r()*29;c.fillStyle=dark?(r()>.5?'#729355':'#2d5136'):(r()>.5?'#c2cb78':'#8ea853');c.globalAlpha=.035+r()*.055;c.beginPath();c.ellipse(px,py,rad,rad*.36,r()*3,0,Math.PI*2);c.fill();}c.globalAlpha=1;
  for(let i=0;i<220;i++){const px=x+r()*tile,py=y+r()*tile;blade(px,py,3+r()*7,dark?(r()>.4?'#719353':'#335536'):(r()>.5?'#d2d790':'#839b4a'),.12+r()*.23);}
  // Tufts on alternating edges make the checkerboard feel cut from meadow.
  for(let i=0;i<26;i++){const px=x+r()*tile,py=y+tile-r()*6;for(let j=0;j<3;j++)blade(px+j*2,py,5+r()*10,dark?'#62814b':'#b8c977',.45);}
  const light=c.createLinearGradient(x,y,x+tile,y+tile);light.addColorStop(0,'#ffffff06');light.addColorStop(1,'#142a1b12');c.fillStyle=light;c.fillRect(x,y,tile,tile);c.restore();
 }
 if(!floor)for(let i=0;i<3000;i++){let x=r()*width,y=r()*S;if(x>66&&x<width-66&&y>66&&y<height-66)continue;if(x>36&&x<width-36&&y>36&&y<height-36&&r()<.8)continue;for(let j=0;j<3;j++)blade(x+j*2,y,6+r()*14,r()>.5?'#657b42':'#899653',.4+r()*.3);}
 const vignette=c.createRadialGradient(width/2,height*.43,Math.min(width*.23,height*.23),width/2,height/2,Math.max(width,height)*.68);vignette.addColorStop(0,'#1b2b1800');vignette.addColorStop(1,'#132b236f');c.fillStyle=vignette;c.fillRect(0,0,width,S);
}
