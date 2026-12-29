import {loungeBody} from './lounge-physics.js';
import * as C from './vendor/cannon-es.js';
import * as T from '../novo-jogo/vendor/three.module.js';
import {pieces,gates,atriumZ,liftStops,hallCenter,blankZ,upperDeck,shutter} from './room.js';

const V=C.Vec3;
export function guardFalls() {
  const world=new C.World({gravity:new V(0,-9.81,0),allowSleep:true});
  const falls=[],doors=[];
  world.broadphase=new C.SAPBroadphase(world);
  world.defaultContactMaterial.friction=.55;
  for(const p of pieces) {
    const ground=((p.front>=atriumZ-10 && p.back<=atriumZ+10) || (p.front>=hallCenter-28 && p.back<=hallCenter+9 && p.left<20)) && !liftStops.includes(p);
    const second=p.front>=blankZ+4-14.01 && p.back<=blankZ+4+14.01 && !liftStops.includes(p);
    if(second ? p.top-p.thickness>upperDeck.level+2 : (!ground && (p.front<24 || p.back>103)) || p.top-p.thickness>3) continue;
    const b=loungeBody(p);
    world.addBody(b);
    if(p.offset!==undefined || p===shutter || gates.some(g=>g.leaves.includes(p))) doors.push({p,b});
  }

  world.solver.iterations=18;
  const at=(node,y=0)=>node.localToWorld(new T.Vector3(0,y,0));
  const vec=p=>new V(p.x,p.y,p.z);
  function start(g,direction,point) {
    const {root,coat,head,pelvis,limbs}=g;
    root.updateWorldMatrix(true,true);
    const links=[],rest=[],first=world.constraints.length;
    const frame=root.matrixWorld.clone().invert();
    const inverse=root.getWorldQuaternion(new T.Quaternion()).invert();
    // Cada pivô captura a pose no instante do impacto, sem voltar à pose de guarda.
    function part(node,center,mass,shape,extras=[]) {
      const pivot=new T.Group();
      pivot.position.copy(center);
      pivot.quaternion.copy(node.getWorldQuaternion(new T.Quaternion()));
      const body=new C.Body({mass,shape,position:vec(center),linearDamping:.26,
        angularDamping:.68,sleepSpeedLimit:.18,sleepTimeLimit:.5});
      body.quaternion.copy(pivot.quaternion);
      world.addBody(body);
      for(const object of [node,...extras]) {
        rest.push({object,parent:object.parent,matrix:object.matrix.clone()});
        pivot.attach(object);
      }
      root.attach(pivot);
      links.push({body,pivot});
      return body;
    }
    function joint(a,b,anchor,angle,twist,axis) {
      const local=body=>body.pointToLocalFrame(vec(anchor));
      const n=axis || b.position.vsub(a.position).unit();
      const constraint=new C.ConeTwistConstraint(a,b,{
        pivotA:local(a),pivotB:local(b),axisA:a.vectorToLocalFrame(n),
        axisB:b.vectorToLocalFrame(n),angle,twistAngle:twist,collideConnected:false
      });
      // Uma tangente comum evita torção inicial em braços já flexionados.
      const tangent=new V();
      n.tangents(tangent,new V());
      tangent.normalize();
      const ta=a.vectorToLocalFrame(tangent),tb=b.vectorToLocalFrame(tangent);
      constraint.update=()=>{
        C.ConeTwistConstraint.prototype.update.call(constraint);
        a.vectorToWorldFrame(ta,constraint.twistEquation.axisA);
        b.vectorToWorldFrame(tb,constraint.twistEquation.axisB);
      };
      world.addConstraint(constraint);
    }
    const neck=at(coat,1.565),spine=at(coat,1.045);
    const skull=part(head,at(head),5,new C.Sphere(.137));
    const hips=part(pelvis,at(pelvis),12,new C.Box(new V(.179,.098,.115)));
    const arms=[];
    for(const {s,thigh,shin,upper,lower,hand} of limbs) {
      const hip=at(thigh),knee=at(shin);
      const calf=part(shin,at(shin,-.222),4,new C.Box(new V(.073,.21,.074)));
      calf.addShape(new C.Box(new V(.075,.052,.125)),new V(0,-.224,-.047));
      const leg=part(thigh,at(thigh,-.21),7,new C.Box(new V(.087,.196,.088)));
      joint(hips,leg,hip,1.02,.38);
      const axis=leg.vectorToWorldFrame(new V(1,0,0));
      world.addConstraint(new C.HingeConstraint(leg,calf,{
        pivotA:leg.pointToLocalFrame(vec(knee)),pivotB:calf.pointToLocalFrame(vec(knee)),
        axisA:leg.vectorToLocalFrame(axis),axisB:calf.vectorToLocalFrame(axis),collideConnected:false
      }));
      const shoulder=at(upper,.46),elbow=at(lower,.46);
      const arm=part(upper,at(upper),2.7,new C.Box(new V(.073,upper.scale.y*.43,.073)));
      const forearm=part(lower,at(lower),2.1,new C.Box(new V(.06,lower.scale.y*.48,.06)),
        s<0?[hand,g.gun]:[hand]);
      joint(arm,forearm,elbow,1.24,.45);
      arms.push({arm,shoulder});
    }
    const torso=part(coat,at(coat,1.29),22,new C.Box(new V(.215,.24,.137)));
    joint(hips,torso,spine,.49,.33);
    joint(torso,skull,neck,.66,.52);
    for(const {arm,shoulder} of arms) joint(torso,arm,shoulder,1.55,.81);
    const dir=vec(direction);
    dir.y=Math.max(-.25,Math.min(.25,dir.y));
    dir.normalize();
    const force=g.crawl>.5 ? 62 : 144;
    for(const {body} of links) body.velocity.copy(dir.scale(force*.52/68));
    const lever=vec(point).vsub(torso.position);
    lever.y=Math.min(.26,Math.max(.04,lever.y));
    torso.applyImpulse(dir.scale(force*.48),lever);
    g.hitFallen=(point,direction)=>{
      const p=vec(point);
      const closest=links.reduce((a,b)=>a.body.position.distanceSquared(p)<b.body.position.distanceSquared(p)?a:b);
      closest.body.wakeUp();
      closest.body.applyImpulse(vec(direction).scale(5),p.vsub(closest.body.position));
    };
    const fall={links,frame,inverse};
    falls.push(fall);
    const joints=world.constraints.slice(first);
    return ()=>{
      g.hitFallen=null;
      falls.splice(falls.indexOf(fall),1);
      for(const joint of joints) world.removeConstraint(joint);
      for(const {object,parent,matrix} of rest) {
        parent.add(object);
        matrix.decompose(object.position,object.quaternion,object.scale);
      }
      for(const {pivot,body} of links) {
        world.removeBody(body);
        pivot.removeFromParent();
      }
      root.updateWorldMatrix(true,true);
    };
  }

  function update(dt) {
    if(!falls.length || dt<=0) return;
    for(const {p,b} of doors) {
      b.position.set(p.x,p.top-p.thickness/2,p.front-p.depth/2);
      b.aabbNeedsUpdate=true;
    }
    world.step(1/120,dt,30);
    for(const {links,frame,inverse} of falls) {
      for(const {body,pivot} of links) {
        pivot.position.copy(body.position).applyMatrix4(frame);
        pivot.quaternion.copy(body.quaternion).premultiply(inverse);
      }
    }
  }
  return {start,update};
}
