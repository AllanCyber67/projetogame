import * as T from '../novo-jogo/vendor/three.module.js';

// Cada bloco da exclamação converge e se dispersa em uma direção própria.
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
  function paint(t) {
    c.clearRect(0,0,400,256);
    c.fillStyle='#ff1024';
    for(const b of bits) {
      const u=t-b.delay;
      const spread=T.MathUtils.clamp(Math.max(1-u/.09,(u-.24)/.14),0,1);
      const size=8.5*b.scale*(1-spread);
      if(size) c.fillRect(b.x+b.dx*spread-size/2,b.y+b.dy*spread-size/2,size,size);
    }
    map.needsUpdate=true;
  }
  return {map,paint};
}

export function updateAlert(scene,g,dt) {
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
  }
  if(g.state!=='chase') g.notice=false;
  if(!g.signal) return;
  const t=g.signalAge;
  g.signalAge+=dt;
  g.signal.visible=!!g.hp && t<.42;
  if(!g.signal.visible) return;
  g.paintSignal(t);
  g.head.getWorldPosition(g.signal.position);
  g.signal.position.y+=.46+.22*t;
}
