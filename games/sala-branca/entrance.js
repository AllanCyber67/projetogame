import {galleryProps} from './gallery-props.js?v=watch3';
import {buildCrossing} from './crossing.js?v=arc7';
import {finishes} from './atrium-finish.js';
import * as T from '../novo-jogo/vendor/three.module.js';
import {contact} from './footprint.js';
import {groundStairs,spans,arrivalZ,ruins,debris,atriumZ,atriumHeight,stairRun,piers,palms,deskZ,deskScale,receptionWalls,deskBounds} from './room.js';
import {bindLeaf,pushSideLeaf} from './doors.js';

export function deskDoor(origin=atriumZ,mesh=null) {
  const leaf={single:true,x:deskZ-.66,z:36.2,side:-1,angle:0,speed:0};
  if(mesh) { leaf.origin=origin; bindLeaf(mesh,leaf); }
  return (p,dt)=>{
    pushSideLeaf(leaf,p,origin,dt);
    return leaf.angle;
  };
}

// Altura, deslocamento, eixo Z e recuo de cada ponta quebrada.
const groundGalleries=[
  [45,-7,false],[62,6,true],[79,8,false,5,10],[94,-7,true,5,10]
];
const upperGalleries=[
  [[53,9,true,15,4],[71,-10,false],[89,-5,true,6,19]],
  [[41,-9,false,4,13],[57,7,false,18,8],[78,3,true],[96,10,false,6,5]],
  [[49,-4,true],[68,10,false,8,17],[87,-9,false,15,3]],
  [[46,8,false,13,6],[63,-10,true,5,14],[80,5,true,16,10],[92,-4,false]]
];

export function createEntrance(scene,solids,tree,floorNumber=0) {
  const upper=floorNumber>0;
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
  if(upper)box(0,H/2,-36.5,74,H,1,white);
  else{
    for(const side of [-1,1])box(side*19.2,H/2,-36.5,35.6,H,1,white);
    box(0,(H+2.7)/2,-36.5,2.8,H-2.7,1,white);
    for(const {x,y,z,w,h,d,paint} of groundStairs)
      box(x,y,z,w,h,d,paint==='floor'?floor:white);
  }
  box(-36.5,H/2+1.6,0,1,H-3.2,72,white);
  if(upper)box(-36.5,1.6,-16.85,1,3.2,38.3,white);
  else{
    box(-36.5,1.6,-20.85,1,3.2,30.3,white);
    box(-36.5,1.6,0,1,3.2,4.6,white);
  }
  box(-36.5,1.6,20.85,1,3.2,30.3,white);
  box(0,H/2+5,36.5,74,H-10,1,white);
  if(!upper){
    box(36.5,(H+3.2)/2,0,1,H-3.2,72,white);
    for(const [a,b] of receptionWalls)box(36.5,1.6,(a+b)/2,1,3.2,b-a,white);
    box(36.5,2.925,deskZ,1,.55,1.32,white);
  }
  for(const s of [-1,1]) {
    box(s*23,5,36.5,26,10,1,white);

    for(const i of [-24,24]) {
      const bottom=upper?-60:0;
      box(i,(H+bottom)/2,s*35.92,6,H-bottom,.15,ink);
      box(s*35.92,(H+bottom)/2,i,.15,H-bottom,6,ink);
      for(let j=-2;j<=2;j++) {
        box(i+j,62+bottom/2,s*35.72,.21,124-bottom,.36,grey);
        box(s*35.72,62+bottom/2,i+j,.36,124-bottom,.21,grey);
      }
    }
  }
  // Galerias suspensas de parede a parede, com janelas em fita.
  function gallery(y,offset,alongZ,left=0,right=0) {
    function part(u,v,w,length,height,width,color) {
      if(alongZ) box(offset+w,y+v,u,width,height,length,color);
      else box(u,y+v,offset+w,length,height,width,color);
    }
    for(const side of [-1,1]) {
      const gap=side<0?left:right;
      const span=36-gap,mid=side*(36+gap)/2;
      part(mid,0,0,span,1.65,7,white);
      part(mid,3,0,span,1.25,7,white);
      part(mid,1.6,0,span,1.55,6.55,ink);
      for(let u=gap+1;u<36;u+=4) part(side*u,1.6,0,.48,1.55,7,white);
      if(gap) for(let j=0;j<7;j++) {
        const reach=.4+1.7*Math.abs(Math.sin(j*7+side));
        part(side*(gap-reach/2),-.22,j-3,reach,1.2,.99,white);
        part(side*(gap-reach),.12,j-3,reach*2,.09,.09,grey);
      }
    }
  }
  const galleries=upper ? upperGalleries[(floorNumber-1)%upperGalleries.length] : groundGalleries;
  for(const layout of galleries) gallery(...layout);
  for(const [x,z] of piers) {
    if(upper) {
      box(x,H/2-80,z,4,H+160,4,white);
      for(let y=-40;y<110;y+=12) box(x,y,z,4.15,.19,4.15,grey);
      continue;
    }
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
    pot.position.set(x,0,upper && x>0 ? Math.sign(z)*5.4 : z);
    if(upper && x>0) pot.traverse(m=>{
      if(!m.isMesh) return;
      m.material=m.material.clone();
      m.material.color.multiplyScalar(.28);
      m.material.emissive?.setHex(0);
    });
    pot.rotation.y=x+z;
    pot.scale.setScalar(1.77);
    site.add(pot);
  }
  if(upper) site.userData.props=galleryProps(site,box,white,tree);
  const islands=[site], drift=[];
  if(upper) {
    for(const {island} of ruins) if(!islands[island]) {
      islands[island]=new T.Group();
      site.add(islands[island]);
    }
    buildRuins(box,{white,grey,ink,floor,steel,plinth},islands);
    // Detritos distantes, fora do alcance das rotas jogáveis e dos lotes estáticos.
    for(const [x,y,z,w,h,d] of [[-17,4,-14,1.4,1.5,1.4],[-13,-6,13,1,4,.9],
      [4,-9,-6,2,2,2],[22,5,-15,.8,3,.85],[1,2,19,1,1,1],
      [-21,-12,1,1.7,1.2,1.6],[16,-5,10,1,1,1],[-3,8,-19,1,5,1]]) {
      const pivot=new T.Group();
      site.add(pivot);
      pivot.position.set(x,y,z);
      box(0,0,0,w,h,d,white,pivot);
      pivot.rotation.set(x,y,z);
      drift.push({pivot,x,y,z});
    }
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
    mesh.scale.y=deskScale;
    mesh.position.set(0,y,deskZ);
    mesh.castShadow=mesh.receiveShadow=true;
    site.add(mesh);
  }
  let pushDoor;
  if(upper) buildCrossing(site,box,white,H,finish);
  else {
    counter(0,.13,ink,.12);
    counter(.13,.66,0xc3b5a1,.055);
    counter(.79,.035,grey,.05);
    counter(.825,.085,white,0);

    const pivot=new T.Group();
    pivot.position.set(36.2,0,deskZ-.66);
    site.add(pivot);
    const door=box(0,1.32,.66,.075,2.62,1.3,0xd0d8dc,pivot);
    door.userData.door=true;
    solids.push(door);
    for(const s of [-1,1]) {
      box(.047*s,1.17,1.1,.025,.45,.18,grey,pivot);
      box(.076*s,1.16,1.1,.04,.05,.16,steel,pivot);
      box(36.02,1.32,deskZ+s*.72,.24,2.64,.12,ink);
      box(38.25,1.5,deskZ+s*1.75,3.5,3,.5,grey);
    }
    box(35.98,2.7,deskZ,.28,.13,1.56,ink);
    box(38,-.1,deskZ,4,.2,3,steel);
    box(38.25,3.1,deskZ,3.5,.2,3,ink);
    box(40,1.5,deskZ,.5,3,3,grey);
    const swing=deskDoor(origin,door);

    pushDoor=(p,dt)=>{
      pivot.rotation.y=swing(p,dt);
      pivot.updateMatrixWorld();
    };
  }

  // Lotes estáticos independentes da folha móvel.
  for(const group of islands) for(const material of paints.values()) {
    const parts=group.children.filter(m=>m.material===material && m.geometry===cube);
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
  if(upper) for(const {id,x,z,yaw,gx,gz} of spans) {
    const frame=new T.Group(),group=islands[id];
    frame.matrixAutoUpdate=false;
    frame.matrix.makeTranslation(x,0,z)
      .multiply(new T.Matrix4().makeRotationY(yaw))
      .multiply(new T.Matrix4().makeShear(gx,0,0,0,0,-gz))
      .multiply(new T.Matrix4().makeTranslation(-x,0,-z));
    frame.add(...group.children);
    group.add(frame);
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
  return {site,light,float:upper?floatRuins(islands,drift):null,step(p,dt) {
    pushDoor?.(p,dt);
  }};
}

// O poço continua além do alcance da câmera. A névoa encobre as extremidades.
function buildRuins(makeBox,{white,grey,ink,floor,steel,plinth},islands) {
  let group=islands[0];
  const box=(...args)=>makeBox(...args,group);
  for(const s of [-1,1]) {
    box(0,-80,s*36.5,74,160,1,white);
    box(s*36.5,-80,0,1,160,72,white);
  }
  function tilted(piece,z,top,color) {
    const {x,width,depth,thickness,riseX,riseZ,yaw}=piece;
    const mesh=box(x,top-thickness/2,z,width,thickness,depth,color);
    mesh.geometry=new T.BoxGeometry(width,thickness,depth).applyMatrix4(
      new T.Matrix4().makeShear(riseX,0,0,0,0,-riseZ));
    mesh.scale.setScalar(1);
    mesh.rotation.y=yaw;
    return mesh;
  }
  for(const piece of debris) {
    const {x,width:w,depth:d,top:h}=piece,z=piece.cz-arrivalZ;
    const block=tilted(piece,z,h,h>2 || w<1.1 ? plinth : white);
    if(piece.beam) {
      for(const offset of [-.17,.17]) {
        const rod=box(x,block.position.y,z,(w+.52)*Math.hypot(1,piece.riseX),.04,.04,ink);
        rod.rotation.set(0,piece.yaw,Math.atan(piece.riseX),'YXZ');
        rod.translateZ(offset);
      }
      continue;
    }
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
  for(const {x,z,width,depth,top:height,base,thickness,step,island,piece} of ruins) {
    group=islands[island];
    const top=base ?? height;
    if(piece.yaw && base===undefined) {
      tilted(piece,z,top,white);
      continue;
    }
    box(x,top-thickness/2,z,width,thickness,depth,white);
    box(x,top-.038,z,width+.008,.08,depth+.008,floor);
    if(step || thickness<.3) continue;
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

// O centro de massa inclui os degraus e anexos da mesma passarela.
function balancePoints(islands) {
  const points=islands.map(()=>({x:0,z:0,area:0,gx:0,gz:0,vx:0,vz:0}));
  for(const {piece,island,width,depth} of ruins) {
    if(!island) continue;
    const b=points[island],area=width*depth;
    b.x+=piece.x*area;
    b.z+=piece.cz*area;
    b.area+=area;
  }
  for(const b of points.slice(1)) {
    b.x/=b.area;
    b.z/=b.area;
    b.radius=Math.sqrt(b.area)/2;
    // Mais área prolonga o movimento sem alterar a profundidade de repouso.
    b.duration=1.04+.3*(1-Math.exp(-b.area/22));
  }
  return points;
}

function lean(b,player,active,dt) {
  const dx=active ? player.x-b.x : 0,dz=active ? player.z-b.z : 0;
  const distance=Math.hypot(dx,dz);
  // Limita o desnível nas passarelas compridas e o ângulo nos pisos curtos.
  const gain=(.305/(b.radius+.32))/Math.max(distance,b.radius);
  const omega=(active?11:7)/Math.sqrt(b.duration),decay=Math.exp(-omega*dt);
  const ex=b.gx+dx*gain,ez=b.gz+dz*gain;
  const ax=b.vx+omega*ex,az=b.vz+omega*ez;
  b.gx+=(ex+ax*dt)*decay-ex;
  b.gz+=(ez+az*dt)*decay-ez;
  b.vx=(b.vx-omega*ax*dt)*decay;
  b.vz=(b.vz-omega*az*dt)*decay;
  if(!active && Math.abs(b.gx)+Math.abs(b.gz)+Math.abs(b.vx)+Math.abs(b.vz)<1e-6)
    b.gx=b.gz=b.vx=b.vz=0;
}

// Atualiza o apoio antes da física. Cada lance de escada acompanha a sua laje.
export function floatRuins(islands,drift=[]) {
  let time=0,loaded=0,rest=0;
  const delta=new Float64Array(islands.length);
  const pulses=islands.map(()=>({age:0,depth:0,offset:0}));
  const speed=new Float64Array(islands.length);
  const balance=balancePoints(islands);
  const sink=balance.map(b=>.50+.52*Math.exp(-b.area/13));
  return (player,dt)=>{
    time+=dt;
    for(const {pivot,x,y,z} of drift) {
      pivot.rotation.x+=dt*.047;
      pivot.rotation.z+=dt*.082*Math.sign(x);
      pivot.position.set(x+.34*Math.cos(time*.39+z),y+.46*Math.sin(time*.68+x),z);
    }
    const climb=player.climb;
    let support=climb?.island,footing;
    if(player.grounded && !climb) {
      for(const {piece,island} of ruins) {
        if(!island) continue;
        const hit=contact(piece,player.x,player.z);
        if(hit && Math.abs(player.y-hit.floor)<1e-6) {
          support=island;
          footing=piece;
          break;
        }
      }
    }
    // Guarda a altura no contato para afundar mesmo no ponto baixo do ciclo.
    const weight=climb?0:support || 0;
    if(weight && weight!==loaded) {
      rest=Math.max(-.22,islands[weight].position.y)-sink[weight];
      speed[weight]=Math.min(0,speed[weight]);
      // A compressão extra cresce com a queda e cede mais nas lajes leves.
      // Limita quedas extremas e ignora pequenos desníveis entre degraus.
      const height=Math.max(0,(player.landingDrop || 0)-.12);
      if(height>0) {
        const pulse=pulses[weight];
        pulse.depth=1.55*sink[weight]*Math.tanh(.58*Math.sqrt(height));
        pulse.age=0;
      }
    }
    loaded=weight;
    for(let id=1;id<islands.length;id++) {
      const pos=islands[id].position;
      const target=id===loaded ? rest :
        (id<5 ? .15 : .22)*Math.sin(time*(1.05+.11*id)+id*2.1);
      // Amortecimento crítico. Preserva a velocidade na saída, sem rebote.
      const duration=balance[id].duration;
      const omega=(id===loaded ? 5.2 : 4.1)/duration;
      const pulse=pulses[id];
      const error=pos.y+pulse.offset-target,decay=Math.exp(-omega*dt);
      const driftRate=speed[id]+omega*error;
      delta[id]=(error+driftRate*dt)*decay-error;
      speed[id]=(speed[id]-omega*driftRate*dt)*decay;
      if(Math.abs(error)+Math.abs(speed[id])<.0001) {
        delta[id]=-error;
        speed[id]=0;
      }
      // Pulso independente do afundamento estático, com velocidade inicial nula.
      // A compressão e o retorno seguem o ritmo da própria laje.
      if(pulse.depth) {
        pulse.age+=dt;
        const t=pulse.age/(.21*duration);
        const offset=t<7 ? pulse.depth*(t*Math.exp(1-t))**3 : 0;
        delta[id]+=pulse.offset-offset;
        pulse.offset=offset;
        if(!offset) pulse.depth=0;
      }
      pos.y+=delta[id];
      const b=balance[id],group=islands[id];
      // Mantém o plano de agarrada até os pés assumirem o peso.
      if(climb?.island!==id) lean(b,player,id===loaded,dt);
      if(group.matrix) {
        group.matrixAutoUpdate=false;
        group.matrix.makeShear(b.gx,0,0,0,0,b.gz)
          .setPosition(0,pos.y-b.gx*b.x-b.gz*(b.z-arrivalZ),0);
        group.matrixWorldNeedsUpdate=true;
      }
    }
    for(const {piece,top,island,baseX,baseSlope} of ruins) {
      if(!island) continue;
      const hit=!support && contact(piece,player.x,player.z);
      const b=balance[island];
      piece.gradeX=baseX+b.gx;
      piece.slope=baseSlope-b.gz;
      piece.top=top+islands[island].position.y+b.gx*(piece.x-b.x)+b.gz*(piece.cz-b.z);
      if(!hit) continue;
      const next=contact(piece,player.x,player.z);
      if(hit.floor<=player.y && next.floor>player.y) {
        player.y=next.floor;
      } else if(hit.ceiling>=player.y+player.height && next.ceiling<player.y+player.height) {
        player.y=next.ceiling-player.height;
        player.velocity=Math.min(0,player.velocity);
      }
    }
    if(!support) return;
    const dy=footing ? contact(footing,player.x,player.z).floor-player.y : delta[support];
    player.y+=dy;
    player.eye+=dy;
    if(climb) {
      climb.y+=dy;
      climb.top+=dy;
      climb.peak+=dy;
      for(const h of climb.hands) h.y+=dy;
      for(const f of climb.feet) f.y+=dy;
    }
  };
}
