// The same latch guards every opening path, including physical pushes.
export function createLock({access,parent,sound,credential,unlock,shake}){
  let locked=true,age=Infinity;
  function release(){
    if(!locked)return;
    locked=false;
    age=Infinity;
    shake(0);
    unlock();
  }
  const panel=credential && credential!=='key'
    ? access.mount(parent,{...credential,onUnlock:release}) : null;
  return {panel,release,get locked(){return locked;},
    tryOpen(hasKey){
      if(!locked)return false;
      if(credential==='key' && hasKey){release();sound('relay');return true;}
      age=0;
      sound('locked');
      return true;
    },
    step(dt){
      if(age>=.21)return;
      age+=dt;
      shake(.032*Math.sin(age*107)*Math.max(0,1-age/.21));
    }
  };
}
