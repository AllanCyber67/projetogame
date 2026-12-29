import {blankZ,upperDeck,shutterX as x,shutterHeight as h,shutter,liftStops,liftFloors} from './room.js';

const y=upperDeck.level,center=blankZ+4;
export const footprint=[[x-6,-3.5],[x-6,3.5],[x,2],[x,-2]];
export function securityCycle(side,alarm,open,draw) {
  const stop=liftStops[liftFloors.indexOf(blankZ-side)];
  let clock,age,called,passed;
  function reset(){
    clock=age=-1;
    called=passed=false;
    stop.top=3.2;
    open(0);
    shutter.top=y+2*h;
    draw(h,false);
  }
  reset();
  function step(p,dt){
    const d=x-p.x,z=Math.abs(p.z-center);
    if(!passed && age<0 && d>=0 && d<=6 && z<=2+d*.25 && p.y>=y-.05){
      age=0;
      if(clock<0) clock=0;
      alarm('detect');
    }
    if(clock>=0 && clock<2.1){
      clock+=dt;
      const a=Math.min(1,Math.max(0,(clock-1.4)/.7));
      if(a>0 && !called){called=true;alarm("deploy");}
      if(a>0) open(a*a*(3-2*a));
      if(a===1){
        stop.top=-1;
      }
    }
    if(age<0) return;
    age+=dt;
    if(d<-.41) passed=true;
    // Curso rápido, breve frenagem na soleira e fechamento final.
    let gap=Math.max(.72,h-(h-.72)*(age/.50)**2);
    if(age>1.04) gap=Math.max(0,.72-5*(age-1.04));
    if(!gap && shutter.top>y+h+.0001 && Math.abs(d)>.4) alarm('slam');
    if(!passed && age>2.25){
      gap=Math.min(h,(age-2.25)*4);
      if(gap===h) age=-1;
    }
    // Não esmagar o jogador nem prendê-lo dentro da folha.
    if(Math.abs(d)<=.401 && z<2.32) gap=Math.max(gap,p.y+p.height-y+.002);
    shutter.top=y+h+gap;
    draw(gap,age>=0);
  }
  return {step,reset};
}
