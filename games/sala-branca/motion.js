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

export class Player {
  x=0; z=17; y=0; height=standing; eye=1.53;
  grounded=true; velocity=0;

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

  step({x=0,z=0,run=false,crouch=false,jump=false}) {
    if (crouch) this.height=low;
    else if (this.height===low && !contacts(this.x,this.z).some(
      h=>h.floor>this.y+epsilon && h.ceiling<this.y+standing)) this.height=standing;

    if (jump && this.grounded) {
      this.velocity=5.5;
      this.grounded=false;
    }
    const distance=tick*(this.height===low?1.9:run?6.8:3.4)/Math.max(1,Math.hypot(x,z));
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
      this.y=support;
      this.velocity=0;
      this.grounded=true;
    } else {
      this.grounded=false;
      this.y=Math.min(next,roof-this.height);
      if (this.y<next) this.velocity=0;
    }
    const target=this.y+this.height-.12;
    this.eye=Math.min(target+.05,Math.max(this.y+.5,
      this.grounded?this.eye+(target-this.eye)*.16:target));
  }
}
