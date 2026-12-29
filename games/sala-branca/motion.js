import {contactPipe,onPipe} from './ducts.js';
import {Ragdoll} from './ragdoll.js';
import {contact} from './footprint.js';
import {ledges} from './ledge.js';
import {pieces, surface, wall,sofaStart,sofaEnd} from './room.js';

export const tick = 1/120;
const footAssist=.45, waist=.82, fallLimit=7.5;
const radius=.32, standing=1.65, low=.96, epsilon=1e-7;

// Volume de contato de base quadrada. Calcula os extremos da laje
// apenas no trecho sob o corpo, inclusive nas pontas das rampas.
function contactsAtPoint(x,z,y,height) {
  return pieces.some(p=>contact(p,x,z,.0001) &&
    surface(p,z,x)>y+.201 && surface(p,z,x)-p.thickness<y+height);
}
function orbitBlocked(x,z,y,h) {
  return contacts(x,z).some(hit=>hit.floor>y+epsilon && hit.ceiling<y+h-epsilon);
}
function contacts(x,z) {
  const hits=[];
  for (const p of pieces) {
    const hit=contact(p,x,z,radius);
    if(hit) hits.push(hit);
  }
  return hits;
}

export function smooth(t) {
  t=Math.max(0,Math.min(1,t));
  return t*t*(3-2*t);
}

export class Player {
  x=0; z=17; y=0; height=standing; eye=1.53;
  grounded=true; velocity=0; bend=0;

  stride=0;
  slideCarry=null;
  airMotion=null;
  boostedLaunch=false;

  steerInAir(vx,vz,updraft) {
    // Referencial do mundo: virar a câmera não gira o impulso de saída.
    const a=this.airMotion;
    const dx=vx-a.x,dz=vz-a.z;
    const change=Math.hypot(dx,dz);
    const braking=Math.hypot(vx,vz)<epsilon;
    if(updraft) a.maxSpeed=Math.max(10.8,a.maxSpeed);
    const limit=(updraft ? (braking?6:13) : (braking?.45:2.6))*tick;
    const fraction=Math.min(1,limit/Math.max(epsilon,change));
    a.x+=dx*fraction;
    a.z+=dz*fraction;
    const scale=Math.min(1,a.maxSpeed/Math.max(epsilon,Math.hypot(a.x,a.z)));
    a.x*=scale;
    a.z*=scale;
  }

  tripOver(piece,vx,vz,fx,fz) {
    if (!piece || piece.shell || piece.slope || piece.stairs || this.bend) return false;
    const rise=piece.top-this.y;
    const speed=Math.hypot(vx,vz);
    if (rise<=.201 || rise>waist || speed<6) return false;
    // A trajetória sobe primeiro junto à face. O movimento horizontal
    // continua testando o obstáculo até os pés efetivamente o liberarem.
    const lift=rise+.12+.014*speed;
    const blocked=contacts(this.x,this.z).some(h=>
      h.floor>this.y+epsilon && h.ceiling<this.y+this.height+lift);
    this.knockDown(true,1,Math.min(1,speed/11),vx/speed,vz/speed,speed*.91,0,0,fx,fz);
    this.impact.trip=true;
    if (!blocked) {
      this.velocity=Math.sqrt(2*15.5*lift);
      this.grounded=false;
      this.drop=0;
    }
    return true;
  }

  move(axis,delta,assist) {
    if (!delta) return;
    const hits=contacts(this.x+(axis==='x'?delta:0),this.z+(axis==='z'?delta:0));
    let feet=this.y,stepUp=false;
    for (const {floor,ceiling,piece} of hits) {
      if (ceiling>=this.y+this.height-epsilon || floor<=this.y+epsilon) continue;
      // A rampa pode alcançar os pés antes do ápice. Só aceita a subida
      // real da superfície neste passo, nunca a face lateral da laje.
      const rise=delta*(axis==='z'?-piece.slope:piece.gradeX||0);
      const rampLanding=rise>0 && floor-this.y<=rise+epsilon;
      // Retoma a passada ao alcançar o próximo piso de cima, se o degrau
      // imediatamente anterior já estiver sob os pés.
      const step=piece.stepRise;
      const stairLanding=step
        ? axis==='x' && delta>0 &&
          floor-this.y<=step+epsilon && hits.some(h=>h.floor<=this.y+epsilon &&
            Math.abs(h.floor+step-floor)<epsilon)
        : piece.stairs && axis==='z' && delta<0 &&
          this.velocity*tick<=-delta*.36 && hits.some(h=>h.piece.stairs &&
            h.floor<=this.y+epsilon && Math.abs(h.floor+.18-floor)<epsilon);
      // O pé pode completar o salto antes do ápice, inclusive rente ao corrimão.
      const vault=(piece.handrail || piece.vaultable) && this.jumping && this.velocity>=-fallLimit &&
        floor-this.y<=(this.velocity>1.2?.27:footAssist);
      if (vault || assist && (!piece.stairs || piece.stairEnd) && !piece.shell && (!piece.slope || piece.yaw) && floor-this.y<=footAssist) {
        stepUp=true;
      } else if ((!this.grounded && !rampLanding && !stairLanding) || floor-this.y>.201) return piece;
      feet=Math.max(feet,floor);
    }
    if (hits.some(h=>h.floor>feet+epsilon && h.ceiling<feet+this.height-epsilon)) return;
    if (stepUp) {
      // Exige espaço para a cabeça em ambos os lados da borda.
      if (contacts(this.x,this.z).some(h=>h.floor>this.y+epsilon && h.ceiling<feet+this.height)) {
        return hits.find(h=>h.floor===feet)?.piece;
      }
      if (feet-this.y>.12) this.stride=.22;
      this.velocity=0;
      this.grounded=true;
      this.jumping=false;
    }
    this[axis]+=delta;
    this.y=feet;
  }

  climb=null;
  pipe=null;
  pipeDelay=0;
  onWall=false;

  climbWall(direction) {
    this.y=Math.max(wall.top-4,Math.min(wall.top-1.2,this.y+direction*1.6*tick));
    this.eye=this.y+1.53;
    this.sprintTime=this.velocity=this.drop=0;
    this.grounded=this.jumping=false;
    if (direction>0 && this.y>=wall.top-1.2) {
      this.tryGrab(0,-1);
      if (this.climb) this.onWall=false;
    } else if (direction<0 && this.y<=wall.top-4) {
      this.onWall=false;
      this.grounded=true;
    }
  }
  jumping=false;
  drop=0;
  landingDrop=0;
  gravity=15.5;
  sprintTime=0;
  slide=null;
  resume=null;
  tuck=0;
  momentum=null;

  impairment=0;
  impact=null;
  bounce=null;
  clock=0;
  sideHits=[];
  coasting=false;
  speed=0;

  startSlide() {
    if (!this.grounded || this.bend || this.slide || !this.momentum) return false;
    if (this.momentum.speed<2.2) return false;
    this.bounce=null;
    const fast=smooth((this.momentum.speed-6.8)/5.2);
    this.slide={...this.momentum,t:0,duration:.9+.45*fast};
    this.momentum=null;
    this.sprintTime=0;
    return true;
  }

  get lean() {
    const b=this.bounce;
    if (b) return b.side*b.strength*smooth(b.t/.065)*smooth((b.duration-b.t)/.55);
    return this.impact ? this.impact.initialLean*(1-smooth(this.impact.t/.24)) : 0;
  }

  resumeSlide() {
    if (this.slide) this.slide.resume=true;
  }

  knockDown(front,side,strength,nx,nz,force,tx,tz,fx,fz) {
    const initialLean=this.lean;
    this.sideHits=[];
    this.airMotion=null;
    this.slide=this.slideCarry=this.resume=this.momentum=this.bounce=null;
    this.sprintTime=0;
    this.coasting=this.jumping=false;
    this.impact={front,side,strength,x:nx,z:nz,force,driftX:tx,driftZ:tz,
      initialLean,t:0,still:0,down:false,rising:0,airTime:0,
      rig:new Ragdoll(this,fx,fz)};
  }

  standUp() {
    const h=this.impact;
    if (!h?.down || h.rising || !this.grounded) return;
    h.rising=tick;
  }

  get fall() {
    const hit=this.impact;
    if (!hit) return 0;
    const collapse=Math.max(smooth((hit.t-.22)/.49),smooth(hit.airTime/.38));
    return collapse*(1-smooth(hit.rising/.72));
  }

  get sprintStage() {
    if (!this.sprintTime) return 0;
    if (this.sprintTime<1) return 1;
    return this.sprintTime<2.4 ? 2 : 3;
  }

  // Separa o movimento paralelo à parede do componente que entrou nela.
  collide(vx,vz,blockX,blockZ,fx,fz) {
    const speed=Math.hypot(vx,vz);
    const normal=Math.hypot(blockX?vx:0,blockZ?vz:0);
    if (normal<.6) return;
    const nx=blockX ? -vx/normal : 0;
    const nz=blockZ ? -vz/normal : 0;
    const tx=vx+nx*normal,tz=vz+nz*normal;
    const tangent=Math.hypot(tx,tz);
    // Procura apoio nas duas extremidades do contato. Uma só extremidade
    // bloqueada indica quina exposta, inclusive em peças contíguas.
    const edge=radius+.002;
    const blocked=offset=>{
      const x=this.x+(blockX ? vx*tick-Math.sign(nx)*edge : offset);
      const z=this.z+(blockZ ? vz*tick-Math.sign(nz)*edge : offset);
      return contactsAtPoint(x,z,this.y,this.height);
    };
    const left=blocked(-.24),right=blocked(.24);
    const corner=(blockX && blockZ) || !left || !right;
    const incidence=normal/speed;
    const front=!corner && incidence>.91;
    const last=this.bounce;
    const plane=this.x*nx+this.z*nz;
    const same=last && last.nx===nx && last.nz===nz && Math.abs(last.plane-plane)<.15;
    if (same || speed<(last ? 6:8)*(1-.62*this.impairment)) return;
    const side=Math.sign(fx*nz-fz*nx) || Math.sign(vx*nz-vz*nx) || 1;
    const strength=Math.min(1,speed/12)*(.18+.82*incidence**2)*(corner ? .65:1);
    this.sideHits=this.sideHits.filter(time=>this.clock-time<2);
    if (!front && normal>=2 && this.clock-(this.sideHits.at(-1) ?? -1)>.12) {
      this.sideHits.push(this.clock);
    }
    if (front || this.sideHits.length>=(this.impairment>.45 ? 2:3)) {
      this.knockDown(front,side,strength,nx,nz,normal*(front ? .68:.57),
        front ? 0:tx,front ? 0:tz,fx,fz);
      return;
    }
    // Limite de restituição: o produto com a direção de entrada fica positivo.
    const push=Math.min(.76*normal,.9*tangent*tangent/normal);
    const escape=corner && tangent<2 ? (Number(left)-Number(right))*speed*.48 : 0;
    this.bounce={t:0,nx,nz,plane,side,duration:.68,
      vx:tx+nx*push+(blockZ ? escape:0),vz:tz+nz*push+(blockX ? escape:0),strength};
  }

  tryGrab(fx,fz) {
    for (const plan of ledges(this,fx,fz,radius)) {
      const {end,feet}=plan;
      const floor=Math.max(...feet.map(f=>f.y));
      // O corpo precisa passar acima do ponto mais alto sob a base inteira.
      const top=Math.max(...contacts(end.x,end.z).map(h=>
        h.piece===plan.piece || h.floor<=floor+.22 ? h.floor : -Infinity));
      if (top-this.y<=waist || top<floor-epsilon || top-this.y>1.7) continue;
      if (contacts(this.x,this.z).some(h=>h.floor>this.y+epsilon &&
          h.ceiling<top+standing)) continue;
      let clear=true,peak=top;
      for (let i=0;i<=48;i++) {
        const x=this.x+(end.x-this.x)*i/48;
        const z=this.z+(end.z-this.z)*i/48;
        const hits=contacts(x,z);
        for(const h of hits) if(h.piece===plan.piece) peak=Math.max(peak,h.floor);
        if (hits.some(h=>h.floor>top+epsilon && h.piece!==plan.piece && h.ceiling<peak+standing)) {
          clear=false;
          break;
        }
      }
      if (!clear) continue;
      if (this.sprintStage===3) {
        this.knockDown(true,1,1,-plan.dx,-plan.dz,7,0,0,fx,fz);
        return;
      }
      this.sprintTime=0;
      this.bounce=null;
      this.drop=0;
      this.slideCarry=null;
      this.climb={...plan,x:this.x,y:this.y,z:this.z,top,peak,t:0};
      this.velocity=0;
      this.jumping=false;
      return;
    }
  }

  pullUp() {
    const c=this.climb;
    c.t=Math.min(1,c.t+tick/.88);
    const lift=smooth((c.t-.14)/.52);
    const advance=smooth((c.t-.66)/.34);
    this.y=c.y+(c.peak-c.y)*lift-(c.peak-c.top)*smooth((c.t-.94)/.06);
    this.x=c.x+(c.end.x-c.x)*advance;
    this.z=c.z+(c.end.z-c.z)*advance;
    if(advance) this.y=Math.max(this.y,contact(c.piece,this.x,this.z)?.floor ?? -Infinity);
    this.eye=this.y+1.53-.54*Math.sin(Math.PI*c.t)**2;
    if (c.t===1) {
      this.climb=null;
      this.grounded=true;
    }
  }

  step({pipeOrbit=0,pipeAxis,pipeSlide=false,updraft=false,x=0,z=0,run=false,crouch=false,jump=false,edgeLaunch=false,grab=false,fx=0,fz=-1}) {
    this.landingDrop=0;
    this.boostedLaunch=false;
    this.clock+=tick;
    this.stride=Math.max(0,this.stride-tick);
    const previous=this.momentum,previousSpeed=this.speed,oldY=this.y;
    this.coasting=false;
    this.speed=0;
    this.momentum=null;
    if (this.grounded || this.climb || this.impact) this.airMotion=null;
    this.pipeDelay=Math.max(0,this.pipeDelay-tick);
    if(this.impact) this.pipe=null;
    if(this.pipe) return onPipe(this,tick,pipeAxis??(x*fx+z*fz),run,pipeSlide,jump,fx,fz,pipeOrbit,orbitBlocked);
    if (this.climb) return this.pullUp();
    // No painel vertical, soltar W mantém o apoio e S permite descer.
    if (!this.onWall && !this.impact && !this.slide && !this.bend &&
        this.grounded && !jump && grab && fz<-.65 && z<0 &&
        Math.abs(this.y-(wall.top-4))<epsilon && Math.abs(this.x-wall.x)<1.08 &&
        this.z>=wall.front+radius-epsilon && this.z<wall.front+.45 && this.sprintStage<3) {
      this.onWall=true;
    }
    if (this.onWall) {
      const input=x*fx+z*fz;
      return this.climbWall(Math.abs(input)>.5 ? Math.sign(input):0);
    }
    const hit=this.impact;
    if (hit) {
      hit.t+=tick;
      run=jump=grab=false;
      x=z=0;
      if (hit.rising) hit.rising+=tick;
      if (!this.grounded) hit.airTime+=tick;
    }
    if (this.grounded && this.slide?.resume && !contacts(this.x,this.z).some(
      h=>h.floor>this.y+epsilon && h.ceiling<this.y+standing)) {
      this.resume={...this.slide,from:previousSpeed,t:0};
      this.slide=null;
      this.sprintTime=this.resume.stageTime;
    }
    const slide=this.slide;
    if (this.resume && (crouch || !this.grounded || this.resume.t>.36)) this.resume=null;
    if (this.resume) {
      const r=this.resume;
      r.t+=tick;
      if (!x && !z) { x=r.x; z=r.z; }
      run=true;
      crouch=false;
      jump=false;
    }
    if (slide) {
      x=slide.x;
      z=slide.z;
      crouch=true;
      run=false;
      jump=false;
    }
    // A postura leva 0,30 s e pode inverter no meio do movimento.
    if (this.grounded && crouch) this.bend=Math.min(1,this.bend+tick/(slide ? .16:.30));
    else if ((this.grounded || this.slideCarry) && this.bend>0 && !contacts(this.x,this.z).some(
      h=>h.floor>this.y+epsilon && h.ceiling<this.y+standing)) {
      this.bend=Math.max(0,this.bend-tick/.30);
    }
    const blend=this.bend*this.bend*(3-2*this.bend);
    // Mantém o corpo baixo até haver espaço para voltar ao agachamento.
    if (slide) this.tuck=Math.min(1,this.tuck+tick/.16);
    else if (this.tuck && !contacts(this.x,this.z).some(
      h=>h.floor>this.y+epsilon && h.ceiling<this.y+low)) {
      this.tuck=Math.max(0,this.tuck-tick/.18);
    }
    this.height=standing+(low-standing)*blend-.32*smooth(this.tuck);

    const launch=jump && (this.grounded || edgeLaunch) && this.bend===0;
    if (launch) {
      this.jumping=true;
      this.velocity=5.5;
      // Conserva o impulso da subida rápida, independente do tempo de tecla.
      if(previous && previous.speed>8) {
        for(const {piece:p,floor} of contacts(this.x,this.z)) {
          if(Math.abs(floor-this.y)>=epsilon || !(p.slope || p.gradeX || p.stairs)) continue;
          const gx=p.stepRise?p.stepRise/p.stepRun:p.gradeX||0,gz=-p.slope;
          const grade=Math.hypot(gx,gz);
          const along=grade ? (previous.x*gx+previous.z*gz)/grade : -previous.z;
          this.velocity+=Math.max(0,along*previous.speed-8)*.5;
          break;
        }
      }
      this.grounded=false;
    }
    const length=Math.hypot(x,z);
    const forward=length ? Math.max(0,(x*fx+z*fz)/length) : 0;
    const sprint=run && forward>.5 && (!this.bend || this.resume);
    if (!sprint) this.sprintTime=0;
    const time=this.sprintTime;
    const pace=6.8+1.7*smooth((time-1)/.7)+2.3*smooth((time-2.4)/.8);
    const speed=run ? (sprint ? pace : 4.8) : 3.4;
    const startX=this.x,startZ=this.z;
    let travelSpeed=speed+(1.9-speed)*blend;
    if (slide) travelSpeed=slide.speed*(1-.4*smooth(slide.t/slide.duration));
    if (this.resume) {
      const r=this.resume;
      travelSpeed=r.from+(speed-r.from)*smooth(r.t/.20);
      if (!this.bend || hit) this.resume=null;
    }
    const distance=tick*travelSpeed/Math.max(1,length);
    let vx=x*distance/tick,vz=z*distance/tick;
    // Conserva o módulo da velocidade nas diagonais e suaviza a mudança
    // de direção no terceiro estágio sem interferir na mira.
    if (sprint && previous && time>=2.4 && previous.speed>8) {
      const angle=Math.atan2(previous.x*vz-previous.z*vx,previous.x*vx+previous.z*vz);
      const turn=Math.max(-10*tick,Math.min(10*tick,angle));
      vx=speed*(previous.x*Math.cos(turn)-previous.z*Math.sin(turn));
      vz=speed*(previous.z*Math.cos(turn)+previous.x*Math.sin(turn));
    }
    // Freia até o ritmo solicitado, inclusive ao soltar só o Shift.
    if (!updraft && previous && (!run || !length) && !crouch && !hit && !slide) {
      const dx=previous.x*previous.speed-vx,dz=previous.z*previous.speed-vz;
      const delta=Math.hypot(dx,dz);
      const brake=length && dx*vx+dz*vz>0 ? Math.min(19,(previous.speed-3.4)/.18) : 19;
      const deceleration=this.grounded ? Math.max(6,brake)-5*smooth((previous.speed-8)/4) : 2;
      const remaining=1-deceleration*tick/Math.max(epsilon,delta);
      if (remaining>0) {
        vx+=dx*remaining;
        vz+=dz*remaining;
        this.coasting=true;
      }
    }
    if (this.airMotion && !slide && !this.slideCarry && !this.bounce && !hit) {
      this.steerInAir(vx,vz,updraft);
      vx=this.airMotion.x;
      vz=this.airMotion.z;
    }
    // Impulso único no plano horizontal. A inércia aérea dissipa o extra.
    const takeoff=Math.hypot(vx,vz);
    if (launch && sprint && time>=3.2 && previousSpeed>=10.79 && takeoff>=10.79 &&
        !slide && !this.slideCarry && !this.bounce) {
      const boost=13.3/takeoff;
      vx*=boost;
      vz*=boost;
      this.boostedLaunch=true;
      // Na saída de uma borda o movimento aéreo pode já ter começado.
      this.airMotion=null;
    }
    if (this.slideCarry) {
      const carry=this.slideCarry;
      carry.t+=tick;
      const weight=1-smooth(carry.t/.38);
      vx+=(carry.vx-vx)*weight;
      vz+=(carry.vz-vz)*weight;
      if (carry.t>=.38 || hit) this.slideCarry=null;
    }
    const bounce=this.bounce;
    if (bounce) {
      bounce.t+=tick;
      // Recupera o controle aos poucos. Soltar a corrida continua freando.
      const steer=smooth((bounce.t-.28)/.36);
      const carry=1-smooth(bounce.t/.68);
      const weight=run && length ? 1-steer : carry;
      vx+=(bounce.vx-vx)*weight;
      vz+=(bounce.vz-vz)*weight;
      if (bounce.t>=bounce.duration) this.bounce=null;
    }
    if (hit) {
      const impulse=(1-smooth((hit.t-(hit.trip ? .34:.12))/.61))*hit.force;
      const drift=1-smooth(hit.t/.62);
      vx=hit.x*impulse+hit.driftX*drift;
      vz=hit.z*impulse+hit.driftZ*drift;
    }
    // Na subida do salto, resolve primeiro a altura disponível sob o teto.
    // Quedas longas ganham aceleração sem alterar o arco do salto normal.
    this.gravity=updraft ? -1.55 : 15.5+12.5*smooth((this.drop-1.25)/4);
    this.velocity-=this.gravity*tick;
    if(updraft && this.velocity>0) {
      this.grounded=false;
      if(this.velocity>2.65) this.velocity=Math.max(2.65,this.velocity-8*tick);
    }
    if (this.velocity>0) {
      let ceiling=Infinity;
      for (const h of contacts(this.x,this.z)) {
        if (h.floor>this.y+epsilon) ceiling=Math.min(ceiling,h.ceiling);
      }
      const rise=Math.min(this.velocity*tick,Math.max(0,ceiling-this.height-this.y));
      this.y+=rise;
      if (rise<this.velocity*tick) this.velocity=0;
    }
    const airborne=!this.grounded;
    const assist=airborne && !hit && !slide && !this.bend && !this.bounce &&
      this.velocity<=1.2 && this.velocity>=-fallLimit;
    // Desvia pela tangente, inclusive nas duas pontas do C.
    if(!airborne && !hit && !slide && Math.hypot(vx,vz)<6) {
      const edge=contacts(this.x+vx*tick,this.z+vz*tick).find(h=>
        (h.piece.sofa || h.piece.table) && h.floor>this.y+.201 && h.ceiling<this.y+this.height);
      if(edge) {
        const p=edge.piece,dx=this.x-p.x,dz=this.z-(p.front-p.depth/2);
        let nx=dx,nz=dz;
        if(p.sofa) {
          let a=Math.atan2(-dz,dx);
          if(a<sofaStart) a+=2*Math.PI;
          if(a>sofaEnd) a=dx>0?sofaStart:sofaEnd;
          const u=Math.cos(a),v=-Math.sin(a);
          const r=Math.max(p.sofa.inner,Math.min(p.sofa.outer,dx*u+dz*v));
          nx-=r*u;nz-=r*v;
        }
        const norm=Math.hypot(nx,nz)||1;
        nx/=norm;nz/=norm;
        if(vx*nx+vz*nz<0) {
          const tangent=vz*nx-vx*nz,speed=Math.hypot(vx,vz);
          const glide=(Math.sign(tangent) || 1)*Math.max(Math.abs(tangent),speed*.38);
          vx=-nz*glide+nx*.04;
          vz=nx*glide+nz*.04;
        }
      }
    }
    const wallX=this.move('x',vx*tick,assist);
    const wallZ=this.move('z',vz*tick,assist);
    const blockX=Math.abs(vx)>epsilon && this.x===startX;
    const blockZ=Math.abs(vz)>epsilon && this.z===startZ;
    const obstacle=w=>w && !w.stairs && !w.slope;
    const airWall=obstacle(wallX)||obstacle(wallZ);
    const tooFast=this.velocity < -fallLimit;
    const legWall=Math.abs(vx)>Math.abs(vz) ? wallX || wallZ : wallZ || wallX;
    const directLegHit=(wallX && Math.abs(vx)>4) || (wallZ && Math.abs(vz)>4);
    const tripped=!hit && !slide && directLegHit && (!airborne || tooFast) &&
      this.tripOver(legWall,vx,vz,fx,fz);
    if (!tripped && !hit && airborne && airWall && this.velocity<=1.2 &&
        (this.sprintStage===3 || tooFast || Math.hypot(vx,vz)>9.5)) {
      const nx=obstacle(wallX)?-vx:0,nz=obstacle(wallZ)?-vz:0;
      const normal=Math.hypot(nx,nz);
      if (normal>5 && normal/Math.hypot(vx,vz)>.9) {
        this.knockDown(true,1,1,nx/normal,nz/normal,7,0,0,fx,fz);
      } else this.collide(vx,vz,!!nx,!!nz,fx,fz);
    } else if (!tripped && !hit && !slide && !airborne && (blockX || blockZ)) {
      this.collide(vx,vz,blockX,blockZ,fx,fz);
    }

    // O campo permite acelerar no ar enquanto houver avanço.
    const progress=(this.x-startX)*fx+(this.z-startZ)*fz;
    if (this.impact || (this.grounded && !this.bounce && progress<=epsilon)) this.sprintTime=0;
    else if (sprint && (this.grounded || (updraft && progress>epsilon))) this.sprintTime=Math.min(3.2,time+tick);

    let support=-Infinity;
    for (const {floor} of contacts(this.x,this.z)) {
      if (floor<=this.y+epsilon) support=Math.max(support,floor);
    }
    const next=this.y+Math.min(0,this.velocity*tick);
    if ((this.velocity<=0 && next<=support) || (this.grounded && this.y-support<=.201)) {
      // Distância desde o ápice, antes de zerar a queda. Escalar não passa aqui.
      if(airborne) this.landingDrop=this.drop+Math.max(0,oldY-support);
      this.jumping=false;
      this.y=support;
      this.velocity=0;
      this.grounded=true;
    } else {
      this.grounded=false;
      this.y=next;
    }
    if (!this.grounded && !this.impact && !slide && !this.slideCarry && !this.bounce) {
      if (!this.airMotion) {
        this.airMotion={x:vx,z:vz,maxSpeed:Math.max(2,Math.hypot(vx,vz))};
      }
      // Conserva a corrida durante a subida junto a uma borda, mas não
      // acumula força pressionando uma parede durante a descida.
      if (updraft || this.velocity<=0) {
        if (blockX) this.airMotion.x=0;
        if (blockZ) this.airMotion.z=0;
      }
    }
    if(contactPipe(this)) return;
    if (this.grounded || this.velocity>=0) this.drop=0;
    else this.drop+=Math.max(0,oldY-this.y);
    if (!updraft && this.drop>12 && !this.impact) {
      const side=Math.sign(fx*vz-fz*vx) || (Math.random()<.5 ? -1:1);
      this.knockDown(false,side,1,-fz*side,fx*side,0,vx,vz,fx,fz);
    }
    if (!this.grounded && !this.jumping && this.bounce && !this.impact) {
      const b=this.bounce;
      this.knockDown(false,b.side,b.strength,b.nx,b.nz,0,b.vx,b.vz,fx,fz);
    }
    const moved=Math.hypot(this.x-startX,this.z-startZ);
    this.speed=moved/tick;
    if (slide && !this.impact) {
      slide.t+=tick;
      slide.air=this.grounded ? 0:(slide.air || 0)+tick;
      if (slide.air>=.22 || (slide.air && slide.t>=slide.duration)) {
        this.slideCarry={vx,vz,t:0};
        this.slide=null;
      }
      // Dê tempo para abaixar na entrada de um vão baixo.
      if (slide.t>=slide.duration || (this.tuck===1 && moved<epsilon)) this.slide=null;
    } else if ((run || this.coasting) && !this.impact && (this.grounded || this.jumping) && !this.bend && moved>epsilon) {
      this.momentum={stageTime:this.sprintTime || previous?.stageTime || 0,x:(this.x-startX)/moved,z:(this.z-startZ)/moved,speed:moved/tick};
    }
    // Também aceita uma aproximação em queda sem salto prévio.
    if (!this.grounded && !this.impact && !this.bounce && !this.slide && !this.bend &&
        grab && this.velocity<=1.2 && this.velocity>=-fallLimit && x*fx+z*fz>.5) {
      this.tryGrab(fx,fz);
    }
    const target=this.y+this.height-.12-this.fall*1.26-.055*Math.sin(Math.PI*this.stride/.22);
    this.eye=Math.min(target+.05,Math.max(this.y+.24,
      this.grounded?this.eye+(target-this.eye)*(this.stride ? .105:.16):target));
    if (hit) {
      hit.still=this.grounded && hit.t>.78 && moved<epsilon ? hit.still+tick : 0;
      hit.rig.update(this,tick);
      if (hit.still>.38) hit.down=true;
      if (hit.rising>=.72) this.impact=null;
    }
  }
}
