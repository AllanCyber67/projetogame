// Eventos no passo fixo da física. Um contato por pegada, sem repetir parado.
export function climbAudio(play) {
  let grip=null,wall=false,ledge=null,age=0,travel=0,phase=0,side=1,turn=0;
  function touch(kind) {
    play(kind,0,side*.19);
    side=-side;
  }
  return (p,dy)=>{
    const g=p.pipe;
    if(g && grip!==g) {
      touch('railCatch');
      phase=g.phase;
      turn=g.sweep;
      travel=0;
    } else if(g) {
      if(g.slide>.4) {
        travel+=Math.abs(dy);
        if(travel>.96) {touch('railSlip');travel=0;}
      } else {
        if(Math.floor(g.phase*2+.08)!==Math.floor(phase*2+.08)) touch('railGrip');
        if(Math.abs(g.delta)>0 && turn<.31 && g.sweep>=.31) touch('railGrip');
      }
      phase=g.phase;
      turn=g.sweep;
    } else if(p.onWall) {
      if(!wall) { touch('railCatch');travel=0; }
      travel+=Math.abs(dy);
      if(travel>=.4) {touch('railGrip');travel-=.4;}
    }
    if(p.climb) {
      if(ledge!==p.climb) {touch('ledgeGrip');age=0;}
      if(age<.34 && p.climb.t>=.34) touch('pullUp');
      if(age<.78 && p.climb.t>=.78) touch('ledgeGrip');
      age=p.climb.t;
    }
    grip=g; wall=p.onWall; ledge=p.climb;
  };
}
