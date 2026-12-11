export const TABLET_DRAW_SECONDS=.42,TABLET_STOW_SECONDS=.30;
export function createTabletMotion(){
 let progress=0,target=false;
 const phase=()=>target?(progress===1?'focused':'entering'):(progress===0?'idle':'leaving');
 return {get progress(){return progress;},get phase(){return phase();},get locked(){return phase()!=='idle';},
  open(){if(target)return false;target=true;return true;},close(){target=false;},
  update(dt){if(Number.isFinite(dt)&&dt>0)progress=Math.max(0,Math.min(1,progress+(target?1:-1)*dt/(target?TABLET_DRAW_SECONDS:TABLET_STOW_SECONDS)));return this.pose();},
  pose(){const lift=progress*progress*(3-2*progress);return {progress,lift,drop:(1-lift)*1.7,tilt:-(1-lift)*.30};},
 };
}
// The reference body occupies ~60% of viewport height, centred just below midline.
export function tabletPresentation(aspect){const distance=Math.max(2.23,.12+1.4/(2*Math.tan(25*Math.PI/180)*Math.max(.1,aspect)*.76));return {distance,y:-.094*(distance-.12)*Math.tan(25*Math.PI/180)};}
