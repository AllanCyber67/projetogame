import {response,acoustic} from './hall-response.js?v=flow52';
import {capacity} from './pistol.js';
import {smokeBreak,bathroom} from './hall-routines.js';
import * as T from '../novo-jogo/vendor/three.module.js';
import {postDesk,shutterX,blankZ,upperDeck,hallStaircase,gates,atriumZ,liftStops,hallPlants,loungePlants,hallExits,hallCenter} from './room.js';
import {guardModel} from './guard-model.js';
import {observe,patrolRoute,coverSpot,combatStep} from './guard-ai.js';

const V=T.Vector3;
const sightRange=63,peripheral=Math.cos(85*Math.PI/180);
const approach=(value,target,step)=>value+T.MathUtils.clamp(target-value,-step,step);

export function createGuards(scene,solids,player,reception=false) {
  const routes=reception?null:gates.map(patrolRoute);
  const hall=reception==='hall';
  const sink={available:true,x:2.06,y:.99,z:-19.12,yaw:.92,tilt:.09};
  const tableGuns=[
    {x:-13,z:-18.63,yaw:1.23},
    {x:-13.56,z:-18.48,yaw:-1.02},
    {x:-12.44,z:-18.48,yaw:.52}
  ];
  const backup=typeof reception==='object';
  const center=blankZ+4;
  const posts=backup ? [1,2].map((id,i)=>[id,-37.45-i,center+reception.side+(i-.5)*1.1]) : hall ? [[0,43.63,hallCenter+.36],[1,-13,hallCenter-10.1],[2,-14.5,hallCenter-19.73],[3,-11.5,hallCenter-19.73],[4,12.37,hallCenter-18]] : reception ? [[0,33.38,atriumZ+1.1],[1,-38.7,atriumZ+3.22],[2,-38.25,atriumZ+4.8]]
    : [[0,1.4,36],[1,8.5,61],[2,-9.8,87],[2,3.9,94]];
  if(backup) posts.push([3,postDesk.front+1.64,center],
    ...[-1,1].map(s=>[4,shutterX-.91,center+s*2.94,upperDeck.level]),[5,80.76,center+.28,upperDeck.level]);
  if(hall) for(let i=0;i<4;i++) posts.push([5+i,49.25+Math.floor(i/2)*1.22,hallCenter+5.3+(i%2?.58:-.58)]);
  if(hall) {
    for(let i=0;i<3;i++) posts.push([9+i,49.25+Math.floor(i/2)*1.22,hallCenter-5.3+(i%2?.58:-.58)]);
    if(hallStaircase) for(const sign of [-1,1]) for(let i=0;i<3;i++) {
      posts.push([12+i,38+(sign>0?i-1:0),hallCenter-27.5+(sign<0?i-1:0),sign>0?15.36:-5.12,sign]);
    }
  }
  function makeAgent([room,x,z,y=0,sign=0],style){
    const armored=!!sign,rifle=backup && room===4 || hall && (armored || room===5 || room===9);
    const model=guardModel(scene,style%4,hall && room===1,rifle,armored);
    const home=new V(x,y,z);
    model.root.position.copy(home);
    const occupant=hall && room===4,seated=hall && (room===2 || room===3);
    const facing=backup && room>=3?Math.PI/2:armored?(sign>0?Math.PI/2:Math.PI):occupant ? Math.PI/2 : seated ? Math.sign(x+13)*(Math.PI-.714) : hall && room ? Math.PI : reception ? (room===0?1:-1)*Math.PI/2 : Math.atan2(x-gates[room].x,z-gates[room].z);
    return {...model,clerk:backup && room===5,style,armored,sign,rifle,reserve:hall && room>=5 && room<12,wave:room>=9?2:1,index:room>=9?room-9:room-5,reception,hall,seated,occupant,armedAtPost:backup || armored || (!reception && style===0),accessCard:hall?room===0:(reception ? room===0 : style===0 || style===3),room,home,facing,hp:1,crawl:0,disarmed:false};
  }
  const agents=posts.map(makeAgent);
  const team=hall?response(agents):null;
  function warn(g,origin) {
    if(g.dormant) return;
    if(g.phase==='surrender') return;
    if(g.occupant && g.disarmed && g.phase==='idle') g.phase='stand';
    if(!g.searching || g.sleeping) g.warning=.55;
    g.sleeping=false;
    g.searching=true;
    g.memory.last={x:origin.x,z:origin.z};
    g.memory.remaining=4;
    g.scan=0;
  }
  function hearStep(running) {
    if(!running && lowProfile()) return;
    const origin=new V(player.x,player.y+.2,player.z);
    for(const g of agents) {
      if(!g.hp || g.dormant || g.visible || g.sound || (g.sleeping && !running)) continue;
      if(reception && !hall && g.room && !g.departed && liftStops[0].top>0) continue;
      const ear=g.head.getWorldPosition(new V());
      if(hall) {
        if(acoustic(ear,origin)<(running?16:5)) warn(g,origin);
        continue;
      }
      if(ear.distanceTo(origin)>(running?14:5)) continue;
      if(clear(ear,origin) || clear(ear,new V(player.x,player.eye,player.z))) warn(g,origin);
    }
  }
  function findBody(g) {
    const eye=g.head.getWorldPosition(new V()),yaw=g.root.rotation.y;
    for(const body of agents) {
      if(body.hp || g.found.has(body)) continue;
      const clues=[body.deskStain,body.poolPoint,body.pelvis,body.head,body.coat];
      for(const clue of clues) {
        if(!clue) continue;
        const point=clue.isVector3 ? clue.clone():clue.getWorldPosition(new V());
        if(clue.isVector3) point.y+=.02;
        const dx=point.x-eye.x,dz=point.z-eye.z;
        if(eye.distanceTo(point)>37 || -dx*Math.sin(yaw)-dz*Math.cos(yaw)<peripheral*Math.hypot(dx,dz) || !clear(eye,point)) continue;
        // A descoberta é compartilhada. Só uma testemunha apta examina a vítima.
        const nearby=agents.filter(b=>b.hp && !b.dormant && !b.sleeping &&
          b.phase!=='surrender' && (g===b || b.root.position.distanceToSquared(g.root.position)<144 ||
          reception===true && b.departed && g.departed));
        const eligible=b=>!b.rifle && !b.armored && !b.visible && !b.memory.confirmed &&
          !b.disarmed && b.legs.size<2 && (!reception || b.room);
        const inspector=agents.find(b=>b.hp && b.victim===body && b.role==='inspect') ||
          nearby.filter(eligible).sort((a,b)=>a.root.position.distanceToSquared(point)-b.root.position.distanceToSquared(point))[0];
        for(const b of nearby){
          b.found.add(body);
          if(b.visible || b.memory.confirmed || b.role==='inspect') continue;
          warn(b,point);
          b.warning=.55;
          b.victim=body;
          b.clue=point.clone();
          b.wait=0;
          b.role=b===inspector?'inspect':'cover';
          b.investigate=b===inspector ? T.MathUtils.clamp(point.x-1.6,-33,29.8):b.root.position.x;
          if(b===inspector && backup && (b.room!==3 || b.vaulted)) investigateShot(b,point);
        }
        return;
      }
    }
  }
  // O som revela só a origem do disparo. A confirmação ainda depende da visão.
  function investigateShot(g,origin){
    const pos=g.root.position;
    const side=Math.sign(g.home.z-center) || Math.sign(origin.z-center) || 1;
    const {edge,start,inner}=upperDeck;
    const lane=center+side*5.65;
    const route=[];
    const upper=origin.x>=edge;
    const stairs=origin.x>=start && !upper && Math.abs(origin.z-center)>inner;
    // Contornar o guarda-corpo antes de trocar de faixa.
    const below=pos.x<edge;
    const inLane=Math.abs(pos.z-center)>inner;
    const onStairs=below && inLane && pos.x>=start;
    if(below && !onStairs && (upper || stairs)){
      if(pos.x>=start) route.push([start-1,pos.z]);
      route.push([start-1,lane]);
    }
    if(!below && !upper){
      if(pos.x>12) route.push([12,center+side*3]);
      route.push([edge+1.5,lane]);
    }
    if(below && upper) route.push([edge+1.5,lane]);
    if(upper){
      route.push([T.MathUtils.clamp(origin.x,edge+1,shutterX-1),center+T.MathUtils.clamp(origin.z-center+side*.8,-3.8,3.8)]);
    } else if(stairs && (origin.z-center)*side>0){
      route.push([origin.x,lane]);
    } else {
      if(!below || onStairs) route.push([start-1,lane]);
      const x=T.MathUtils.clamp(origin.x,-35,postDesk.front-1);
      const z=center+T.MathUtils.clamp(origin.z-center+side*.9,-3.6,3.6);
      if(x>start && (!below || onStairs || pos.x<start)) route.push([start-1,z]);
      route.push([x,z]);
    }
    if(pos.x< -35) route.unshift([-34.8,pos.z]);
    g.inquiry=route;
    g.route=null;
  }
  function hearShot(origin,suppressed=false,friendly=false) {
    if(suppressed) return;
    let reported=false;
    for(const g of agents){
      if(!g.hp || g.dormant || g.phase==='surrender' || g.visible>=3 ||
         (friendly && g.memory.confirmed)) continue;
      const ear=g.head.getWorldPosition(new V());
      if((hall?acoustic(ear,origin):ear.distanceTo(origin))>(reception?82:24)) continue;
      if(hall && !reported){
        team.investigate(origin,true);
        reported=true;
      }
      if(hall && !g.room && !friendly) g.shot={x:origin.x,z:origin.z};
      if(friendly && g.sound) continue;
      g.patrolTime=0;
      warn(g,origin);
      g.role=g.clue=g.victim=null;
      g.sound={x:origin.x,z:origin.z};
      g.memory.remaining=20;
      if(backup && (g.room!==3 || g.vaulted)) investigateShot(g,origin);
    }
  }
  // Uma única reserva por passagem. A escolha permanece até terminar a varredura.
  let scout=null,checked=false,hallTime=0;
  function releaseExit(g) {
    const team=hall ? [g]:agents.filter(b=>b.room && b.hp);
    for(const b of team) {
      b.rush=true;
      b.delay=0;
      b.lock=null;
      if(b!==g && !b.memory.confirmed && g.memory.last) warn(b,g.memory.last);
    }
    if(!hall) { checked=true; scout=null; }
  }
  function reset() {
    scout=null;
    checked=false;
    hallTime=0;
    team?.reset();
    sink.available=true;
    for(const slot of [sink,...tableGuns]) slot.suppressed=hall;
    tableGuns.forEach((item,i)=>item.available=i!==0);
    for(const g of agents) if(g.hp) resetAgent(g);
  }
  function resetAgent(g){
      g.inquiry=g.vault=g.sound=g.victim=null;
      g.sawTarget=false;g.nextReport=g.lostTime=g.patrolTime=0;
      g.vaulted=false;
      g.dormant=g.reserve || g.armored;
      g.shot=null;g.serial=g.room*7;
      g.root.visible=!g.reserve;g.travel=g.dazed=0;g.clue=null;
      g.root.position.copy(g.home);
      g.root.rotation.set(0,g.facing,0);
      Object.assign(g,{memory:{exposure:0,remaining:0},state:'guard',draw:g.armedAtPost?1:0,aim:0,
        cover:null,lean:0,seek:0,peek:0,settle:0,exposed:0,deadline:1.55+.05*(g.room%5),rush:false,cornerTime:0,headClear:false,
        cooldown:0,recoil:0,scan:0,visible:0,lock:null});
      g.rounds=g.rifle?24:capacity;
      g.muzzle.visible=g.suppressed=hall && !g.rifle;
      g.flash.position.z=g.rifle?-.56:hall?-.375:-.218;
      g.flash.visible=g.tracer.visible=false;
      g.rest=reception && !g.room && !g.legs.size && !g.disarmed ? 1:0;
      Object.assign(g,{sleeping:!!g.rest,warning:0,searching:false,found:new Set(),investigate:null,role:null,wait:0,delay:g.room===2?.68:0,bodyScan:0,departed:false});
      g.sit=g.seated || g.occupant?1:0;
      g.tableGun=g.seated?tableGuns[g.room-1]:null;
      g.grabTime=0;
      if(hall && g.room>0) g.disarmed=g.seated;
      Object.assign(g,{phase:'idle',point:0,routeYaw:g.facing,routeSpeed:0,hands:0,reach:0,duck:0});
      if(g.occupant) {
        g.disarmed=true;
        g.armedAtPost=false;
        g.draw=0;
      }
      if(g.clerk){
        g.disarmed=true;g.draw=g.rounds=0;g.sit=1;
        g.holster.visible=false;g.phase='surrender';
      }
      g.smoke=0;
      g.pose(0,0,g.draw,0,0,0,0,0,0,g.crawl,g.disarmed,g.rest,g.sit,g.smoke,hallTime,g.hands,g.reach,g.duck);
  }
  reset();
  function investigateReturn(side){
    if(agents.some(g=>g.returnGuard))return [];
    const dead=agents.filter(g=>!g.hp);
    const bodies=dead.filter(g=>!g.unconscious).map(g=>({
      g,p:g.pelvis.getWorldPosition(new V())
    })).filter(({p})=>p.x>-35 && p.x<40 && Math.abs(p.z-hallCenter)<7.65 && Math.abs(p.y)<2);
    const body=bodies[Math.floor(Math.random()*bodies.length)];
    const clue=body?.p || new V(39.9,0,hallCenter-Math.sign(side)*.85);
    const spots=[];
    for(const radius of [1.08,1.85,2.65]){
      for(let j=0;j<16 && spots.length<3;j++){
        const a=j*2.4;
        const p=new V(clue.x-radius*Math.cos(a),.68,clue.z+radius*Math.sin(a));
        if(p.x< -35 || p.x>39.95 || Math.abs(p.z-hallCenter)>7.3 ||
           spots.some(q=>q.distanceTo(p)<1) || !lane(p,clue.clone().setY(.68),.29))continue;
        spots.push(p);
      }
    }
    const trio=[];
    for(let i=0;i<3;i++){
      const p=spots[i] || new V(T.MathUtils.clamp(clue.x,-33,38),0,hallCenter+i-1);
      const g=makeAgent([6+i,p.x,p.z],agents.length);
      resetAgent(g);
      Object.assign(g,{returnGuard:true,wave:0,dormant:false,searching:true,departed:true,
        draw:1,found:new Set(dead),victim:body?.g || dead.find(d=>!d.room),
        clue:clue.clone(),role:i?'cover':'inspect',wait:0});
      g.root.visible=true;
      g.root.rotation.y=Math.atan2(p.x-clue.x,p.z-clue.z);
      agents.push(g);
      trio.push(g);
    }
    return trio;
  }
  function deploy(){
    if(!backup) return;
    for(const g of agents.slice(0,2)){
      g.root.visible=true;
      g.dormant=false;
      const lane=g.room===1?Math.sign(reception.side):-Math.sign(reception.side);
      g.searching=g.departed=g.rush=true;
      g.exitDelay=.72+.17*g.style;
      g.draw=1;
      g.route=[[-34,g.home.z],[-21,center+lane*2],[-17,center+lane*6],[2,center+lane*6],[12,center+lane*2.5],[34,center+lane*1.4]];
      g.memory.last={x:31,z:center};
      g.memory.remaining=30;
    }
  }
  if(backup) for(const g of agents){
    g.dormant=g.room<3;
    g.departed=g.root.visible=!g.dormant;
  }
  const ray=new T.Raycaster();
  const intersections=[];
  function clear(from,to) {
    ray.set(from,to.clone().sub(from).normalize());
    ray.far=from.distanceTo(to);
    for(const mesh of solids) {
      ray.intersectObject(mesh,false,intersections);
      if(intersections.length) {intersections.length=0;return false;}
    }
    return true;
  }
  // O raio central e as margens precisam passar pela abertura. O segmento
  // do ombro à boca também impede disparar com o cano dentro de uma parede.
  function lane(from,to,radius) {
    const dx=to.x-from.x,dz=to.z-from.z,d=Math.hypot(dx,dz);
    if(!clear(from,to)) return false;
    if(d<.001) return true;
    const edge=new V(-dz*radius/d,0,dx*radius/d);
    return clear(from.clone().add(edge),to.clone().add(edge)) &&
      clear(from.clone().sub(edge),to.clone().sub(edge));
  }
  function canShoot(g,origin,point) {
    const eye=g.head.getWorldPosition(new V());
    const shoulder=g.coat.localToWorld(new V(0,1.43,0));
    return lane(shoulder,origin,.038) && lane(eye,point,.07) && lane(origin,point,.045);
  }
  const pots=hall?[...hallPlants,...loungePlants].map(([x,z])=>({x,z:hallCenter+z,r:z< -9?.56:.45})):[];
  const lowProfile=()=>player.grounded && player.height<=1.04 && !player.slide;
  function nearPot() {
    return pots.some(p=>Math.hypot(player.x-p.x,player.z-p.z)<p.r+.84);
  }
  function screened(eye,dx,dz,d) {
    if(d<1.45) return false;
    for(const p of pots) {
      const x=player.x-p.x,z=player.z-p.z,along=(x*dx+z*dz)/d;
      if(along>.18 && along<d && x*x+z*z<(p.r+.84)**2 &&
         Math.abs(x*dz-z*dx)<d*(p.r+.045) && player.y<.12) return true;
    }
    // Uma pequena faixa da cabeça pode passar da borda. Uma lateral
    // exposta ainda denuncia o jogador ao vigia que contornar a cobertura.
    const y=player.y+player.height*.66;
    return [-.13,0,.13].every(s=>!clear(eye,new V(player.x+s*dz/d,y,player.z-s*dx/d)));
  }
  function concealed() {
    if(!lowProfile() || agents.some(g=>g.hp && !g.sleeping && !g.hands && g.visible)) return false;
    if(player.y<.12 && nearPot()) return true;
    const origin=new V(player.x,player.y+player.height*.74,player.z);
    for(let i=0;i<8;i++) {
      const a=i*Math.PI/4;
      if(!clear(origin,origin.clone().add(new V(Math.cos(a),0,Math.sin(a))))) return true;
    }
    return false;
  }
  function sense(g,eye) {
    const dx=player.x-eye.x,dz=player.z-eye.z,d=Math.hypot(dx,dz);
    const yaw=g.root.rotation.y;
    if(d>sightRange || d<.001 || -dx*Math.sin(yaw)-dz*Math.cos(yaw)<d*peripheral) return 0;
    // Uma fresta sobre a testa ou um único ombro só gera suspeita.
    const low=player.height<=1.04;
    if(lowProfile() && screened(eye,dx,dz,d)) return 0;
    let count=0;
    for(const [offset,height] of [[0,low?.82:.94],[0,.63],[-.21,.7],[.21,.7],[0,.26]]) {
      const sample=new V(player.x+offset*dz/d,player.y+player.height*height,player.z-offset*dx/d);
      const sx=sample.x-eye.x,sz=sample.z-eye.z;
      if(-sx*Math.sin(yaw)-sz*Math.cos(yaw)>=Math.hypot(sx,sz)*peripheral && clear(eye,sample)) count++;
    }
    // Uma silhueta parcial pode provocar investigação, mas não autoriza tiro.
    if(count>=3 && !lane(eye,new V(player.x,player.y+player.height*.66,player.z),.065)) return 1;
    return count;
  }
  function revive(g) {
    g.recoverRig();
    g.recoverRig=null;
    Object.assign(g,{hp:1,unconscious:false,sleeping:false,searching:true,warning:.55,
      draw:0,aim:0,sit:0,smoke:0,rest:0,lock:null,hands:0,reach:0,visible:0,
      phase:'recover',tableGun:null,scan:0,exposed:0,recovery:0,notice:false,
      memory:{exposure:0,remaining:0},armedAtPost:false});
    g.shadow.visible=true;
  }
  function inspectScene(g,dt,mobility) {
    if(!g.clue || g.visible || g.memory.confirmed || g.disarmed || g.armored ||
      (reception && !g.room) || g.grabTime && g.grabTime<1.54 || team?.entering(g) || g.rifle) return;
    const p=g.root.position,c=g.clue;
    if(hall && (p.x>40 || (p.z<hallCenter-8)!==(c.z<hallCenter-8))) return;
    if(g.role==='cover') {
      if(agents.some(a=>a.hp && a.role==='inspect' && a.clue?.distanceToSquared(c)<6)) return {};
      g.role='inspect';
    }
    if(g.role!=='inspect') return;
    const dx=c.x-p.x,dz=c.z-p.z,d=Math.hypot(dx,dz);
    if(d>1.23) {
      const speed=Math.min(3.72*mobility,(d-1.2)/dt);
      const from=p.clone().setY(p.y+.75);
      const to=from.clone().addScaledVector(new V(dx/d,0,dz/d),speed*dt+.31);
      if(lane(from,to,.2)) {
        p.x+=dx*speed*dt/d;
        p.z+=dz*speed*dt/d;
        return {speed,waypoint:c};
      }
      if(d>2.2) return;
    }
    g.wait+=dt;
    if(g.wait>(g.returnGuard?8:2.25)) {
      for(const b of agents) if(b.clue?.distanceToSquared(c)<6) b.role=b.clue=null;
      return;
    }
    return {waypoint:c};
  }
  function retreat(g,dt,speed) {
    const p=g.root.position;
    const away=new V(p.x-player.x,0,p.z-player.z).normalize();
    const turn=Math.atan2(away.x,away.z)-g.root.rotation.y;
    g.root.rotation.y+=T.MathUtils.clamp(Math.atan2(Math.sin(turn),Math.cos(turn)),-4*dt,4*dt);
    const dir=g.stun>0?g.pushDir:away;
    const from=p.clone().setY(p.y+.72);
    if(speed && !g.crawl && lane(from,from.clone().addScaledVector(dir,.36+speed*dt),.19))
      p.addScaledVector(dir,speed*dt);
  }
  function recover(g,dt,clock,inventory) {
    const pos=g.root.position;
    g.recovery+=dt;
    g.warning=Math.max(0,g.warning-dt);
    const up=T.MathUtils.smoothstep(g.recovery,0,.85);
    let speed=0,take=0,backing=false;
    if(up===1) {
      const items=inventory?.groundGuns?.()??[];
      const gun=items.filter(i=>Math.abs(i.root.position.y-pos.y)<1.25 && pos.distanceTo(i.root.position)<9)
        .sort((a,b)=>pos.distanceToSquared(a.root.position)-pos.distanceToSquared(b.root.position))
        .find(i=>{
          const p=i.root.position;
          const height=p.y-pos.y>.55?1.28:.48;
          return clear(pos.clone().setY(pos.y+height),p.clone().add(new V(0,.28,0)));
        });
      if(gun) {
        const delta=gun.root.position.clone().sub(pos).setY(0),d=delta.length();
        const turn=Math.atan2(-delta.x,-delta.z)-g.root.rotation.y;
        g.root.rotation.y+=T.MathUtils.clamp(Math.atan2(Math.sin(turn),Math.cos(turn)),-5*dt,5*dt);
        const reach=gun.root.position.y-pos.y>.55?1.26:.53;
        if(d>reach) {
          g.pickTime=0;
          speed=Math.min(2.6,(d-reach+.02)/dt);
          const hip=pos.clone().setY(pos.y+.64);
          if(lane(hip,hip.clone().addScaledVector(delta,(speed*dt+.24)/d),.16))
            pos.addScaledVector(delta,speed*dt/d);
          else speed=0;
        } else {
          g.pickTime=(g.pickTime||0)+dt;
          take=Math.min(1,g.pickTime/.42);
          if(take===1 && inventory.takeGun(gun)) {
            g.disarmed=false;
            g.rifle=!!gun.rifle;
            g.changeWeapon(g.rifle);
            g.rounds=gun.rounds??capacity;g.tableGun=null;g.grabTime=2;
            g.muzzle.visible=g.suppressed=!!gun.suppressed;
            g.flash.position.z=g.rifle?-.56:g.suppressed?-.375:-.218;
            g.phase='alert';g.draw=1;g.armedAtPost=true;g.settle=.28;
            g.departed=true;g.pickTime=0;
          }
        }
      } else {
        g.pickTime=0;
        if(g.injury) {
          backing=true;
          speed=g.recovery<3?.92:0;
          retreat(g,dt,speed);
          if(g.recovery>2 && g.room%4===1) g.phase='surrender';
        } else {
          g.root.rotation.y+=dt*.72;
          g.hands=approach(g.hands,1,dt*2);
        }
      }
    }
    if(speed || take) g.hands=0;
    g.footfall=g.pose(dt,speed,g.draw,0,0,0,0,0,backing?-speed:speed,1-up,g.disarmed,0,0,0,clock,g.hands,take,take);
  }
  function update(dt,clock,alive,damage,inventory) {
    if(dt<=0) return;
    hallTime+=dt;
    const witness=alive && agents.find(g=>g.hp && !g.dormant && g.visible>=3 && g.memory.last);
    if(hall) team.tick(dt,witness);
    if(witness && hallTime>=(witness.nextReport||0)){
      witness.nextReport=hallTime+.18;
      const point=witness.memory.last;
      for(const g of agents){
        if(g===witness || !g.hp || g.visible || g.sleeping || g.dormant || g.disarmed ||
           g.phase==='surrender' || (!reception && g.room!==witness.room) ||
           g.root.position.distanceToSquared(witness.root.position)>18**2) continue;
        if(!g.searching) g.warning=.55;
        g.searching=true;
        g.role=g.clue=g.sound=null;
        g.memory.last={...point};
        g.memory.remaining=10;
        if(backup && (g.room!==3 || g.vaulted)) investigateShot(g,point);
        if(reception===true && g.room) g.sound={...point};
      }
    }
    if(!backup && reception && !hall && !checked && liftStops[0].top<0) {
      if(!scout?.hp || scout.legs.size===2) {
        const inside=agents.filter(b=>b.room && b.hp && b.legs.size<2 && b.root.position.x< -35.75);
        if(inside.some(b=>b.searching && !b.visible && !b.memory.confirmed)) {
          const distance=b=>Math.hypot(b.root.position.x+36, b.root.position.z-atriumZ-4);
          scout=inside.sort((a,b)=>distance(a)-distance(b))[0];
          if(!scout.searching) warn(scout,inside.find(b=>b.searching).memory.last || scout.home);
          scout.delay=0;
        } else scout=null;
      }
    }
    for(const g of agents) {
      if(g.dormant && g.armored && player.z<hallCenter-14 && player.x>24 &&
        (g.sign>0 ? player.y>10.55 : player.y<-.34)) {
        g.dormant=false;
        g.root.visible=true;
        warn(g,player);
      }
      if(g.dormant) continue;
      if(backup && g.exitDelay>0){g.exitDelay-=dt;continue;}
      const pos=g.root.position,gate=gates[g.room];
      g.footfall=false;
      g.recoil=Math.max(0,g.recoil-dt);
      g.tracer.visible=false;
      g.flash.visible=!!g.hp && g.recoil>.076 && !g.suppressed;
      if(g.unconscious) {
        g.wakeIn-=dt;
        if(g.wakeIn<=0) revive(g);
      }
      // A perda de apoio precede a rotina, inclusive rendição e atendimento.
      if(g.hp && g.legs.size){
        g.crawl=approach(g.crawl,1,dt*2.65);
        if(g.legImpulse>.01){
          const step=g.legImpulse*dt;
          const from=pos.clone().setY(pos.y+.45);
          if(lane(from,from.clone().addScaledVector(g.pushDir,.33+step),.21))
            pos.addScaledVector(g.pushDir,step);
          g.legImpulse*=Math.exp(-dt*7);
        }
        if(g.disarmed || g.phase==='surrender' || g.crawl<1){
          g.pose(dt,0,g.draw,0,0,0,0,0,0,g.crawl,g.disarmed);
          continue;
        }
      }
      if(g.clerk && g.hp && !g.stun){
        g.phase='surrender';g.sit=1;g.disarmed=true;g.warning=0;
        if(g.badgeTaken || (Math.hypot(pos.x-player.x,pos.z-player.z)<5.2 && clear(g.head.getWorldPosition(new V()),new V(player.x,player.eye,player.z))))
          g.hands=approach(g.hands,1,dt*3);
        g.pose(dt,0,0,0,0,0,0,0,0,0,true,0,1,0,clock,g.hands);
        continue;
      }
      if(g.hp && g.dazed>0) {
        g.dazed=Math.max(0,g.dazed-dt);
        g.visible=0;
        g.rest=g.sit=0;
        g.pose(dt,0,g.draw,0,0,0,.45,0,0,g.crawl,g.disarmed,0,0,0,clock,0,0,.58*Math.sin(g.dazed*3.14));
        continue;
      }
      if(g.hp && g.stun>0) {
        g.stun=Math.max(0,g.stun-dt);
        const speed=3.9*(g.stun/.83)**3;
        const recoil=Math.sin(Math.PI*Math.sqrt(1-g.stun/.83));
        retreat(g,dt,speed);
        g.coat.userData.bracing=recoil;
        g.footfall=g.pose(dt,speed,g.draw,0,0,0,.29*g.injury*recoil,0,-speed,g.crawl,g.disarmed,0,0,0,clock,0,0,.42*recoil);
        if(!g.stun) {
          g.coat.userData.bracing=false;
          g.phase=g.disarmed?(g.legs.size?'surrender':'recover'):'alert';
          g.recovery=.86;g.departed=true;
        }
        continue;
      }
      if(g.phase==='recover' && g.hp) {
        recover(g,dt,clock,inventory);
        continue;
      }
      if(!g.hp) {
        if(g.cigarette) g.cigarette.visible=false;
        g.shadow.visible=false;
        continue;
      }
      if(g.sleeping && g.memory.last) warn(g,g.memory.last);
      if(g.sleeping) continue;
      g.warning=Math.max(0,g.warning-dt);
      if(g.occupant && g.disarmed && g.phase!=='surrender' && !g.armedAtPost) {
        if(g.phase!=='idle' && alive && sense(g,g.head.getWorldPosition(new V()))>=3) g.phase='surrender';
        bathroom(g,dt,hallTime,sink);
        g.footfall=g.pose(dt,g.routeSpeed,0,0,0,0,0,0,g.routeSpeed,0,g.disarmed,0,g.sit,0,hallTime,g.hands,g.reach);
        continue;
      }
      if(g.phase==='surrender' || (hall && g.disarmed && !g.tableGun) || (!g.rounds && !g.lock && g.recoil<=0)) {
        g.phase='surrender';
        g.visible=g.aim=g.draw=g.reach=g.smoke=g.warning=0;
        g.searching=false;
        g.lock=null;
        g.state='guard';
        g.hands=approach(g.hands,1,dt*3);
        g.footfall=false;
        const angle=Math.atan2(pos.x-player.x,pos.z-player.z)-g.root.rotation.y;
        if(alive && !g.sit && clear(g.head.getWorldPosition(new V()),new V(player.x,player.eye,player.z)))
          g.root.rotation.y+=T.MathUtils.clamp(Math.atan2(Math.sin(angle),Math.cos(angle)),-dt*2,dt*2);
        g.pose(dt,0,0,0,0,0,0,0,0,0,g.disarmed,0,g.sit,0,clock,g.hands);
        continue;
      }
      const escort=!backup && !g.armored && !g.reserve && reception && g.room!==0 && !g.seated && !g.occupant;
      if(hall && escort) {
        const door=hallExits[g.room-1];
        if(!g.departed) {
          const contact=door.open && alive && sense(g,g.head.getWorldPosition(new V()));
          if(hallTime+1e-8>=door.departure || contact || g.memory.last || Math.abs(door.angle)>.2) g.departed=true;
        }
        if(!g.departed) continue;
        if(!door.open && pos.z<door.z+.9 && Math.abs(pos.x-g.home.x)<.7 && !door.latched) {
          door.forced=g.searching;
          door.openSign=1;
          door.hold=.6;
        }
      } else if(escort && liftStops[0].top<0) g.departed=true;
      g.bodyScan-=dt;
      if(g.bodyScan<=0 && !g.visible && !g.memory.confirmed && (!escort || g.departed)) {
        findBody(g);
        g.bodyScan=.24+.027*g.style;
      }
      const prone=g.legs.size>0;
      const mobility=prone ? .14 : 1;
      g.crawl=approach(g.crawl,prone?1:0,dt*2.5);
      const nearby=alive && !player.impact && (reception ?
        (hall || !g.room || player.x>=-37.05 || liftStops[0].top<0) && Math.hypot(player.x-pos.x,player.z-pos.z)<sightRange+.5 :
        player.z>=gate.z-3 && player.z<=gate.z+27);
      if(!nearby && !g.occupant && !g.departed && !g.searching && !g.memory.last && !g.draw && pos.distanceTo(g.home)<.15) continue;
      g.scan-=dt;
      if(!nearby) {
        g.visible=0;
        g.headClear=false;
      }
      else if(g.scan<=0) {
        const eye=g.head.getWorldPosition(new V());
        g.visible=sense(g,eye);
        // A exposição só conta enquanto a cabeça real tem linha de visão.
        g.headClear=g.visible>=3 && clear(eye,new V(player.x,player.eye,player.z));
        g.scan=g.lean || g.lock?0:g.visible?.034:.08+.006*g.style;
      }
      if(g.visible>=3){
        g.patrolTime=0;
        g.sound=g.inquiry=null;
        g.sawTarget=true;
      } else if(!g.visible && g.sawTarget && g.memory.last){
        g.sawTarget=false;
        if(backup && (g.room!==3 || g.vaulted)) investigateShot(g,g.memory.last);
      }
      if(g.visible) {
        g.searching=true;
        if(g.visible>=3) g.memory.confirmed=true;
      }
      g.state=observe(g.memory,g.visible,g.visible?Math.min(dt,.1):dt,player);
      if(g.memory.confirmed) {
        g.searching=true;
        g.role=null;
        g.investigate=null;
      }
      if(hall && !g.room && !prone && team.dispatch(g,dt)) {
        g.rest=approach(g.rest,0,dt*3);
        g.duck=approach(g.duck,1,dt*3);
        g.draw=g.aim=g.exposed=0;
        g.lock=null;
        g.pose(dt,0,0,0,0,0,0,0,0,0,false,g.rest,0,0,clock,0,0,g.duck);
        continue;
      }
      const atExit=escort && g.departed && (hall ? pos.z<hallExits[g.room-1].z+.9 : pos.x< -35.25);
      if(atExit && !g.rush && (g.visible>=3 || g.found.size)) releaseExit(g);
      g.exposed=g.headClear && g.draw>=.68 ? g.exposed+dt : 0;
      const lethal=g.exposed>=g.deadline;
      const alert=g.searching || !!g.memory.last,chase=g.state==='chase';
      const goal=g.memory.last||g.sound||g.home;
      const distance=Math.hypot(goal.x-pos.x,goal.z-pos.z);
      g.cooldown-=dt;
      g.seek-=dt;
      g.settle=Math.max(0,g.settle-dt);
      if(prone || !chase || distance<2.2) g.cover=null;

      if(!reception && !prone && chase && !g.cover && g.visible>=3 && g.seek<=0 && distance>=2.2 && !g.lock) {
        const occupied=agents.filter(b=>b!==g && b.hp && b.cover).map(b=>b.cover);
        const chest=new V(goal.x,player.y+player.height*.69,goal.z);
        g.cover=coverSpot(gate,pos,goal,occupied,(x,z)=>clear(new V(x,1.48,z),chest));
        g.seek=1.8;
        g.peek=0;
      }
      const destination=g.cover||goal;
      const remaining=Math.hypot(destination.x-pos.x,destination.z-pos.z);
      const hidden=g.cover && remaining<.06;
      const sighted=g.visible>=3;
      const combat=chase && !g.cover && sighted;
      let speed=0,waypoint;
      const startX=pos.x,startZ=pos.z;
      let scanning=false,checking=0;
      const routine=hall && (escort || g.occupant) && !alert && !prone && (!g.disarmed || g.tableGun);
      const inspection=!prone && !hall && reception!==true && !g.inquiry &&
        !(backup && g.room===3 && !g.vaulted) && inspectScene(g,dt,mobility);
      if(inspection){
        speed=inspection.speed||0;
        waypoint=inspection.waypoint;
      } else if(backup){
        const route=g.inquiry || (!g.sound && !g.memory.confirmed && g.route);
        if(route?.length && !prone && !sighted && !g.lock){
          const [x,z]=route[0];
          const d=Math.hypot(x-pos.x,z-pos.z);
          if(d<.06){
            route.shift();
            if(!route.length) g.inquiry=null;
          } else {
            waypoint={x,z};
            speed=Math.min(d/dt,(g.style===3?5.65:5.25)*mobility);
            pos.x+=(x-pos.x)*speed*dt/d;
            pos.z+=(z-pos.z)*speed*dt/d;
            const {start,mid,landing,tread,rise,count}=upperDeck;
            const run=pos.x-start-Math.min(landing,Math.max(0,pos.x-mid));
            pos.y=pos.x<upperDeck.edge && Math.abs(pos.z-center)<upperDeck.inner
              ? 0 : rise*T.MathUtils.clamp(Math.ceil(run/tread),0,count);
          }
        }
        if(g.room===3 && !prone){
          const front=postDesk.front;
          g.lostTime=(g.memory.confirmed || g.sound || g.role==='inspect') && !g.visible && alive ? g.lostTime+dt:0;
          if(!g.vaulted && !g.vault && g.lostTime>=.65){
            g.vault={t:0,x:pos.x};
          }
          if(g.vault){
            const t=g.vault.t=Math.min(1,g.vault.t+dt/.87);
            const tuck=Math.sin(Math.PI*t);
            pos.x=T.MathUtils.lerp(g.vault.x,front-1.05,t);
            pos.y=1.18*tuck;
            g.root.rotation.y=approach(g.root.rotation.y,Math.PI/2,6*dt);
            g.lock=null;
            g.aim=0;
            g.pose(dt,0,g.draw,0,0,0,.28*tuck,0,0,0,g.disarmed,0,0,0,clock,0,0,0,tuck);
            if(t===1){
              pos.y=0;g.vault=null;g.vaulted=true;g.footfall=true;
              if(!g.visible && g.memory.last) investigateShot(g,goal);
            }
            continue;
          }
        }
      } else if(routine) {
        if(g.occupant) bathroom(g,dt,hallTime,sink);
        else {
          smokeBreak(g,dt,hallTime);
          if(g.sit===1 && !g.tableGun) {
            g.tableGun=tableGuns[0];
            g.tableGun.available=true;
            g.disarmed=true;
          }
        }
        speed=g.routeSpeed;
      } else if(hall) {
        g.sit=approach(g.sit,g.seated && !alert && !prone ? 1:0,dt*2);
        if(g.seated && !g.grabTime && g.phase!=='alert') {
          const rise=T.MathUtils.smoothstep(1-g.sit,0,.88);
          pos.x=g.home.x-.48*rise*Math.sign(g.home.x+13);
          pos.z=g.home.z+.56*rise;
        }
        if(escort && g.phase==='sit' && !g.grabTime) pos.z=hallCenter-19.58-.71*g.sit;
        g.smoke=approach(g.smoke,0,dt*3);
        g.reach=0;
        if(g.tableGun && alert && !prone && g.grabTime<1.54) {
          const item=g.tableGun;
          g.grabTime+=dt;
          const t=g.grabTime;
          const rise=T.MathUtils.smoothstep(t,.16,.87);
          g.sit=1-rise;
          const sx=g.seated?g.home.x:-13,sz=g.seated?g.home.z:hallCenter-20.29;
          const dx=item.x-sx,dz=item.z+hallCenter-sz;
          const step=rise*(1-.65/Math.hypot(dx,dz));
          pos.x=sx+dx*step;pos.z=sz+dz*step;
          if(t<1.54) {
            waypoint={x:item.x,z:item.z+hallCenter};
            g.settle=.15;
            g.reach=T.MathUtils.smoothstep(t,.69,1.17)*(1-T.MathUtils.smoothstep(t,1.17,1.54));
            if(t>=1.17 && item.available) {
              item.available=false;
              g.disarmed=false;
              g.draw=1;
            }
          } else g.reach=0;
        }
        if(g.tableGun && g.grabTime>=1.54 && g.disarmed) {
          g.phase="surrender";
          g.hands=approach(g.hands,1,dt*3);
        }
        g.rest=approach(g.rest,alert || prone || g.disarmed ? 0:g.rest,dt*2.6);
        const move=!prone && (inspectScene(g,dt,mobility) || team.route(g,dt,mobility));
        if(move) {
          speed=move.speed||0;
          waypoint=move.waypoint;
          checking=move.checking||0;
          scanning=!speed && !checking && !g.visible && !waypoint;
        } else if(escort && !prone && pos.z>hallCenter-12 && !g.hands) {
          const door=hallExits[0],exiting=pos.z<door.z+2 && Math.abs(pos.x-g.home.x)<.7;
          if(!door.open && pos.z>=door.z-.19 && pos.z<door.z+.12 && Math.abs(door.angle)>1.28 &&
             g.searching && !g.visible && !g.rush && g.cornerTime<1.12) {
            if(!g.warning) g.cornerTime+=dt;
            checking=g.warning ? 0:1;
          } else if(exiting || (!sighted && !g.lock)) {
            const x=exiting ? g.home.x : alert && g.memory.last ?
              T.MathUtils.clamp(goal.x,-35,40) : -11.25;
            const z=exiting ? door.z+2.05 : alert && g.memory.last ?
              T.MathUtils.clamp(goal.z,hallCenter-5.5,hallCenter+5.5) : pos.x< -11.55 ? hallCenter-5.94 : hallCenter-7.94;
            const dx=x-pos.x,dz=z-pos.z,d=Math.hypot(dx,dz);
            if(d>(exiting?.01:.22) && (door.open || pos.z>=door.z+.9 || Math.abs(door.angle)>1.28)) {
              speed=Math.min(d/dt,mobility*(exiting?(g.rush?5.2:1.95):chase || g.sound || g.role==='inspect'?5.2:1.54));
              pos.x+=dx*speed*dt/d;
              pos.z+=dz*speed*dt/d;
              g.settle=.14;
              if(!g.visible) waypoint={x,z};
            } else scanning=alert && !exiting && !g.visible;
          }
        } else scanning=chase && !g.visible && !g.memory.remaining;
      } else if(reception) {
        // Duas faixas atravessam o vão antes de se abrirem rumo ao balcão.
        if(g.departed) g.delay=Math.max(0,g.delay-dt);
        if(!g.rifle && g.role==='cover' && !agents.some(b=>b.hp && (b.role==='inspect' || b.role==='hold'))) {
          g.role='inspect';
          g.investigate=g.clue?Math.min(29.8,g.clue.x-1.6):29.8;
        }
        if(atExit && g.rush && !prone) {
          speed=Math.min((-35.25-pos.x)/dt,5.3*mobility);
          pos.x+=speed*dt;
          g.settle=.16;
        } else if(atExit && scout && !prone) {
          if(g===scout && !g.warning) {
            const dx=-36.04-pos.x;
            if(dx>.025) {
              speed=Math.min(dx/dt,2.45*mobility);
              pos.x+=speed*dt;
              waypoint={x:-36.04,z:pos.z};
            } else {
              checking=1;
              g.cornerTime+=dt;
              if(g.cornerTime>=1.12) { checked=true; scout=null; }
            }
          }
          g.settle=.14;
        } else if(chase) {
          // O vigia mantém a proteção do balcão. A dupla abandona a ronda
          // e atravessa o vão antes de entrar no espaço livre entre pilares.
          if(!sighted && !prone && !g.lock) {
            const inside=pos.x< -35;
            const targetX=inside ? -34.9:T.MathUtils.clamp(goal.x,-31,30);
            const targetZ=inside ? g.home.z:T.MathUtils.clamp(goal.z+(g.room===1?-.58:.58),atriumZ-30,atriumZ+30);
            const dx=targetX-pos.x,dz=targetZ-pos.z,d=Math.hypot(dx,dz);
            if(escort && g.departed && d>(inside?.02:1.1)) {
              speed=Math.min(d/dt,5.3*mobility);
              pos.x+=dx*speed*dt/d;
              pos.z+=dz*speed*dt/d;
              waypoint={x:targetX,z:targetZ};
              g.settle=.12;
            } else scanning=!g.visible && !g.memory.remaining;
          }
        } else if(g.departed && !g.delay && !sighted && !prone && !g.lock) {
          const lane=g.room===1?-1:1;
          const next=pos.x< -35 ? {x:-34.9,z:g.home.z} :
            g.sound && !g.role ? {x:T.MathUtils.clamp(g.sound.x,-34,30),z:T.MathUtils.clamp(g.sound.z,atriumZ-30,atriumZ+30)} :
            {x:g.investigate??(g.room===1?29.8:28.2),z:g.role==='inspect' && g.clue?g.clue.z:
              atriumZ+lane*2+.44*Math.sin(pos.x*.18+g.style)};
          const dx=next.x-pos.x,dz=next.z-pos.z,d=Math.hypot(dx,dz);
          if(d>.02) {
            const pace=g.role==='inspect' || g.sound?5.3:g.role==='return'?2.55:alert?1.35:g.room===1?2.08:1.84;
            speed=Math.min(d/dt,mobility*pace);
            pos.x+=dx*speed*dt/d;
            pos.z+=dz*speed*dt/d;
            g.settle=.1;
            if(!g.memory.last) waypoint=next;
          } else if(g.role==='inspect' && (g.wait+=dt)>2.2) {
            g.role='hold';
            const partner=agents.find(b=>b.role==='cover' && b.hp);
            if(partner) {
              partner.role='return';
              partner.investigate=-32;
            }
          }
        }
        g.rest=approach(g.rest,alert || prone || g.disarmed ? 0:g.rest,dt*2.6);
      } else if(hidden) {
        // O guarda se recolhe logo após o tiro, inclusive se perder a mira.
        if(g.cooldown<=.28 || g.exposed>=g.deadline-.53) g.peek+=dt;
        if(g.peek>1.05) {
          g.cover=null;
          g.seek=1.5;
          g.peek=0;
        }
      } else if(combat && prone && distance>3 && !g.lock && g.recoil<=0) {
        const next=routes[g.room](pos,goal);
        const dx=next.x-pos.x,dz=next.z-pos.z,d=Math.hypot(dx,dz);
        if(d>.01) {
          speed=Math.min(d/dt,.52+.21*Math.sin(clock*6));
          pos.x+=dx*speed*dt/d;
          pos.z+=dz*speed*dt/d;
        }
      } else if(combat) {
        if(!g.lock && g.recoil<=0) speed=combatStep(gate,pos,goal,clock*1.8+g.room,dt*mobility)*mobility;
      } else if((!sighted || g.cover) && remaining>(g.cover ? .03 : g.visible ? 2 : .14)) {
        const next=routes[g.room](pos,destination);
        waypoint=next;
        if(chase && Math.hypot(next.x-pos.x,next.z-pos.z)<.01) scanning=true;
        const dx=next.x-pos.x,dz=next.z-pos.z,d=Math.hypot(dx,dz);
        if(d>.01) {
          const step=Math.min(d,dt*mobility*(chase || g.sound?5.4:alert?1.12:1.55));
          pos.x+=dx*step/d;
          pos.z+=dz*step/d;
          speed=step/dt;
          g.settle=.16;
        }
      }
      // Revisa as imediações depois de alcançar a pista. A cada pausa, testa
      // um destino curto, evitando custear raios de navegação a cada quadro.
      const searching=!g.visible && !checking && !prone && !g.inquiry && !g.role &&
        !g.lock && !g.rest && !g.vault && !g.cover && !routine && !g.disarmed &&
        (g.sound || chase) && distance<3.2 && (!team || !team.entering(g)) &&
        (!reception || g.departed || g.vaulted) && (!backup || pos.x>upperDeck.edge+2 || pos.x<upperDeck.start-2);
      if(!searching) g.patrolTime=0;
      else if(g.patrolTime || speed<.1 || distance<1.15){
        pos.x=startX;pos.z=startZ;
        speed=0;waypoint=null;scanning=true;
        if(g.patrolTime<=0){
          const angle=clock*1.7+g.style*2.4;
          const from=pos.clone().setY(pos.y+.62);
          const to=new V(goal.x+1.65*Math.cos(angle),from.y,goal.z+1.65*Math.sin(angle));
          g.probe=lane(from,to,.31)?to:null;
          g.patrolTime=2.7;
        }
        g.patrolTime=Math.max(0,g.patrolTime-dt);
        if(g.probe && g.patrolTime<2.1){
          const dx=g.probe.x-pos.x,dz=g.probe.z-pos.z,d=Math.hypot(dx,dz);
          if(d>.08){
            waypoint=g.probe;scanning=false;
            speed=Math.min(1.52*mobility,d/dt);
            pos.x+=dx*speed*dt/d;pos.z+=dz*speed*dt/d;
          }
        }
      }
      const peek=hidden && g.cover && g.peek>0;
      const sweepAngle=1.32*Math.cos(Math.PI*Math.min(1,g.cornerTime/1.12));
      const leanTarget=checking ? Math.sin(sweepAngle) : peek?g.cover.side:0;
      g.lean=approach(g.lean,leanTarget,dt*5);
      // Uma cobertura baixa só vale se efetivamente interceptar a linha de tiro.
      let hideLow=false;
      if(hall && alert && !prone && !speed && !g.sit && g.memory.last && distance>1 && !g.lock) {
        const origin=new V(goal.x,1.45,goal.z);
        hideLow=(clock+g.room*.53)%3.4<1.12 &&
          !clear(origin,new V(pos.x,.92,pos.z)) && clear(origin,new V(pos.x,1.68,pos.z));
      }
      const examining=!g.rifle && g.role==='inspect' && g.wait>0 && !g.visible;
      if(!g.visible && !speed && (g.role==='cover' || g.sound && !waypoint && !g.inquiry && distance<2)) scanning=true;
      g.duck=approach(g.duck,hideLow || examining?1:0,dt*4);
      const ready=!g.duck && !g.disarmed && (!prone || g.crawl===1) && !g.settle && (combat || (peek && Math.abs(g.lean)>.94));
      const look=waypoint || goal;
      const sweep=scanning || (g.searching && !g.visible && !waypoint && (!g.memory.last ||
        (chase && !g.cover && !reception && remaining<=.15)));
      let heading=hall && escort && pos.z>hallCenter-6.1 ? Math.PI/2:g.facing;
      if(g.tableGun && g.grabTime>0 && g.grabTime<1.54) heading=Math.atan2(pos.x-g.tableGun.x,pos.z-hallCenter-g.tableGun.z);
      else if(routine) heading=g.routeYaw;
      else if(sweep) {
        if(chase && distance>.15) heading=Math.atan2(pos.x-goal.x,pos.z-goal.z);
        heading+=(reception && !g.room ? 1.22:2.65)*Math.sin(clock*.61+g.room*1.9);
      }
      else if(waypoint || (distance>.15 && (!reception || g.memory.last)))
        heading=Math.atan2(pos.x-look.x,pos.z-look.z);
      else if(!reception) heading+=.38*Math.sin(clock*1.05+g.room);
      if(examining && g.clue) heading=Math.atan2(pos.x-g.clue.x,pos.z-g.clue.z);
      if(checking) {
        heading=(g.reserve?0:hall ? Math.PI : -Math.PI/2)+sweepAngle;
      }
      const turn=heading-g.root.rotation.y;
      const limit=(sweep?1.35:6)*dt;
      g.root.rotation.y+=T.MathUtils.clamp(Math.atan2(Math.sin(turn),Math.cos(turn)),-limit,limit);
      const drawing=(alert || g.armedAtPost || g.draw>0) && !g.disarmed;
      if(g.rest<.45) g.draw=approach(g.draw,drawing?1:0,dt/.85);
      g.aim=approach(g.aim,!g.duck && !g.disarmed && (sighted && (!g.cover || ready) || team?.covering(g) && !speed)?1:0,dt*6);
      const aimingHigh=g.exposed>=g.deadline-.55;
      const target=new V(player.x,aimingHigh?player.eye:player.y+player.height*.69,player.z);
      const pitch=Math.atan2(target.y-pos.y-(prone ? .59 : 1.48),Math.max(.1,distance-(prone?1:0)));
      const yaw=g.root.rotation.y;
      const lateral=((pos.x-startX)*Math.cos(yaw)-(pos.z-startZ)*Math.sin(yaw))/dt;
      const forward=(-(pos.x-startX)*Math.sin(yaw)-(pos.z-startZ)*Math.cos(yaw))/dt;
      g.running=speed>3;
      g.footfall=g.pose(dt,speed,g.draw,g.aim,pitch,g.recoil/.14,g.lean,lateral,forward,g.crawl,g.disarmed,g.rest,g.sit,g.smoke,hallTime,g.hands,g.reach,g.duck);
      if(!g.rounds || checking || (Math.abs(g.lean)>.05 && !peek) || g.rest>0 || !ready || !nearby || g.visible<3 || !chase || g.draw<.99 || g.aim<1 || (!aimingHigh && g.cooldown>0) || Math.cos(turn)<.98) {
        g.lock=null;
        continue;
      }
      // Mira na posição observada. Um desvio ou cobertura pode evitar o disparo.
      if(!g.lock) {
        g.lock=target;
        g.trigger=.13;
        continue;
      }
      g.trigger-=dt;
      if(g.trigger>0 || (aimingHigh && !lethal)) continue;
      const origin=g.flash.getWorldPosition(new V());
      const point=lethal ? target:g.lock;
      g.lock=null;
      if(!canShoot(g,origin,point) || (!point.equals(target) && !canShoot(g,origin,target))) {
        g.scan=0;
        g.exposed=0;
        continue;
      }
      g.tracer.position.lerpVectors(origin,point,.5);
      g.tracer.scale.z=origin.distanceTo(point);
      g.tracer.lookAt(point);
      g.peek=0;

      if(lethal) g.exposed=0;
      g.recoil=.14;
      g.cooldown=(g.cover?1.03:.81)+.03*(g.serial%5);
      g.tracer.visible=false;
      g.flash.visible=!g.suppressed;
      if(g.rifle) g.cooldown=g.armored?.13:.21;
      if(!g.armored) g.rounds=Math.max(0,g.rounds-1);
      damage(origin,target.distanceTo(point)<.48 && clear(origin,target),lethal,g.suppressed,point,g.serial++,g.rifle);
    }
  }
  return {investigateReturn,deploy,team,agents,concealed,sink,tableGuns,reset,update,hearShot,hearStep};
}
