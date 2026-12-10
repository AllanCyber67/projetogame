// One real second is one game minute: 24 real minutes per calendar day.
export const GAME_START = Date.UTC(2999, 11, 1, 5, 0);
export const GAME_DAY_START = Date.UTC(2999, 11, 1);
const DAY = 86400000;
const smooth = (a,b,x) => {const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};

export function celestialState(now) {
  const hour=((now%DAY+DAY)%DAY)/3600000;
  const angle=(hour-6)/24*Math.PI*2;
  const x=Math.cos(angle),y=Math.sin(angle),z=-x*.35,length=Math.hypot(x,y,z);
  const sun={x:x/length,y:y/length,z:z/length};
  const moon={x:-sun.x,y:-sun.y,z:-sun.z};
  const daylight=smooth(-.10,.16,sun.y);
  return {hour,sun,moon,daylight,darkness:1-daylight,isNight:hour<6||hour>=18,
    sunIntensity:2.7*smooth(0,.30,sun.y),moonIntensity:.055*smooth(0,.22,moon.y)};
}

// A page load is a new run; deliberately ignore legacy persisted timestamps.
export function createGameClock() {
  let now=GAME_START;
  const listeners=new Set();
  return {
    get now(){return now;},
    get day(){return Math.floor((now-GAME_DAY_START)/DAY)+1;},
    get sky(){return celestialState(now);},
    onDayChange(listener){listeners.add(listener);return ()=>listeners.delete(listener);},
    reset(){now=GAME_START;},
    update(seconds){
      if(!Number.isFinite(seconds)||seconds<=0)return;
      const before=Math.floor(now/DAY);now+=seconds*60000;
      const after=Math.floor(now/DAY);
      for(let date=before+1;date<=after;date++)for(const listener of listeners)listener({day:Math.floor((date*DAY-GAME_DAY_START)/DAY)+1,now:date*DAY});
    },
  };
}

export function formatGameTime(now=GAME_START) {
  const date=new Date(now),pad=n=>String(n).padStart(2,"0");
  return {time:`${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`,
    date:`${pad(date.getUTCDate())}/${pad(date.getUTCMonth()+1)}/${date.getUTCFullYear()}`};
}
