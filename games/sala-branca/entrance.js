import {finishes} from './atrium-finish.js';
import * as T from '../novo-jogo/vendor/three.module.js';
import {arrivalZ,ruins,debris,atriumZ,atriumHeight,stairRun,piers,palms,deskBounds} from './room.js';
import {pushLeaf} from './doors.js';

export function deskDoor(origin=atriumZ) {
  const leaf={x:-.66,z:36.2,side:-1,angle:0,speed:0};
  return (p,dt)=>{
    pushLeaf(leaf,{x:p.z-origin,z:p.x,y:p.y},dt);
    return leaf.angle;
  };
}

export function createEntrance(scene,solids,tree,upper=false) {
  const origin=upper?arrivalZ:atriumZ;
  const site=new T.Group();
  site.position.z=origin;
  site.visible=false;
  scene.add(site);
  const finish=finishes(origin);
  const plinth=0x655f53,white=0xb4a78f,floor=0x686962,grey=0x5b584e,ink=0x252b2c,steel=0x999589;
  const cube=new T.BoxGeometry(),paints=new Map();
  function box(x,y,z,w,h,d,color,parent=site) {
    if(!paints.has(color)) paints.set(color,finish(color,color===white || color===floor || color===plinth));
    const mesh=new T.Mesh(cube,paints.get(color));
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    mesh.castShadow=mesh.receiveShadow=true;
    parent.add(mesh);
    return mesh;
  }

  const H=atriumHeight;
  if(!upper) box(0,-.5,0,72,1,72,floor);
  box(0,H/2,-36.5,74,H,1,white);
  box(-36.5,H/2+1.6,0,1,H-3.2,72,white);
  box(-36.5,1.6,-16.85,1,3.2,38.3,white);
  box(-36.5,1.6,20.85,1,3.2,30.3,white);
  box(0,H/2+5,36.5,74,H-10,1,white);
  box(36.5,H/2+1.325,0,1,H-2.65,72,white);
  for(const s of [-1,1]) {
    box(s*23,5,36.5,26,10,1,white);
    box(36.5,1.325,s*18.33,1,2.65,35.34,white);
    for(const i of [-24,24]) {
      box(i,H/2,s*35.92,6,H,.15,ink);
      box(s*35.92,H/2,i,.15,H,6,ink);
      for(let j=-2;j<=2;j++) {
        box(i+j,62,s*35.72,.21,124,.36,grey);
        box(s*35.72,62,i+j,.36,124,.21,grey);
      }
    }
  }
  // Galerias suspensas de parede a parede, com janelas em fita.
  function gallery(y,offset,alongZ,broken=false) {
    function part(u,v,w,length,height,width,color) {
      if(alongZ) box(offset+w,y+v,u,width,height,length,color);
      else box(u,y+v,offset+w,length,height,width,color);
    }
    for(const side of [-1,1]) {
      const gap=broken?(side<0?5:10):0;
      const span=36-gap,mid=side*(36+gap)/2;
      part(mid,0,0,span,1.65,7,white);
      part(mid,3,0,span,1.25,7,white);
      part(mid,1.6,0,span,1.55,6.55,ink);
      for(let u=gap+1;u<36;u+=4) part(side*u,1.6,0,.48,1.55,7,white);
      if(broken) for(let j=0;j<7;j++) {
        const reach=.4+1.7*Math.abs(Math.sin(j*7+side));
        part(side*(gap-reach/2),-.22,j-3,reach,1.2,.99,white);
        part(side*(gap-reach),.12,j-3,reach*2,.09,.09,grey);
      }
    }
  }
  gallery(45,-7,false);
  gallery(62,6,true);
  gallery(79,8,false,true);
  gallery(94,-7,true,true);
  for(const [x,z] of piers) {
    box(x,H/2,z,4,H,4,white);
    box(x,1.45,z,4.12,2.9,4.12,plinth);
    for(const side of [-1,1]) {
      box(x+side*1.81,55,z, .14,104,4.13,grey);
      box(x,55,z+side*1.81,4.13,104,.14,grey);
    }
    for(let y=8;y<110;y+=12) box(x,y,z,4.15,.19,4.15,grey);
  }
  tree.traverse(m=>{if(m.isMesh) m.castShadow=m.receiveShadow=true;});
  for(const [x,z] of palms) {
    const pot=tree.clone();
    pot.position.set(x,0,z);
    pot.rotation.y=x+z;
    pot.scale.setScalar(1.77);
    site.add(pot);
  }
  const islands=[site];
  if(upper) {
    for(const {island} of ruins) if(!islands[island]) {
      islands[island]=new T.Group();
      site.add(islands[island]);
    }
    buildRuins(box,{white,grey,ink,floor,steel,plinth},islands);
    const skyLight=new T.Mesh(new T.PlaneGeometry(76,76),new T.MeshBasicMaterial({color:0xfff7e0}));
    skyLight.rotation.x=Math.PI/2;
    skyLight.position.y=118;
    site.add(skyLight);
  } else {
    for(const {z,y} of stairRun) {
      box(0,y-.2,z,20,.4,.8,floor);
      box(0,y-.038,z+.401,20,.043,.008,ink);
    }
    for(const s of [-1,1]) box(s*10.5,0,58,1,20,44,white);
    box(0,10.5,58,20,1,44,ink);
    box(0,0,80.5,20,20,1,ink);
  }

  // O tampo e a base seguem os mesmos arcos usados nas colisões.
  function counter(y,h,color,inset) {
    const shape=new T.Shape();
    shape.moveTo(36,-6+inset);
    for(let i=-96;i<=96;i++) {
      const z=i/16;
      shape.lineTo(deskBounds(z)[0]+inset,z*(1-inset/6));
    }
    shape.lineTo(36,6-inset);
    shape.lineTo(36,4.5+inset);
    for(let i=72;i>=-72;i--) {
      const z=i/16;
      shape.lineTo(deskBounds(z)[1]-inset,z*(1+inset/4.5));
    }
    shape.lineTo(36,-4.5-inset);
    const mesh=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false}),
      finish(color,color===white || color===floor || color===plinth));
    mesh.rotation.x=-Math.PI/2;
    mesh.position.y=y;
    mesh.castShadow=mesh.receiveShadow=true;
    site.add(mesh);
  }
  counter(0,.13,ink,.12);
  counter(.13,.66,0xc3b5a1,.055);
  counter(.79,.035,grey,.05);
  counter(.825,.085,white,0);

  const pivot=new T.Group();
  pivot.position.set(36.2,0,-.66);
  site.add(pivot);
  const door=box(0,1.32,.66,.075,2.62,1.3,0xd0d8dc,pivot);
  door.userData.door=true;
  solids.push(door);
  for(const s of [-1,1]) {
    box(.047*s,1.17,1.1,.025,.45,.18,grey,pivot);
    box(.076*s,1.16,1.1,.04,.05,.16,steel,pivot);
    box(36.02,1.32,s*.72,.24,2.64,.12,ink);
    box(38.25,1.5,s*1.75,3.5,3,.5,grey);
  }
  box(35.98,2.7,0,.28,.13,1.56,ink);
  box(38,-.1,0,4,.2,3,steel);
  box(38.25,3.1,0,3.5,.2,3,ink);
  box(40,1.5,0,.5,3,3,grey);
  const swing=deskDoor(origin);

  // Lotes estáticos independentes da folha móvel.
  for(const group of islands) for(const material of paints.values()) {
    const parts=group.children.filter(m=>m.material===material);
    if(parts.length<2) continue;
    const batch=new T.InstancedMesh(cube,material,parts.length);
    parts.forEach((m,i)=>{
      m.updateMatrix();
      batch.setMatrixAt(i,m.matrix);
      group.remove(m);
    });
    batch.castShadow=batch.receiveShadow=true;
    group.add(batch);
  }
  const sky=new T.Color(upper?0x000000:0xfff7e0);
  function light(active,ambient,sun,renderer) {
    if(active!==site.visible) {
      site.visible=active;
      scene.background=active?sky:null;
      sun.position.set(active?-27:31,active?268:96,active?origin+36:22);
      sun.target.position.set(0,active?0:36,active?origin:0);
      const shadow=sun.shadow.camera;
      Object.assign(shadow,active?
        {left:-60,right:60,bottom:-61,top:94,far:320}:
        {left:-36,right:36,bottom:-54,top:54,far:145});
      shadow.updateProjectionMatrix();
      sun.color.setHex(active?0xffe4aa:0xfff9ed);
      renderer.shadowMap.needsUpdate=true;
    }
    if(!active) return;
    ambient.color.setHex(0xdbe9f8);
    ambient.groundColor.setHex(0x918a7a);
    ambient.intensity=1.18;
    sun.intensity=3.8;
  }
  return {site,light,float:upper?floatRuins(islands):null,step(p,dt) {
    pivot.rotation.y=swing(p,dt);
    pivot.updateMatrixWorld();
  }};
}

// O poço continua além do alcance da câmera. A névoa encobre as extremidades.
function buildRuins(makeBox,{white,grey,ink,floor,steel,plinth},islands) {
  let group=islands[0];
  const box=(...args)=>makeBox(...args,group);
  for(const s of [-1,1]) {
    box(0,-80,s*36.5,74,160,1,white);
    box(s*36.5,-80,0,1,160,72,white);
    for(const i of [-24,24]) {
      box(i,-52,s*35.92,6,104,.15,ink);
      box(s*35.92,-52,i,.15,104,6,ink);
    }
  }
  for(const [x,z,w,d,h] of debris) {
    const base=h>2?1.18:0;
    const block=box(x,(h+base)/2,z,w,h-base,d,h>2 || w<1.1 ? plinth : white);
    block.rotation.y=.09*Math.sin(z*9);
    block.rotation.z=h>2 ? .12 : -.052;
    for(let i=-1;i<=1;i++) {
      const length=.41+.16*Math.cos(x+i);
      const angle=.55+i*.32;
      const tipX=x+w*.45,tipY=h-.22,tipZ=z+i*d*.32;
      const dx=length*Math.sin(angle),dy=length*Math.cos(angle);
      box(tipX+dx/2,tipY+dy/2,tipZ,.029,length,.029,ink).rotation.z=-angle;
      box(tipX+dx+.14,tipY+dy,tipZ,.29,.029,.029,ink);
    }
  }
  box(0,5,36.5,20,10,1,white);
  for(const [x,z] of piers) {
    box(x,-80,z,4,160,4,white);
    for(let y=-4;y>-94;y-=12) box(x,y,z,4.15,.19,4.15,grey);
  }
  // Os fragmentos se mantêm nas laterais para deixar o meio da rota livre.
  for(const [x,edge,width,y,sign,id] of [[-26,.55,4,0,-1,0],[-7.8,6.25,4.7,.96,1,2],
      [4.5,-2.05,4,.96,-1,3],[18.25,2.85,6,0,1,4],[28.5,-2.85,4,0,-1,0]]) {
    group=islands[id];
    for(let i=0;i<18;i++) {
      const w=.06+.22*Math.sin(i*7.1+x)**4;
      const piece=box(x+width*.46*Math.sin(i*4.8),y+.012,edge-sign*(.17+.46*Math.cos(i*3.32)**2),
        w,w*.38,w*.69,i%3?grey:white);
      piece.rotation.set(.27,i*2.4,.24);
    }
  }
  for(const {x,z,width,depth,top,thickness,step,island} of ruins) {
    group=islands[island];
    box(x,top-thickness/2,z,width,thickness,depth,white);
    box(x,top-.038,z,width+.008,.08,depth+.008,floor);
    if(step) continue;
    for(const side of [-1,1]) {
      box(x,top-thickness-.15,z+side*(depth/2-.32),width,.3,.43,grey);
      // Concreto lascado e vergalhões abaixo da face pisável.
      const edge=x+side*width/2;
      if(Math.abs(edge)>=35) continue;
      for(let i=0;i<depth-.4;i+=.43) {
        const reach=.08+.31*Math.abs(Math.sin(i*17+x));
        const u=z-depth/2+i+.25;
        const shard=box(edge,top-.38,u,reach,.25+reach*.5,.43,white);
        shard.rotation.set(Math.sin(i*5)*.56,side*reach,-side*.45);
        if(reach>.29) {
          const bar=box(edge,top-.32,u,reach*3,.038,.038,ink);
          bar.rotation.set(0,Math.sin(i)*.36,-side*reach);
        }
      }
    }
  }
  group=islands[0];
  // Caixilho do elevador de chegada e porta vizinha fechada.
  for(const z of [-4,4]) {
    box(-35.88,3.38,z,.25,.36,4.52,steel);
    for(const s of [-1,1]) {
      box(-35.88,1.71,z+s*1.98,.24,3.42,.56,steel);
      if(z<0) box(-35.88,1.6,z+s*.85,.18,3.2,1.68,white);
    }
  }
}

// Atualiza o apoio antes da física. Cada lance de escada acompanha a sua laje.
export function floatRuins(islands) {
  let time=0;
  const delta=new Float64Array(islands.length);
  return (player,dt)=>{
    time+=dt;
    for(let id=1;id<islands.length;id++) {
      const pos=islands[id].position;
      const height=(id<5 ? .15 : .22)*Math.sin(time*(1.05+.11*id)+id*2.1);
      delta[id]=height-pos.y;
      pos.y=height;
    }
    const climb=player.climb;
    let support=climb?.island;
    for(const {piece,top,island} of ruins) {
      if(!island) continue;
      if(player.grounded && !climb && Math.abs(player.y-piece.top)<1e-6 &&
          player.x+.32>piece.left && player.x-.32<piece.right &&
          player.z+.32>piece.back && player.z-.32<piece.front) support=island;
      piece.top=top+islands[island].position.y;
    }
    if(!support) return;
    const dy=delta[support];
    player.y+=dy;
    player.eye+=dy;
    if(climb) {
      climb.y+=dy;
      climb.top+=dy;
      for(const h of climb.hands) h.y+=dy;
      for(const f of climb.feet) f.y+=dy;
    }
  };
}
