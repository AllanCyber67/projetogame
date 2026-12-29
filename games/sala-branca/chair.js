import {blankZ,upperDeck,receptionArc,chairParts} from './room.js';

// A base rola no piso e o assento gira conforme o ponto de contato.
export function rollingChair(model,sound=()=>{}){
  const center=blankZ+4,level=upperDeck.level;
  let x,z,angle,vx,vz,spin,noise=0;
  function sync(){
    model.position.set(x,level,z);
    model.rotation.y=angle;
    model.updateWorldMatrix(true,true);
    for(const part of chairParts){
      const {offset,roundRadius:r}=part;
      const cx=x+offset*Math.cos(angle)-.27*Math.sin(angle)*(offset!==0);
      const cz=center+z-offset*Math.sin(angle)-.27*Math.cos(angle)*(offset!==0);
      Object.assign(part,{x:cx,left:cx-r,right:cx+r,back:cz-r,front:cz+r});
      if(part.proxy){
        part.proxy.position.set(cx,part.top-part.thickness/2,cz);
        part.proxy.updateWorldMatrix(true,false);
      }
    }
  }
  function reset(){
    x=75.68;z=.95;angle=-Math.PI/2;
    vx=vz=spin=noise=0;
    sync();
  }
  reset();
  function push(p,input,dt){
    if(!p.impact && p.y<level+1.2 && Math.abs(x-p.x)<1 && Math.abs(center+z-p.z)<1){
      for(const part of chairParts){
        if(p.y>=part.top || p.y+p.height<=part.top-part.thickness) continue;
        const dx=part.x-p.x,dz=part.front-part.roundRadius-p.z,d=Math.hypot(dx,dz);
        if(d<.001 || d>part.roundRadius+.37) continue;
        const nx=dx/d,nz=dz/d;
        const approach=(input.x*nx+input.z*nz)*(input.run?5:2.4);
        const impulse=Math.max(0,approach-vx*nx-vz*nz)*.74;
        if(!impulse) continue;
        vx+=nx*impulse;vz+=nz*impulse;
        const torque=(part.front-part.roundRadius-center-z)*nx-(part.x-x)*nz;
        spin+=impulse*(torque*4+.65*(input.x*nz-input.z*nx)+.14);
        break;
      }
    }
    if(Math.abs(vx)+Math.abs(vz)+Math.abs(spin)<.004) return;
    const oldX=x,oldZ=z,oldAngle=angle;
    x+=vx*dt;z+=vz*dt;
    // Mantém o encosto dentro do vão, inclusive quando gira.
    const limit=2.29;
    if(Math.abs(z)>limit){z=Math.sign(z)*limit;vz*=-.15;}
    const edge=receptionArc(Math.abs(z)+.28)+1.38;
    if(x<edge || x>76.54){x=Math.max(edge,Math.min(x,76.54));vx*=-.15;}
    vx*=Math.exp(-2.6*dt);vz*=Math.exp(-2.6*dt);
    spin=Math.max(-6,Math.min(6,spin))*Math.exp(-1.95*dt);
    angle+=spin*dt;
    // Don't roll the backrest into the player's legs when they land on the seat.
    if(p.y<level+1.19 && Math.abs(p.x-x)<1 && Math.abs(p.z-center-z)<1){
      for(const part of chairParts){
        if(p.y>=part.top-1e-6)continue;
        const dx=x+part.offset*Math.cos(angle)-(part.offset ? .27*Math.sin(angle):0)-p.x;
        const dz=center+z-part.offset*Math.sin(angle)-(part.offset ? .27*Math.cos(angle):0)-p.z;
        if(Math.hypot(dx,dz)<part.roundRadius+.32){
          x=oldX;z=oldZ;angle=oldAngle;vx=vz=spin=0;
          return;
        }
      }
    }
    noise-=dt;
    if(noise<=0 && Math.hypot(vx,vz)>.14){
      sound('caster',Math.min(1,Math.hypot(vx,vz)*.45));
      noise=.145;
    }
    sync();
  }
  return {push,reset};
}
