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
  let target,entry,scout,scan,wait,commit;
  const outside=new Set();
  function advance(){
    commit=true;
    outside.clear();
  }
  const stack=new Set();
  function clearStack() {
    outside.clear();
    stack.clear();
    scout=null;
    commit=false;
    scan=wait=0;
  }
  function investigate(point,shot=false) {
    const next=hallDoors.find(d=>point.z<d.z && Math.abs(point.x-d.x-.66)<(d.x<0?9:6));
    if(next!==entry) {
      entry=next;
      clearStack();
    } else if(shot && entry && scan>=1.12) advance();
    target={x:point.x,z:point.z};
  }
  function reset() {
    clearStack();
    target=entry=null;
    scan=wait=0;
    lead=null;
    release=false;
    call=arrival=0;
    report=null;
    requests.fill(0);
    wave=delay=0;
  }
  function tick(dt,witness) {
    delay=Math.max(0,delay-dt);
    if(report) arrival+=dt;
    if(witness) investigate(witness.memory.last);
    if(!target && report) investigate(report);
    if(entry) {
      for(const g of agents) {
        if(!g.hp || !g.room || g.dormant || g.armored || g.disarmed || g.legs.size===2 || g.dazed) {
          if(stack.delete(g) && !outside.delete(g)) advance();
          continue;
        }
        if(!g.reserve && (!g.searching || g.root.position.z<entry.z+.88)) continue;
        if(!stack.has(g)) g.entryOrder=stack.size;
        stack.add(g);
      }
    }
    if(entry && !stack.has(scout)) {
      const dist=g=>Math.hypot(g.root.position.x-entry.x-.66,g.root.position.z-entry.z);
      scout=[...stack]
        .sort((a,b)=>dist(a)-dist(b))[0];
    }
    if(entry && !commit){
      outside.delete(scout);
      const count=Math.max(0,Math.min(stack.size-3,Math.floor(stack.size/2)));
      if(outside.size<count) for(const g of stack){
        if(g!==scout && g.root.position.z>entry.z+1) outside.add(g);
        if(outside.size>=count) break;
      }
    }
    if(scan>=1.12) wait+=dt;
    if(!report) return;
    for(const g of agents) {
      if(!g.reserve || g.wave!==wave || !g.dormant || arrival<6.2+.34*g.index) continue;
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
    if(call>=2.25) {call=0;delay=7.25;}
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
      return {speed,waypoint: g.visible>=3 || distance<.05 ? null:{x,z}};
    }
    if(g.armored) {
      // Distância ao longo dos dois lances, com o mesmo perfil dos degraus de room.js.
      if(g.visible>=3 && g.travel>3) return {};
      const up=g.sign<0,lane=g.room-13;
      const speed=(3.65-.2*lane)*pace;
      g.travel=Math.min(21+lane*.6,g.travel+dt*speed);
      const second=g.travel>=11,d=g.travel-(second?11:0);
      const step=Math.max(0,Math.min(16,(up?Math.ceil:Math.floor)((d-2.5)/.375)));
      pos.y=g.home.y-g.sign*((second?2.56:0)+step*.16);
      const horizontal=up!==second;
      pos.x=38-(horizontal?d:second?11:0)+(horizontal?0:lane);
      pos.z=hallCenter-27.5+(horizontal?(second?11:0)+lane:d);
      // Suaviza a mudança de faixa no patamar.
      const blend=Math.min(1,Math.abs(g.travel-11)/2);
      if(horizontal) pos.z-=lane*(1-blend);
      else pos.x-=lane*(1-blend);
      return g.travel>=21+lane*.6?{}:{speed,waypoint:{x:pos.x-(horizontal?1:0),z:pos.z+(horizontal?0:1)}};
    }
    if(g.reserve || stack.has(g)) {
      const rank=g.reserve?g.room-5:g.room+6;
      const side=rank%2?1:-1;
      if(pos.x>40) return walk(39.9,hallCenter+(g.wave===1?5.25:-5.25)+side*.54,4.6);
      if(!target) return {};
      if(pos.x>38.35 && Math.abs(pos.z-hallCenter)>2.2)
        return walk(38.5,hallCenter+side*1.1,5.2);
      const rate=4.88+.13*((rank*5)%7);
      const inside=hallDoors.find(d=>pos.z<d.z && Math.abs(pos.x-d.x-.66)<6);
      if(inside && inside!==entry) {
        inside.forced=true;
        inside.latched=1;
        return walk(inside.x+.66,inside.z+(Math.abs(inside.angle)>1.34?1:-.6),rate);
      }
      if(g.visible>=3 && !entry) return {};
      if(entry) {
        const x=entry.x+.66,z=entry.z;
        if(Math.abs(pos.x-x)>3 && pos.z>z+1) {
          const drift=.53*Math.sin(pos.x*.22+rank*2.8);
          return walk(x+side*.7,hallCenter+side*(.7+.34*(rank%5))+drift,rate);
        }
        if(outside.has(g)) {
          const slot=[...outside].indexOf(g);
          const post=walk(x+(slot%2?1:-1)*1.45,z+1.62+.9*Math.floor(slot/2),rate);
          if(post.speed<.1 && !g.visible) post.waypoint={x,z:z-.65};
          return post;
        }
        if(g!==scout && (scan<1.12 || wait<.19*(1+g.entryOrder)) && pos.z>z)
          return walk(x+side*(1.65+.28*(rank%4)),z+2.1+.42*(rank%5),rate);
        if(pos.z>z+1) return walk(x,z+.92,rate);
        entry.forced=true;
        if(Math.abs(entry.angle)<1.34) {
          if(!entry.latched) g.breachCue=true;
          entry.latched=-1;
          return {};
        }
        if(g===scout && scan<1.12 && pos.z<z+.22) {
          scan=g.visible>=3 || g.found.size?1.12:scan+dt;
          g.cornerTime=scan;
          return {checking:1};
        }
        if(pos.z>z-1) return walk(x,z-1.1,rate);
        if(pos.z<z-2 && (g.visible>=3 || g.role==='inspect')) return {};
        return walk(x+side*(.78+.33*(rank%4)),Math.max(z-5.7,Math.min(z-2.4,target.z))+.37*(rank%3),rate);
      }
      return walk(Math.max(-34,Math.min(38,target.x+side*(.7+.48*(rank%4)))),Math.max(hallCenter-3,Math.min(hallCenter+3,target.z)),rate);
    }
    if(g.room && g.searching && !g.disarmed && pos.z>=door.z+2 && !g.visible && target && !entry)
      return walk(Math.max(-34,Math.min(38,target.x)),Math.max(hallCenter-4,Math.min(hallCenter+4,target.z)),4.65);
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
  return {covering:g=>outside.has(g),entering:g=>stack.has(g),investigate,tick,dispatch,route,reset,requests,get calling(){return call>0 && call<2.25;},get arrival(){return arrival;}};
}
