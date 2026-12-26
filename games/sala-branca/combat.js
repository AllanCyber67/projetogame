import {gates} from './room.js';

export class Health {
  value=100;
  delay=0;
  hit() {
    this.value=Math.max(0,this.value-40);
    this.delay=3;
  }
  update(dt) {
    const recover=Math.max(0,dt-this.delay);
    this.delay=Math.max(0,this.delay-dt);
    if(this.value) this.value=Math.min(100,this.value+recover*12);
  }
}

// Os drones sobrevoam as coberturas e atravessam as portas abertas.
export function chase(bot,head,clock,dt,bots) {
  const pos=bot.root.position;
  const next=gates.find(g=>g.z>pos.z);
  const prev=gates.filter(g=>g.z<=pos.z).at(-1);
  const door=next && head.z>next.z+1 ? next :
    prev && head.z<prev.z && prev!==gates[0] ? prev : null;
  const side=bot.index%2?-1:1;
  const dx=head.x-pos.x,dz=head.z-pos.z;
  const dist=Math.hypot(dx,dz)||1;
  const orbit=side*2.4*Math.sin(clock*1.4+bot.index);
  const advance=Math.min(7.7,Math.max(-4,(dist-5)*1.8));
  let vx=(dx*advance-dz*orbit)/dist,vz=(dz*advance+dx*orbit)/dist;
  if(door) {
    const dir=door===next?1:-1;
    const tx=door.x-pos.x,tz=door.z+.5+dir*2-pos.z;
    const speed=Math.min(6,8/Math.max(.01,Math.hypot(tx,tz)));
    vx=tx*speed;
    vz=tz*speed;
  }
  // Ao perseguir em grupo, os drones abrem espaço para linhas de tiro diferentes.
  for(const other of bots) {
    if(other===bot || !other.hp || !other.active) continue;
    const dx=pos.x-other.root.position.x,dz=pos.z-other.root.position.z;
    const gap=Math.hypot(dx,dz);
    if(gap>0 && gap<3) {
      const repel=(3-gap)*2.9/gap;
      vx+=dx*repel;
      vz+=dz*repel;
    }
  }
  const blend=1-Math.exp(-6*dt);
  bot.vx+=(vx-bot.vx)*blend;
  bot.vz+=(vz-bot.vz)*blend;
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  // Subpassos mantêm o raio do drone livre mesmo em quadros longos.
  const steps=Math.ceil(dt*90);
  for(let n=0;n<steps;n++) {
    let x=clamp(pos.x+bot.vx*dt/steps,-10.9,10.9);
    let z=clamp(pos.z+bot.vz*dt/steps,26.1,100.9);
    let altitude=1.55+.16*Math.sin(clock*2+bot.index);
    for(const g of gates) {
      const open=g.leaves[0].right<g.x-1;
      if(Math.abs(z-g.z-.5)<1.55 && (!open||Math.abs(x-g.x)>.65)) {
        if(Math.abs(pos.z-g.z-.5)<1.55) x=pos.x;
        else z=pos.z;
      }
      for(const c of g.covers) {
        const gap=Math.max(c.left-x,x-c.right,c.back-z,z-c.front);
        if(gap<3.5) altitude=Math.max(altitude,c.top+.8-Math.max(0,gap-1)*.72);
        if(gap<1 && pos.y<c.top+.48) { x=pos.x; z=pos.z; }
      }
    }
    pos.y+=(altitude-pos.y)*(1-Math.exp(-8*dt/steps));
    pos.x=x;
    pos.z=z;
  }
}
