import {GAME_START,GAME_DAY_START} from './game-clock.js';
const HOUR=3600000,DAY=24*HOUR,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ease=x=>x*x*x*(x*(x*6-15)+10);
function hash(index,seed){let n=Math.imul(index|0,374761393)^seed;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
function noise(time,seed){const index=Math.floor(time),blend=ease(time-index);return hash(index,seed)*(1-blend)+hash(index+1,seed)*blend;}
export function windDirectionName(degrees){if(!Number.isFinite(degrees))return 'SEM';return ['N','NE','L','SE','S','SO','O','NO'][Math.round(((degrees%360+360)%360)/45)%8];}
export function createWeather({seed=Math.floor(Math.random()*4294967296),windSystem=null}={}){
  seed=seed>>>0;let precipitation={active:false,type:'none'};
  return {seed,setPrecipitation(value){precipitation={active:!!value?.active,type:value?.active?(value.type??'rain'):'none'};},sample(now=GAME_START){
    if(!Number.isFinite(now))now=GAME_START;
    const hours=(now-GAME_DAY_START)/HOUR,hour=((now%DAY+DAY)%DAY)/HOUR;
    // The coldest point and warm-up duration drift gently across several days.
    // Value noise is deterministic and C2 smooth: no new random draw per frame.
    const trough=4.7+(noise(hours/60,seed^0x17a3)-.5)*1.2;
    const riseHours=9.2+(noise(hours/48,seed^0x8931)-.5)*.8;
    const phase=((hour-trough)%24+24)%24;
    const heat=phase<riseHours?ease(phase/riseHours):1-ease((phase-riseHours)/(24-riseHours));
    const low=15.3+.5*noise(hours/36,seed^0x12ba),high=21.4+.3*noise(hours/42,seed^0xf872);
    const drift=.20*(noise(hours/2.1,seed^0x71b2)*2-1)+.09*(noise(hours/.8,seed^0xa339)*2-1);
    const temperatureC=clamp(low+(high-low)*heat+drift,15,22);
    const humidityPct=clamp(45+2*(noise(hours/3.2,seed^0x65bf)*2-1)+1.5*(noise(hours/8.7,seed^0x91cd)*2-1)+1.5*(1-2*heat),40,50);
    const wind=windSystem?windSystem.sample(now):{speedKmh:0,directionDegrees:null};
    return {profile:'common',cloudCover:0,temperatureC,humidityPct,airQuality:'OK',precipitation:{...precipitation,type:precipitation.active&&wind.storm?'storm':precipitation.type},wind};
  }};
}
