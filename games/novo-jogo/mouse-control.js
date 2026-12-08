// Capture intent is separate from the browser's pointer-lock state. Escape may
// revoke browser capture before the terminal has finished its exit animation.
export function createMouseControl({isCaptured,requestCapture,releaseCapture,onMode=()=>{}}) {
  let wanted=false,restoring=false,released=false,previous=null;
  function request(){if(wanted&&!isCaptured())requestCapture();}
  function free(releaseBrowser=true){wanted=false;restoring=false;released=true;previous=null;onMode(false);if(releaseBrowser&&isCaptured())releaseCapture();}
  return {
    get active(){return wanted;},
    resume(){released=false;wanted=true;restoring=false;previous=null;onMode(true);request();},
    returnFromTerminal(){released=false;wanted=true;restoring=!isCaptured();previous=null;onMode(true);request();},
    release(){free();},
    retry(){request();},
    captured(){if(released){releaseCapture();return;}wanted=true;restoring=false;previous=null;onMode(true);},
    lost(){previous=null;if(!restoring)free(false);},
    resetMotion(){previous=null;},
    movement(event){
      if(!wanted||event.pointerType==="touch")return null;
      if(isCaptured()){previous=null;return {x:event.movementX||0,y:event.movementY||0};}
      const point={x:event.clientX,y:event.clientY};
      const delta=previous?{x:point.x-previous.x,y:point.y-previous.y}:{x:event.movementX||0,y:event.movementY||0};
      previous=point;
      return delta;
    },
  };
}
