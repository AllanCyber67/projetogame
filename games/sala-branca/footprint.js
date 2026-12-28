// Recorta a base quadrada do jogador contra as quatro faces da laje.
// Os extremos do plano no polígono resultante são o piso e o teto reais.
import {surface,sofaStart,sofaEnd} from './room.js';

export function contact(p,x,z,r=.32) {
  const a=x-r,b=x+r,c=z-r,d=z+r;
  if(!p.yaw) {
    if(b<=p.left || a>=p.right || d<=p.back || c>=p.front) return;
    if(p.sofa) {
      const dx=x-p.x,dz=(p.front+p.back)/2-z;
      let angle=Math.atan2(dz,dx);
      if(angle<sofaStart) angle+=Math.PI*2;
      if(angle>sofaEnd) angle=dx>0?sofaStart:sofaEnd;
      const u=Math.cos(angle),v=Math.sin(angle);
      const radius=Math.min(p.sofa.outer,Math.max(p.sofa.inner,dx*u+dz*v));
      if((dx-u*radius)**2+(dz-v*radius)**2>=r*r) return;
    }
    if(p.roundRadius && (x-p.x)**2+(z-(p.front+p.back)/2)**2 >= (p.roundRadius+r)**2) return;
    const low=surface(p,Math.max(c,p.back),Math.max(a,p.left));
    const high=surface(p,Math.min(d,p.front),Math.min(b,p.right));
    let ceiling=p.baseY ?? Math.min(low,high)-p.thickness;
    if(p.taper) {
      const span=p.wallSide>0 ? p.front-d : c-p.back;
      ceiling=p.top*Math.max(0,span-p.taper)/(p.depth-p.taper);
    }
    if(p.soffit) {
      const outer=Math.max(Math.abs(Math.max(c,p.back)-p.cz),Math.abs(Math.min(d,p.front)-p.cz));
      ceiling=p.soffit.height-Math.max(0,outer-p.soffit.edge+p.soffit.cut);
    }
    return {piece:p,floor:Math.max(low,high),ceiling};
  }
  const dx=x-p.x,dz=z-p.cz;
  if(Math.abs(dx)>p.bound+r || Math.abs(dz)>p.bound+r) return;
  let poly=[[a,c],[b,c],[b,d],[a,d]];
  for(const [nx,nz,half] of p.faces) {
    const side=([u,v])=>half-(u-p.x)*nx-(v-p.cz)*nz;
    const clipped=[];
    let prev=poly.at(-1),h=side(prev);
    for(const point of poly) {
      const k=side(point);
      if((k>0)!==(h>0)) {
        const t=h/(h-k);
        clipped.push([prev[0]+t*(point[0]-prev[0]),prev[1]+t*(point[1]-prev[1])]);
      }
      if(k>0) clipped.push(point);
      prev=point;
      h=k;
    }
    if(!clipped.length) return;
    poly=clipped;
  }
  const heights=poly.map(([u,v])=>surface(p,v,u));
  return {piece:p,floor:Math.max(...heights),ceiling:Math.min(...heights)-p.thickness};
}
