// Os centros dos tubos e a área de apoio usam o mesmo referencial do lobby.
export const pipes=[2.45,6.45].map(x=>({x,z:12.8,r:.125,top:7.8}));
const reach=.485;
export function contactPipe(p) {
  for(const pipe of pipes) {
    if(p.y>pipe.top || p.y+p.height<(pipe.bottom??0)) continue;
    const dx=p.x-pipe.x,dz=p.z-pipe.z,d=Math.hypot(dx,dz);
    if(d>reach+.085) continue;
    const nx=d?dx/d:0,nz=d?dz/d:1;
    if(!p.grounded && !p.impact && !p.slide && !p.bend && p.pipeDelay<=0 && p.y<=pipe.top-1.94) {
      p.pipe={pipe,nx,nz,slide:0,side:0,release:0,phase:0,stride:.54,shuffle:0,sweep:0,stepSide:0,orbit:0,delta:0};
      p.x=pipe.x+reach*nx;
      p.z=pipe.z+reach*nz;
      p.y=Math.min(pipe.top-1.94,Math.max(.04,p.y));
      p.eye=p.y+1.53;
      p.velocity=p.drop=p.speed=p.sprintTime=0;
      p.jumping=p.boostedLaunch=false;
      p.airMotion=p.momentum=p.slideCarry=p.bounce=null;
      return true;
    }
    if(d<.445) {
      p.x=pipe.x+.445*nx;
      p.z=pipe.z+.445*nz;
      if(p.airMotion) {
        const a=p.airMotion,inward=Math.min(0,a.x*nx+a.z*nz);
        a.x-=inward*nx;
        a.z-=inward*nz;
      }
    }
  }
  return false;
}
export function onPipe(p,dt,axis,run,slide,jump,fx,fz,orbit,blocked) {
  const g=p.pipe;
  if(jump) {
    p.pipe=null;
    p.pipeDelay=.36;
    const speed=run?9.6:5.6;
    p.airMotion={x:fx*speed,z:fz*speed,maxSpeed:speed};
    p.velocity=5.65;
    p.jumping=true;
    return;
  }
  const turn=fx*g.nz-fz*g.nx;
  const angle=Math.acos(Math.min(1,Math.max(-1,-fx*g.nx-fz*g.nz)));
  const side=angle<.24?0:angle>2.93 && g.side?g.side:Math.sign(turn)||1;
  // Ao trocar de lado, segurar de novo antes de liberar a outra mão.
  if(g.release<.015) g.side=side;
  const target=side===g.side?Math.max(0,Math.min(1,(angle-.24)/.8)):0;
  g.release+=(target-g.release)*(1-Math.exp(-15*dt));
  g.slide+=((+slide)-g.slide)*(1-Math.exp(-13*dt));
  // A câmera e a normal giram juntas. Um obstáculo bloqueia só o arco ocupado.
  // Uma troca de apoio a cada meio segundo. O último quinto é uma pausa.
  if(!orbit || orbit!==g.stepSide) g.sweep=0;
  g.stepSide=orbit;
  g.delta=0;
  g.shuffle=0;
  if(orbit) {
    const curve=t=>t*t*(3-2*t);
    const t=Math.min(1,g.sweep/.4);
    g.sweep+=dt;
    const next=Math.min(1,g.sweep/.4);
    if(g.sweep>=.5-1e-9) g.sweep=0;
    const da=orbit*Math.PI*2/15*(curve(next)-curve(t));
    const c=Math.cos(da),s=Math.sin(da);
    const nx=g.nx*c+g.nz*s,nz=g.nz*c-g.nx*s;
    const x=g.pipe.x+reach*nx,z=g.pipe.z+reach*nz;
    if(blocked(x,z,p.y,p.height)) g.sweep=0;
    else {
      p.x=x;p.z=z;
      g.nx=nx;g.nz=nz;
      g.delta=da;
      g.orbit+=da;
      // A mão da frente avança e a outra acompanha antes da pausa.
      g.shuffle=orbit*Math.sin(2*Math.PI*next);
    }
  }
  const climb=angle<=.24 && g.release<.02;
  const speed=slide?-6:!climb?0:axis>0?(run?1.62:1.12):axis<0?-1.32:0;
  const old=p.y;
  g.stride+=((run && axis>0?.72:.54)-g.stride)*(1-Math.exp(-8*dt));
  p.y=Math.min(g.pipe.top-1.94,Math.max(g.pipe.floor??0,p.y+speed*dt));
  if(!slide) g.phase+=(p.y-old)/g.stride;
  p.eye=p.y+1.53;
  if(g.pipe.bottom && p.y+1.53<g.pipe.bottom && speed<0){
    p.pipe=null; p.pipeDelay=.36; p.grounded=false; p.velocity=speed;
  } else if(!p.y && speed<0) {
    p.pipe=null;
    p.grounded=true;
    p.pipeDelay=.14;
  }
}
