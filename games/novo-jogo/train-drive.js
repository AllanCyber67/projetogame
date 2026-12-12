export const TRAIN_DRIVE=Object.freeze({maxSpeed:120/3.6,acceleration:1.1,braking:2.2,levels:12});
export function createTrainDrive(){
 let speed=0,distance=0,requested=false,ready=true,throttle=0,brakeIntensity=0;
 return {start(){throttle=1;requested=true;},stop(){throttle=0;requested=false;},control(value){throttle=Math.max(0,Math.min(1,Number(value)||0));requested=throttle>.01;},get throttle(){return throttle;},get level(){return Math.round(throttle*TRAIN_DRIVE.levels);},get brakeIntensity(){return brakeIntensity;},get requested(){return requested;},get speed(){return speed;},get distance(){return distance;},
  get state(){return requested&&!ready?'RECOLHENDO RAMPA':speed>throttle*TRAIN_DRIVE.maxSpeed+.001?'FREANDO':speed<.001?'PARADO':speed<throttle*TRAIN_DRIVE.maxSpeed-.001?'ACELERANDO':'EM MOVIMENTO';},
  update(dt,{rampClosed=true}={}){ready=rampClosed;if(!Number.isFinite(dt)||dt<=0)return 0;brakeIntensity=speed>.02&&(!requested||speed>throttle*TRAIN_DRIVE.maxSpeed+.02)?(.12+.88*speed/TRAIN_DRIVE.maxSpeed):0;let delta=0;const n=Math.max(1,Math.ceil(dt/.02)),step=dt/n;for(let i=0;i<n;i++){const target=requested&&ready?TRAIN_DRIVE.maxSpeed*throttle:0,rate=target>speed?TRAIN_DRIVE.acceleration:TRAIN_DRIVE.braking,next=speed+Math.sign(target-speed)*Math.min(Math.abs(target-speed),rate*step);delta+=(speed+next)*.5*step;speed=next;}distance+=delta;return delta;},
 };
}
export function createTrainPassenger(){let inertia=0;return {step(dt,{supported,grounded,speed,deltaZ}){if(grounded&&supported){inertia=speed;return deltaZ;}if(grounded){inertia=0;return 0;}return inertia*Math.max(0,dt);},reset(){inertia=0;}};}
