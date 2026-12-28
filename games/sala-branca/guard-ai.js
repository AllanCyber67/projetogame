// A suspeita guarda apenas a última posição observada.
export function observe(memory,visible,dt,position) {
  if(visible) {
    memory.last={x:position.x,z:position.z};
    memory.remaining=memory.confirmed ? 5:3.5;
    memory.exposure=visible>=3 ? memory.exposure+dt : 0;
    if(memory.exposure>=.24) memory.confirmed=true;
  } else {
    memory.exposure=0;
    memory.remaining=Math.max(0,memory.remaining-dt);
    if(memory.remaining<=0 && !memory.confirmed) {
      memory.confirmed=false;
      memory.last=null;
    }
  }
  return !memory.last ? 'guard' : memory.confirmed ? 'chase':'inspect';
}

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// Teste de segmento contra as coberturas, com folga para os ombros.
function clear(a,b,covers) {
  for(const c of covers) {
    let near=0,far=1;
    for(const [start,delta,min,max] of [[a.x,b.x-a.x,c.left,c.right],[a.z,b.z-a.z,c.back,c.front]]) {
      if(Math.abs(delta)<1e-8) {
        if(start<min-.36 || start>max+.36) { near=2;break; }
      } else {
        const u=(min-.36-start)/delta,v=(max+.36-start)/delta;
        near=Math.max(near,Math.min(u,v));
        far=Math.min(far,Math.max(u,v));
      }
    }
    if(near<=far) return false;
  }
  return true;
}

export function patrolRoute(gate) {
  const {covers,z}=gate;
  const corners=[];
  for(const c of covers) for(const x of [c.left-.49,c.right+.49])
    for(const z of [c.back-.49,c.front+.49]) corners.push({x,z});
  const edges=corners.map(a=>corners.map(b=>clear(a,b,covers)?distance(a,b):Infinity));
  // Distâncias entre quinas calculadas uma vez por sala.
  for(const [k,row] of edges.entries()) for(const costs of edges) {
    for(let j=0;j<row.length;j++) costs[j]=Math.min(costs[j],costs[k]+row[j]);
  }
  return (pos,target)=>{
    const end={x:Math.max(-11.5,Math.min(11.5,target.x)),z:Math.max(z+1.6,Math.min(z+25.4,target.z))};
    for(const c of covers) {
      if(!clear(end,end,[c])) {
        end.z=pos.z<c.front-.6?c.back-.5:c.front+.5;
      }
    }
    if(clear(pos,end,covers)) return end;
    let best=Infinity,next=pos;
    const finish=corners.map(p=>clear(p,end,covers)?distance(p,end):Infinity);
    corners.forEach((p,i)=>{
      const d=distance(pos,p);
      if(d<.08 || !clear(pos,p,covers)) return;
      for(let j=0;j<finish.length;j++) {
        const score=d+edges[i][j]+finish[j];
        if(score<best) { best=score;next=p; }
      }
    });
    return next;
  };
}

// Procura uma quina que esconda o corpo e permita enxergar pela lateral.
export function coverSpot(gate,pos,target,occupied,lineOfSight) {
  let best=null,cost=Infinity;
  for(const c of gate.covers) {
    if(c.top<1.59) continue;
    const behind=target.z<c.back ? 1:-1;
    const z=behind>0 ? c.front+.58:c.back-.58;
    if(Math.abs(z-target.z)<3) continue;
    for(const side of [-1,1]) {
      const edge=side>0?c.right:c.left;
      const x=edge-side*.23;
      const spot={x,z,side:side*behind};
      const score=distance(pos,spot)+.3*distance(spot,target);
      if(score>=cost || Math.abs(x) > 10.95 || distance(pos,spot)>2 ||
          occupied.some(p=>distance(p,spot)<1.4)) continue;
      if(!clear(pos,spot,gate.covers) || lineOfSight(x,z) ||
         !lineOfSight(x+side*.52,z)) continue;
      best=spot;
      cost=score;
    }
  }
  return best;
}

// Em campo aberto os passos de combate nunca avançam sobre o alvo.
export function combatStep(gate,pos,target,phase,dt) {
  const dx=target.x-pos.x,dz=target.z-pos.z,d=Math.hypot(dx,dz)||1;
  const strafe=1.15*Math.sin(phase);
  const retreat=d<4 ? .95 : 0;
  const x=pos.x+(dz*strafe-dx*retreat)*dt/d;
  const z=pos.z+(-dx*strafe-dz*retreat)*dt/d;
  if(Math.abs(x)>11.4 || z<gate.z+1.6 || z>gate.z+25.4 ||
     !clear(pos,{x,z},gate.covers)) return 0;
  pos.x=x;
  pos.z=z;
  return Math.hypot(strafe,retreat);
}
