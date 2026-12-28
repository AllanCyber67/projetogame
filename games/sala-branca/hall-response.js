import {hallCenter,hallDoors} from './room.js';

// Distância acústica pelo vão, com perda adicional na folha fechada.
export function acoustic(a,b) {
  let distance=a.distanceTo(b);
  for(const door of hallDoors) {
    const x=door.x+.66;
    const inside=p=>p.z<door.z && Math.abs(p.x-x)<(x<0?9:6);
    if(inside(a)===inside(b)) continue;
    const via=p=>Math.hypot(p.x-x,p.z-door.z);
    distance=Math.max(distance,via(a)+via(b))+12*(1-Math.abs(Math.sin(door.angle)));
  }
  return distance;
}

export function response(agents) {
  const door=hallDoors[0];
  let lead,release=false,call=0,arrival=0,report,wave=0,delay=0;
  const requests=[0,0];
  function reset() {
    lead=null;
    release=false;
    call=arrival=0;
    report=null;
    requests.fill(0);
    wave=delay=0;
  }
  function tick(dt) {
    delay=Math.max(0,delay-dt);
    if(!report) return;
    arrival+=dt;
    for(const g of agents) {
      if(!g.reserve || g.wave!==wave || !g.dormant || arrival<3.2+.34*g.index) continue;
      g.dormant=false;
      g.root.visible=true;
      g.searching=true;
      g.warning=.4;
      g.draw=1;
      g.memory.last={...report};
      g.memory.remaining=6;
    }
  }
  function dispatch(g,dt) {
    if(call>=2.25) {call=0;delay=4.25;}
    if(delay || (wave>=2 && !call)) return false;
    if(!call) {
      const clue=g.visible>=3?g.memory.last:g.shot;
      if(!clue) return false;
      g.shot=null;
      if(Math.hypot(clue.x-g.home.x,clue.z-g.home.z)<7) return false;
      g.report={...clue};
    }
    const previous=call;
    call+=dt;
    if(previous<1.65 && call>=1.65) {
      report=g.report;
      arrival=0;
      requests[wave===0?1:0]++;
      wave++;
    }
    return true;
  }
  function route(g,dt,pace) {
    const pos=g.root.position;
    function walk(x,z,rate) {
      const distance=Math.hypot(x-pos.x,z-pos.z);
      const speed=Math.min(distance/dt,rate*pace);
      if(distance>.001) {
        pos.x+=(x-pos.x)*speed*dt/distance;
        pos.z+=(z-pos.z)*speed*dt/distance;
      }
      return {speed,waypoint: g.visible>=3?null:{x,z}};
    }
    if(g.reserve) {
      const side=g.index%2?1:-1;
      if(pos.x>40) return walk(39.9,hallCenter+(g.wave===1?5.25:-5.25)+side*.54,4.6);
      if(g.visible>=3 && pos.x<36) return {};
      return walk(8+g.index*3,hallCenter+side*(1+g.index*.38),4.25+.14*g.index);
    }
    if(!g.seated || g.disarmed || g.grabTime<1.54 || !g.searching) return null;
    const side=g.room===2?-1:1;
    if(g.memory.last?.z<door.z && pos.z<door.z) return {};
    if(!lead?.hp || lead.disarmed || lead.legs.size===2) lead=g;
    if(g.visible>=3 || g.found.size) release=true;
    const smoker=agents[1];
    if(smoker.hp && (smoker.rush || smoker.cornerTime>=1.12)) release=true;
    // Contorna a mesa até a abertura do sofá antes de correr para a porta.
    if(pos.z<hallCenter-17.02) {
      const r=pos.z<hallCenter-18.55?1.08:1.39;
      const angle=Math.atan2(pos.z-hallCenter+18,side*(pos.x+13))+.19;
      return walk(-13+side*r*Math.cos(angle),hallCenter-18+r*Math.sin(angle),3.4);
    }
    if(pos.z<door.z-1.1) return walk(-13+side*.31,door.z-1.08,4.9);
    if(g!==lead && !release) return {};
    if(pos.z<door.z+.9) {
      door.forced=true;
      door.latched=1;
      if(Math.abs(door.angle)<1.34) return {};
      if(g===lead && !release && pos.z>=door.z-.09) {
        g.cornerTime+=dt;
        if(g.cornerTime>=1.12) release=true;
        return {checking:1};
      }
      return walk(-13+side*.19,door.z+1,release?5.3:2.1);
    }
    if(pos.z<door.z+3) return walk(-13+side*1.85,door.z+3.1,4.8);
    if(g.visible>=3 || !g.memory.last) return {};
    const goal=g.memory.last;
    return walk(Math.max(-34,Math.min(40,goal.x+side)),Math.max(hallCenter-3,Math.min(hallCenter+3,goal.z)),4.1);
  }
  return {tick,dispatch,route,reset,requests,get calling(){return call>0 && call<2.25;},get arrival(){return arrival;}};
}
