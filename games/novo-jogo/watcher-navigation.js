import {footprintContact} from "./world-motion.js";

export function createWatcherNavigator(gazebo,colliders) {
  let route=null;
  const entries=[[1,0],[-1,0],[0,1],[0,-1]];
  return {direction(position,target,feet) {
    let goal=target;
    const radius=Math.hypot(position.x-gazebo.x,position.z-gazebo.z),targetRadius=Math.hypot(target.x-gazebo.x,target.z-gazebo.z);
    if(gazebo.ramp&&(target.feet??0)>1){
      const path=[gazebo.ramp.start,gazebo.ramp.end,gazebo.ramp.inside];
      if(!route?.train)route={train:true,index:feet>4?2:feet>.5?1:0};
      if(route.index<path.length&&Math.hypot(position.x-path[route.index].x,position.z-path[route.index].z)<.6)route.index++;
      goal=path[route.index]??target;
    }else if(targetRadius<6.4&&(target.feet??0)>.1&&radius>3.8) {
      if(!route){const [x,z]=entries.slice().sort((a,b)=>Math.hypot(position.x-gazebo.x-a[0]*6.5,position.z-gazebo.z-a[1]*6.5)-Math.hypot(position.x-gazebo.x-b[0]*6.5,position.z-gazebo.z-b[1]*6.5))[0];route={x,z,inner:false};}
      const outer={x:gazebo.x+route.x*6.5,z:gazebo.z+route.z*6.5};
      if(Math.hypot(position.x-outer.x,position.z-outer.z)<.32)route.inner=true;
      goal=route.inner?{x:gazebo.x+route.x*3.4,z:gazebo.z+route.z*3.4}:outer;
    } else route=null;
    const dx=goal.x-position.x,dz=goal.z-position.z,length=Math.hypot(dx,dz);
    if(length<.02)return {x:0,z:0,distance:0};
    const angle=Math.atan2(dx,dz);
    for(const offset of [0,.35,-.35,.70,-.70,1.05,-1.05,Math.PI/2,-Math.PI/2]) {
      const x=Math.sin(angle+offset),z=Math.cos(angle+offset);
      let clear=true;
      for(let step=.12;step<=.75;step+=.12) {
        const p={x:position.x+x*step,z:position.z+z*step};
        if(colliders.some(wall=>!wall.walkable&&wall.top>feet+.02&&wall.bottom<feet+1.65&&footprintContact(p,wall).depth>.001)){clear=false;break;}
      }
      if(clear)return {x,z,distance:length};
    }
    return {x:0,z:0,distance:0};
  }};
}
