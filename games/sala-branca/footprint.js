// Recorta a base quadrada do jogador contra as quatro faces da laje.
// Os extremos do plano no polígono resultante são o piso e o teto reais.
import {surface} from './room.js';

export function contact(p,x,z,r=.32) {
  const a=x-r,b=x+r,c=z-r,d=z+r;
  if(!p.yaw) {
    if(b<=p.left || a>=p.right || d<=p.back || c>=p.front) return;
    const low=surface(p,Math.max(c,p.back)),high=surface(p,Math.min(d,p.front));
    return {piece:p,floor:Math.max(low,high),ceiling:Math.min(low,high)-p.thickness};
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
