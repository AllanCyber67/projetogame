export const WATCHER=Object.freeze({speed:6.15,stareLimit:3.5,backLimit:1.0,flashDuration:4.2,flashCooldown:12,safeRadius:4.35});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

export function createStamina() {
  let value=1,exhausted=false,rest=0;
  return {get value(){return value;},get exhausted(){return exhausted;},
    update(dt,running,moving=true){
      if(running&&moving&&!exhausted){value=Math.max(0,value-dt/6.5);rest=1.4;if(value===0)exhausted=true;}
      else {rest=Math.max(0,rest-dt);if(rest===0)value=Math.min(1,value+dt/5.5);}
      if(exhausted&&value>.30)exhausted=false;
      return running&&!exhausted?3.4+3.4*clamp(value/.16,0,1):3.4;
    },
    jump(){value=Math.max(0,value-.06);rest=1;},
  };
}

export function createWatcherAI({x,z,gazebo,move=(position,dx,dz)=>{position.x+=dx;position.z+=dz;}}) {
  const position={x,z};let state="watching",age=0,timer=0,stare=0,blind=0,unseen=0,pose=0;
  let cooldown=0,hesitate=0,glanceCooldown=0,wasLooking=false,scream=false,dead=false;
  let lastSeen={x,z},speed=0;
  function change(next){state=next;timer=0;if(next==="warning")scream=true;}
  function safe(player){return Math.hypot(player.x-gazebo.x,player.z-gazebo.z)<=WATCHER.safeRadius&&player.feet>=.75;}
  function travel(target,velocity,dt) {
    const dx=target.x-position.x,dz=target.z-position.z,d=Math.hypot(dx,dz);
    if(d>.01)move(position,dx/d*Math.min(d,velocity*dt),dz/d*Math.min(d,velocity*dt));
    const gx=position.x-gazebo.x,gz=position.z-gazebo.z,r=Math.hypot(gx,gz);
    if(r<7&&r>.001){position.x=gazebo.x+gx/r*7;position.z=gazebo.z+gz/r*7;}
  }
  return {
    position,get state(){return state;},get pose(){return pose;},get speed(){return speed;},get dead(){return dead;},get cooldown(){return cooldown;},get stare(){return stare;},
    takeScream(){const value=scream;scream=false;return value;},
    flash(player,dot=1,visible=true){
      if(cooldown>0||dead)return false;cooldown=WATCHER.flashCooldown;
      if(visible&&dot>.35&&Math.hypot(player.x-position.x,player.z-position.z)<38){change("stunned");stare=blind=0;}
      return true;
    },
    update(dt,{player,gaze=0,facing=0,visible=true,zoom=false}) {
      if(dt<=0||dead)return;
      const oldX=position.x,oldZ=position.z;
      age+=dt;timer+=dt;cooldown=Math.max(0,cooldown-dt);hesitate=Math.max(0,hesitate-dt);glanceCooldown=Math.max(0,glanceCooldown-dt);
      const distance=Math.hypot(player.x-position.x,player.z-position.z),inShelter=safe(player);
      const looking=visible&&gaze>(zoom?.96:.985);
      const checking=visible&&facing>.55;
      if(visible){lastSeen={x:player.x,z:player.z};unseen=0;}else unseen+=dt;
      stare=looking?stare+dt*(zoom?1.65:1):Math.max(0,stare-dt*2.4);
      blind=visible&&facing<-.35&&!inShelter?blind+dt:Math.max(0,blind-dt*3);
      if(inShelter){stare=0;blind=0;}
      if(checking&&!wasLooking&&glanceCooldown===0){hesitate=.75;glanceCooldown=1.6;}wasLooking=checking;
      if(inShelter&&state!=="watching"&&state!=="stunned"&&state!=="retreating")change("retreating");
      if(state==="watching") {
        if(age>8&&!inShelter&&distance<50&&(stare>=WATCHER.stareLimit||blind>=WATCHER.backLimit))change("warning");
        else if(!inShelter&&!checking&&visible&&distance>23)travel(player,1.15,dt);
      } else if(state==="warning") {
        if(inShelter)change("retreating");else if(timer>.75)change("hunting");
      } else if(state==="hunting") {
        if(unseen>3.8)change("retreating");
        else {
          speed=hesitate>0&&stare<WATCHER.stareLimit?3.0:WATCHER.speed;
          travel(visible?player:lastSeen,speed,dt);
          if(distance<1.05&&visible&&!inShelter){dead=true;state="dead";scream=true;}
        }
      } else if(state==="stunned") {
        if(timer>=WATCHER.flashDuration)change("retreating");
      } else if(state==="retreating") {
        const dx=position.x-gazebo.x,dz=position.z-gazebo.z,length=Math.max(.01,Math.hypot(dx,dz));
        travel({x:gazebo.x+dx/length*25,z:gazebo.z+dz/length*25},3.2,dt);
        if(timer>5){change("watching");age=0;stare=blind=0;}
      }
      speed=Math.hypot(position.x-oldX,position.z-oldZ)/dt;
      const target=state==="hunting"||state==="warning"||state==="stunned"?1:0;
      pose+=(target-pose)*(1-Math.exp(-dt*6));
    },
  };
}

// Segment against the actual world solids, including round foundations.
export function hasWatcherSight(from,to,colliders) {
  for(const wall of colliders) {
    let lo=0,hi=1;
    const ranges=wall.radius===undefined?[[from.x,to.x-from.x,wall.minX,wall.maxX],[from.z,to.z-from.z,wall.minZ,wall.maxZ]]:[];
    if(wall.radius!==undefined){
      const dx=to.x-from.x,dz=to.z-from.z,x=from.x-wall.x,z=from.z-wall.z,a=dx*dx+dz*dz,b=2*(x*dx+z*dz),c=x*x+z*z-wall.radius**2;
      if(a<1e-9){if(c>0)continue;}else {const disc=b*b-4*a*c;if(disc<0)continue;lo=Math.max(lo,(-b-Math.sqrt(disc))/(2*a));hi=Math.min(hi,(-b+Math.sqrt(disc))/(2*a));}
    }
    ranges.push([from.y,to.y-from.y,wall.bottom,wall.top]);
    for(const [origin,delta,min,max] of ranges){
      if(Math.abs(delta)<1e-9){if(origin<min||origin>max){lo=2;break;}}
      else {const a=(min-origin)/delta,b=(max-origin)/delta;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));}
    }
    if(lo<hi&&hi>.01&&lo<.99)return false;
  }
  return true;
}
