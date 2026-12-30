import {contact} from './footprint.js';
import {pieces,surface} from './room.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

// Coordenadas de cada face: u cresce para a direita, v para dentro.
export function ledges(player,fx,fz,radius) {
  const candidates=[];
  for (const p of pieces) {
    if (p.shell && !p.handrail) continue;
    for (const [dx,dz,halfDepth] of p.faces || [[1,0],[-1,0],[0,1],[0,-1]]) {
      const facing=dx*fx+dz*fz;
      // A face externa do último piso é uma borda, mesmo com apenas 65 cm.
      const tip=p.stairEnd && dx<-.5;
      const across=p.stairs && !tip;
      if (facing<.35 || (across && !(p.stairsX ? Math.abs(dz)>.5 : Math.abs(dx)>.5))) continue;
      const depth=halfDepth ? 2*halfDepth : dx?p.width:p.depth;
      if(p.handrail && depth>.11) continue;
      if (!tip && !p.handrail && depth<.8) continue;
      const gap=(p.x-player.x)*dx+(p.front-p.depth/2-player.z)*dz-depth/2;
      if (!Number.isFinite(gap) || gap<radius-1e-6 || gap>.55+(p.yaw ? .1 : 0)) continue;
      const lateral=(player.z-p.front+p.depth/2)*dx-(player.x-p.x)*dz;
      const half=(depth===p.width?p.depth:p.width)/2;
      if (Math.abs(lateral)>half+(across?0:.36)) continue;
      const point=(u,v)=>({
        x:player.x+dx*(gap+v)-dz*(u-lateral),
        z:player.z+dz*(gap+v)+dx*(u-lateral)
      });
      const sign=Math.sign(lateral)||1;
      const corner=!across && Math.abs(lateral)>half-.22;
      // Na escada, distribuir os pés entre dois pisos consecutivos.
      const center=across ? (p.stairEnd ? 0 : sign*half) : clamp(lateral,-half+.38,half-.38);
      // Mantém a base sobre o degrau final, sem alcançar o próximo espelho.
      const inset=p.handrail ? .05 : tip ? .25 : .43;
      function support(side,hand) {
        let u=center+side*(hand ? .21:.135),v=hand ? .045:inset;
        let nx=dx,nz=dz;
        if (corner && hand) {
          const around=side===sign;
          u=sign*(half-(around ? .045:.24));
          if (around) {
            v=.24;
            nx=sign*dz;
            nz=-sign*dx;
          }
        }
        const {x,z}=point(u,v);
        const piece=across?pieces.find(q=>q.stairs && contact(q,x,z,.0001)):p;
        if (!piece) return null;
        return {x,z,y:surface(piece,z,x),gradeX:piece.gradeX||0,slope:piece.slope,nx,nz};
      }
      const hands=[support(-1,true),support(1,true)];
      const feet=[support(-1,false),support(1,false)];
      if (hands.some(h=>!h || h.y-player.y<.1 || h.y-player.y>1.55 ||
        Math.hypot(h.x-player.x,h.z-player.z)>.94) || feet.includes(null)) continue;
      const end=point(center,inset);
      const lower=feet[0].y===feet[1].y?-sign:feet[0].y<feet[1].y?-1:1;
      candidates.push({piece:p,island:p.island,hands,feet,lower,end,gap,dx,dz,
        score:gap+.4*(1-facing)+Math.abs(center-lateral)});
    }
  }
  return candidates.sort((a,b)=>a.score-b.score);
}
