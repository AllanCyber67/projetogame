// cannon-es 0.20.0, distribuição ESM local com licença em vendor/.
import * as C from './vendor/cannon-es.js';
import {loungeBody} from "./lounge-physics.js";
import {hallCenter,booths,boothTable,reception,pieces,barShelves} from './room.js';

import {drinks} from './drinks.js';
const V=C.Vec3;
const sizes={
  stool:[.47,6], glass:[.078,.24], goblet:[.128,.19]
};

export function barPhysics() {
  const world=new C.World({gravity:new V(0,-9.81,0),allowSleep:true});
  world.broadphase=new C.SAPBroadphase(world);
  world.broadphase.axisIndex=2;
  world.defaultContactMaterial.friction=.39;
  world.defaultContactMaterial.restitution=.06;
  const items=new Set(),broken=new Set();
  const box=(w,h,d)=>new C.Box(new V(w/2,h/2,d/2));
  const shards=[];
  const chip=box(.034,.018,.044);
  function shatter(body) {
    remove(body);
    scatter(body.position);
  }
  function scatter(position) {
    for(let i=0;i<12;i++){
      if(shards.length>=48) world.removeBody(shards.shift());
      const a=i*2.4;
      const shard=new C.Body({mass:.005,shape:chip,collisionFilterGroup:2,collisionFilterMask:1});
      shard.position.copy(position);
      shard.position.y=Math.max(.036,position.y+(i%4)*.026);
      shard.position.x+=Math.sin(a)*.048;
      shard.position.z+=Math.cos(a)*.048;
      shard.velocity.set(Math.sin(a)*1.7,.8+Math.random()*1.9,Math.cos(a)*1.7);
      shard.angularVelocity.set(7,i,12);
      shard.born=world.time;
      shards.push(shard);
      world.addBody(shard);
    }
  }
  // Compartilha as superfícies existentes, inclusive as bancadas e os sofás.
  for(const p of pieces) {
    if(p.front>=hallCenter-27 && p.back<=hallCenter-9 && p.left< -4 && p.right> -22 && p.top-p.thickness<3) {
      world.addBody(loungeBody(p));
      continue;
    }
    if(p.front< -93 || p.back> -70 || p.top-p.thickness>3 || p.top<0) continue;
    world.addBody(new C.Body({mass:0,shape:box(p.width,p.thickness,p.depth),
      position:new V(p.x,p.top-p.thickness/2,p.front-p.depth/2)}));
  }
  const actor=new C.Body({type:C.Body.KINEMATIC,allowSleep:false});
  const hull=box(.64,1.65,.64);
  actor.addShape(hull);
  world.addBody(actor);
  function add(kind,x,y,z) {
    const spec=drinks[kind];
    const [center,mass]=spec?[spec.h*.43,.76]:sizes[kind];
    const body=new C.Body({mass,position:new V(x,y+center+.002,z),angularDamping:.4,
      linearDamping:.12,sleepSpeedLimit:.09,sleepTimeLimit:.45});
    const cylinder=(r,h,base)=>body.addShape(new C.Cylinder(r,r,h,10),new V(0,base+h/2-center,0));
    if(kind==='stool') {
      cylinder(.25,.068,0);
      cylinder(.062,.7,.068);
      cylinder(.297,.14,.768);
      cylinder(.203,.029,.265);
    } else {
      if(spec) {
        const shoulder=spec.body+.034;
        cylinder(spec.r,shoulder,0);
        cylinder(spec.neck,spec.h-shoulder,shoulder);
      } else if(kind==='goblet') {
        cylinder(.066,.02,0);
        cylinder(.024,.117,.02);
        cylinder(.077,.127,.137);
      } else cylinder(.073,.156,0);
      body.addEventListener('collide',({contact})=>{
        if(Math.abs(contact.getImpactVelocityAlongNormal())>3.05) broken.add(body);
      });
    }
    body.kind=kind;
    body.base=center;
    world.addBody(body);
    items.add(body);
    body.sleep();
    return body;
  }
  const {desk}=reception;
  for(const i of [-2,0,1]) add('stool',desk.x+1.22,0,desk.z+i*3.65);
  function toppled(kind,x,z,angle) {
    const stool=kind==='stool';
    const body=add(kind,x,0,z);
    body.position.y=stool ? .28 : drinks[kind].r+.005;
    body.quaternion.setFromEuler(0,angle,stool ? 1.51:Math.PI/2,'YZX');
    body.aabbNeedsUpdate=true;
    body.wakeUp();
  }
  toppled('stool',-3.46,-85.45,.8);
  toppled('stool',-3.15,-74.52,2.63);
  for(const [kind,offset,x] of [
    ['bottle',.17,.06],['glass',.42,.336],['redWine',-5,.03],
    ['goblet',-4.68,.3],['soda',6.8,.13],['glass',7.12,.27]
  ]) add(kind,desk.x+x,1.12,desk.z+offset);
  toppled('redWine',-2.65,-75.17,-.4);
  toppled('bottle',-3.21,-80.44,1.1);
  toppled('gin',-2.28,-84.94,2.3);
  toppled('whiteWine',-3.79,-86.12,-1.3);
  for(const [i,kind] of ['goblet',null,'whiteWine',null,'glass'].entries()) {
    if(kind) add(kind,boothTable.x-.52,boothTable.height,booths.centers[i]);
  }
  const stock=[['redWine','whiteWine','gin','bottle'],['soda','gin','whiteWine','redWine'],['gin','redWine','bottle','whiteWine']];
  barShelves.levels.forEach((y,row)=>{
    stock[row].forEach((kind,j)=>add(kind,barShelves.x,y,barShelves.z+[-5,-1.28,1.14,4.3][j]+[0,.62,-.52][row]));
  });
  add('bottle',-13,.8,hallCenter-18.12);
  for(const x of [-13.34,-12.66]) add('glass',x,.8,hallCenter-17.82);
  function step(player,x,z,dt) {
    if(hull.halfExtents.y!==player.height/2) {
      hull.halfExtents.y=player.height/2;
      hull.updateConvexPolyhedronRepresentation();
      hull.updateBoundingSphereRadius();
      actor.updateBoundingRadius();
    }
    actor.position.set(x,player.y+player.height/2,z);
    actor.velocity.set((player.x-x)/dt,0,(player.z-z)/dt);
    actor.aabbNeedsUpdate=true;
    world.step(dt);
    while(shards.length && world.time-shards[0].born>2.4)world.removeBody(shards.shift());
  }
  function remove(body) {
    broken.delete(body);
    items.delete(body);
    world.removeBody(body);
  }
  function discard(body,origin,direction,throwing) {
    body.empty=true;
    body.position.copy(origin);
    body.quaternion.set(0,0,0,1);
    const speed=throwing ? 9 : 1.1;
    body.velocity.set(direction.x*speed,throwing ? 1.65+direction.y*4 : -3.4,direction.z*speed);
    body.angularVelocity.set(throwing ? -12 : -4,2,3);
    body.aabbNeedsUpdate=true;
    world.addBody(body);
    items.add(body);
    body.wakeUp();
  }
  function push(body,direction,power) {
    body.wakeUp();
    body.applyImpulse(new V(direction.x*power,.05*power,direction.z*power),new V(0,body.base*.82,0));
  }
  return {items,broken,step,remove,discard,push,shards,shatter,scatter};
}
