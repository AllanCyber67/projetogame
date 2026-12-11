export const WATCHER=Object.freeze({speed:6.15,aimRadius:.045});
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

export function createWatcherAI({x,z,move=(position,dx,dz)=>{position.x+=dx;position.z+=dz;}}) {
  const position={x,z};let state="watching",timer=0,pose=0,speed=0,scream=false,dead=false;
  let lastSeen={x,z};
  return {
    position,get state(){return state;},get pose(){return pose;},get speed(){return speed;},get dead(){return dead;},
    takeScream(){const value=scream;scream=false;return value;},
    update(dt,{player,aimed=false,visible=true}) {
      if(dt<=0||dead)return;
      const oldX=position.x,oldZ=position.z;timer+=dt;
      if(visible)lastSeen={x:player.x,z:player.z,feet:player.feet};
      if(state==="watching"&&visible&&aimed){state="warning";timer=0;scream=true;}
      if(state==="warning"&&timer>=.38){state="hunting";timer=0;}
      if(state==="hunting") {
        const target=visible?player:lastSeen;
        const dx=target.x-position.x,dz=target.z-position.z,d=Math.hypot(dx,dz);
        if(d>.01)move(position,dx/d*Math.min(d,WATCHER.speed*dt),dz/d*Math.min(d,WATCHER.speed*dt),dt,target);
        if(Math.hypot(player.x-position.x,player.z-position.z)<1.1&&visible){dead=true;state="dead";scream=true;}
      }
      speed=Math.hypot(position.x-oldX,position.z-oldZ)/dt;
      pose+=((state==="watching"?0:1)-pose)*(1-Math.exp(-dt*9));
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
    if(wall.slope&&wall.thickness!==undefined){const s=wall.slope,k=(s.to-s.from)/(s.end-s.start),surface=s.from+(from[s.axis]-s.start)*k;ranges.push([from.y-surface,to.y-from.y-(to[s.axis]-from[s.axis])*k,-wall.thickness,0]);}
    else ranges.push([from.y,to.y-from.y,wall.bottom,wall.top]);
    for(const [origin,delta,min,max] of ranges){
      if(Math.abs(delta)<1e-9){if(origin<min||origin>max){lo=2;break;}}
      else {const a=(min-origin)/delta,b=(max-origin)/delta;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));}
    }
    if(lo<hi&&hi>.01&&lo<.99)return false;
  }
  return true;
}
