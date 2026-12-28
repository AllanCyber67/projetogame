import {Vector3} from '../novo-jogo/vendor/three.module.js';
import {contact as footprint} from './footprint.js';
import {pieces,surface} from './room.js';

const random=()=>2*Math.random()-1;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

// Resolve cada junta contra a superfície local da peça, inclusive por baixo.
function contact(q,r) {
  for (const p of pieces) {
    if(p.yaw) {
      const hit=footprint(p,q.x,q.z,r);
      if(!hit || q.y-r>=hit.floor || q.y+r<=hit.ceiling) continue;
      let dy=hit.floor+r-q.y;
      if(q.y-hit.ceiling+r<dy) dy=hit.ceiling-r-q.y;
      let push=null,depth=Math.abs(dy);
      for(const [nx,nz,half] of p.faces) {
        const dist=half+r*(Math.abs(nx)+Math.abs(nz))-(q.x-p.x)*nx-(q.z-p.cz)*nz;
        if(dist<depth) { depth=dist; push=[nx,nz]; }
      }
      if(push) {q.x+=depth*push[0];q.z+=depth*push[1];}
      else q.y+=dy;
      continue;
    }
    if (q.x+r<=p.left || q.x-r>=p.right || q.z+r<=p.back || q.z-r>=p.front) continue;
    const top=surface(p,clamp(q.z,p.back,p.front));
    const dy=top+r-q.y,under=q.y-top+p.thickness+r;
    if (dy<=0 || under<=0) continue;
    if(p.roundRadius) {
      const x=q.x-p.x,z=q.z-(p.back+p.front)/2,d=Math.hypot(x,z);
      const penetration=p.roundRadius+r-d;
      if(penetration<=0) continue;
      if(penetration>=Math.min(dy,under)) q.y+=dy<under?dy:-under;
      else {q.x+=penetration*(d?x/d:1);q.z+=penetration*(d?z/d:0);}
      continue;
    }
    const l=q.x-p.left+r,h=p.right-q.x+r,b=q.z-p.back+r,f=p.front-q.z+r;
    const depth=Math.min(l,h,b,f,dy,under);
    if (depth===dy) q.y+=dy;
    else if (depth===under) q.y-=under;
    else if (depth===l) q.x-=l;
    else if (depth===h) q.x+=h;
    else if (depth===b) q.z-=b;
    else q.z+=f;
  }
}

// Integração de Verlet com restrições de distância entre as articulações.
// A cabeça acompanha o colisor principal. Os membros têm liberdade para girar.
export class Ragdoll {
  constructor(player,fx,fz) {
    this.forward=new Vector3(fx,0,fz);
    this.right=new Vector3(-fz,0,fx);
    this.joints=[];
    this.links=[];
    const joint=(side,y,r)=>{
      const pos=new Vector3(player.x,player.y+y,player.z).addScaledVector(this.right,side);
      const j={pos,prev:pos.clone(),r};
      this.joints.push(j);
      return j;
    };
    this.head=joint(0,1.53,.14);
    this.hip=joint(0,.86,.15);
    this.links.push([this.head,this.hip,.69]);
    this.legs=[-1,1].map(s=>{
      const knee=joint(.14*s,.48,.09),foot=joint(.15*s,.11,.1);
      this.links.push([this.hip,knee,.44],[knee,foot,.44]);
      return {knee,foot};
    });
    this.links.push([this.legs[0].knee,this.legs[1].knee,.30],
      [this.legs[0].foot,this.legs[1].foot,.38]);
    this.rotation=new Vector3();
    this.spin=new Vector3(random(),random(),random()).multiplyScalar(1.8);
    this.phase=random()*Math.PI;
    this.twist=random();
    this.airborne=false;
    this.dropSpeed=0;
  }

  update(p,dt) {
    const hit=p.impact;
    if (hit.down && !hit.rising) return;
    const head=this.head.pos;
    head.set(p.x,p.eye,p.z);
    const axis=new Vector3(hit.x,0,hit.z);
    const v=new Vector3();
    const fall=p.fall;
    const target=head.clone().addScaledVector(axis,-.67*fall);
    target.y-=.68*(1-fall);
    for (const j of this.joints) {
      if (j===this.head) continue;
      v.subVectors(j.pos,j.prev).multiplyScalar(p.grounded ? .83:.98);
      j.prev.copy(j.pos);
      j.pos.add(v);
      j.pos.y-=p.gravity*dt*dt;
      if (j===this.hip) j.pos.lerp(target,.14);
    }
    for (let i=0;i<5;i++) {
      for (const [a,b,len] of this.links) {
        v.subVectors(b.pos,a.pos);
        v.multiplyScalar(1-len/Math.max(.001,v.length()));
        if (a===this.head) b.pos.sub(v);
        else {
          a.pos.addScaledVector(v,.5);
          b.pos.addScaledVector(v,-.5);
        }
      }
      for (const j of this.joints) if (j!==this.head) contact(j.pos,j.r);
    }

    // A rotação recebe impulsos na perda de apoio e na aterrissagem.
    if (!p.grounded) {
      if (!this.airborne) this.spin.add(new Vector3(2*random(),3*random(),4*random()));
      this.airborne=true;
      this.dropSpeed=Math.max(this.dropSpeed,-p.velocity);
    } else if (this.airborne) {
      this.spin.addScaledVector(new Vector3(-.8,random()*.5,random()),Math.min(14,this.dropSpeed));
      this.airborne=false;
      this.dropSpeed=0;
    }
    const wave=hit.t*7+this.phase;
    const energy=p.grounded ? Math.max(0,1-hit.t) : 1;
    const torso=v.subVectors(head,this.hip.pos);
    const angles=new Vector3(.14*torso.dot(this.forward)+.23*Math.sin(wave),
      .35*this.twist+.19*Math.sin(wave*.68),
      .19*torso.dot(this.right)+.37*Math.cos(wave*.81)).multiplyScalar(energy);
    this.spin.addScaledVector(angles.sub(this.rotation),95*dt);
    this.spin.multiplyScalar(Math.exp(-(p.grounded ? 12:5)*dt));
    this.rotation.addScaledVector(this.spin,dt);
    this.rotation.clampScalar(-.65,.65);
  }
}
