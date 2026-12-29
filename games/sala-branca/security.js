import {blankZ,upperDeck,shutterX,shutterHeight as h,shutter,liftStops,liftFloors} from './room.js';

const y=upperDeck.level,center=blankZ+4;
export const scanX=shutterX-8,scanRadius=13.2;
export function securityCycle(side,alarm,open,draw) {
  const stop=liftStops[liftFloors.indexOf(blankZ-side)];
  let time,age,offset,broken,servoAt;
  function render(gap){
    shutter.top=y+h+gap;
    draw(gap,age>=0,offset,broken);
  }
  function reset(){
    servoAt=time=offset=0;
    age=-1;
    broken=false;
    stop.top=3.2;
    open(0);
    render(h);
  }
  reset();
  function shoot(){
    if(broken) return;
    broken=true;
    alarm('cameraBreak');
    render(shutter.top-y-h);
  }
  function step(p,dt){
    if(age<0){
      if(broken) return;
      time+=dt;
      offset=3.4*Math.sin(time*1.32);
      if(p.x>shutterX || p.y<y-.05 || Math.hypot(p.x-scanX,p.z-center-offset)>scanRadius){
        const speed=Math.abs(Math.cos(time*1.32));
        if(time>=servoAt && speed>.16 && Math.hypot(p.x-shutterX+1,p.z-center)<23){
          alarm('servo',speed);
          servoAt=time+.11;
        }
        render(h);
        return;
      }
      age=0;
      alarm('detect');
    }
    // A trava e a chamada sobrevivem à destruição tardia da câmera.
    const prev=age;
    age+=dt;
    if(prev<.22){
      render(h*Math.max(0,1-(age/.22)**2));
      if(age>=.22) alarm('slam');
    }
    const arrival=5.5;
    if(prev<arrival && age>=arrival) alarm('deploy');
    if(age>=arrival && prev<arrival+.7){
      const a=Math.min(1,(age-arrival)/.7);
      open(a*a*(3-2*a));
      if(age>=arrival+.7) stop.top=-1;
    }
  }
  return {step,reset,shoot};
}
