import {ledges} from './ledge.js';
import {pieces, surface} from './room.js';

export const tick = 1/120;
const radius=.32, standing=1.65, low=.96, epsilon=1e-7;

// Volume de contato de base quadrada. Calcula os extremos da laje
// apenas no trecho sob o corpo, inclusive nas pontas das rampas.
function contacts(x,z) {
  const hits=[];
  for (const p of pieces) {
    if (x+radius<=p.left || x-radius>=p.right ||
        z+radius<=p.back || z-radius>=p.front) continue;
    hits.push({
      piece:p,
      floor:surface(p,Math.max(p.back,z-radius)),
      ceiling:surface(p,Math.min(p.front,z+radius))-p.thickness
    });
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

  move(axis,delta) {
    if (!delta) return;
    const hits=contacts(this.x+(axis==='x'?delta:0),this.z+(axis==='z'?delta:0));
    let feet=this.y;
    for (const {floor,ceiling,piece} of hits) {
      if (ceiling>=this.y+this.height-epsilon || floor<=this.y+epsilon) continue;
      // A rampa pode alcançar os pés antes do ápice. Só aceita a subida
      // real da superfície neste passo, nunca a face lateral da laje.
      const rampLanding=axis==='z' && piece.slope && delta<0 &&
        floor-this.y<=-delta*piece.slope+epsilon;
      // Retoma a passada ao alcançar o próximo piso de cima, se o degrau
      // imediatamente anterior já estiver sob os pés.
      const stairLanding=piece.stairs && axis==='z' && delta<0 &&
        this.velocity*tick<=-delta*.36 && hits.some(h=>h.piece.stairs &&
          h.floor<=this.y+epsilon && Math.abs(h.floor+.18-floor)<epsilon);
      if ((!this.grounded && !rampLanding && !stairLanding) || floor-this.y>.201) return;
      feet=Math.max(feet,floor);
    }
    if (hits.some(h=>h.floor>feet+epsilon && h.ceiling<feet+this.height-epsilon)) return;
    this[axis]+=delta;
    this.y=feet;
  }

  climb=null;
  jumping=false;
  jumpStart=0;
  sprintTime=0;
  slide=null;
  resume=null;
  jumpTime=0;
  released=false;
  boost=0;
  tuck=0;
  momentum=null;

  impact=null;
  bounce=null;
  coasting=false;
  speed=0;

  startSlide() {
    if (!this.grounded || this.bend || this.slide || !this.momentum) return false;
    if (this.momentum.speed<2.2) return false;
    this.bounce=null;
    const fast=smooth((this.momentum.speed-6.8)/5.2);
    this.slide={...this.momentum,t:0,duration:.9+.45*fast};
    this.boost=0;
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
    const s=this.slide;
    if (!s || s.duration-s.t>.32) return;
    s.resume=true;
  }

  get fall() {
    const hit=this.impact;
    return hit ? smooth(hit.t/.34)*smooth((hit.duration-hit.t)/.5) : 0;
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
    const front=normal/speed>.91;
    const last=this.bounce;
    const plane=this.x*nx+this.z*nz;
    const same=last && last.nx===nx && last.nz===nz && Math.abs(last.plane-plane)<.15;
    const second=last && !same && normal>=2 && speed>=6;
    if (same || (!second && speed<8)) return;

    // A câmera acompanha o lado do impacto mesmo se o jogador virar a mira.
    const side=Math.sign(fx*nz-fz*nx) || Math.sign(vx*nz-vz*nx) || 1;
    if (front || second) {
      this.resume=null;
      this.impact={t:0,front,side,initialLean:this.lean,duration:front ? 1.05:1.2,
        x:nx,z:nz,force:normal*(front ? .55:.38),
        driftX:front ? 0:tx,driftZ:front ? 0:tz};
      this.bounce=null;
      this.sprintTime=0;
      this.coasting=false;
      return;
    }
    // Limite de restituição: o produto com a direção de entrada fica positivo.
    const push=Math.min(.76*normal,.9*tangent*tangent/normal);
    this.bounce={t:0,nx,nz,plane,side,duration:.68,
      vx:tx+nx*push,vz:tz+nz*push,strength:Math.min(1,normal/7)};
  }

  tryGrab(fx,fz) {
    for (const plan of ledges(this,fx,fz,radius)) {
      const {end,feet}=plan;
      const floor=Math.max(...feet.map(f=>f.y));
      // O corpo precisa passar acima do ponto mais alto sob a base inteira.
      const top=Math.max(...contacts(end.x,end.z).map(h=>
        h.floor<=floor+.22 ? h.floor : -Infinity));
      if (top<floor-epsilon || top-this.y>1.7) continue;
      if (contacts(this.x,this.z).some(h=>h.floor>this.y+epsilon &&
          h.ceiling<top+standing)) continue;
      let clear=true;
      for (let i=0;i<=48;i++) {
        const x=this.x+(end.x-this.x)*i/48;
        const z=this.z+(end.z-this.z)*i/48;
        if (contacts(x,z).some(h=>h.floor>top+epsilon && h.ceiling<top+standing)) {
          clear=false;
          break;
        }
      }
      if (!clear) continue;
      this.sprintTime=0;
      this.bounce=null;
      this.climb={...plan,x:this.x,y:this.y,z:this.z,top,t:0};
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
    this.y=c.y+(c.top-c.y)*lift;
    this.x=c.x+(c.end.x-c.x)*advance;
    this.z=c.z+(c.end.z-c.z)*advance;
    this.eye=this.y+1.53-.54*Math.sin(Math.PI*c.t)**2;
    if (c.t===1) {
      this.climb=null;
      this.grounded=true;
    }
  }

  step({x=0,z=0,run=false,crouch=false,jump=false,jumpHeld=true,grab=false,fx=0,fz=-1}) {
    const previous=this.momentum,previousSpeed=this.speed;
    this.coasting=false;
    this.speed=0;
    this.momentum=null;
    if (this.climb) return this.pullUp();
    const hit=this.impact;
    if (hit) {
      hit.t+=tick;
      run=jump=grab=false;
      x=z=0;
      if (hit.t>=hit.duration) this.impact=null;
    }
    if (this.slide?.resume && !contacts(this.x,this.z).some(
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
    else if (this.grounded && this.bend>0 && !contacts(this.x,this.z).some(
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

    if (jump && this.grounded && this.bend===0) {
      this.jumpStart=this.y;
      this.jumping=true;
      this.slopeSpeed=0;
      this.jumpTime=0;
      this.released=false;
      // Preserva parte do impulso vertical ganho na subida em alta velocidade.
      const uphill=previous ? Math.max(0,-previous.z*previous.speed) : 0;
      if (uphill>8 && contacts(this.x,this.z).some(h=>
        (h.piece.slope || h.piece.stairs) && Math.abs(h.floor-this.y)<epsilon)) {
        this.slopeSpeed=.46*uphill;
      }
      this.grounded=false;
      this.velocity=1.95+this.slopeSpeed;
    }
    // O salto começa na pressão. Soltar encerra o impulso vertical uma só vez.
    if (this.jumping && !this.released) {
      if (!jumpHeld || this.jumpTime>=.3) {
        this.released=true;
        if (this.jumpTime<=.075 && !jumpHeld) {
          if (run && x*fx+z*fz>.5) this.boost=.68;
        } else if (this.jumpTime<.3) {
          this.velocity=Math.min(this.velocity,this.slopeSpeed+1.1+2.6*smooth((this.jumpTime-.075)/.225));
        }
      } else {
        if (Math.abs(this.jumpTime-.075)<epsilon) this.velocity+=3.65-.75*this.slopeSpeed;
        if (this.jumpTime>=.075 && this.jumpTime<.22) this.velocity+=9*tick;
        this.jumpTime+=tick;
      }
    }
    const length=Math.hypot(x,z);
    const forward=length ? Math.max(0,(x*fx+z*fz)/length) : 0;
    const sprint=run && forward>.5 && (!this.bend || this.resume);
    this.boost=sprint ? Math.max(0,this.boost-tick) : 0;
    if (!sprint) this.sprintTime=0;
    const time=this.sprintTime;
    const pace=6.8+1.7*smooth((time-1)/.7)+3.5*smooth((time-2.4)/.8)+3*smooth(this.boost/.45);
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
      const turn=Math.max(-6*tick,Math.min(6*tick,angle));
      vx=speed*(previous.x*Math.cos(turn)-previous.z*Math.sin(turn));
      vz=speed*(previous.z*Math.cos(turn)+previous.x*Math.sin(turn));
    }
    // Freia até o ritmo solicitado, inclusive ao soltar só o Shift.
    if (previous && (!run || !length) && !crouch && !hit && !slide) {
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
      const impulse=(1-smooth(hit.t/(hit.front ? .43:.29)))*hit.force;
      const drift=1-smooth(hit.t/.42);
      vx=hit.x*impulse+hit.driftX*drift;
      vz=hit.z*impulse+hit.driftZ*drift;
    }
    // Na subida do salto, resolve primeiro a altura disponível sob o teto.
    this.velocity-=15.5*tick;
    if (this.velocity>0) {
      let ceiling=Infinity;
      for (const h of contacts(this.x,this.z)) {
        if (h.floor>this.y+epsilon) ceiling=Math.min(ceiling,h.ceiling);
      }
      const rise=Math.min(this.velocity*tick,ceiling-this.height-this.y);
      this.y+=rise;
      if (rise<this.velocity*tick) { this.velocity=0; this.released=true; }
    }
    this.move('x',vx*tick);
    this.move('z',vz*tick);

    const blockX=Math.abs(vx)>epsilon && this.x===startX;
    const blockZ=Math.abs(vz)>epsilon && this.z===startZ;
    if (!hit && !slide && this.grounded && (blockX || blockZ)) {
      this.collide(vx,vz,blockX,blockZ,fx,fz);
    }

    // Só acumula corrida com avanço real no chão. O salto conserva o ritmo.
    const progress=(this.x-startX)*fx+(this.z-startZ)*fz;
    if (this.impact || (this.grounded && !this.bounce && progress<=epsilon)) this.sprintTime=0;
    else if (sprint && this.grounded) this.sprintTime=Math.min(3.2,time+tick);

    let support=-Infinity;
    for (const {floor} of contacts(this.x,this.z)) {
      if (floor<=this.y+epsilon) support=Math.max(support,floor);
    }
    const next=this.y+Math.min(0,this.velocity*tick);
    if (next<=support || (this.grounded && this.y-support<=.201)) {
      this.jumping=false;
      this.y=support;
      this.velocity=0;
      this.grounded=true;
    } else {
      this.grounded=false;
      this.y=next;
    }
    const moved=Math.hypot(this.x-startX,this.z-startZ);
    this.speed=moved/tick;
    if (slide) {
      slide.t+=tick;
      // Dê tempo para abaixar na entrada de um vão baixo.
      if (slide.t>=slide.duration || !this.grounded || (this.tuck===1 && moved<epsilon)) this.slide=null;
    } else if ((run || this.coasting) && !this.impact && (this.grounded || this.jumping) && !this.bend && moved>epsilon) {
      this.momentum={stageTime:this.sprintTime || previous?.stageTime || 0,x:(this.x-startX)/moved,z:(this.z-startZ)/moved,speed:moved/tick};
    }
    // Entre plataformas, a altura de saída limita a queda permitida.
    // O alcance das mãos e a folga para subir continuam em tryGrab.
    const canReach=this.jumpStart>0 ? this.y>=this.jumpStart-.25 : this.velocity>=-3.7;
    if (!this.impact && grab && this.jumping && (this.released || this.jumpTime>.075) && this.velocity<1.2 && canReach && x*fx+z*fz>.5) {
      this.tryGrab(fx,fz);
    }
    const target=this.y+this.height-.12-this.fall*.98;
    this.eye=Math.min(target+.05,Math.max(this.y+.5,
      this.grounded?this.eye+(target-this.eye)*.16:target));
  }
}
