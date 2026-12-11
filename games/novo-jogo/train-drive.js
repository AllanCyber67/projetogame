export const TRAIN_DRIVE=Object.freeze({maxSpeed:12.5,acceleration:.65,braking:1.25});
export function createTrainDrive(){
 let speed=0,distance=0,requested=false,ready=true;
 return {start(){requested=true;},stop(){requested=false;},get requested(){return requested;},get speed(){return speed;},get distance(){return distance;},
  get state(){return requested&&!ready?'RECOLHENDO RAMPA':!requested&&speed>.001?'FREANDO':speed<.001?'PARADO':speed<TRAIN_DRIVE.maxSpeed-.001?'ACELERANDO':'EM MOVIMENTO';},
  update(dt,{rampClosed=true}={}){ready=rampClosed;if(!Number.isFinite(dt)||dt<=0)return 0;let delta=0;const n=Math.max(1,Math.ceil(dt/.02)),step=dt/n;for(let i=0;i<n;i++){const target=requested&&ready?TRAIN_DRIVE.maxSpeed:0,rate=target>speed?TRAIN_DRIVE.acceleration:TRAIN_DRIVE.braking,next=speed+Math.sign(target-speed)*Math.min(Math.abs(target-speed),rate*step);delta+=(speed+next)*.5*step;speed=next;}distance+=delta;return delta;},
 };
}
export function createTrainPassenger(){let inertia=0;return {step(dt,{supported,grounded,speed,deltaZ}){if(grounded&&supported){inertia=speed;return deltaZ;}if(grounded){inertia=0;return 0;}return inertia*Math.max(0,dt);},reset(){inertia=0;}};}
