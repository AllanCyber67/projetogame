import * as T from '../novo-jogo/vendor/three.module.js';
import {smooth} from './motion.js';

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
  const navy=0x243347, sole=0x111924, trim=0x6599bd;
  const limbs=[-1,1].map(side=>{
    const foot=group(legs), hand=group(hands);
    part(foot,sole,.145,.062,.29,0,.032,0);
    part(foot,navy,.14,.115,.276,0,.077,0);
    part(foot,trim,.128,.026,.045,0,.124,-.065);
    part(hand,navy,.124,.074,.15);
    part(hand,trim,.092,.02,.065,0,.034,0);
    for(let i=0;i<4;i++) part(hand,sole,.032,.048,.105,(i-1.5)*.029,-.01,-.078);
    part(hand,sole,.051,.054,.095,-side*.057,-.012,-.019);
    return {side,foot,hand,shin:part(legs,navy,.115,1,.12),
      arm:part(hands,navy,.102,1,.102)};
  });

  let phase=0,strideX=0,strideZ=0;
  return {
    tilt:0,
    update(p,x,z,yaw) {
      // A passada segue o deslocamento real, inclusive ao deslizar pela parede.
      const dx=p.x-x,dz=p.z-z;
      const distance=p.grounded?Math.hypot(dx,dz):0;
      const scale=distance?Math.min(1,distance*52)/distance:0;
      phase=(phase+distance/1.48)%1;
      strideX+=((dx*Math.cos(yaw)-dz*Math.sin(yaw))*scale-strideX)*.16;
      strideZ+=((dz*Math.cos(yaw)+dx*Math.sin(yaw))*scale-strideZ)*.16;
    },
    draw(p,yaw) {
      const c=p.climb;
      hands.visible=!!c;
      this.tilt=0;
      if (c) {
        const lookDown=Math.atan2(p.eye-c.top,c.gap+.03);
        this.tilt=Math.max(0,lookDown-.24)*smooth(c.t/.22)*(1-smooth((c.t-.62)/.38));
      }
      legs.position.set(p.x,p.y,p.z);
      legs.rotation.y=yaw;
      if (c) {
        hands.position.set(c.x+c.dx*c.gap,c.top,c.z+c.dz*c.gap);
        hands.rotation.y=Math.atan2(-c.dx,-c.dz);
      }
      for (const {side,foot,shin,hand,arm} of limbs) {
        const cycle=(phase+(side>0 ? .5:0))%1;
        const swing=cycle<.5;
        const step=swing?smooth(2*cycle)-.5:1.5-2*cycle;
        const lift=swing?Math.sin(2*Math.PI*cycle)*Math.hypot(strideX,strideZ):0;
        const tuck=c?Math.sin(Math.PI*c.t)**2:0;
        const lateral=step*strideX;
        const spread=lateral*side>0 ? .19:.085;
        foot.position.set(side*.112+lateral*spread,
          lift*.105+tuck*(side>0 ? .32:.13),.04+step*strideZ*.27+.055*tuck);
        foot.rotation.set(lift*.18,-side*.09-strideX*.22,0);
        const ankle=foot.position.clone().add(new T.Vector3(0,.09,.05));
        const knee=new T.Vector3(side*.114,.52-.17*p.bend+.2*tuck,
          .10-.14*p.bend+step*strideZ*.18);
        connect(shin,ankle,knee);
        if (!c) continue;
        // Os dedos ficam fixos no topo durante a tração.
        const reach=smooth((c.t-(side>0 ? .03:0))/.15);
        const release=smooth((c.t-.58)/.24);
        const front=c.gap-c.travel*smooth((c.t-.66)/.34);
        hand.position.set(side*.211,.042-(1-reach)*.29+release*.27,
          (1-reach)*.23-.025+release*.105);
        hand.rotation.x=-(1-reach)*1.1;
        const elbow=new T.Vector3(side*.27,p.eye-c.top-.41,front+.08);
        connect(arm,hand.position,elbow);
        hand.visible=arm.visible=c.t<.82;
      }
    }
  };
}
