import {footprintContact,surfaceHeightAt,surfaceBottomAt} from './world-motion.js';
import {hasWatcherSight} from './watcher-ai.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function windExposure(position,wind,colliders=[],{height=1,ignore=[]}={}){
  const v=wind?.worldVector;if(!v||Math.hypot(v.x,v.z)<.01)return 1;
  const y=(position.y??position.feet??0)+height,from={x:position.x-v.x*14,y,z:position.z-v.z*14},to={x:position.x,y,z:position.z};
  return hasWatcherSight(from,to,colliders.filter(w=>!ignore.includes(w)))?1:.08;
}
export function createWindMotion({factor=1,maxSpeed=4.2,response=3.4}={}){
  let x=0,z=0;
  return {get velocity(){return{x,z};},reset(){x=z=0;},step(dt,wind,{exposure=1,active=true}={}){
    if(!active){x=z=0;return{dx:0,dz:0};}if(!(dt>0))return{dx:0,dz:0};
    const strength=wind?.level===2?Math.min(maxSpeed,2.6*Math.pow(Math.max(0,(wind.speedKmh-19)/26),1.25))*(wind.forceMultiplier??0)*factor*exposure:0;
    const tx=(wind?.worldVector?.x??0)*strength,tz=(wind?.worldVector?.z??0)*strength,r=Math.exp(-response*dt);
    const dx=tx*dt+(x-tx)*(1-r)/response,dz=tz*dt+(z-tz)*(1-r)/response;x=tx+(x-tx)*r;z=tz+(z-tz)*r;return{dx,dz};
  }};
}
export function moveWindObject(position,dx,dz,colliders,{radius=.5,height=.5}={}){
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.06));for(let i=0;i<steps;i++){position.x+=dx/steps;position.z+=dz/steps;for(let pass=0;pass<4;pass++){let hit=false;for(const wall of colliders){const c=footprintContact(position,wall,radius);if(c.depth<=1e-8)continue;const top=surfaceHeightAt(wall,position);if(wall.slope&&wall.walkable&&position.y>=top-.10&&position.y+height>surfaceBottomAt(wall,position)){position.y=Math.max(position.y,top);continue;}if(position.y>=top-1e-6||position.y+height<=surfaceBottomAt(wall,position)+1e-6)continue;if(c.depth>1e-8){position.x+=c.nx*c.depth;position.z+=c.nz*c.depth;hit=true;}}if(!hit)break;}}
}
export function windSoundPropagation(source,listener,wind){
  if(!wind||wind.level===0)return{gain:1,cutoffHz:14000};const dx=listener.x-source.x,dz=listener.z-source.z,length=Math.hypot(dx,dz)||1,v=wind.worldVector??{x:0,z:0},along=(dx*v.x+dz*v.z)/length,strength=clamp(wind.speedKmh/45,0,1.4),gust=wind.level===2?.4+.6*(wind.forceMultiplier??0):.25;
  return {gain:clamp(1+along*.45*strength*gust-(wind.turbulence?.1:0),.3,1.55),cutoffHz:clamp(14000-Math.max(0,-along)*10000*strength*gust-(wind.turbulence?2000:0),1800,14000)};
}
