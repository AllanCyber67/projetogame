import * as C from './vendor/cannon-es.js';
import * as T from '../novo-jogo/vendor/three.module.js';
import {pieces,gates} from './room.js';

const V=C.Vec3;
export function guardFalls() {
  const world=new C.World({gravity:new V(0,-9.81,0),allowSleep:true});
  const falls=[],doors=[];
  world.broadphase=new C.SAPBroadphase(world);
  world.defaultContactMaterial.friction=.55;
  for(const p of pieces) {
    if(p.front<24 || p.back>103 || p.top-p.thickness>3) continue;
    const b=new C.Body({mass:0,shape:new C.Box(new V(p.width/2,p.thickness/2,p.depth/2)),
      position:new V(p.x,p.top-p.thickness/2,p.front-p.depth/2)});
    world.addBody(b);
    if(gates.some(g=>g.leaves.includes(p))) doors.push({p,b});
  }

  function start(g,direction,point) {
    const {root}=g;
    const prone=g.crawl>.5;
    const center=prone ? .22 : .91;
    const body=new C.Body({mass:68,linearDamping:.32,angularDamping:.58,
      position:new V(root.position.x,center,root.position.z),sleepSpeedLimit:.17});
    body.quaternion.copy(root.quaternion);
    if(prone) {
      body.addShape(new C.Box(new V(.23,.16,.89)));
    } else {
      body.addShape(new C.Box(new V(.16,.44,.11)),new V(0,-.46,0));
      body.addShape(new C.Box(new V(.245,.33,.16)),new V(0,.29,0));
      if(g.head.visible) body.addShape(new C.Sphere(.134),new V(0,.81,0));
    }
    world.addBody(body);
    // Impulso no alto do corpo para derrubar na direção do projétil.
    const dir=new V(direction.x,0,direction.z);
    if(dir.length()<.01) dir.set(0,0,1);
    dir.normalize();
    const arm=new V(point.x-body.position.x,prone ? .06 : Math.min(.55,Math.max(.41,point.y-center)),
      point.z-body.position.z);
    body.applyImpulse(dir.scale(prone?78:154),arm);
    falls.push({body,root,center});
  }
  const offset=new T.Vector3();
  function update(dt) {
    if(!falls.length) return;
    for(const {p,b} of doors) {
      b.position.set(p.x,b.position.y,p.front-p.depth/2);
      b.aabbNeedsUpdate=true;
    }
    world.step(1/120,dt,30);
    for(const {body,root,center} of falls) {
      root.quaternion.copy(body.quaternion);
      offset.set(0,-center,0).applyQuaternion(root.quaternion);
      root.position.copy(body.position).add(offset);
    }
  }
  return {start,update};
}
