import {GAME_START} from './game-clock.js';
export const WIND_TIME=Object.freeze({minute:60000,hour:3600000});
export const WIND_CAP_KMH=65;
const SQ=Math.SQRT1_2;
// Canonical specification axes: north is +Z. Convert once at the world boundary,
// where the existing map, compass and sky use north = -Z.
export const WIND_DIRECTIONS=Object.freeze({N:{x:0,z:1},NE:{x:SQ,z:SQ},E:{x:1,z:0},SE:{x:SQ,z:-SQ},S:{x:0,z:-1},SW:{x:-SQ,z:-SQ},W:{x:-1,z:0},NW:{x:-SQ,z:SQ}});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x);},lerp=(a,b,t)=>a+(b-a)*t;
function hash(n,seed){let x=Math.imul(n|0,374761393)^seed;x=Math.imul(x^(x>>>13),1274126177);return ((x^(x>>>16))>>>0)/4294967295;}
export function windLevel(speed){return speed>=20?2:speed>=6?1:0;}
export function windVector(direction){if(typeof direction==='string'){const v=WIND_DIRECTIONS[direction.toUpperCase().replace('L','E').replace('O','W')];if(!v)throw Error('Direção de vento inválida.');return {...v};}if(Number.isFinite(direction)){const a=direction*Math.PI/180;return{x:Math.sin(a),z:Math.cos(a)};}const length=Math.hypot(direction?.x??0,direction?.z??0);if(!Number.isFinite(length)||length<1e-8)throw Error('Vetor de vento inválido.');return{x:direction.x/length,z:direction.z/length};}
export const windToWorld=v=>({x:v.x||0,z:-v.z||0});
function degrees(v){return (Math.atan2(v.x,v.z)*180/Math.PI+360)%360;}
export function gustCycle(event,now){
  let seconds=Math.max(0,(now-event.startedAt)/WIND_TIME.minute),cycle=0,d;
  // Event lifetimes are bounded; this loop stays small and avoids frame-based
  // phase drift when a tab is hidden, frame rates change or the clock advances.
  for(;;cycle++){d={rise:1.5+hash(cycle*3,event.seed),peak:2+2*hash(cycle*3+1,event.seed),relief:3+3*hash(cycle*3+2,event.seed)};if(seconds<d.rise+d.peak+d.relief)break;seconds-=d.rise+d.peak+d.relief;}
  if(seconds<d.rise){const t=seconds/d.rise;return{phase:'SUBIDA',force:lerp(.2,1,ease(t)),audio:lerp(.55,1,ease(Math.min(1,t+.18))),durations:d,cycle};}
  seconds-=d.rise;if(seconds<d.peak)return{phase:'PICO',force:1,audio:1,durations:d,cycle};
  seconds-=d.peak;return{phase:'ALIVIO',force:lerp(1,.15,ease(seconds/.55)),audio:lerp(1,.2,ease(seconds/.75)),durations:d,cycle};
}
export function resolveWindLayers(layers,now){
  const active=layers.filter(l=>l.startedAt<=now&&l.endsAt>now&&l.speedKmh>0).sort((a,b)=>b.speedKmh-a.speedKmh||b.serial-a.serial);
  if(!active.length)return{level:0,name:'CALMARIA',speedKmh:0,directionDegrees:null,vector:{x:0,z:0},worldVector:{x:0,z:0},visualVector:{x:0,z:0},forceMultiplier:0,audioMultiplier:0,visualStrength:0,turbulence:false,phase:'CALMARIA'};
  const strong=active.filter(l=>windLevel(l.speedKmh)===2),dominant=strong[0]??[...active].sort((a,b)=>b.serial-a.serial)[0];let vector={...dominant.vector},speed=dominant.speedKmh,turbulence=false;
  if(strong.length===2){const a=strong[0],b=strong[1],dot=a.vector.x*b.vector.x+a.vector.z*b.vector.z;
    speed=Math.min(WIND_CAP_KMH,Math.max(a.speedKmh,b.speedKmh)+Math.min(a.speedKmh,b.speedKmh)*(dot>=.7?.35:.2));
    if(dot<=-.5){turbulence=true;const t=(now-Math.max(a.startedAt,b.startedAt))/WIND_TIME.minute,angleA=Math.atan2(a.vector.x,a.vector.z),delta=((Math.atan2(b.vector.x,b.vector.z)-angleA+Math.PI*3)%(Math.PI*2))-Math.PI;const mix=.5+.48*Math.sin(t*(4.5+hash(a.serial+b.serial,a.seed)*2)+Math.sin(t*2.1)*.8);const angle=angleA+delta*mix;vector={x:Math.sin(angle),z:Math.cos(angle)};
    }else{const x=a.vector.x*a.speedKmh+b.vector.x*b.speedKmh,z=a.vector.z*a.speedKmh+b.vector.z*b.speedKmh,length=Math.hypot(x,z);vector={x:x/length,z:z/length};}
  }else if(!strong.length&&active.length===2){const old=active.find(l=>l!==dominant),dot=old.vector.x*vector.x+old.vector.z*vector.z;speed=clamp(speed+old.speedKmh*.08*dot,windLevel(speed)===1?6:0,19);}
  const level=windLevel(speed),gust=level===2?gustCycle(dominant,now):{phase:level?'BRISA':'CALMARIA',force:0,audio:level?.25:0};
  if(!level)vector={x:0,z:0};const worldVector=windToWorld(vector),visualStrength=level===2?clamp((speed/45)*(.35+.65*gust.force),0,1.5):level===1?.06+speed/19*.20:speed/5*.015;
  return{level,name:['CALMARIA','BRISA','VENTO_FORTE'][level],speedKmh:speed,directionDegrees:level?degrees(vector):null,vector,worldVector,visualVector:{...worldVector},forceMultiplier:gust.force,audioMultiplier:gust.audio,visualStrength,turbulence,phase:turbulence?'TURBULENCIA':gust.phase,gustPhase:gust.phase,stressMultiplier:turbulence?1.65:1,gustSpeedKmh:level===2?speed*gust.force:speed};
}
export function createWindSystem({seed=Math.floor(Math.random()*4294967296),automatic=false,now=GAME_START}={}){
  seed>>>=0;let time=now,layers=[],serial=0,nextAt=now+(45+hash(1,seed)*30)*WIND_TIME.minute,autoCount=0,environment={precipitationActive:false,clearDay:false},history=[],lastTemperatureAt=-Infinity,storm=false;
  const listeners=new Set(),modifiers=new Map();
  function extend(layer,hours,key){if(layer.modifiers.includes(key))return false;layer.modifiers.push(key);layer.endsAt=Math.min(layer.startedAt+8*WIND_TIME.hour,layer.endsAt+hours*WIND_TIME.hour);return true;}
  const api={
    get automatic(){return automatic;},get layers(){return layers.map(l=>({...l,vector:{...l.vector},modifiers:[...l.modifiers]}));},get environment(){return {...environment};},
    start({speedKmh=12,direction='N',durationHours=null}={},at=time){
      if(!Number.isFinite(speedKmh)||speedKmh<0||speedKmh>WIND_CAP_KMH)throw Error('Velocidade fora do limite do vento.');
      if(!Number.isFinite(at))throw Error('Horário inválido.');const vector=windVector(direction),level=windLevel(speedKmh),n=serial+1,duration=durationHours??(level===2?2+2*hash(n,seed):.5+1.5*hash(n,seed));if(!Number.isFinite(duration)||duration<=0)throw Error('Duração inválida.');time=at;layers=layers.filter(l=>l.endsAt>at);
      if(layers.length===2){const weakest=[...layers].sort((a,b)=>a.speedKmh-b.speedKmh||a.serial-b.serial)[0];if(weakest.speedKmh>=20&&level<2)return false;layers=layers.filter(l=>l!==weakest);}
      serial=n;
      const bounded=level===2?clamp(duration,2,4):clamp(duration,.1,4),slot=layers.some(l=>l.slot==='Vento_Primario')?'Vento_Secundario':'Vento_Primario';
      const layer={id:'wind:'+n,slot,serial:n,seed:seed^n,speedKmh,vector,startedAt:at,endsAt:at+bounded*WIND_TIME.hour,baseDurationHours:bounded,modifiers:[]};layers.push(layer);
      if(level===2){const other=layers.find(l=>l!==layer&&l.speedKmh>=20);if(other){const hours=1+hash(n+71,seed),end=Math.max(layer.endsAt,other.endsAt)+hours*WIND_TIME.hour;for(const l of[layer,other]){l.endsAt=Math.min(l.startedAt+8*WIND_TIME.hour,end);l.modifiers.push('collision:'+n);}}}
      return layer.id;
    },
    clear(){layers=[];storm=false;nextAt=time+WIND_TIME.hour;},setAutomatic(value){automatic=!!value;nextAt=time+(30+hash(++autoCount,seed)*60)*WIND_TIME.minute;},
    setEnvironment(value){environment={...environment,...value};},onStorm(callback){listeners.add(callback);return()=>listeners.delete(callback);},
    addVectorModifier(id,callback){modifiers.set(id,callback);return()=>modifiers.delete(id);},
    sample(at=time){let state=resolveWindLayers(layers,at);for(const callback of modifiers.values())state=callback({...state,worldVector:{...state.worldVector},visualVector:{...state.visualVector}},at)??state;return {...state,storm:!!environment.precipitationActive&&state.level===2,automatic,layers:layers.filter(l=>l.endsAt>at&&l.startedAt<=at).map(l=>({id:l.id,slot:l.slot,speedKmh:l.speedKmh,directionDegrees:degrees(l.vector),endsAt:l.endsAt}))};},
    update(at,context={}){
      if(!Number.isFinite(at))return api.sample();time=at;environment={...environment,...context};layers=layers.filter(l=>l.endsAt>at);
      if(automatic&&at>=nextAt){const n=++autoCount,level=n===1||hash(n+12,seed)<.6?1:2,speed=level===1?6+13*hash(n+31,seed):24+22*hash(n+32,seed),direction=Object.keys(WIND_DIRECTIONS)[Math.floor(hash(n+33,seed)*8)%8];api.start({speedKmh:speed,direction},at);nextAt=at+(.7+1.6*hash(n+34,seed))*WIND_TIME.hour;}
      if(Number.isFinite(environment.temperatureC)){
        if(at-lastTemperatureAt>=WIND_TIME.minute){history.push({time:at,value:environment.temperatureC});lastTemperatureAt=at;}history=history.filter(h=>at-h.time<=20*WIND_TIME.minute);
        const recent=history.filter(h=>at-h.time<=10*WIND_TIME.minute),shock=recent.length&&Math.max(...recent.map(h=>h.value))-environment.temperatureC>=2;
        const stable=environment.clearDay&&!environment.precipitationActive&&history.length>1&&at-history[0].time>=15*WIND_TIME.minute&&Math.max(...history.map(h=>h.value))-Math.min(...history.map(h=>h.value))<=.5;
        for(const layer of layers)if(layer.speedKmh>=20){if(shock)extend(layer,1+hash(layer.serial+94,seed),'thermal-shock');if(stable&&at-layer.startedAt>=15*WIND_TIME.minute&&!layer.modifiers.includes('clear-stable')){layer.modifiers.push('clear-stable');layer.endsAt=Math.max(at+WIND_TIME.minute,layer.endsAt-WIND_TIME.hour);}}
      }
      const result=api.sample(at);if(result.storm&&!storm)for(const listener of listeners)listener({type:'TEMPESTADE',now:at,wind:result});storm=result.storm;return result;
    },
  };return api;
}
