import * as T from '../novo-jogo/vendor/three.module.js';
import {movingMesh,passages,halfGate} from './room.js';
import {box,group} from './pistol.js';

const steel=0x7d93a2,pale=0xa6b8bf,slate=0x526675,ink=0x23323d;
const line=new T.LineBasicMaterial({color:ink});
function plate(parent,points,color,z,depth) {
  const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
  const geometry=new T.ExtrudeGeometry(shape,{
    depth,bevelEnabled:true,bevelSegments:1,bevelSize:.012,bevelThickness:.012
  });
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color,metalness:.24,roughness:.62}));
  mesh.position.z=z;
  mesh.add(new T.LineSegments(new T.EdgesGeometry(geometry,50),line));
  parent.add(mesh);
  return mesh;
}

export function bulkhead(scene,solids,x,z,leaves) {
  const doors=leaves.map((p,i)=>{
    const side=i?1:-1,mesh=movingMesh(p);
    mesh.userData.door=true;
    for(const face of [-1,1]) {
      const frame=group(scene);
      frame.position.set(x,0,z+.5+face*.5);
      frame.scale.set(side,1,face);
      // Moldura bipartida com cantos chanfrados.
      plate(frame,[[.015,4.3],[1.91,4.3],[2.8,3],[2.8,.01],[3.51,.01],[3.99,.45],
        [3.99,2.31],[2.61,4.54],[1.91,4.54],[1.64,4.93],[.015,4.93]],steel,-.1,.36);
      plate(frame,[[2.8,.58],[3.17,.79],[3.17,2.79],[2.05,4.44],[.02,4.44],
        [.02,4.29],[1.86,4.29],[2.8,2.92]],slate,.27,.09);
      plate(frame,[[3.23,2.81],[3.8,2.47],[2.56,4.45],[2.21,4.45]],pale,.27,.105);
      plate(frame,[[2.81,.03],[3.51,.03],[4.08,.42],[4.08,.9],[3.76,.9],
        [3.51,.65],[3.12,.65],[2.81,.45]],pale,.27,.16);
      plate(frame,[[.22,4.57],[1.47,4.57],[1.58,4.69],[1.48,4.83],[.22,4.83],[.13,4.7]],pale,.27,.06);
      for(let n=0;n<3;n++) box(frame,ink,.055,.19,.03,3.4-.155*n,2.99+.24*n,.41).rotation.z=.56;
      const leaf=group(mesh);
      leaf.scale.set(side,1,face);
      leaf.position.set(-side*halfGate/2,-2.15,0);
      plate(leaf,[[.045,.1],[1.66,.1],[1.66,.56],[1.93,.9],[2.51,.9],[2.7,1.2],
        [2.7,2.6],[1.64,4.16],[.05,4.16],[.05,3.01],[.48,2.66],[.48,2.32],[.045,1.91]],steel,.224,.046);
      plate(leaf,[[.2,.99],[.47,.62],[1.37,.62],[1.61,.99],[2.3,1.25],[2.41,1.66],
        [2.41,2.36],[1.67,3.13],[.72,2.26],[.72,1.97],[.2,1.61]],pale,.28,.036);
      plate(leaf,[[.71,1.66],[1.68,2.64],[1.95,2.38],[.95,1.41]],slate,.326,.031);
      box(leaf,ink,.065,1.06,.028,1.34,2.04,.38).rotation.z=-.79;
      box(leaf,slate,.68,.06,.032,.95,.96,.358);
      plate(leaf,[[.18,3.22],[.67,2.81],[1.33,3.46],[1.33,3.94],[.18,3.94]],pale,.28,.04);
      box(leaf,ink,.11,.44,.07,.135,2.49,.29);
      for(const [u,v] of [[.52,1.15],[2.19,1.59],[2.19,2.28],[1.68,2.95]]) {
        box(leaf,slate,.055,.055,.025,u,v,.34).rotation.z=.785;
      }
      for(let n=0;n<3;n++) box(leaf,ink,.14,.28,.023,.58+n*.31,.29,.3).rotation.z=.54;
    }
    return {mesh,p,side};
  });
  box(scene,ink,.5,.63,.09,x-3.59,1.49,z-.32);
  box(scene,pale,.42,.55,.07,x-3.59,1.49,z-.392);
  const button=new T.Mesh(new T.CylinderGeometry(.165,.18,.14,32),
    new T.MeshStandardMaterial({color:0xb66a34,roughness:.51}));
  button.rotation.x=Math.PI/2;
  button.position.set(x-3.59,1.49,z-.46);
  scene.add(button);
  const target=box(button,ink,.4,.42,.18,0,0,0);
  target.visible=false;
  target.rotation.x=-Math.PI/2;
  return {doors,button};
}

// Cada folha tem seu próprio contorno. Só as portas de empurrar são registradas.
const swings=new WeakMap();
export function bindLeaf(mesh,leaf,pair=null) {
  const outline=new T.Mesh(mesh.geometry,new T.MeshBasicMaterial({
    color:0xffffff,side:T.BackSide,toneMapped:false
  }));
  const {x,y,z}=mesh.scale;
  const size=mesh.geometry.parameters;
  outline.scale.set(1+.052/(size.width*x),1+.052/(size.height*y),1+.052/(size.depth*z));
  outline.visible=false;
  outline.raycast=()=>{};
  mesh.add(outline);
  mesh.userData.door=true;
  swings.set(mesh,{leaf,pair,outline});
  if(pair) pair.push(mesh);
}

// A faixa central só existe enquanto as folhas se encontram.
function atSeam(ray,pair) {
  if(pair.length!==2 || pair.some(m=>Math.abs(swings.get(m).leaf.angle)>.035)) return;
  const [a,b]=pair.map(m=>swings.get(m).leaf);
  if(Math.abs(ray.direction.z)<1e-6) return;
  const t=(a.z-ray.origin.z)/ray.direction.z;
  const y=ray.origin.y+t*ray.direction.y;
  if(t>0 && y>(a.base??0)+.02 && y<(a.base??0)+2.63 &&
      Math.abs(ray.origin.x+t*ray.direction.x-(a.x+b.x)/2)<.085) return t;
}

const sweeps=[];
export function doorContacts(agents,onHit) {
  for(const {leaf,from,to,contacts} of sweeps) {
    for(const g of agents) {
      if(!g.hp || g.dormant || contacts.has(g)) continue;
      const p=g.root.position,swap=leaf.origin!==undefined;
      if(p.y>2.5 || p.y<-.9) continue;
      const u=(leaf.x-(swap?p.z-leaf.origin:p.x))*leaf.side;
      const v=(swap?p.x:p.z)-leaf.z;
      if(u*u+v*v>2.56) continue;
      const a=Math.max(Math.min(from,to),Math.min(Math.max(from,to),Math.atan2(v,u)));
      const along=u*Math.cos(a)+v*Math.sin(a);
      const across=v*Math.cos(a)-u*Math.sin(a);
      if(along<.08 || Math.hypot(Math.max(0,along-1.32),across)>.27 || across*(to-from)<-.015) continue;
      contacts.add(g);
      g.dazed=.98;
      g.sleeping=false;
      g.warning=.5;
      g.searching=true;
      g.lock=null;
      g.aim=g.exposed=0;
      const sign=Math.sign(to-from),x=sign*leaf.side*Math.sin(a),z=sign*Math.cos(a);
      onHit?.(g,swap?new T.Vector3(z,0,x):new T.Vector3(x,0,z));
    }
  }
  sweeps.length=0;
}

function openLeaf({leaf},position) {
  if(leaf.lock?.tryOpen(false))return;
  leaf.contacts=new WeakSet();
  const normal=leaf.origin===undefined ? position.z : position.x;
  leaf.openSign=normal>leaf.z ? -1 : 1;
  leaf.forced=false;
  leaf.latched=Math.abs(leaf.angle)>.15 || leaf.latched?0:leaf.openSign;
  leaf.manual=false;
  leaf.hold=0;
}

export function doorFocus(camera,solids) {
  const ray=new T.Raycaster(),center=new T.Vector2();
  const reach=6;
  const local=new T.Ray(),inv=new T.Matrix4(),closest=new T.Vector3(),assist=new T.Raycaster();
  ray.far=reach;
  let selected=[];
  return (click=false,serviceOnly=false)=>{
    for(const m of selected) swings.get(m).outline.visible=false;
    selected=[];
    camera.updateWorldMatrix(true,false);
    ray.setFromCamera(center,camera);
    let best=reach;
    for(const mesh of solids) {
      const swing=swings.get(mesh);
      if(!swing || swing.leaf.lock?.locked) continue;
      const {leaf,pair}=swing;
      const distance=leaf.origin===undefined ? Math.hypot(camera.position.x-leaf.x,camera.position.z-leaf.z)
        : Math.hypot(camera.position.x-leaf.z,camera.position.z-leaf.origin-leaf.x);
      if(distance>reach+1.4) continue;
      mesh.updateWorldMatrix(true,false);
      const seam=pair && atSeam(ray.ray,pair);
      if(seam && seam<=best) {
        best=seam;
        selected=pair;
        continue;
      }
      const hit=ray.intersectObject(mesh,false)[0];
      if(hit && hit.distance<best) {
        best=hit.distance;
        selected=[mesh];
      }
    }
    if(!selected.length) {
      let score=Infinity;
      for(const mesh of solids) {
        if(!swings.has(mesh) || swings.get(mesh).leaf.lock?.locked) continue;
        local.copy(ray.ray).applyMatrix4(inv.copy(mesh.matrixWorld).invert());
        const g=mesh.geometry;
        if(!g.boundingBox) g.computeBoundingBox();
        g.boundingBox.getCenter(closest);
        local.closestPointToPoint(closest,closest);
        g.boundingBox.clampPoint(closest,closest);
        closest.applyMatrix4(mesh.matrixWorld);
        const d=ray.ray.origin.distanceTo(closest),miss=ray.ray.distanceToPoint(closest);
        if(d>reach || miss>=score || miss>Math.min(.38,d*.105)) continue;
        assist.set(ray.ray.origin,closest.clone().sub(ray.ray.origin).normalize());
        assist.far=d-.01;
        if(assist.intersectObjects(solids,false).some(h=>h.object!==mesh)) continue;
        score=miss;best=d;selected=[mesh];
      }
    }
    if(!selected.length) return false;
    // Os volumes invisíveis também representam paredes e o balcão no átrio.
    if(ray.intersectObjects(solids,false).some(h=>!selected.includes(h.object) && h.distance<best-.01)) {
      selected=[];
      return false;
    }
    if(serviceOnly && !swings.get(selected[0]).leaf.service)return false;
    for(const mesh of selected) {
      const swing=swings.get(mesh);
      swing.outline.visible=true;
      if(click) openLeaf(swing,camera.position);
    }
    return true;
  };
}

// A folha é um segmento com espessura. Resolve o contato no plano da dobradiça.
export function pushLeaf(leaf,player,dt) {
  if(leaf.lock?.locked)return;
  const from=leaf.angle,radius=.36,width=leaf.width??1.32;
  const u=(leaf.x-player.x)*leaf.side,v=player.z-leaf.z;
  if(leaf.hold>0) {
    leaf.latched=leaf.openSign;
    leaf.hold=0;
    leaf.manual=false;
  }
  if(leaf.latched || leaf.forced) leaf.manual=false;
  const force=leaf.forced && leaf.latched;
  const target=leaf.manual?from:(leaf.latched||0)*(force?2.98:1.55);
  const limit=force || Math.abs(from)>1.57?3.04:1.57;
  let next=from+(target-from)*(1-Math.exp(-dt*(force?14:7)));
  if(Math.abs(next-target)<.0001) next=target;
  if(player.y<(leaf.base??0)+2.65 && player.y>(leaf.base??0)-1.8 && Math.hypot(u,v)<width+radius) {
    const along=u*Math.cos(from)+v*Math.sin(from);
    const across=v*Math.cos(from)-u*Math.sin(from);
    const side=Math.sign(across)||leaf.contactSide||1;
    const distance=Math.hypot(Math.max(0,-along,along-width),across);
    const near=u*Math.cos(next)+v*Math.sin(next);
    if(along>0 && (distance<radius || (near>0 && near<width && side*(v*Math.cos(next)-u*Math.sin(next))<radius))) {
      const r=Math.hypot(u,v);
      const gap=r<=width?Math.asin(Math.min(1,radius/r)):
        Math.acos(T.MathUtils.clamp((r*r+width*width-radius*radius)/(2*r*width),-1,1));
      const edge=from+Math.atan2(across,along)-side*gap;
      if((next-edge)*side>0) {
        next=edge;
        if(distance<radius-.000001) {
          leaf.contacts??=new WeakSet();
          leaf.manual=true;
          leaf.latched=0;
          leaf.forced=false;
        }
      }
    }
    leaf.contactSide=side;
    next=T.MathUtils.clamp(next,-limit,limit);
    // Mesmo no batente, impedir que o corpo atravesse a folha ou a dobradiça.
    const t=T.MathUtils.clamp(u*Math.cos(next)+v*Math.sin(next),0,width);
    const dx=u-t*Math.cos(next),dz=v-t*Math.sin(next),d=Math.hypot(dx,dz);
    if(d<radius-1e-6) {
      const k=radius-d;
      player.x-=leaf.side*k*(d?dx/d:-side*Math.sin(next));
      player.z+=k*(d?dz/d:side*Math.cos(next));
    }
  }
  leaf.angle=next;
  leaf.speed=dt?(next-from)/dt:0;
  if(leaf.contacts && Math.abs(next-from)>1e-6)
    sweeps.push({leaf,from,to:next,contacts:leaf.contacts});
  if(Math.abs(next-from)<1e-6) leaf.contacts=null;
}

export function pushSideLeaf(leaf,p,origin,dt) {
  const local={x:p.z-origin,z:p.x,y:p.y};
  pushLeaf(leaf,local,dt);
  p.x=local.z;
  p.z=local.x+origin;
}

export function swingDoors(lobby,solids,missionSet) {
  const leaves=[];
  const white=0xffffff;
  passages.forEach(({x,z,campaign},i)=>{
    const scene=campaign?missionSet:lobby;
    const pair=[];
    const color=i?0x536f73:0x9c7053;
    for(const s of [-1,1]) {
      box(scene,white,.135,2.64,1.09,x+1.3825*s,1.32,z+.5);
      const pivot=group(scene);
      pivot.position.set(x+s*1.32,0,z+.5);
      const door=box(pivot,white,1.308,2.61,.075,-s*.66,1.325,0);
      door.userData.door=true;
      if(campaign) door.add(new T.LineSegments(new T.EdgesGeometry(door.geometry),new T.LineBasicMaterial({color:0x98a6b6})));
      solids.push(door);
      for(const face of [-1,1]) {
        box(door,white,1.27,.33,.018,0,-1.1,face*.046);
        box(door,white,.23,.52,.017,s*.42,-.18,face*.046);
        box(door,white,.18,.036,.028,s*.42,-.18,face*.065);
        box(door,white,1.1,.026,.016,0,.53,face*.045);
      }
      const leaf={pivot,x:pivot.position.x,z:z+.5,side:s,angle:0,speed:0};
      bindLeaf(door,leaf,pair);
      leaves.push(leaf);
      if(campaign) continue;
      box(scene,slate,.15,.25,14,s*11.91,.13,z+8);
      box(scene,color,.05,.48,14,s*11.96,2.2,z+8);
      for(let n=0;n<4;n++) {
        box(scene,steel,11.8,.12,.51,s*6,5.91,z+2+n*3.5);
        box(scene,0xffffff,8,.08,.34,s*6,5.8,z+2+n*3.5);
      }
    }
    // A travessa termina abaixo da parede e encosta no topo dos batentes.
    box(scene,white,2.9,.15,1.09,x,2.715,z+.5);
  });
  return (player,dt)=>{
    for(const leaf of leaves) {
      if(!leaf.angle && !leaf.latched && !leaf.hold && Math.abs(player.z-leaf.z)>2) continue;
      pushLeaf(leaf,player,dt);
      leaf.pivot.rotation.y=leaf.side*leaf.angle;
      leaf.pivot.updateMatrixWorld();
    }
  };
}
