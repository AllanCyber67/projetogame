import * as T from '../novo-jogo/vendor/three.module.js';

// Os blocos convergem e depois sobem em pequenas correntes de vapor.
function makeInk() {
  const canvas=document.createElement('canvas');
  canvas.width=400;
  canvas.height=256;
  const c=canvas.getContext('2d');
  const bits=[];
  for(const side of [-1,0,1]) {
    const angle=side*.42,scale=side?.76:1;
    for(let row=0;row<18;row++) {
      if(row===3 || row===4) continue;
      const width=row<3 ? 2 : 1+Math.floor((row-5)/6);
      for(let col=-width;col<=width;col++) {
        const x=col*8*scale,y=-row*8*scale;
        const a=Math.random()*Math.PI*2,r=24+Math.random()*48;
        bits.push({
          x:200+side*48+x*Math.cos(angle)-y*Math.sin(angle),
          y:198+x*Math.sin(angle)+y*Math.cos(angle),
          dx:r*Math.cos(a),dy:r*Math.sin(a),scale,delay:Math.random()*.038
        });
      }
    }
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.generateMipmaps=false;
  map.minFilter=T.LinearFilter;
  const puff=document.createElement('canvas');
  puff.width=puff.height=48;
  const brush=puff.getContext('2d');
  const fog=brush.createRadialGradient(24,24,0,24,24,24);
  fog.addColorStop(0,'#ff1024');
  fog.addColorStop(1,'#ff102400');
  brush.fillStyle=fog;
  brush.fillRect(0,0,48,48);
  function paint(t) {
    c.clearRect(0,0,400,256);
    c.fillStyle='#ff1024';
    for(const b of bits) {
      const u=t-b.delay;
      const rise=T.MathUtils.clamp((u-.17-b.y*.00038)/.29,0,1);
      if(rise===1) continue;
      if(!rise) {
        const spread=T.MathUtils.clamp(1-u/.09,0,1);
        const size=8.5*b.scale*(1-spread);
        c.globalAlpha=1;
        c.fillRect(b.x+b.dx*spread-size/2,b.y+b.dy*spread-size/2,size,size);
        continue;
      }
      const swirl=Math.sin(b.y*.052+b.x*.024+rise*6);
      const x=b.x+rise*(swirl*22+b.dx*.35);
      const y=b.y-rise*(49+b.dy*.29);
      const width=(15+rise*29)*b.scale;
      c.globalAlpha=(1-rise)**2.6;
      c.drawImage(puff,x-width/2,y-width*.7,width,width*1.4);
    }
    map.needsUpdate=true;
  }
  return {map,paint};
}

export function updateAlert(scene,g,dt) {
  let cue=status(scene,g,dt);
  if(g.warning>0) { if(g.signal) g.signal.visible=false; return cue; }
  if(!g.notice && g.state==='chase' && g.visible && g.hp) {
    if(!g.signal) {
      const {map,paint}=makeInk();
      g.paintSignal=paint;
      g.signal=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,toneMapped:false}));
      g.signal.scale.set(1.15,.736,1);
      scene.add(g.signal);
    }
    g.notice=true;
    g.signalAge=0;
    cue="guardSpot";
  }
  if(g.state!=='chase') g.notice=false;
  if(!g.signal) return cue;
  const t=g.signalAge;
  g.signalAge+=dt;
  g.signal.visible=!!g.hp && t<.58;
  if(!g.signal.visible) return cue;
  g.paintSignal(t);
  g.head.getWorldPosition(g.signal.position);
  g.signal.position.y+=.46+.22*t;
  return cue;
}

// Símbolos compartilhados. O teste de profundidade oculta sinais atrás de paredes.
const symbols=new Map();
function symbol(kind) {
  if(symbols.has(kind)) return symbols.get(kind);
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  const c=canvas.getContext('2d');
  c.fillStyle=c.strokeStyle=kind==='Z'?'#d0e5f4':'#ffd448';
  c.shadowColor='#201805';
  c.shadowBlur=8;
  c.lineJoin="round";
  if(kind==='wake') {
    c.lineCap='round';
    c.lineWidth=7;
    for(const side of [-1,1]) for(let j=0;j<3;j++) {
      const angle=.12+j*.49;
      c.beginPath();
      for(const r of [31,55]) c.lineTo(64+side*r*Math.cos(angle),85-r*Math.sin(angle));
      c.stroke();
    }
  } else {
    c.font='italic 900 104px sans-serif';
    c.textAlign='center';
    c.lineWidth=6;
    c.strokeStyle="rgba(32,24,5,.65)";
    c.strokeText(kind,62,102);
    c.fillText(kind,62,102);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  symbols.set(kind,map);
  return map;
}
function status(scene,g,dt) {
  g.statusTime=(g.statusTime||0)+dt;
  const kind=g.unconscious?'Z':!g.hp ? null:g.sleeping?'Z':g.warning>0?'wake':g.searching&&!g.visible?'?':null;
  const changed=g.symbol!==kind;
  g.symbol=kind;
  g.symbolAge=changed?0:g.symbolAge+dt;
  g.quiet=Math.max(0,(g.quiet||0)-dt);
  if(g.icons) for(const icon of g.icons) icon.visible=false;
  if(!kind) return;
  g.icons??=[];
  for(let i=0;i<(kind==='Z'?3:1);i++) {
    if(!g.icons[i]) {
      const sprite=new T.Sprite(new T.SpriteMaterial({map:symbol(kind),depthWrite:false,toneMapped:false}));
      scene.add(sprite);
      g.icons.push(sprite);
    }
    const icon=g.icons[i],t=(g.statusTime*.56+i/3)%1;
    icon.visible=true;
    icon.material.map=symbol(kind);
    g.head.getWorldPosition(icon.position);
    const sleep=kind==='Z',wake=kind==='wake';
    icon.position.y+=sleep?.24+t*.78:wake?.18:.46+.035*Math.sin(g.statusTime*3);
    if(sleep) icon.position.z+=.16*Math.sin(4*t);
    const pop=1-Math.exp(-13*g.symbolAge)*Math.cos(19*g.symbolAge);
    icon.material.rotation=sleep?.13*Math.sin(t*4):wake?0:.14*Math.sin(g.statusTime*2.6);
    icon.scale.setScalar(sleep?.19+.22*t:wake?1.1-.52*Math.pow(g.warning/.55,3):.48*pop);
    icon.material.opacity=sleep?Math.sin(Math.PI*t):wake?Math.min(1,g.warning*6):1;
  }
  if(changed && kind==='wake') return 'guardWake';
  if(changed && kind==='?' && !g.quiet) {
    g.quiet=2;
    return 'guardSearch';
  }
}
