import * as T from '../novo-jogo/vendor/three.module.js';
import {gates} from './room.js';
import {guardModel} from './guard-model.js';
import {observe,patrolRoute} from './guard-ai.js';

const V=T.Vector3;
const approach=(value,target,step)=>value+T.MathUtils.clamp(target-value,-step,step);

export function createGuards(scene,solids,player) {
  const routes=gates.map(patrolRoute);
  const agents=[[0,1.4,36],[1,8.5,61],[2,-9.8,87],[2,3.9,94]].map(([room,x,z],style)=>{
    const model=guardModel(scene,style);
    const home=new V(x,0,z);
    model.root.position.copy(home);
    const facing=Math.atan2(x-gates[room].x,z-gates[room].z);
    return {...model,room,home,facing,hp:2};
  });
  function reset() {
    for(const g of agents) {
      if(!g.hp) continue;
      g.root.position.copy(g.home);
      g.root.rotation.set(0,g.facing,0);
      Object.assign(g,{memory:{exposure:0,remaining:0},state:'guard',draw:0,aim:0,
        cooldown:0,recoil:0,scan:0,visible:0,lock:null});
      g.flash.visible=g.tracer.visible=false;
      g.pose(0,0,0,0,0,0);
    }
  }
  reset();
  const ray=new T.Raycaster();
  function clear(from,to) {
    ray.set(from,to.clone().sub(from).normalize());
    ray.far=from.distanceTo(to);
    return !ray.intersectObjects(solids,false).length;
  }
  function sense(g) {
    const eye=g.root.position.clone();
    eye.y=1.72;
    const dx=player.x-eye.x,dz=player.z-eye.z,d=Math.hypot(dx,dz);
    const yaw=g.root.rotation.y;
    if(d>26 || d<.001 || -dx*Math.sin(yaw)-dz*Math.cos(yaw)<d*(g.memory.last ? .12 : .54)) return 0;
    let count=0;
    for(const [offset,height] of [[0,.96],[0,.65],[-.24,.73],[.24,.73],[0,.26]]) {
      const sample=new V(player.x+offset*dz/d,player.y+player.height*height,player.z-offset*dx/d);
      if(clear(eye,sample)) count++;
    }
    return count;
  }
  function update(dt,clock,alive,damage) {
    for(const g of agents) {
      const pos=g.root.position,gate=gates[g.room];
      g.recoil=Math.max(0,g.recoil-dt);
      g.tracer.visible=g.flash.visible=!!g.hp && g.recoil>.076;
      if(!g.hp) {
        g.shadow.visible=false;
        g.root.rotation.x=approach(g.root.rotation.x,-Math.PI/2,dt*4);
        pos.y=.16*Math.abs(Math.sin(g.root.rotation.x));
        continue;
      }
      const nearby=alive && !player.impact && player.z>=gate.z-3 && player.z<=gate.z+27;
      if(!nearby && !g.memory.last && !g.draw && pos.distanceTo(g.home)<.15) continue;
      g.scan-=dt;
      if(!nearby) g.visible=0;
      else if(g.scan<=0) {
        g.visible=sense(g);
        g.scan=.075;
      }
      g.state=observe(g.memory,g.visible,g.visible?Math.min(dt,.1):dt,player);
      const alert=!!g.memory.last,chase=g.state==='chase';
      const goal=g.memory.last||g.home;
      const distance=Math.hypot(goal.x-pos.x,goal.z-pos.z);
      const stop=g.visible ? (chase?4:2):.14;
      let speed=0,waypoint;
      if(distance>stop) {
        const next=routes[g.room](pos,goal);
        waypoint=next;
        const dx=next.x-pos.x,dz=next.z-pos.z,d=Math.hypot(dx,dz);
        if(d>.01) {
          const step=Math.min(d,dt*(chase?5.4:alert?1.12:1.55),distance-stop);
          pos.x+=dx*step/d;
          pos.z+=dz*step/d;
          speed=step/dt;
        }
      }
      const look=(!g.visible && waypoint) || goal;
      const heading=distance>.15 ? Math.atan2(pos.x-look.x,pos.z-look.z) :
        g.facing+.38*Math.sin(clock*1.05+g.room);
      const turn=heading-g.root.rotation.y;
      g.root.rotation.y+=T.MathUtils.clamp(Math.atan2(Math.sin(turn),Math.cos(turn)),-6*dt,6*dt);
      g.draw=approach(g.draw,alert?1:0,dt*3.9);
      g.aim=approach(g.aim,chase && g.visible>=3?1:0,dt*6);
      const target=new V(player.x,player.y+player.height*.69,player.z);
      const pitch=Math.atan2(target.y-1.48,distance);
      g.pose(dt,speed,g.draw,g.aim,pitch,g.recoil/.14);
      g.cooldown-=dt;
      if(!nearby || g.visible<3 || !chase || g.aim<1 || g.cooldown>0 || Math.cos(turn)<.98) {
        g.lock=null;
        continue;
      }
      // Mira na posição observada. Um desvio ou cobertura pode evitar o disparo.
      if(!g.lock) { g.lock=target;g.trigger=.13;continue; }
      g.trigger-=dt;
      if(g.trigger>0) continue;
      const origin=g.flash.getWorldPosition(new V());
      const point=g.lock;
      g.lock=null;
      if(!clear(origin,point)) continue;
      g.tracer.position.lerpVectors(origin,point,.5);
      g.tracer.scale.z=origin.distanceTo(point);
      g.tracer.lookAt(point);
      g.recoil=.14;
      g.cooldown=.62+Math.random()*.24;
      g.flash.visible=g.tracer.visible=true;
      damage(origin,target.distanceTo(point)<.48 && clear(origin,target));
    }
  }
  return {agents,reset,update};
}
