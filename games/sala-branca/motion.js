import {pieces, surface} from './room.js';

export const tick = 1/120;
const radius=.32, standing=1.65, low=.96, epsilon=1e-7;

// Volume de contato de base quadrada. Calcula os extremos da laje
// apenas no trecho sob o corpo, inclusive nas pontas das rampas.
function contacts(x,z) {
  const hits=[];
  for (const p of pieces) {
    if (x+radius<=p.left || x-radius>=p.right ||
        z+radius<=p.back || z-radius>=p.front) continue;
    hits.push({
      floor:surface(p,Math.max(p.back,z-radius)),
      ceiling:surface(p,Math.min(p.front,z+radius))-p.thickness
    });
  }
  return hits;
}

export function smooth(t) {
  t=Math.max(0,Math.min(1,t));
  return t*t*(3-2*t);
}

export class Player {
  x=0; z=17; y=0; height=standing; eye=1.53;
  grounded=true; velocity=0; bend=0;

  move(axis,delta) {
    if (!delta) return;
    const hits=contacts(this.x+(axis==='x'?delta:0),this.z+(axis==='z'?delta:0));
    let feet=this.y;
    for (const {floor,ceiling} of hits) {
      if (ceiling>=this.y+this.height-epsilon || floor<=this.y+epsilon) continue;
      // Só vence um espelho de degrau com apoio, nunca no ar.
      if (!this.grounded || floor-this.y>.201) return;
      feet=Math.max(feet,floor);
    }
    if (hits.some(h=>h.floor>feet+epsilon && h.ceiling<feet+this.height-epsilon)) return;
    this[axis]+=delta;
    this.y=feet;
  }

  climb=null;
  jumping=false;

  tryGrab(fx,fz) {
    // Só a face que o jogador encara, com apoio para as duas mãos.
    const alongX=Math.abs(fx)>Math.abs(fz);
    const sign=Math.sign(alongX?fx:fz);
    const dx=alongX?sign:0, dz=alongX?0:sign;
    for (const p of pieces) {
      const rise=p.top-this.y;
      if (p.shell || p.slope || rise<.12 || rise>1.55) continue;
      const edge=alongX?(sign>0?p.left:p.right):(sign>0?p.back:p.front);
      const gap=sign*(edge-(alongX?this.x:this.z));
      if (gap<radius-epsilon || gap>.54) continue;
      const lateral=alongX?this.z:this.x;
      if (lateral<(alongX?p.back:p.left)+radius ||
          lateral>(alongX?p.front:p.right)-radius ||
          (alongX?p.width:p.depth)<.8) continue;

      // Varre a subida vertical e todo o caminho até o apoio final.
      if (contacts(this.x,this.z).some(h=>h.floor>this.y+epsilon &&
          h.ceiling<p.top+standing)) continue;
      const travel=gap+.43;
      let clear=true;
      for (let i=0;i<=32;i++) {
        const d=travel*i/32;
        if (contacts(this.x+dx*d,this.z+dz*d).some(h=>
          h.floor>p.top+epsilon && h.ceiling<p.top+standing)) {
          clear=false;
          break;
        }
      }
      if (!clear) continue;
      this.climb={x:this.x,y:this.y,z:this.z,dx,dz,gap,travel,top:p.top,t:0};
      this.velocity=0;
      this.jumping=false;
      return;
    }
  }

  pullUp() {
    const c=this.climb;
    c.t=Math.min(1,c.t+tick/.88);
    const lift=smooth((c.t-.14)/.52);
    const advance=smooth((c.t-.66)/.34);
    this.y=c.y+(c.top-c.y)*lift;
    this.x=c.x+c.dx*c.travel*advance;
    this.z=c.z+c.dz*c.travel*advance;
    this.eye=this.y+1.53-.54*Math.sin(Math.PI*c.t)**2;
    if (c.t===1) {
      this.climb=null;
      this.grounded=true;
    }
  }

  step({x=0,z=0,run=false,crouch=false,jump=false,grab=false,fx=0,fz=-1}) {
    if (this.climb) return this.pullUp();
    // A postura leva 0,30 s e pode inverter no meio do movimento.
    if (this.grounded && crouch) this.bend=Math.min(1,this.bend+tick/.30);
    else if (this.grounded && this.bend>0 && !contacts(this.x,this.z).some(
      h=>h.floor>this.y+epsilon && h.ceiling<this.y+standing)) {
      this.bend=Math.max(0,this.bend-tick/.30);
    }
    const blend=this.bend*this.bend*(3-2*this.bend);
    this.height=standing+(low-standing)*blend;

    if (jump && this.grounded && this.bend===0) {
      this.jumping=true;
      this.velocity=5.5;
      this.grounded=false;
    }
    const speed=run?6.8:3.4;
    const distance=tick*(speed+(1.9-speed)*blend)/Math.max(1,Math.hypot(x,z));
    this.move('x',x*distance);
    this.move('z',z*distance);

    let support=-Infinity, roof=Infinity;
    for (const {floor,ceiling} of contacts(this.x,this.z)) {
      if (floor<=this.y+epsilon) support=Math.max(support,floor);
      else roof=Math.min(roof,ceiling);
    }
    this.velocity-=15.5*tick;
    const next=this.y+this.velocity*tick;
    if (next<=support || (this.grounded && this.y-support<=.201)) {
      this.jumping=false;
      this.y=support;
      this.velocity=0;
      this.grounded=true;
    } else {
      this.grounded=false;
      this.y=Math.min(next,roof-this.height);
      if (this.y<next) this.velocity=0;
    }
    if (grab && this.jumping && Math.abs(this.velocity)<1.2 && x*fx+z*fz>.5) {
      this.tryGrab(fx,fz);
    }
    const target=this.y+this.height-.12;
    this.eye=Math.min(target+.05,Math.max(this.y+.5,
      this.grounded?this.eye+(target-this.eye)*.16:target));
  }
}
