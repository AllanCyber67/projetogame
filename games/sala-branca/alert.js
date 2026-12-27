import * as T from '../novo-jogo/vendor/three.module.js';

let ink;
function makeInk() {
  const canvas=document.createElement('canvas');
  canvas.width=320;
  canvas.height=192;
  const c=canvas.getContext('2d');
  c.lineJoin='round';
  for(const side of [-1,1,0]) {
    c.save();
    c.translate(160+side*52,159);
    c.rotate(side*.42);
    if(side) c.scale(.72,.72);
    const mark=new Path2D('M-9 -42 L-21 -144 L24 -150 L10 -42 Z M-13 -12 L0 -27 L15 -13 L0 2 Z');
    c.strokeStyle='#20152d';
    c.lineWidth=15;
    c.stroke(mark);
    c.fillStyle=side?'#ffba38':'#ff385e';
    c.fill(mark);
    c.restore();
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

export function updateAlert(scene,g,dt) {
  if(!g.notice && g.state==='chase' && g.visible && g.hp) {
    if(!g.signal) {
      ink??=makeInk();
      g.signal=new T.Sprite(new T.SpriteMaterial({map:ink,depthWrite:false,toneMapped:false}));
      scene.add(g.signal);
    }
    g.notice=true;
    g.signalAge=0;
  }
  if(g.state!=='chase') g.notice=false;
  if(!g.signal) return;
  const t=g.signalAge;
  g.signalAge+=dt;
  g.signal.visible=!!g.hp && t<.92;
  if(!g.signal.visible) return;
  const pop=1-Math.exp(-17*t)*Math.cos(27*t);
  const size=.88*pop;
  g.head.getWorldPosition(g.signal.position);
  g.signal.position.y+=.29+.19*pop+.09*t;
  g.signal.scale.set(size,size*.6,1);
  g.signal.material.opacity=Math.min(1,(.92-t)*4);
}
