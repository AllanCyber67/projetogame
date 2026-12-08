// One real second is one game minute: 24 real minutes per calendar day.
export const GAME_START = Date.UTC(2026, 11, 1, 5, 0);
export const GAME_DAY_START = Date.UTC(2026, 11, 1);
export const CLOCK_STORAGE_KEY = "campo-game-clock-v1";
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
    sunIntensity:2.7*smooth(0,.30,sun.y),moonIntensity:.20*smooth(0,.22,moon.y)};
}

export function createGameClock({storage=null}={}) {
  let now=GAME_START,lastSave=GAME_START;
  const listeners=new Set();
  try {const saved=Number(storage?.getItem(CLOCK_STORAGE_KEY));if(Number.isFinite(saved)&&saved>=GAME_START&&saved<=8640000000000000)now=saved;}catch{}
  function save(){try{storage?.setItem(CLOCK_STORAGE_KEY,String(now));}catch{}lastSave=now;}
  return {
    get now(){return now;},
    get day(){return Math.floor((now-GAME_DAY_START)/DAY)+1;},
    get sky(){return celestialState(now);},
    onDayChange(listener){listeners.add(listener);return ()=>listeners.delete(listener);},
    save,
    reset(){now=GAME_START;save();},
    update(seconds){
      if(!Number.isFinite(seconds)||seconds<=0)return;
      const before=Math.floor(now/DAY);now+=seconds*60000;
      const after=Math.floor(now/DAY);
      for(let date=before+1;date<=after;date++)for(const listener of listeners)listener({day:Math.floor((date*DAY-GAME_DAY_START)/DAY)+1,now:date*DAY});
      if(now-lastSave>=60000)save();
    },
  };
}

export function formatGameTime(now=GAME_START) {
  const date=new Date(now),pad=n=>String(n).padStart(2,"0");
  return {time:`${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`,
    date:`${pad(date.getUTCDate())}/${pad(date.getUTCMonth()+1)}/${date.getUTCFullYear()}`};
}
