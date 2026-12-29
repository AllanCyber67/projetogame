import {stridePhase} from './gait.js';
import {relaxedHand,glove,sleeve,connectArm} from './gloves.js';
import {trainer,trouser} from './outfit.js';
import {contact} from './footprint.js';
import {pieces,surface,wall} from './room.js';
import * as T from '../novo-jogo/vendor/three.module.js';
import {smooth,tick} from './motion.js';

const up=new T.Vector3(0,1,0);
function group(parent) {
  const g=new T.Group();
  parent.add(g);
  return g;
}
function part(parent,color,w,h,d,x=0,y=0,z=0) {
  const mesh=new T.Mesh(new T.SphereGeometry(1,16,10),
    new T.MeshStandardMaterial({color,roughness:.8}));
  mesh.scale.set(w/2,h/2,d/2);
  mesh.position.set(x,y,z);
  parent.add(mesh);
  return mesh;
}
function connect(mesh,a,b) {
  mesh.position.lerpVectors(a,b,.5);
  mesh.scale.y=a.distanceTo(b)*.5+.04;
  mesh.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize());
}

export function createBody(scene) {
  const legs=group(scene), hands=group(scene);
  const waist=group(legs);
  part(waist,0x46483c,.46,.29,.47,0,0,.37);
  part(waist,0x302f29,.46,.096,.35,0,.115,.385);
  const limbs=[-1,1].map(side=>{
    const foot=group(legs), hand=group(hands);
    const thigh=trouser(legs,true);
    // Bolso lateral preso à coxa, acompanhando a passada.
    part(thigh,0x393c32,.057,.85,.135,side*.079,.19,0);
    part(thigh,0x525346,.061,.27,.14,side*.083,.51,-.005);
    trainer(foot);
    const palm=glove(hand,side,true);
    palm.rotation.z=side*Math.PI/2;
    palm.position.set(-side*.093,-.04,0);
    return {side,foot,hand,palm,free:relaxedHand(hands,side),thigh,shin:trouser(legs,false),arm:sleeve(hands)};
  });

  let fast=0,jumpLead=-1,flight=false,double=false,airPose=0;
  let phase=0,strideX=0,strideZ=0,run=0;
  return {
    tilt:0,
    get fast() { return fast; },
    get vault() { return double?airPose:0; },
    get phase() { return phase; },
    get run() { return run; },
    get lateral() { return strideX; },
    get forward() { return -strideZ; },
    get motion() { return Math.hypot(strideX,strideZ); },
    update(p,x,z,yaw) {
      // A passada segue o deslocamento real, inclusive ao deslizar pela parede.
      const dx=p.x-x,dz=p.z-z;
      const distance=p.grounded && !p.slide && !p.impact?Math.hypot(dx,dz):0;
      const speed=distance/tick;
      // O comprimento da passada cresce com a velocidade, limitando a cadência.
      const cadence=Math.min(speed/1.65,1.15+.105*speed,2.35);
      phase=(phase+cadence*tick*2*Math.PI)%(2*Math.PI);
      const blend=1-Math.exp(-13*tick);
      if(p.jumping && !flight) {
        double=p.boostedLaunch;
        if(!double) jumpLead=-jumpLead;
      }
      flight=p.jumping && !p.grounded && !p.climb && !p.onWall && !p.impact;
      airPose+=((flight?smooth((p.velocity+5.6)/3.6):0)-airPose)*(1-Math.exp(-20*tick));
      if(!flight && airPose<.001) double=false;
      fast+=(smooth((speed-6.8)/4)-fast)*blend;
      run+=(smooth((speed-3.4)/3.4)-run)*blend;
      const scale=distance?Math.min(1,speed/2.6)/distance:0;
      strideX+=((dx*Math.cos(yaw)-dz*Math.sin(yaw))*scale-strideX)*blend;
      strideZ+=((dz*Math.cos(yaw)+dx*Math.sin(yaw))*scale-strideZ)*blend;
    },
    draw(p,yaw,pitch,flex=0) {
      const c=p.climb;
      hands.visible=!!c || p.onWall || !!p.pipe;
      const weight=c?Math.sin(Math.PI*c.t)**2:0;
      // Inclinação discreta com velocidade zero nas duas pontas da escalada.
      this.roll=c ? -c.lower*T.MathUtils.degToRad(2)*weight : 0;
      this.tilt=T.MathUtils.degToRad(8)*weight*smooth(1+pitch/.6);
      legs.position.set(p.x,p.y,p.z);
      legs.rotation.y=yaw;
      waist.visible=!p.impact && !c && !p.onWall && !p.slide;
      waist.position.y=.86-flex-.31*p.bend;
      const sin=Math.sin(yaw),cos=Math.cos(yaw);
      for (const {side,foot,shin,thigh,hand,palm,arm,free} of limbs) {
        const sprint=run*Math.abs(strideZ);
        const cycle=stridePhase(phase,side,sprint);
        const step=cycle.reach;
        const lift=cycle.swing*this.motion;
        const tuck=weight;
        const lateral=step*strideX;
        const spread=lateral*side>0 ? .14:.047;
        // Calcanhar sobe primeiro, joelho avança antes da aterrissagem.
        const heel=cycle.heel*lift;
        const drive=cycle.drive*lift;
        foot.position.set(side*.117+lateral*spread,
          heel*(.098+.202*sprint)+tuck*(side>0 ? .32:.13),
          -.012+strideZ*(step*(.145+.197*run)-heel*.117*sprint)+.055*tuck);
        foot.rotation.set(heel*strideZ*(.24+.64*run)+drive*.12+.13*sprint*Math.max(0,step),-side*.09-strideX*.22,0);
        const jump=c || p.onWall || p.impact ? 0 : airPose;
        const front=double || side===jumpLead;
        foot.position.z+=step*strideZ*.063*fast;
        foot.position.y+=heel*.06*fast;
        if(jump>0) {
          const y=double?.315:front?.24:.35;
          const z=double?-.17:front?-.265:.31;
          foot.position.y+=(y-foot.position.y)*jump;
          foot.position.z+=(z-foot.position.z)*jump;
          foot.rotation.x+=((front?-.32:-1.03)-foot.rotation.x)*jump;
        }
        if (p.stride) {
          const stepUp=Math.sin(Math.PI*p.stride/.22);
          foot.position.y+=stepUp*(side>0 ? .16:.06);
          foot.position.z+=stepUp*side*.08;
          foot.rotation.x+=stepUp*.18;
        }
        if (p.slide) {
          const extend=smooth(p.slide.t/.18)*smooth((p.slide.duration-p.slide.t)/.2);
          foot.position.z-=(side>0 ? .20:.14)*extend;
          foot.rotation.x+=.33*extend;
          foot.position.y+=.045*extend;
        }
        const index=side>0?1:0;
        const lead=c && c.lower===side;
        const plant=c?smooth((c.t-(lead ? .52:.69))/.24):0;
        let slope=0,gradeX=0;
        if (c) {
          const f=c.feet[index];
          const x=f.x-p.x,z=f.z-p.z;
          foot.position.x+=(x*cos-z*sin-foot.position.x)*plant;
          foot.position.z+=(x*sin+z*cos-foot.position.z)*plant;
          const clearance=Math.max(0,c.top-p.y)+.12;
          foot.position.y=clearance*smooth((c.t-(lead ? .31:.47))/.2)*
            (1-smooth((c.t-(lead ? .69:.84))/.11))+(f.y-c.top)*plant;
          slope=f.slope*plant;
          gradeX=f.gradeX*plant;
        } else if (p.grounded) {
          const x=p.x+cos*foot.position.x+sin*foot.position.z;
          const z=p.z-sin*foot.position.x+cos*foot.position.z;
          for (const q of pieces) {
            if ((!q.stairs && !q.slope && !q.yaw) || !contact(q,x,z,.001)) continue;
            const offset=surface(q,z,x)-p.y;
            if (Math.abs(offset)<.3) {
              foot.position.y+=offset;
              slope=q.slope;
              gradeX=q.gradeX||0;
            }
          }
        }
        foot.rotation.x+=Math.atan(slope*cos-gradeX*sin);
        foot.rotation.z+=Math.atan(slope*sin+gradeX*cos);
        const ankle=foot.position.clone().add(new T.Vector3(0,.09,.05));
        const knee=new T.Vector3(side*.114+lateral*.071+(c?c.lower*.08*tuck:0),
          Math.max(.52-.55*flex-.17*p.bend+.2*tuck+drive*(.065+.148*run),ankle.y+.19),
          .10-flex-.14*p.bend+step*strideZ*(.098+.083*run)-drive*(.09+.201*run));
        if(jump>0) {
          knee.y+=((double?.745:front?.80:.49)-knee.y)*jump;
          knee.z+=((double?-.255:front?-.31:.035)-knee.z)*jump;
        }
        if (p.impact) {
          const rig=p.impact.rig;
          const leg=rig.legs[index];
          const local=joint=>joint.pos.clone().sub(legs.position).applyAxisAngle(up,-yaw);
          const weight=smooth(p.fall);
          knee.lerp(local(leg.knee),weight);
          ankle.lerp(local(leg.foot),weight);
          foot.position.lerp(local(leg.foot).add(new T.Vector3(0,-.05,0)),weight);
          foot.rotation.x+=weight*.95;
          const angle=Math.atan2(-rig.forward.x,-rig.forward.z)-yaw;
          foot.rotation.y+=weight*Math.atan2(Math.sin(angle),Math.cos(angle));
        }
        connect(shin,ankle,knee);
        thigh.visible=!p.impact && !c && !p.onWall && !p.slide;
        if(thigh.visible) connect(thigh,knee,new T.Vector3(side*.116,.86-flex-.31*p.bend,.21));
        free.visible=!!p.pipe;
        if(p.pipe) {
          const g=p.pipe,{nx,nz,pipe}=g;
          hand.visible=false;
          arm.visible=true;
          const open=g.side===side?g.release:0;
          const phase=p.y/.62+index*.5;
          const part=phase-Math.floor(phase);
          const pull=(smooth((part-.45)/.55)-part+.23)*(1-g.slide);
          const lift=Math.sin(Math.PI*smooth((part-.45)/.55))*(1-g.slide);
          const lateral=side*(pipe.r+.017);
          free.position.set(pipe.x+nx*(.08+.07*lift)+nz*lateral,
            p.eye-.115+.62*pull,pipe.z+nz*(.08+.07*lift)-nx*lateral);
          const ready=new T.Vector3(side*.245,-.245,-.365)
            .applyEuler(new T.Euler(pitch,yaw,0,'YXZ')).add(new T.Vector3(p.x,p.eye,p.z));
          free.position.lerp(ready,open);
          free.position.y+=.085*Math.sin(open*Math.PI);
          free.rotation.set(.14,Math.atan2(nx,nz)+side*.16,side*.13,'YXZ');
          free.quaternion.slerp(new T.Quaternion().setFromEuler(
            new T.Euler(pitch+.37,yaw+side*.21,side*.48,'YXZ')),open);
          free.flex(0,0,open);
          connectArm(arm,free,new T.Vector3(p.x+side*.2*cos,p.eye-.2,p.z-side*.2*sin));
          const footPhase=phase+.5;
          const t=footPhase-Math.floor(footPhase);
          const point=new T.Vector3(-nx*.283+side*nz*.115,
            .31+.52*(smooth((t-.4)/.6)-t+.25)*(1-g.slide),-nz*.283-side*nx*.115);
          foot.position.copy(point.applyAxisAngle(up,-yaw));
          foot.rotation.set(-.32,Math.atan2(nx,nz)-yaw,0);
          knee.set(side*.21,.72,-.26);
          connect(shin,foot.position,knee);
          connect(thigh,knee,new T.Vector3(side*.116,.86,.16));
          continue;
        }
        if (p.onWall) {
          // Cada apoio fica fixo por meia passada, depois sobe ao próximo.
          const progress=(p.y-wall.top+4)/.4;
          const rung=offset=>{
            const t=progress+offset;
            return wall.top-4+.4*(Math.floor(t)+smooth(2*(t%1)-1)-offset);
          };
          hand.visible=arm.visible=arm.userData.upper.visible=arm.userData.joint.visible=true;
          hand.position.set(p.x+side*.26,Math.min(wall.top,rung(index*.5)+1.2+.2*index)+.04,wall.front+.07);
          hand.rotation.set(0,0,0);
          connectArm(arm,palm,new T.Vector3(p.x+side*.31,p.eye-.4,p.z+.11));
          const toLocal=v=>v.applyAxisAngle(up,-yaw);
          foot.position.copy(toLocal(new T.Vector3(side*.17,rung((1-index)*.5)+.2*(1-index)-p.y,
            wall.front+.17-p.z)));
          foot.rotation.set(0,-yaw,0);
          connect(shin,foot.position,toLocal(new T.Vector3(side*.18,.43,0)));
          continue;
        }
        if (!c) continue;
        // Âncoras no mundo, independentes da câmera e da outra mão.
        const h=c.hands[index];
        const reach=smooth((c.t-(side>0 ? .03:0))/.17);
        const release=smooth((c.t-.62)/.20);
        const retreat=(1-reach)*.24+release*.13;
        hand.position.set(h.x-h.nx*retreat,h.y+.037+.16*(1-reach)+release*.26,
          h.z-h.nz*retreat);
        hand.rotation.set(Math.atan(h.gradeX*h.nx-h.slope*h.nz)-(1-reach)*.8,
          Math.atan2(-h.nx,-h.nz),-Math.atan(h.slope*h.nx+h.gradeX*h.nz),'YXZ');
        const elbow=new T.Vector3(p.x+side*.28*cos+.24*sin,
          p.eye-.33,p.z-side*.28*sin+.24*cos);
        connectArm(arm,palm,elbow);
        hand.visible=arm.visible=arm.userData.upper.visible=arm.userData.joint.visible=c.t<.82;
      }
    }
  };
}
