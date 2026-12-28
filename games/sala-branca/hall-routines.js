import {hallCenter,hallDoors,stalls} from './room.js';

export const schedule={outside:5,return:20,finish:35};
const pi=Math.PI;
const approach=(v,target,dt)=>v+Math.max(-dt,Math.min(dt,target-v));

// Pontos no plano do andar. O relógio para junto com a simulação.
function walk(g,dt,x,z,speed=1.8) {
  const p=g.root.position,dx=x-p.x,dz=hallCenter+z-p.z;
  const d=Math.hypot(dx,dz);
  if(d<.001) return true;
  const step=Math.min(dt*speed,d);
  p.x+=dx*step/d;
  p.z+=dz*step/d;
  g.routeYaw=Math.atan2(-dx,-dz);
  g.routeSpeed=step/dt;
  return step===d;
}
function passage(leaf,sign) {
  if(!leaf.latched) leaf.latched=sign;
  return Math.abs(leaf.angle)>1.32;
}
function follow(g,dt,path) {
  const target=path[g.point];
  if(target && walk(g,dt,...target)) g.point++;
  return g.point===path.length;
}
function phase(g,name) {
  g.phase=name;
  g.point=0;
  g.wait=0;
}
const out=[[-13,-5.97],[-14.92,-5.97],[-14.92,-7.74]];
const back=[[-14.92,-5.97],[-13,-5.97],[-13,-11],[-13,-16.45],
  [-14.38,-17.35],[-14.31,-18.56],[-13.75,-19.36],[-13,-19.58]];
export function smokeBreak(g,dt,time) {
  const door=hallDoors[0];
  g.routeSpeed=0;
  if(g.phase==='idle' && (time>=schedule.outside || Math.abs(door.angle)>.2)) phase(g,'outside');
  if(g.phase==='outside' && passage(door,1) && follow(g,dt,out)) phase(g,'smoking');
  if(g.phase==='smoking') {
    g.routeYaw=pi-.18;
    g.wait+=dt;
    g.smoke=approach(g.smoke,g.wait>.48 && time<schedule.return-.55?1:0,dt*2);
    if(time>=schedule.return) phase(g,'return');
  }
  if(g.phase==='return' && (g.point!==2 || passage(door,-1)) && follow(g,dt,back)) phase(g,'sit');
  if(g.phase==='sit') {
    g.routeYaw=pi;
    g.wait+=dt;
    if(g.wait>.45) {
      g.sit=approach(g.sit,1,dt*1.6);
      g.root.position.z=hallCenter-19.58-.71*g.sit;
    }
  }
}

const sinkRoute=[[8.4,-18],[2.68,-19.63]];
const postRoute=[[7,-18],[7,-4.3],[22.95,-4.3],[22.95,-7.73]];
export function bathroom(g,dt,time,sink) {
  const leaf=stalls.at(-1);
  g.routeSpeed=0;
  if(g.phase==='idle') {
    if(Math.abs(leaf.angle)>.12 || leaf.hold>0) phase(g,'surrender');
    else if(time>=schedule.finish) phase(g,'stand');
  }
  if(g.phase==='surrender') {
    g.hands=approach(g.hands,1,dt*3.2);
    return;
  }
  if(g.phase==='stand') {
    g.sit=approach(g.sit,0,dt*1.6);
    g.root.position.x=11.62+.75*g.sit;
    if(!g.sit) phase(g,'sink');
  }
  if(g.phase==='sink') {
    if(g.point===0) {
      leaf.openSign=-1;
      leaf.hold=.36;
      if(leaf.angle> -1.28) return;
    }
    if(follow(g,dt,sinkRoute)) phase(g,'take');
  }
  if(g.phase==='take') {
    g.wait+=dt;
    g.reach=Math.sin(Math.min(1,g.wait/.9)*pi);
    if(g.wait>=.45 && sink.available) {
      sink.available=false;
      g.disarmed=false;
      g.armedAtPost=true;
    }
    if(g.wait>=.9) phase(g,g.disarmed?'surrender':'post');
  }
  if(g.phase==='post' && (g.point!==1 || passage(hallDoors[1],1)) && follow(g,dt,postRoute))
    phase(g,'watch');
  if(g.phase==='watch') g.routeYaw=pi*.72;
}
