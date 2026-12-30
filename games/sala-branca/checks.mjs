import {createSluice} from './sluice.js';
import {palm} from './palm.js';
import {observe,patrolRoute,combatStep,coverSpot} from "./guard-ai.js";
import {barPhysics} from "./bar-physics.js";
import {liftDrive} from './elevator.js';
import {bindLeaf,doorFocus,pushLeaf} from "./doors.js";
import {Health,chase} from "./combat.js";
import {Handling} from "./handling.js";
import {contact} from "./footprint.js";
import {deskZ,deskScale,gallery,hallStaircase,stalls,potBodies,pieces,surface,ruins,arrivalZ,liftStops,liftFloors,hallDoors,hallZ,atriumZ,startStep,highRoute,gates,lift,missionHall,standardRooms} from './room.js';
import {Player,tick} from './motion.js';
import {createEntrance,deskDoor,floatRuins} from './entrance.js';

export function check() {
  function assert(ok,label) {
    if (!ok) throw Error(label);
  }
  // Cada aresta da palma fundida deve ser compartilhada por duas faces.
  for(const side of [-1,1]) for(const open of [true,false]) {
    const geometry=palm(side,open),faces=geometry.index.array,edges=new Map();
    assert(geometry.attributes.position.array.every(Number.isFinite),'vértices da luva');
    for(let i=0;i<faces.length;i+=3) for(let j=0;j<3;j++) {
      const a=faces[i+j],b=faces[i+(j+1)%3];
      const key=Math.min(a,b)*geometry.attributes.position.count+Math.max(a,b);
      edges.set(key,(edges.get(key)??0)+1);
    }
    assert([...edges.values()].every(n=>n===2),'palma e polegar sem frestas');
  }
  function walk(p,n,input) {
    for(let i=0;i<n;i++) p.step(input);
  }
  // As duas paradas têm a mesma soleira e o mesmo volume interno.
  for(const [i,stop] of liftStops.entries()) {
    const rider=Object.assign(new Player(),{x:-33,z:liftFloors[i]+4});
    walk(rider,150,{x:-1});
    assert(rider.x> -36,'porta fechada bloqueia a entrada');
    stop.top=-1;
    walk(rider,200,{x:-1});
    assert(rider.x< -39 && rider.x> -40 && rider.y===0,'limite da cabine');
    stop.top=3.2;
    walk(rider,180,{x:1});
    assert(rider.x< -36.5,'cabine fechada durante viagem');
    stop.top=-1;
    walk(rider,110,{x:1});
    assert(rider.x> -35 && rider.y===0,'saída pelo patamar');
    stop.top=3.2;
  }
  // Fenda livre no andar superior, sem o balcão do térreo.
  const bridgeRunner=Object.assign(new Player(),{x:29,z:arrivalZ});
  walk(bridgeRunner,3500,{x:1,fx:1,fz:0});
  assert(bridgeRunner.grounded && bridgeRunner.x>120 && bridgeRunner.x<=121.19,'portão fechado');
  const returning=Object.assign(new Player(),{x:120,z:arrivalZ});
  walk(returning,1080,{x:-1,fx:-1,fz:0,run:true});
  assert(returning.grounded && returning.x<36 && returning.x>26,'retorno pela fenda');
  for(const side of [-1,1]) {
    const corridor=Object.assign(new Player(),{x:43,z:arrivalZ});
    walk(corridor,180,{z:side});
    assert(Math.abs((corridor.z-arrivalZ)*side-2.68)<.04,'paredes da fenda');
    const edge=Object.assign(new Player(),{x:95,z:arrivalZ+side*2});
    walk(edge,120,{z:side});
    assert(!edge.grounded && edge.y< -3,'vão livre ao lado da ponte');
  }
  // Compara a malha final já instanciada com o colisor nos dois lados das juntas.
  {
    const {site}=createEntrance(new Three.Scene(),[],new Three.Group(),1);
    site.updateMatrixWorld(true);
    const ray=new Three.Raycaster(new Three.Vector3(),new Three.Vector3(0,-1,0),0,4);
    function checkFloor(x,z) {
      ray.ray.origin.set(x,1.7,arrivalZ+z);
      const hit=ray.intersectObject(site,true)[0];
      const floor=Math.max(...pieces.filter(p=>p.top<1.7).map(p=>contact(p,x,arrivalZ+z,.00001)?.floor ?? -Infinity));
      assert(hit && Math.abs(hit.point.y-floor)<.003,'piso e colisão em '+[x,z]);
    }
    for(const side of [-1,1]) {
      for(const [x,z] of [[91,25],[91,26.7],[119.7,0],[119.7,9.4],[120.32,7],[91.1,27.7],[95,31]]) {
        ray.ray.origin.set(x,55,arrivalZ+z*side);
        ray.far=54;
        const visual=ray.intersectObject(site,true)[0]?.point.y;
        const floor=Math.max(...pieces.map(b=>contact(b,x,arrivalZ+z*side,.00001)?.floor??-Infinity));
        assert(Math.abs(visual-floor)<.08,'colisão superior '+[x,z,visual,floor]);
      }
    }
    ray.far=4;
    const props=site.userData.props;
    for(let i=0;i<600;i++) props.step({x:90,y:0,z:arrivalZ},tick,true);
    assert(potBodies.every(b=>b.top>8),'vasos sobem com o campo');
    for(let i=0;i<400;i++) props.step({x:90,y:0,z:arrivalZ},tick,false);
    assert(potBodies.some(b=>b.top< -3) && potBodies.some(b=>b.top>0),'vaso no abismo e vaso no patamar');
    props.reset();
    for(const x of [36,68,78,112]) for(const offset of [-.01,.01]) {
      for(const z of [-2,0,2]) checkFloor(x+offset,z);
    }
    for(const side of [-1,1]) {
      for(const x of [68.01,77.99,112.01,118]) {
        for(let i=0;i<=6;i++) checkFloor(x,side*(3.4+i*.6));
        checkFloor(x,side*11.9);
      }
    }
  }
  // Escadas da entrada e trecho plano até a moldura do portão.
  for(const side of [-1,1]) {
    for(const x of [68.34,73,77.66,112.34,117,119.1]) {
      const p=Object.assign(new Player(),{x,z:arrivalZ});
      for(const direction of [side,-side]) {
        for(let i=0;i<268;i++) {
          p.step({z:direction});
          assert((x<78 || p.y===0) && p.grounded && !p.impact && p.y>=-.901 && p.y<=0,'apoio contínuo nas escadas');
        }
        const down=x<78 && direction===side;
        assert(Math.abs(p.y-(down?-.9:0))<.001 &&
          Math.abs(p.z-arrivalZ-(direction===side?side*7.59:0))<.1,'patamar sem bloqueio');
      }
    }
    const runner=Object.assign(new Player(),{x:34,z:arrivalZ+side*2.65});
    walk(runner,1300,{x:1});
    assert(runner.x>70 && runner.y===0 && runner.grounded,'transição rente à parede');
  }
  {
    const camera=new Three.PerspectiveCamera(),site=new Three.Group();
    site.position.z=arrivalZ;
    const count=pieces.length;
    const events=[];
    const press=createSluice(site,camera,event=>events.push(event));
    const pull=sign=>{
      camera.position.set(33.7,1.53,arrivalZ+sign*4.18);
      camera.lookAt(35.2,1.15,camera.position.z);
      site.updateMatrixWorld(true);
      assert(press.press() && !press.press(),'alavanca de uso único');
    };
    const p=Object.assign(new Player(),{x:33,z:arrivalZ});
    pull(1);
    for(let i=0;i<1000;i++) press.step(p,tick);
    assert(press.state==='ready','uma alavanca não basta');
    pull(-1);
    for(let i=0;i<1250;i++) press.step(p,tick);
    assert(press.state==='ready','reabre para nova tentativa');
    p.x=54;
    pull(-1);pull(1);
    for(let i=0;i<1250;i++) press.step(p,tick);
    assert(press.state==='ready','proteção contra esmagamento');
    p.x=33;
    pull(1);pull(-1);
    let peak=0,frames=0;
    for(let i=0;i<1836;i++) {
      press.step(p,tick);
      const updraft=press.activeAt(p);
      if(updraft) frames++;
      p.step({updraft,...(i>150 && p.x<71?{x:1,fx:1,fz:0,run:true}:{})});
      peak=Math.max(peak,p.y);
      if(i===786) assert(!updraft && p.grounded,'espera depois do impacto');
      if(i===1006) {
        assert(updraft && p.x>68 && p.y>.4,'subida automática');
        assert(!press.activeAt({x:34,z:arrivalZ}),'gravidade preservada no átrio');
      }
      if(i===1536) assert(!updraft && p.velocity<0,'retorno da gravidade');
    }
    assert(frames===600 && peak>10 && peak<12 && p.grounded && !p.impact,'cinco segundos e pouso');
    const pilots=[-1,1].map(side=>Object.assign(new Player(),{x:91.275,z:arrivalZ,side}));
    let elapsed=0;
    for(let i=0;i<910;i++) {
      press.step(p,tick);
      if(press.activeAt(p)) elapsed++;
      for(const pilot of pilots) {
        const z=pilot.side;
        const run=elapsed>202 && Math.abs(pilot.z-arrivalZ)<29;
        pilot.step({updraft:press.activeAt(pilot),z:run?z:0,fx:0,fz:z,run});
      }
    }
    assert(events.filter(e=>e==="lever").length===6,"cliques das alavancas");
    assert(elapsed===600,'segundo ciclo');
    for(const event of ['fieldOn','fieldOff','short','hum','relay']) {
      assert(events.filter(e=>e===event).length>=2,'sinal de emergência '+event);
    }
    assert(events.lastIndexOf('short')<events.lastIndexOf('fieldOff'),'falha antes do desligamento');
    for(const pilot of pilots) {
      assert(pilot.grounded && pilot.y===10 && Math.abs(pilot.z-arrivalZ)>28,
        'entrada no laboratório '+[pilot.x,pilot.z,pilot.y]);
    }
    walk(p,400,{x:-1});
    assert(p.x>=66.32 && p.x<66.4,'vedação da saída');
    const runner=Object.assign(new Player(),{x:73,z:arrivalZ});
    const dash={updraft:true,run:true,x:1,fx:1,fz:0};
    runner.step({});
    runner.step({updraft:true});
    walk(runner,410,dash);
    assert(runner.airMotion.x>10,'acelera até a corrida máxima no ar');
    walk(runner,25,{...dash,x:-1,fx:-1});
    assert(runner.airMotion.x>0 && runner.airMotion.x<9,'freia antes de inverter');
    walk(runner,110,{...dash,x:-1,fx:-1});
    assert(runner.airMotion.x<0,'inverte o movimento');
    press.reset();
    pieces.length=count;
  }
  // Cinco saltos correndo até a recepção, variando a antecipação.
  for(const margin of [1.5,2]) {
    const runner=Object.assign(new Player(),{x:-34,z:arrivalZ+4});
    const edges=[-24,-14,-2,10.7,21.5];
    for(let frame=0;frame<1300 && runner.x<29;frame++) {
      const jump=runner.grounded && runner.x>=edges[0]-margin;
      if(jump) edges.shift();
      const lateral=.65-runner.x*.12-(runner.z-arrivalZ);
      runner.step({x:1,z:Math.max(-.18,Math.min(.18,lateral*.5)),fx:1,fz:0,run:true,jump});
      assert(!runner.impact && !runner.climb && runner.y>-.16,'travessia das ruínas sem escalada');
    }
    assert(!edges.length && runner.x>=29 && runner.grounded,'chegada à recepção');
  }
  // As mãos, os pés e a colisão seguem a mesma ilha durante a escalada.
  const islands=Array.from({length:1+Math.max(...ruins.map(r=>r.island))},()=>new Three.Group());
  const float=floatRuins(islands);
  const support=id=>ruins.find(r=>r.island===id).piece;
  const explorer=Object.assign(new Player(),{x:-8,z:arrivalZ+1,y:contact(support(2),-8,arrivalZ+1).floor});
  let grabbed=false;
  for(let i=0;i<260;i++) {
    float(explorer,tick);
    explorer.step({z:-1,grab:true,jump:i===0});
    if(explorer.climb) {
      grabbed=true;
      assert(explorer.climb.hands.every(h=>Math.abs(h.y-surface(support(5),h.z,h.x))<1e-6),'mãos na laje móvel');
    } else if(grabbed) break;
  }
  assert(grabbed && explorer.grounded,'escalada do desvio');
  const landing=explorer.y;
  assert(explorer.landingDrop===0,"escalada sem impacto de queda");
  for(let i=0;i<600;i++) {
    float(explorer,tick);
    explorer.step({});
    assert(Math.abs(explorer.y-contact(support(5),explorer.x,explorer.z).floor)<1e-6,'apoio acompanha a oscilação');
  }
  assert(landing-explorer.y>.7 && landing-explorer.y<.92,'laje cede e estabiliza');
  const held=support(5).top,standingY=explorer.y;
  for(let i=0;i<120;i++) float(explorer,tick);
  assert(held===support(5).top,'peso interrompe levitação');
  explorer.grounded=false;
  explorer.x=0; // Fora da projeção da laje ao soltar.
  for(let i=0;i<240;i++) float(explorer,tick);
  assert(Math.abs(held-support(5).top)>.01 && explorer.y===standingY,'laje solta sem arrastar jogador');
  for(const r of ruins) if(r.island) Object.assign(r.piece,{top:r.top,gradeX:r.baseX,slope:r.baseSlope});
  // Em repouso, um fragmento fino cede mais que uma passarela inteira.
  for(const id of [1,10]) {
    const groups=islands.map(()=>new Three.Group());
    const update=floatRuins(groups),p=support(id);
    const rider=Object.assign(new Player(),{x:p.x,z:p.cz,y:contact(p,p.x,p.cz).floor});
    const start=rider.y;
    update(rider,tick);
    assert(start-rider.y<.002,'entrada suave no apoio');
    for(let i=0;i<420;i++) update(rider,tick);
    const drop=-groups[id].position.y;
    assert(id===1 ? drop>.5 && drop<.55 : drop>.85 && drop<.95,'peso por área');
    for(const r of ruins) if(r.island) Object.assign(r.piece,{top:r.top,gradeX:r.baseX,slope:r.baseSlope});
  }
  // A mesma aterrissagem em lajes de tamanhos diferentes, sem variar a fase.
  function compression(id,height) {
    const groups=islands.map(()=>new Three.Group());
    const update=floatRuins(groups),p=support(id);
    const y=contact(p,p.x,p.cz).floor;
    const rider=Object.assign(new Player(),{x:p.x,z:p.cz,y:y+height,grounded:false});
    for(let i=0;i<240 && !rider.grounded;i++) rider.step({});
    assert(Math.abs(rider.landingDrop-height)<1e-5,'altura até o contato');
    let peak=0,peakTime=0;
    for(let i=0;i<420;i++) {
      update(rider,tick);
      rider.step({});
      assert(rider.grounded && Math.abs(rider.y-contact(p,p.x,p.cz).floor)<1e-6,'acompanha o retorno');
      if(-groups[id].position.y>peak) {
        peak=-groups[id].position.y;
        peakTime=(i+1)*tick;
      }
    }
    const rest=-groups[id].position.y;
    for(const q of ruins) if(q.island) Object.assign(q.piece,{top:q.top,gradeX:q.baseX,slope:q.baseSlope});
    return {peak,rest,peakTime};
  }
  const times=[];
  for(const id of [4,10]) {
    const step=compression(id,.08),jump=compression(id,.95),fall=compression(id,4);
    times.push(jump.peakTime);
    assert(jump.peak>step.peak+.035 && fall.peak>jump.peak+.1,'impacto cresce com a altura');
    assert(Math.abs(step.rest-fall.rest)<.001,'peso final independe da altura');
  }
  assert(times[0]>times[1]+.04,'passarela grande desce mais devagar que o fragmento');
  // Cruza a diagonal da laje, comparando o plano visual e a colisão a cada passo.
  {
    const groups=islands.map(()=>new Three.Group()),update=floatRuins(groups);
    const r=ruins.find(q=>q.island===5),p=r.piece;
    const rider=Object.assign(new Player(),{x:p.x-1.32,z:p.cz-1.32});
    rider.y=contact(p,rider.x,rider.z).floor;
    function advance(input={}) {
      update(rider,tick);
      rider.step(input);
      const {x,z,y}=rider;
      const base=r.top+r.baseX*(x-p.x)-r.baseSlope*(z-p.cz);
      const visual=new Three.Vector3(x,base,z-arrivalZ).applyMatrix4(groups[5].matrix);
      assert(Math.abs(visual.y-surface(p,z,x))<1e-7,'malha acompanha o plano inclinado');
      assert(rider.grounded && Math.abs(contact(p,x,z).floor-y)<1e-6,'apoio na diagonal');
    }
    for(let i=0;i<240;i++) advance();
    assert(p.gradeX>r.baseX+.05 && p.slope<r.baseSlope-.05,'peso na primeira quina');
    for(let i=0;i<180 && rider.x<p.x+1.3;i++) advance({x:1,z:1});
    for(let i=0;i<200;i++) advance();
    assert(p.gradeX<r.baseX-.05 && p.slope>r.baseSlope+.05,'peso muda para a outra quina');
    rider.x=p.x;
    rider.z=p.cz;
    rider.y=contact(p,p.x,p.cz).floor;
    for(let i=0;i<240;i++) advance();
    assert(Math.hypot(p.gradeX-r.baseX,p.slope-r.baseSlope)<1e-6,'centro sem torque');
    for(let i=0;i<80;i++) advance({x:-1,z:-1});
    assert(p.gradeX>r.baseX && p.slope<r.baseSlope,'inversão da caminhada');
    rider.x=0;
    rider.grounded=false;
    for(let i=0;i<400;i++) update(rider,tick);
    assert(p.gradeX===r.baseX && p.slope===r.baseSlope,'retorno à inclinação original');
    for(const q of ruins) if(q.island) Object.assign(q.piece,{top:q.top,gradeX:q.baseX,slope:q.baseSlope});
  }
  // Cada face usa seu próprio plano, inclusive na aproximação em declive.
  for(const {piece:p,island} of ruins.filter(r=>r.island>=5)) {
    for(const [dx,dz,half] of p.faces) {
      const x=p.x-dx*(half+.5),z=p.cz-dz*(half+.5);
      const y=surface(p,z+.5*dz,x+.5*dx)-1.22;
      const a=Object.assign(new Player(),{x,z,y,grounded:false});
      a.tryGrab(dx,dz);
      assert(a.climb?.piece===p,'agarre na face inclinada '+island);
      walk(a,106,{});
      assert(a.grounded && Math.abs(contact(p,a.x,a.z).floor-a.y)<1e-6,'apoio após escalada '+island);
    }
  }
  for(const id of [1,2,5,8,9,10,11]) {
    const p=support(id),x=p.x,z=p.front-p.depth/2;
    const {floor,ceiling}=contact(p,x,z);
    const falling=Object.assign(new Player(),{x,z,y:floor+.04,velocity:-32,grounded:false});
    falling.step({});
    assert(falling.grounded && falling.y===floor,'queda sobre laje '+id);
    const rising=Object.assign(new Player(),{x,z,y:ceiling-1.66,velocity:7,grounded:false});
    rising.step({});
    assert(Math.abs(rising.y+rising.height-ceiling)<1e-6,'teto da laje '+id);
  }
  // Saltos curtos e agarradas na extremidade exposta dos lances de escada.
  for(const {piece:p,island} of ruins.filter(r=>r.piece.stairEnd)) {
    const [nx,nz,half]=p.faces?.[0] ?? [1,0,p.width/2];
    for(const lateral of [0,p.depth/2-.1,-p.depth/2+.1]) {
      const edgeX=p.x+nx*half-nz*lateral,edgeZ=p.front-p.depth/2+nz*half+nx*lateral;
      const height=surface(p,edgeZ,edgeX);
      for(const miss of [.31,1.18]) {
        const rider=Object.assign(new Player(),{x:edgeX+nx*.48,z:edgeZ+nz*.48,
          grounded:false,y:height-miss,velocity:-.2});
        const input={x:-nx,z:-nz,fx:-nx,fz:-nz,grab:true};
        let grabbed=false;
        for(let i=0;i<150 && !rider.grounded;i++) {
          rider.step(input);
          if(rider.climb) grabbed=true;
        }
        assert(grabbed===(miss>1) && rider.grounded && contact(p,rider.x,rider.z),
          'ponta da escada '+[island,lateral,miss]);
      }
    }
  }
  const missedGap=Object.assign(new Player(),{x:-24,z:arrivalZ+4});
  walk(missedGap,24,{x:1});
  walk(missedGap,200,{});
  assert(missedGap.y< -25 && !missedGap.grounded,'queda livre no primeiro vão');
  const offline=Object.assign(new Player(),{x:-33,z:atriumZ-4});
  walk(offline,180,{x:-1});
  assert(offline.x> -36,'cabine bloqueada antes da chamada');
  // Átrio: balcão fechado, acesso por salto e escada com limite no breu.
  for(const z of [0,4,-4,5.8,-5.8]) {
    const p=Object.assign(new Player(),{x:29,z:atriumZ+deskZ+z*deskScale});
    walk(p,240,{x:1});
    assert(p.x<34 && p.y===0,'entrada lateral pelo balcão');
  }
  const visitor=Object.assign(new Player(),{x:30,z:atriumZ+deskZ});
  visitor.step({x:1,jump:true});
  walk(visitor,160,{x:1});
  assert(visitor.x>33.3 && visitor.y===0,'salto do balcão');
  // Mira central, folhas independentes, alcance e bloqueio por paredes.
  {
    const camera=new Three.PerspectiveCamera(72,1,.045,145);
    const pair=[],solids=[];
    const focus=doorFocus(camera,solids);
    for(const side of [-1,1]) {
      const mesh=new Three.Mesh(new Three.BoxGeometry(1.308,2.61,.075));
      mesh.position.set(side*.66,1.325,0);
      bindLeaf(mesh,{x:side*1.32,z:0,side,angle:0,speed:0},pair);
      solids.push(mesh);
    }
    for(const x of [-.6,.6,0]) {
      camera.position.set(x,1.5,4);
      assert(focus(),'porta ao alcance');
      for(const m of pair) assert(m.children[0].visible===(x===0 || x*m.position.x>0),'contorno por folha');
    }
    camera.position.z=7;
    assert(!focus(true),'fora do alcance');
    camera.position.z=4;
    const wall=new Three.Mesh(new Three.BoxGeometry(3,3,.2));
    wall.position.set(0,1.5,2);
    wall.updateMatrixWorld();
    solids.push(wall);
    assert(!focus(true),'parede impede clique');
    solids.pop();
    assert(focus(true),'clique no meio');
  }
  const swing=deskDoor();
  let turn=0;
  for(let i=0;i<120;i++) {
    visitor.step({x:1});
    turn=Math.max(turn,swing(visitor,tick));
  }
  assert(turn>1 && visitor.x>37,'porta de empurrar');
  walk(visitor,90,{});
  for(let i=0;i<240;i++) swing(visitor,tick);
  assert(swing(visitor,tick)>1,'porta individual permanece aberta');
  const returnSwing=deskDoor();
  let reverse=0;
  for(let i=0;i<142;i++) {
    visitor.step({x:-1});
    reverse=Math.min(reverse,returnSwing(visitor,tick));
  }
  assert(reverse< -1 && visitor.x<36,'retorno pela porta');
  const rear=Object.assign(new Player(),{z:atriumZ+startStep.z,y:startStep.y});
  walk(rear,820,{z:1});
  assert(rear.z>atriumZ+79 && rear.z<atriumZ+80 && rear.y===-8.8,'fim da escada');
  walk(rear,1900,{z:-1});
  assert(rear.z<atriumZ+35 && rear.y===0 && !rear.impact,'subida da escada');
  for (const [x,z] of [[1,0],[-1,0],[0,1]]) {
    const p=new Player();
    walk(p,120,{x,z,run:true});
    assert(Math.abs(Math.hypot(p.x,p.z-17)-4.8)<1e-6,'corrida lateral ou para trás');
  }
  // Salto de corrida em piso plano, com espaço para duas aterrissagens.
  for(const x of [0,1]) {
    const p=Object.assign(new Player(),{z:atriumZ+17,sprintTime:3.2});
    const input={x,z:-1,run:true};
    walk(p,2,input);
    for(let jump=0;jump<2;jump++) {
      const start={x:p.x,z:p.z};
      p.step({...input,jump:true});
      assert(p.boostedLaunch && Math.abs(p.speed-13.3)<1e-6,'impulso único na velocidade máxima');
      for(let i=1;i<85;i++) {
        p.step(input);
        assert(!p.boostedLaunch && p.speed<=13.30001,'sem acúmulo no ar');
      }
      assert(p.grounded && Math.abs(Math.hypot(p.x-start.x,p.z-start.z)-8.77625)<.001,
        'alcance do salto máximo frontal e diagonal');
      p.step(input);
      assert(Math.abs(p.speed-10.8)<1e-6,'retorna ao ritmo de corrida');
    }
  }
  const accelerating=Object.assign(new Player(),{sprintTime:2.9});
  accelerating.step({run:true,z:-1});
  accelerating.step({run:true,z:-1,jump:true});
  assert(!accelerating.boostedLaunch && accelerating.speed<10.8,'sem impulso antes da velocidade máxima');
  for (const time of [.2,1.9,3.2]) {
    for (const side of [-1,1]) {
      const p=Object.assign(new Player(),{sprintTime:time});
      p.step({run:true,z:-1});
      const speed=p.speed;
      walk(p,20,{run:true,x:side,z:-1});
      assert(Math.abs(p.speed-speed)<1e-6 && p.x*side>0,'diagonal conserva velocidade');
    }
  }
  for (const x of [-7,7]) {
    const p=Object.assign(new Player(),{x,z:11,sprintTime:3.2});
    for (let i=0;i<108;i++) {
      p.step({run:true,z:-1,jump:i===24,grab:true});
      assert(p.sprintStage===3 && !p.impact && !p.climb,'salto em subida conserva estágio');
      if (i===40) assert(!p.grounded,'salto em subida');
    }
    assert(p.grounded && p.z<1.6,'retoma corrida na subida');
  }
  const coast=Object.assign(new Player(),{sprintTime:3.2});
  coast.step({run:true,z:-1});
  walk(coast,30,{run:true});
  assert(coast.z<14.9 && coast.startSlide(),'inércia ao soltar W antes de Shift');
  const tunnel=Object.assign(new Player(),{x:-11,z:11});
  walk(tunnel,140,{z:-1,crouch:true});
  assert(tunnel.z>=9.32,'agachamento não entra no vão de 80 cm');
  const lowSlide=Object.assign(new Player(),{x:-11,z:11});
  walk(lowSlide,10,{run:true,z:-1});
  assert(lowSlide.startSlide(),'inicia rasteira no vão baixo');
  walk(lowSlide,45,{});
  assert(lowSlide.z<9 && lowSlide.height<.8 && lowSlide.eye<.8,'rasteira sob o vão');
  lowSlide.resumeSlide();
  lowSlide.step({run:true,z:-1});
  assert(lowSlide.slide && lowSlide.height<.8,"Shift respeita teto baixo");
  walk(lowSlide,120,{});
  assert(lowSlide.z<7.18 && lowSlide.height===1.65,'saída do vão baixo');
  let distance=0;
  for (const stage of [.5,2,3.2]) {
    const p=Object.assign(new Player(),{x:-19,sprintTime:stage});
    p.step({run:true,z:-1});
    const start=p.z;
    p.startSlide();
    walk(p,180,{});
    assert(start-p.z>distance,'rasteira mais longa com mais velocidade');
    distance=start-p.z;
  }
  for (const frames of [0,8,70,135]) {
    const exit=Object.assign(new Player(),{x:-19,sprintTime:3.2});
    exit.step({run:true,z:-1});
    exit.startSlide();
    walk(exit,frames,{});
    const before=exit.speed;
    exit.resumeSlide();
    for (let i=0;i<50;i++) {
      exit.step({z:-1,run:true});
      assert(!exit.slide && exit.speed>=before-1e-6,'retomada sem frear');
    }
    assert(exit.speed>10.79 && exit.sprintStage===3 && !exit.bend,'recupera megacorrida');
  }
  const fixed=new Player();
  fixed.step({jump:true});
  walk(fixed,41,{});
  assert(fixed.y>.94 && fixed.y<.98,'altura do salto fixo');
  const slider=new Player();
  assert(!slider.startSlide(),'sem rasteira parado');
  walk(slider,132,{run:true,z:-1});
  assert(slider.startSlide(),'rasteira na corrida');
  walk(slider,22,{jump:true});
  assert(slider.slide && slider.grounded && slider.height<1,'abaixa sem saltar');
  walk(slider,100,{});
  assert(!slider.slide && slider.z<8 && slider.z>3 && slider.height<1,'teto após deslize');
  walk(slider,320,{z:-1});
  assert(slider.height===1.65,'levanta ao sair do vão');
  const wall=Object.assign(new Player(),{x:23,z:18});
  wall.step({run:true,x:1});
  assert(wall.startSlide(),'rasteira lateral');
  walk(wall,40,{});
  assert(!wall.slide && wall.x<=23.68,'parede encerra rasteira');
  let lastStop=0;
  for (const frames of [60,230,400]) {
    const p=Object.assign(new Player(),{x:-19});
    walk(p,frames,{run:true,z:-1});
    const before=p.z;
    walk(p,120,{});
    assert(before-p.z>lastStop && !p.speed,'distância de frenagem proporcional');
    lastStop=before-p.z;
  }
  for (const z of [0,-1]) {
    const p=Object.assign(new Player(),{x:-19});
    walk(p,230,{run:true,z:-1});
    walk(p,24,{z});
    assert(p.coasting && p.startSlide(),'rasteira depois de soltar Shift');
  }
  // Contato com a mesma borda em diferentes alturas e velocidades.
  for (const rise of [.04,.4,.45]) {
    const p=Object.assign(new Player(),{z:8.34,y:1.5-rise,grounded:false,
      velocity:-3,sprintTime:3.2});
    p.step({run:true,z:-1,grab:true});
    assert(!p.impact && !p.climb && p.grounded && p.y===1.5,'apoio abaixo da cintura');
    assert(p.speed>10.79 && Boolean(p.stride)===(rise>.12),'passada sem perda de ritmo');
  }
  const aboveLimit=Object.assign(new Player(),{z:8.34,y:1.04,grounded:false,velocity:-3});
  aboveLimit.step({z:-1,grab:true});
  assert(!aboveLimit.grounded && aboveLimit.y<1.04,"sem ajuste acima de 45 cm");
  const miss=Object.assign(new Player(),{z:8.33,y:.4,grounded:false,velocity:-9});
  miss.step({z:-1,grab:true});
  assert(!miss.climb && miss.velocity<-9,'queda rápida demais para agarrar');
  const strike=Object.assign(new Player(),{z:8.33,y:.4,grounded:false,velocity:-4,sprintTime:3.2});
  strike.step({z:-1,grab:true,run:true});
  assert(strike.impact?.front && !strike.climb,'impacto em queda sem salto');
  const lip=Object.assign(new Player(),{x:15,z:-1.8,y:2.4,eye:3.93});
  lip.step({z:-1,run:true});
  lip.startSlide();
  walk(lip,20,{});
  assert(!lip.grounded && lip.slide && lip.speed>5,'rasteira conserva impulso no ar');
  walk(lip,20,{});
  assert(!lip.slide && lip.slideCarry && lip.speed>3 && lip.bend<1,'transição aérea');
  walk(lip,100,{});
  assert(lip.grounded && !lip.bend && !lip.slideCarry,'termina de levantar');
  // A mira pode girar livremente, mas o salto continua na direção inicial.
  for (const dir of [-1,1]) {
    const p=new Player();
    p.step({z:-1,run:true,jump:true});
    walk(p,60,{x:dir,fx:dir,fz:0,run:true});
    assert(!p.grounded && p.z<13.9 && p.x*dir>0 && Math.abs(p.x)<.35,'correção lateral limitada');
    walk(p,30,{z:1});
    assert(p.grounded && p.z<13,'não inverte o salto no ar');
    const x=p.x;
    walk(p,12,{x:dir,run:true});
    assert((p.x-x)*dir>.32,'controle normal no pouso');
  }
  let previousTrip=0;
  for (const sprintTime of [0,3.2]) {
    const p=Object.assign(new Player(),{x:15,z:12.34,sprintTime});
    p.step({run:true,z:-1});
    assert(p.impact?.trip && p.velocity>0,'impacto nas pernas');
    for (let i=0;i<200;i++) {
      const before=p.z;
      p.step({});
      assert(p.z<=before && (p.z>=12.32 || p.z<=9.68 || p.y>=.6-1e-6),
        'tropeço por cima sem atravessar o bloco');
    }
    assert(p.impact.down && p.z<9.68 && 12.34-p.z>previousTrip,'alcance do tropeço');
    previousTrip=12.34-p.z;
    p.standUp();
    walk(p,100,{});
    assert(!p.impact && p.grounded,'levanta depois do tropeço');
  }
  const fast=Object.assign(new Player(),{x:10.7,z:-1,sprintTime:3.2});
  fast.step({run:true,x:1,fx:1,fz:0,jump:true,grab:true});
  walk(fast,40,{run:true,x:1,fx:1,fz:0,grab:true});
  assert(fast.impact?.front && !fast.climb,'megacorrida bate na borda');
  fast.standUp();
  walk(fast,230,{});
  assert(fast.impact.down && !fast.impact.rising,'Espaço no ar não levanta depois');
  const drop=Object.assign(new Player(),{x:15,z:-1,y:2.4,eye:3.93});
  drop.collide(-6,-9,true,false,0,-1);
  walk(drop,54,{});
  assert(!drop.grounded && drop.impact.rig.airborne,'ricochete para fora da plataforma');
  walk(drop,240,{});
  assert(drop.impact.down && drop.y===0 && drop.eye<.4,'queda até o chão inferior');
  for (const joint of drop.impact.rig.joints) {
    assert(Number.isFinite(joint.pos.length()) && joint.pos.y>=0,'articulação acima do chão');
  }
  drop.standUp();
  walk(drop,100,{});
  assert(!drop.impact && drop.grounded && drop.eye>1.5,'levanta sem pular');
  // Percurso novo completo, sem reposicionar o jogador entre os lances.
  const stairs=Object.assign(new Player(),{x:-21.5,z:14});
  for (const z of [-1,1]) {
    for (let i=0;i<1080;i++) {
      stairs.step({z});
      assert(stairs.grounded && !stairs.impact,'apoio na escada longa');
    }
    assert(Math.abs(stairs.y-(z<0?9:0))<.001,'altura do percurso longo');
  }
  for (const [y,x,z] of [[4.5,-12.5,-1],[9,-10.75,-16.5]]) {
    const p=Object.assign(new Player(),{y,x,z,eye:y+1.53});
    let speed=0;
    for (let i=0;i<250;i++) {
      p.step({x:i<50?1:0,fx:1,fz:0});
      if (!p.grounded) {
        assert(-p.velocity>speed,'queda acelera continuamente');
        speed=-p.velocity;
      }
    }
    assert(speed>(y===9?19:12) && p.y===0 && !p.impact,'queda segura do patamar');
  }
  // Percorre as três voltas sem reposicionar o jogador durante os saltos.
  const high=Object.assign(new Player(),{x:-11.75,z:-16.5,y:9,eye:10.53});
  function cross(axis,target) {
    const dir=Math.sign(target-high[axis]);
    for (let i=0;i<800 && dir*(target-high[axis])>.015;i++) high.step({[axis]:dir});
    assert(Math.abs(high[axis]-target)<.05 && high.grounded,'travessia até '+target);
  }
  function leap(dir) {
    for (let i=0;i<250;i++) {
      high.step({x:dir,fx:dir,fz:0,grab:true,jump:i===0});
      if (high.grounded) return;
    }
    throw Error('salto sem pouso');
  }
  for (let level=0;level<3;level++) {
    const route=highRoute.slice(12*level);
    for (let i=0;i<4;i++) {
      cross('x',(i?route[i-1].right:-10.25)+.12);
      leap(1);
      assert(Math.abs(high.y-route[i].top)<.01,'salto para leste');
    }
    cross('x',9);
    cross('z',.5);
    for (let i=6;i<8;i++) {
      cross('x',route[i].left-.08);
      leap(-1);
      assert(Math.abs(high.y-route[i].top)<.01,'passarela estreita');
    }
    cross('x',-11.75);
    cross('z',-16.5);
    assert(high.y===21+12*level,'fim da volta');
  }
  cross('z',-19.5);
  cross('x',-3.25);
  cross('z',-9);
  walk(high,100,{x:1,fx:1,fz:0});
  walk(high,440,{});
  assert(high.y===0 && high.impact?.down,'queda de 45 m');
  high.standUp();
  walk(high,110,{});
  assert(!high.impact && high.grounded,'levanta após queda longa');
  const gallery=Object.assign(new Player(),{x:-3.25,z:-9,y:45,eye:46.53});
  function travel(x,z,target,crouch=false) {
    for (let i=0;i<600;i++) {
      if (gallery.x*x+gallery.z*z>=target-.02) return;
      gallery.step({x,z,fx:x,fz:z,grab:true,crouch});
    }
    throw Error('passagem bloqueada na galeria');
  }
  function climbBlock(x,z) {
    const y=gallery.y;
    for (let i=0;i<220;i++) {
      gallery.step({x,z,fx:x,fz:z,jump:i===0,grab:true});
      if (gallery.y>y+1.99 && gallery.grounded) return;
    }
    throw Error('bloco inacessível');
  }
  for (let i=0;i<4;i++) { travel(0,1,-8+i*3); climbBlock(0,1); }
  travel(0,1,13.5);
  for (let i=0;i<4;i++) { travel(1,0,-1.75+i*3); climbBlock(1,0); }
  travel(1,0,13);
  travel(0,-1,-5.9,true);
  walk(gallery,40,{});
  for (let i=0;i<4;i++) { travel(0,-1,-5.9+i*3); climbBlock(0,-1); }
  travel(0,-1,10);
  assert(gallery.y===69,'saída dos blocos');
  walk(gallery,160,{z:-1,grab:true});
  const height=gallery.y;
  walk(gallery,20,{});
  assert(gallery.onWall && gallery.y===height,'pausa nas barras');
  walk(gallery,20,{z:1});
  assert(gallery.y<height,'desce nas barras');
  travel(0,-1,15);
  assert(gallery.y===73 && gallery.grounded,'topo da galeria');
  const crash=Object.assign(new Player(),{x:0,z:-23.66,sprintTime:3.2});
  crash.step({run:true,z:-1});
  assert(crash.impact?.front && !crash.startSlide(),'batida frontal');
  walk(crash,105,{jump:true});
  assert(crash.eye<.7 && crash.z>-21 && crash.grounded,'queda para trás');
  walk(crash,300,{z:-1,jump:true});
  assert(crash.impact.down && crash.eye<.4,'permanece no chão');
  crash.standUp();
  walk(crash,130,{});
  assert(!crash.impact && crash.eye>1.5,'recuperação');
  const glance=Object.assign(new Player(),{x:23.67,z:17,sprintTime:3.2});
  glance.step({run:true,x:.5,z:-.866,fx:.5,fz:-.866});
  assert(glance.bounce && !glance.impact,'esbarrão lateral');
  walk(glance,55,{});
  assert(glance.x<23.3 && !glance.impact,'afastamento da parede');
  for (const sign of [-1,1]) {
    const p=Object.assign(new Player(),{x:sign*23.67,z:17,sprintTime:3.2});
    const input={x:sign*.6,z:-.8,fx:sign*.6,fz:-.8,run:true};
    walk(p,24,input);
    assert(p.bounce && !p.impact && p.sprintStage===3,'mantém a corrida após raspar');
    assert(Math.abs(p.x)<23 && Math.abs(17-p.z-1.728)<1e-6,'preserva velocidade tangencial');
    walk(p,62,input);
    assert(!p.impact && !p.bounce && p.z<11,'recupera controle sem cair');
  }
  // Corredor real entre a passagem central e a escada.
  const chain=Object.assign(new Player(),{x:2.33,z:7.8,sprintTime:3.2});
  const angle={x:-.707,z:-.707,fx:-.707,fz:-.707,run:true};
  walk(chain,24,angle);
  assert(chain.bounce && !chain.impact && chain.x>3,'primeiro ricochete');
  walk(chain,26,angle);
  assert(chain.bounce && !chain.impact && chain.sideHits.length===2,'segunda batida lateral');
  for (const sign of [-1,1]) {
    const p=new Player();
    const sideHit=direction=>p.collide(-direction*6,-9,true,false,0,-1);
    sideHit(sign);
    walk(p,30,{});
    sideHit(-sign);
    walk(p,30,{});
    assert(!p.impact,'dois contatos não derrubam');
    sideHit(sign);
    assert(p.impact?.side===sign && !p.impact.front,'terceiro contato derruba para longe');
    const start=p.x;
    walk(p,170,{});
    assert(p.fall>.95 && p.eye<.7 && (p.x-start)*sign>0,'queda lateral');
    p.standUp();
    walk(p,120,{});
    assert(!p.impact && p.eye>1.5,'recuperação lateral');
    sideHit(sign);
    walk(p,250,{});
    sideHit(-sign);
    assert(!p.impact && p.sideHits.length===1,'expiração dos contatos');
  }
  const corner=Object.assign(new Player(),{x:2.1,z:8.33,sprintTime:3.2});
  corner.step({run:true,z:-1});
  assert(corner.bounce && !corner.impact,'quina exposta');
  walk(corner,20,{run:true,z:-1});
  assert(corner.x>2.32,'desvia para fora da quina');
  const runner=Object.assign(new Player(),{x:-19});
  let previous=0;
  for (let i=0;i<400;i++) {
    const before=runner.z;
    runner.step({z:-1,run:true});
    const speed=(before-runner.z)*120;
    assert(speed>=previous-1e-6 && speed-previous<=(i===0?6.81:.06),'aceleração gradual');
    previous=speed;
    if (i===60 || i===220 || i===399) {
      const stage=i===60?1:i===220?2:3;
      assert(runner.sprintStage===stage && Math.abs(speed-[0,6.8,8.5,10.8][stage])<1e-6,'estágio');
    }
  }
  walk(runner,240,{z:-1,run:true});
  assert(runner.z>=-23.68 && !runner.sprintStage,'parede interrompe corrida');
  for(const x of [-7,7]) {
    const p=Object.assign(new Player(),{x,z:11});
    for(const z of [-1,1]) {
      for(let i=0;i<(z<0?215:330);i++) {
        p.step({z,run:true});
        assert(p.grounded,'perdeu apoio');
      }
      assert(Math.abs(p.y-(z<0?3.6:0))<.001,'altura da rota');
    }
  }
  // Aproximação pelas quatro faces da primeira passagem.
  for (const [x,z,fx,fz] of [[1.9,9.2,0,-1],[0,9.2,0,-1],[0,1.8,0,1],[-3.2,6,1,0],[3.2,6,-1,0]]) {
    const climber=Object.assign(new Player(),{x:x+.77*fx,z:z+.77*fz,y:.42,grounded:false,velocity:-2});
    const input={x:fx,z:fz,fx,fz,grab:true};
    climber.step(input);
    assert(climber.climb && !climber.grounded,"agarra a borda");
    for (let i=0;i<110;i++) {
      const before={...climber};
      climber.step({});
      assert(Math.hypot(climber.x-before.x,climber.y-before.y,climber.z-before.z)<.05,
        "escalada sem teleporte");
    }
    assert(climber.grounded && climber.y===1.5 && !climber.climb,"termina sobre a laje");
  }
  for (const [x,z,grab] of [[0,9.2,false],[0,1.2,true]]) {
    const miss=Object.assign(new Player(),{x,z});
    miss.step({jump:true});
    walk(miss,45,{z:-1,grab});
    assert(!miss.climb,"salto simples, altura excessiva");
  }
  // As quinas usam duas faces. O apoio inferior inverte ao trocar de lado.
  for (const [x,z,fx,fz,lower] of [
    [2.9,8.9,-Math.SQRT1_2,-Math.SQRT1_2,0],
    [-10.2,5,1,0,1],[-3.8,5,-1,0,-1],
    [3.8,5,1,0,1],[10.2,5,-1,0,-1]
  ]) {
    const p=Object.assign(new Player(),{x,z});
    const input={x:fx,z:fz,fx,fz,grab:true};
    if (!lower) {
      Object.assign(p,{x:2.37,z:8.37,y:.45,grounded:false,velocity:-2});
      p.step(input);
    } else {
      p.step({...input,jump:true});
      walk(p,44,input);
    }
    const c=p.climb;
    assert(c,'escalada lateral ou diagonal');
    const [left,right]=c.hands;
    if (lower) {
      assert(c.lower===lower && Math.sign(left.y-right.y)===lower,'lado inferior');
      assert(Math.sign(c.feet[0].y-c.feet[1].y)===lower,'apoio dos pés');
    } else assert(left.nx!==right.nx,'mãos em faces distintas');
    walk(p,120,{});
    assert(p.grounded && p.y===c.top && p.x===c.end.x && p.z===c.end.z,'apoio final');
  }
  // Toque único no salto, mantendo W desde a parede ou chegando na descida.
  for (const [z,run] of [[8.33,false],[9.9,false],[10.2,false],[12.4,true]]) {
    const p=Object.assign(new Player(),{z});
    for (let i=0;i<85 && !p.climb && p.y<1.5;i++) {
      p.step({z:-1,run,jump:i===0,grab:true});
    }
    assert(p.climb || p.y===1.5,'apoio com W a partir de z='+z);
    walk(p,110,{});
    assert(p.grounded && p.y===1.5,'pouso após agarre');
  }
  // Da última plataforma lateral até a passarela sobre o pilar.
  for (const x of [13.5,13.6,14,14.5,14.8]) {
    const p=Object.assign(new Player(),{x,z:-1.5,y:2.4,eye:3.93});
    for (let i=0;i<110 && !p.climb && p.y<3.6;i++) {
      p.step({x:-1,fx:-1,fz:0,run:true,jump:i===0,grab:true});
    }
    if (x===14.8) {
      assert(!p.climb,'queda além da tolerância');
      continue;
    }
    assert((p.climb || p.grounded) && p.y>=2.15,'agarre na passarela');
    if (x===14.5) assert(p.y<2.4,'agarre abaixo da saída');
    walk(p,120,{});
    assert(p.grounded && p.y===3.6,'pouso sobre a passarela');
  }
  const locked=new Player();
  walk(locked,40,{jump:true,crouch:true});
  assert(locked.grounded && locked.bend===1,"sem salto ao agachar");
  locked.step({jump:true});
  assert(locked.grounded,"sem salto enquanto levanta");
  walk(locked,40,{});
  locked.step({jump:true});
  assert(!locked.grounded,"salto em pé");
  while (!locked.grounded) locked.step({crouch:true});
  assert(locked.bend===0,"sem agachar durante o salto");
  const pose=new Player();
  walk(pose,18,{crouch:true});
  assert(Math.abs(pose.height-1.305)<.001 && pose.eye<1.53,"descida gradual");
  walk(pose,20,{crouch:true});
  walk(pose,18,{});
  assert(Math.abs(pose.height-1.305)<.001,"subida gradual");
  const p=new Player();
  walk(p,200,{z:-1,run:true});
  assert(p.z>=8.32 && p.z<8.4,'entrada');
  walk(p,150,{z:-1,crouch:true});
  p.step({jump:true});
  for(let i=0;i<120;i++) {
    p.step({});
    assert(p.height<1 && p.y+p.height<=1.20001,'teto');
  }
  walk(p,600,{z:-1});
  assert(p.height===1.65 && p.z<-5 && p.y===0,'saída sob passarela');
  const q=Object.assign(new Player(),{x:15,z:12.5});
  q.step({jump:true});
  walk(q,8,{z:-1,run:true});
  assert(q.y<.42 && q.z>=12.32,'borda durante subida');
  walk(q,42,{z:-1});
  walk(q,50,{});
  assert(q.y===.6,'pouso');
  const edge=Object.assign(new Player(),{x:0,z:-2.95,y:3.6});
  edge.step({jump:true,z:-1,run:true});
  walk(edge,63,{z:-1,run:true});
  walk(edge,60,{});
  assert(edge.y===4.05,"salto entre plataformas");
  const under=Object.assign(new Player(),{x:15,z:-1});
  under.step({jump:true});
  let peak=0;
  for(let i=0;i<120;i++) {
    under.step({});
    peak=Math.max(peak,under.y);
  }
  assert(Math.abs(peak-.43)<.0001 && under.y===0,"impacto em pé");
  const r=new Player();
  walk(r,120,{x:1,z:1});
  assert(Math.abs(Math.hypot(r.x,r.z-17)-3.4)<1e-6,'diagonal');
  walk(r,900,{x:1,z:1,run:true});
  assert([r.x,r.z].every(v=>v<=23.68 && v>23.61),'canto');
}
check();

function checkHandling() {
  const h=new Handling(),p={grounded:true,velocity:0};
  const advance=(dt,yaw=0)=>h.update(dt,yaw,0,p,0);
  if(h.shoot(1)!==0 || !h.cooldown) throw Error('primeiro disparo');
  advance(.11);
  if(h.cooldown) throw Error("cadência");
  const second=h.shoot(1);
  advance(.2);
  if(!(second>0 && h.shoot(1)>second)) throw Error('dispersão progressiva');
  advance(1);
  if(h.heat || h.cooldown) throw Error('recuperação da precisão');
  advance(.016,.3);
  if(!(h.lagY<0 && h.lagY>=-.095)) throw Error('inércia horizontal');
  advance(.4,.3);
  if(Math.abs(h.lagY)>.001) throw Error('retorno ao centro');
  p.grounded=false;
  p.velocity=6;
  advance(.12);
  if(h.air>=0) throw Error('subida do salto');
  p.velocity=-6;
  advance(.2);
  if(h.air<=0) throw Error('descida do salto');
  p.grounded=true;
  p.slide={};
  advance(.4);
  if(h.glide<.99) throw Error('deslize');
}
checkHandling();

// Mesmo giro com a mira erguida em diferentes taxas de quadros.
for(const fps of [30,60,120]) {
  const h=new Handling(),p={grounded:true};
  h.update(0,0,0,p,1);
  for(let i=1;i<=fps/10;i++) h.update(1/fps,i/fps,-i/fps,p,1);
  if(Math.abs(h.lagY+.05596)>.001 || Math.abs(h.lagX-.05596)>.001) throw Error('atraso da mira');
  h.update(.38,.1,-.1,p,1);
  if(Math.hypot(h.lagX,h.lagY)>.001) throw Error('centralização da mira');
}

for(const {x,z} of gates) {
  const p=new Player();
  p.x=x;
  p.z=z-2;
  for(let i=0;i<120;i++) p.step({z:1});
  if(Math.abs(p.z-(z-.32))>.045) throw Error('porta fechada '+z);
  for(const side of [-1,1]) {
    const q=new Player();
    q.z=z+2;
    q.x=side*10;
    for(let i=0;i<120;i++) q.step({x:side});
    if(Math.abs(q.x-side*11.68)>.045) throw Error('parede da ala '+z);
  }
}

const hp=new Health();
hp.hit();
hp.hit();
hp.update(3);
if(hp.value!==20) throw Error('dano ou espera da regeneração');
hp.update(1);
if(hp.value!==32) throw Error('regeneração gradual');
hp.update(10);
if(hp.value!==100) throw Error('limite da vida');
for(let i=0;i<3;i++) hp.hit();
hp.update(10);
if(hp.value!==0) throw Error('regeneração após morte');

// Perseguição cruzando uma cobertura e uma porta fora do centro.
const gate=gates[1],left=gate.leaves[0],edge=left.right;
try {
  left.right=gate.x-1.6;
  const pos={x:0,y:1.5,z:34};
  const bot={root:{position:pos},index:0,vx:0,vz:0};
  for(let i=0;i<360;i++) {
    chase(bot,{x:0,z:64},i/60,1/60,[bot]);
    if(pos.z>50 && pos.z<51 && Math.abs(pos.x-gate.x)>1) throw Error('drone atravessou a parede');
    for(const {covers} of gates) for(const c of covers) {
      if(pos.x>c.left && pos.x<c.right && pos.z>c.back && pos.z<c.front && pos.y<c.top+.4)
        throw Error('drone atravessou cobertura');
    }
  }
  if(pos.z<55) throw Error('drone perdeu a perseguição');
} finally {
  left.right=edge;
}

for(const direction of [-1,1]) {
  const leaf={side:1,x:1.32,z:0,angle:0,speed:0};
  const p={x:.45,y:0,z:-direction};
  const advance=n=>{for(let i=0;i<n;i++) pushLeaf(leaf,p,1/120);};
  for(let i=0;i<12;i++) {
    p.z+=direction/12;
    advance(1);
  }
  advance(180);
  if(direction*leaf.angle<.38) throw Error('folha fechou sobre o jogador');
  p.z=direction*3;
  advance(360);
  if(direction*leaf.angle<.38) throw Error('porta voltou sozinha');
}

{
  const drive=liftDrive();
  const p=Object.assign(new Player(),{x:lift.x,z:13.6,y:lift.floor.top});
  function travel(n,z=0) {
    for(let i=0;i<n;i++) {
      p.step({z});
      drive.step(p,1/120);
    }
  }
  travel(5);
  if(!drive.request(lift.height,p)) throw Error('partida bloqueada');
  travel(150);
  if(drive.request(.11,p)) throw Error('inversão durante viagem');
  travel(450);
  travel(70,1);
  if(p.y!==lift.height || p.z<15.4) throw Error('saída na passarela');
  if(!drive.request(.11,p)) throw Error('chamada de descida');
  Object.assign(p,{z:13,y:0});
  travel(600);
  if(lift.floor.top<p.height+lift.floor.thickness) throw Error('esmagamento');
  travel(150,1);
  travel(600);
  if(lift.floor.top!==.11) throw Error('retorno ao térreo');
  Object.assign(p,{x:lift.x,z:13.6,y:lift.floor.top});
  travel(5);
  if(!drive.request(lift.height,p)) throw Error('segunda partida');
  travel(140);
  travel(110,1);
  if(p.z<=15.32 || p.y>=lift.floor.top) throw Error('saída bloqueada durante subida');
  travel(350);
  if(lift.floor.top!==lift.height) throw Error('subida interrompida');
  drive.request(.11,p);
  travel(600);
}

// Bar da recepção. O mesmo contato deve deslizar ou tombar conforme a velocidade.
for(const speed of [1,10.8]) {
  const sim=barPhysics();
  const stool=[...sim.items].find(b=>b.kind==='stool' && b.position.z===-81.5);
  const p={x:stool.position.x,z:-80,y:0,height:1.65};
  for(let j=0;j<560;j++) {
    const z=p.z;
    if(z>-81.48) p.z-=speed/120;
    sim.step(p,p.x,z,1/120);
  }
  if(stool.position.z>=-81.75 || (stool.position.y<.36)!==(speed>10))
    throw Error('Resposta incorreta da banqueta ao empurrão');
}
for(const kind of ['glass','goblet','bottle','redWine','whiteWine','gin','soda']) {
  const sim=barPhysics(),p={x:0,z:-73,y:0,height:1.65};
  const item=[...sim.items].find(b=>b.kind===kind && (['glass','goblet','bottle'].includes(kind)||b.position.x< -10));
  sim.push(item,{x:1,z:0},item.mass*1.85);
  for(let j=0;j<180 && !sim.broken.has(item);j++) sim.step(p,p.x,p.z,1/120);
  if(!sim.broken.has(item)) throw Error('Vidro não quebrou ao cair: '+kind);
  sim.shatter(item);
  if(sim.items.has(item)||sim.shards.length!==12) throw Error('Falha ao quebrar vidro');
  for(let j=0;j<300;j++) sim.step(p,p.x,p.z,1/120);
  if(sim.shards.length) throw Error('Cacos não foram removidos');
}

// O corredor e a sala padrão têm piso contínuo nos dois sentidos.
{
  const room=standardRooms[0];
  const p=Object.assign(new Player(),{z:missionHall.front-3});
  function walk(x,z,steps) {
    for(let i=0;i<steps;i++) {
      p.step({x,z});
      if(p.impact || p.y!==0) throw Error('Piso interrompido na campanha');
    }
  }
  walk(0,-1,1500);
  if(Math.abs(p.z-(room.center-room.size/2+.32))>.04) throw Error('Parede do fundo');
  walk(0,1,1380);
  if(p.z<missionHall.front-4) throw Error('Retorno bloqueado');
  for(const side of [-1,1]) {
    Object.assign(p,{x:0,z:room.center});
    walk(side,0,450);
    if(Math.abs(side*p.x-room.size/2+.32)>.04) throw Error('Parede lateral');
  }
}

// Uma silhueta incompleta ou um relance não autorizam disparos.
{
  const memory={exposure:0,remaining:0};
  const target={x:2,z:28};
  for(let i=0;i<20;i++) {
    if(observe(memory,1,.08,target)!=='inspect') throw Error('Guarda confirmou visão parcial');
  }
  observe(memory,5,.08,target);
  target.x=6;
  if(observe(memory,0,.1,target)!=='inspect'||memory.last.x!==2)
    throw Error('Guarda seguiu um alvo oculto');
  if(observe(memory,0,4,target)!=='guard') throw Error('Guarda não encerrou a busca');
  for(let i=0;i<4;i++) observe(memory,4,.08,target);
  if(!memory.confirmed) throw Error('Guarda não confirmou o alvo');
}
for(const gate of gates) {
  const route=patrolRoute(gate);
  const p={x:0,z:gate.z+23},goal={x:gate.x,z:gate.z+2};
  for(let i=0;i<480;i++) {
    const next=route(p,goal);
    const dx=next.x-p.x,dz=next.z-p.z;
    const step=.1/Math.max(.1,Math.hypot(dx,dz));
    p.x+=dx*step;p.z+=dz*step;
    if(gate.covers.some(c=>p.x>c.left-.32 && p.x<c.right+.32 && p.z>c.back-.32 && p.z<c.front+.32))
      throw Error('Guarda atravessou uma cobertura');
    if(Math.hypot(goal.x-p.x,goal.z-p.z)<.1) break;
  }
  if(Math.hypot(goal.x-p.x,goal.z-p.z)>.1) throw Error('Guarda preso na cobertura');
}

// O recuo abre distância e a cobertura precisa permitir um tiro pela quina.
{
  const gate=gates[0],pos={x:1.4,z:36},target={x:1.4,z:34.4};
  for(const phase of [Math.PI/2,-Math.PI/2]) {
    const p={...pos};
    combatStep(gate,p,target,phase,.1);
    if(p.z<=pos.z || Math.sign(p.x-pos.x)!==-Math.sign(phase))
      throw Error('Passo de combate não lateralizou e recuou');
  }
  const view=(x,z)=>z===gate.covers[1].front+.58 && x<gate.covers[1].left;
  const spot=coverSpot(gate,pos,{x:0,z:26},[],view);
  if(coverSpot(gate,{x:1.4,z:39},{x:0,z:26},[],view)) throw Error('Cobertura distante');
  if(!spot || spot.side!==-1 || view(spot.x,spot.z))
    throw Error('Guarda exposto em repouso');
  if(coverSpot(gate,pos,{x:0,z:26},[spot],view))
    throw Error('Dois guardas reservaram a mesma quina');
}

// Tiros sobre a geometria articulada, inclusive após a transição para rastejo.
import * as Three from '../novo-jogo/vendor/three.module.js';
import {createGuards} from './guards.js';
import {guardImpacts,impactZone} from './guard-impact.js';
{
  const scene=new Three.Scene();
  const player=Object.assign(new Player(),{x:1.4,z:31});
  const squad=createGuards(scene,[],player);
  const [a,b,c,d]=squad.agents;
  const impacts=guardImpacts(scene);
  function shoot(g,x,y,expected) {
    g.root.updateMatrixWorld(true);
    const origin=g.root.localToWorld(new Three.Vector3(x,y,-1));
    const dir=new Three.Vector3(0,0,1).applyQuaternion(g.root.quaternion);
    const ray=new Three.Raycaster(origin,dir);
    const contact=ray.intersectObject(g.root,true).find(h=>h.object.parent!==g.gun);
    if(!contact || impactZone(contact.object)!==expected) throw Error(expected);
    impacts.hit(g,contact,dir);
    if(!contact.object.userData.stains?.length) throw Error('Impacto sem mancha');
  }
  shoot(b,0,1.71,'head');
  shoot(c,0,1.32,'chest');
  shoot(d,-.25,1.25,'gunArm');
  if(b.hp || c.hp || !b.head.visible || !d.disarmed) throw Error('Impacto incorreto');
  shoot(a,-.108,.65,'rightLeg');
  shoot(a,-.108,.65,'rightLeg');
  if(a.legs.size!==1) throw Error('Perna repetida');
  shoot(a,.108,.65,'leftLeg');
  let shots=0,furthest=a.root.position.z;
  function simulate() {
    for(let i=0;i<120;i++) {
      squad.update(1/60,i/60,true,()=>shots++);
      impacts.update(1/60);
      furthest=Math.max(furthest,a.root.position.z);
    }
  }
  simulate();
  if(a.crawl!==1 || !shots || furthest<=36 || a.root.position.z>=furthest-.15) throw Error('Rastejo armado');
  const arm=a.root.getObjectByProperty('name','guardGunHand');
  const count=shots;
  impacts.hit(a,{object:arm,point:arm.getWorldPosition(new Three.Vector3())},new Three.Vector3(0,0,1));
  simulate();
  if(!a.disarmed || shots!==count) throw Error('Disparo após perder a pistola');
  shoot(d,0,1.47,'chest');
  impacts.hit(a,{object:a.head,point:a.head.getWorldPosition(new Three.Vector3())},new Three.Vector3(0,0,1));
  if(impacts.loot.filter(item=>item.gun).length!==4 || impacts.loot.filter(item=>item.card).length!==2)
    throw Error('Armas duplicadas ou cartões ausentes');
}

// A direção da queda depende do disparo, mesmo com o guarda virado de lado.
import {guardModel} from './guard-model.js';
import {guardFalls} from './guard-fall.js';
for(const [x,z,wall] of [[1,0],[-1,0],[0,1],[0,-1],[0,1,true]]) {
  const falls=guardFalls(),model=guardModel(new Three.Scene(),0),{root}=model;
  model.pose(0,0,0,0,0,0);
  root.rotation.y=Math.PI/2;
  root.position.set(0,0,wall?40.7:36);
  const start=root.position.clone();
  const direction=new Three.Vector3(x,0,z);
  falls.start(model,direction,start.clone().setY(1.32));
  for(let i=0;i<120;i++) falls.update(1/60);
  const center=model.coat.localToWorld(new Three.Vector3(0,1.29,0));
  if(wall && center.z>=41.4) throw Error('Corpo atravessou cobertura');
  if(!wall && (center.y>.32 || center.sub(start).dot(direction)<.5))
    throw Error('Queda não acompanhou o disparo');
}

import {bloodTrails} from './blood-trails.js';
{
  const scene=new Three.Scene(),effects=bloodTrails(scene);
  const [spots,pools,tracks]=scene.children;
  const root=new Three.Group();
  root.position.set(0,0,35);
  const p=Object.assign(new Player(),{z:35});
  effects.pool({root,crawl:0},true);
  effects.update(6,p,0);
  if(!pools.count) throw Error('Poça ausente');
  for(let i=0;i<120;i++) {
    p.z-=.1;
    effects.update(.03,p,0);
  }
  const alpha=tracks.geometry.attributes.printAlpha;
  if(tracks.count!==11 || alpha.getX(1)<=alpha.getX(9)) throw Error('Rastro de pegadas');
  effects.collide(new Three.Vector3(11,1,35),new Three.Vector3(13,1,35),.04);
  effects.collide(new Three.Vector3(0,1,35),new Three.Vector3(0,-1,35),.04);
  if(spots.count!==2) throw Error('Respingos na parede e piso');
}

// O ragdoll parte da pose armada ou rastejando e repousa sem soltar as juntas.
for(const crawl of [0,1]) {
  const model=guardModel(new Three.Scene(),1),falls=guardFalls();
  model.root.position.set(0,0,36);
  model.crawl=crawl;
  model.pose(.1,1,1,1,0,0,0,0,1,crawl);
  const at=(node,y=0)=>node.localToWorld(new Three.Vector3(0,y,0));
  falls.start(model,new Three.Vector3(1,0,0),at(model.coat,1.3));
  let rest;
  for(let i=0;i<300;i++) {
    falls.update(1/60);
    if(i===240) rest=at(model.head);
    for(const {thigh,shin,upper,lower} of model.limbs) {
      if(at(thigh,-.426).distanceTo(at(shin))>.08 || at(upper,-.46).distanceTo(at(lower,.46))>.08)
        throw Error('Junta do guarda se separou');
    }
  }
  if(at(model.head).distanceTo(rest)>.03) throw Error('Ragdoll instável em repouso');
}

// De costas não há detecção. Quebrar a linha de visão interrompe a mira fatal.
{
  const player=Object.assign(new Player(),{x:1.4,z:39});
  const squad=createGuards(new Three.Scene(),[],player);
  const guard=squad.agents[0];
  const shots=[];
  function advance(frames) {
    for(let i=0;i<frames;i++) squad.update(1/60,i/60,true,(_,hit,head)=>{
      if(hit) shots.push({time:i/60,head});
    });
  }
  advance(180);
  if(shots.length || guard.memory.last) throw Error('Guarda enxergou pelas costas');
  const source=new Three.Vector3(player.x,player.eye,player.z);
  squad.hearShot(new Three.Vector3(1.4,player.eye,43),true);
  if(guard.memory.last) throw Error('Disparo abafado ouvido a sete metros');
  squad.hearShot(source,true);
  if(guard.memory.last || guard.searching) throw Error('Silenciador alertou guarda próximo');
  squad.reset();
  squad.hearShot(source);
  source.z=0;
  advance(6);
  if(guard.state!=='inspect' || guard.memory.last.z!==39 || !guard.draw ||
     guard.exposed || shots.length || squad.agents[2].memory.last)
    throw Error('Investigação do disparo incorreta');
  advance(90);
  if(guard.state!=='chase' || !shots.length) throw Error('Guarda ignorou tiro atrás dele');
  squad.reset();
  shots.length=0;
  player.z=34.5;
  advance(6);
  if(!guard.aim || guard.cover) throw Error('Guarda demorou a mirar');
  advance(84);
  if(!shots.length || shots.some(s=>s.head)) throw Error('Disparos iniciais incorretos');
  player.z=39;
  advance(12);
  if(guard.exposed) throw Error('Mira fatal persistiu sem visão');
  squad.reset();
  shots.length=0;
  player.z=34.5;
  advance(180);
  const fatal=shots.find(s=>s.head);
  if(!fatal || fatal.time<1.53 || fatal.time>=2) throw Error('Tempo da mira fatal');
}

import {cabin as buildCabin,station} from './campaign-lift.js';
{
  const car=new Three.Group(),solids=[];
  const doors=buildCabin(car,solids);
  for(const floor of liftFloors) {
    car.position.z=floor+4;
    for(const aperture of [0,.2,.5,.9,1,.5,0]) {
      doors.open(aperture);
      for(const dir of [-1,1]) for(const z of [0,.26,-.48,.97,-1.5]) {
        const from=new Three.Vector3(dir<0?-33:-39,1.48,floor+4+z);
        const ray=new Three.Raycaster(from,new Three.Vector3(dir,0,0),0,6);
        const blocked=ray.intersectObjects(solids,false).length>0;
        if(blocked!==(Math.abs(z)>=1.71*aperture))
          throw Error('Tiro na cabine '+[floor,aperture,dir,z]);
      }
    }
  }
}

// Térreo: o crachá pertence apenas ao vigia do balcão.
{
  const scene=new Three.Scene();
  const player=Object.assign(new Player(),{x:24,z:atriumZ+1.1});
  const car=new Three.Group(),solids=[];
  car.position.z=atriumZ+4;
  const doors=buildCabin(car,solids);
  doors.open(0);
  const squad=createGuards(scene,solids,player,true);
  const [desk,...cabin]=squad.agents;
  const y=desk.head.getWorldPosition(new Three.Vector3()).y;
  if(Math.abs(y-1.05)>.02) throw Error('Cabeça fora do balcão');
  const advance=()=>squad.update(1/60,0,true,()=>{});
  advance();
  squad.hearStep(false);
  advance();
  if(!desk.sleeping || desk.visible) throw Error("Passos leves acordaram o guarda");
  squad.hearStep(true);
  advance();
  if(desk.sleeping || !desk.warning) throw Error("Corrida ignorada");
  if(desk.state!=='chase') throw Error('Alerta da recepção');
  for(let i=0;i<30;i++) advance();
  if(desk.rest || !desk.aim) throw Error('Guarda não levantou');
  Object.assign(player,{x:-32,z:atriumZ+4});
  advance();
  if(cabin.some(g=>g.visible)) throw Error('Visão através da cabine fechada');
  const stop=liftStops[0],top=stop.top;
  stop.top=-1;
  doors.open(1);
  for(let i=0;i<6;i++) advance();
  stop.top=top;
  if(cabin.length!==2 || cabin.some(g=>!g.visible)) throw Error('Dupla do elevador');
  const impacts=guardImpacts(scene);
  for(const g of squad.agents) {
    const point=g.head.getWorldPosition(new Three.Vector3());
    impacts.hit(g,{object:g.head,point},new Three.Vector3(1,0,0));
  }
  const cards=impacts.loot.filter(item=>item.card);
  if(cards.length!==1 || cards[0].position.x<31.5 || cards[0].position.x>33)
    throw Error('O único cartão precisa cair sobre o balcão');
}

{
  const stop=liftStops[0],top=stop.top;
  const player=Object.assign(new Player(),{x:0,z:atriumZ+78});
  const scene=new Three.Scene(),solids=[];
  const squad=createGuards(scene,solids,player,true);
  const [desk,...pair]=squad.agents;
  let time=0;
  function run(seconds) {
    for(let i=0;i<seconds*30;i++) squad.update(1/30,time+=1/30,true,()=>{});
  }
  squad.hearShot(new Three.Vector3(15,1.5,atriumZ));
  if(desk.sleeping || !desk.warning) throw Error('Tiro ignorado');
  if(pair.some(g=>g.searching || g.sound || g.memory.last))throw Error('Alerta na cabine fechada');
  squad.reset();
  stop.top=-1;
  run(38);
  if(pair.some(g=>Math.abs(g.root.position.x-(g.room===1?29.8:28.2))>.05 || g.draw)) throw Error('Rota da dupla');
  squad.reset();
  desk.hp=0;
  desk.root.position.set(-17,0,atriumZ+2);
  const wall=new Three.Mesh(new Three.BoxGeometry(1,5,20));
  wall.position.set(-24,1,atriumZ);
  wall.updateMatrixWorld();
  solids.push(wall);
  run(3);
  if(pair.some(g=>g.searching)) throw Error('Corpo visto através de parede');
  solids.pop();
  run(.4);
  if(pair.some(g=>!g.warning || !g.found.has(desk))) throw Error('Corpo ignorado');
  run(7);
  if(pair.some(g=>!g.searching || !g.draw || g.warning)) throw Error('Busca interrompida');
  stop.top=top;
}

// A mancha no balcão denuncia o incidente mesmo com o corpo fora de vista.
{
  const scene=new Three.Scene(),stop=liftStops[0],top=stop.top;
  const player=Object.assign(new Player(),{x:0,z:atriumZ+78});
  const squad=createGuards(scene,[],player,true);
  const [desk,a,b]=squad.agents;
  const point=desk.head.getWorldPosition(new Three.Vector3());
  guardImpacts(scene).hit(desk,{object:desk.head,point},new Three.Vector3(1,0,0));
  desk.root.position.x=100;
  stop.top=-1;
  let time=0;
  function advance(seconds) {
    for(let i=0;i<30*seconds;i++) squad.update(1/30,time+=1/30,true,()=>{});
  }
  advance(.5);
  if(a.root.position.x===a.home.x || b.root.position.x!==b.home.x) throw Error('Saída sincronizada');
  advance(14);
  if(a.draw || b.draw) throw Error('Saque prematuro');
  advance(4);
  if(a.role!=='inspect'|| b.role!=='cover'|| !b.gun.visible || a.root.position.x-b.root.position.x<8)
    throw Error('Dupla não dividiu a investigação');
  const cover=b.root.position.x;
  advance(10);
  if(a.role!=='hold'|| b.role!=='return'|| b.root.position.x>=cover) throw Error('Retorno da cobertura');
  stop.top=top;
}
{
  const savedStop=liftStops[0].top;liftStops[0].top=-1;
  function reaction(armed) {
    const player=Object.assign(new Player(),{x:-30,z:atriumZ+3.22});
    const squad=createGuards(new Three.Scene(),[],player,true);
    const [,g,other]=squad.agents;
    g.armedAtPost=armed;
    squad.reset();
    g.root.position.x=-34.9;
    other.hp=0;
    other.root.position.x=100;
    let first=0;
    for(let i=1;i<=100&&!first;i++) {
      squad.update(1/60,i/60,true,()=>{first=i/60;});
      if(i===18 && !armed && (g.head.rotation.x>-.6 || !g.gun.visible || Math.abs(g.gun.position.y-1.025)>.002)) throw Error('Saque sem olhar para o bolso');
    }
    if(!first) throw Error('Guarda não disparou');
    return first;
  }
  const delay=reaction(false)-reaction(true);
  liftStops[0].top=savedStop;
  if(delay<.5 || delay>.8) throw Error('Tempo adicional do saque '+delay);
}

// No passo lateral o sapato em apoio permanece no mesmo ponto do piso.
for(const side of [-1,1]) {
  const model=guardModel(new Three.Scene(),1);
  let contacts=0,planted=0,highest=0;
  const last=new Map();
  for(let i=0;i<240;i++) {
    model.root.position.x+=side/120;
    if(model.pose(1/120,1,1,1,0,0,0,side,0)) contacts++;
    for(const {ankle} of model.limbs) {
      const p=ankle.getWorldPosition(new Three.Vector3()),prev=last.get(ankle);
      highest=Math.max(highest,p.y);
      if(prev && Math.abs(p.y-.062)<1e-5 && Math.abs(prev.y-.062)<1e-5) {
        if(Math.abs(prev.x-p.x)>.0002) throw Error('Pé de apoio deslizando');
        planted++;
      }
      last.set(ankle,p);
    }
  }
  if(contacts!==6 || planted<225 || highest<.15) throw Error('Passada lateral incompleta');
  if(model.pose(.1,0,1,1,0,0)) throw Error('Passo em repouso');
}

// A borda do vaso segue o raio. Os pilares continuam com quinas sólidas.
{
  const pots=pieces.filter(p=>p.roundRadius);
  if(!pots.length) throw Error('Vasos sem colisão circular');
  for(const p of pots) {
    const r=p.roundRadius+.32,z=(p.front+p.back)/2;
    for(const side of [-1,1]) {
      if(contact(p,p.x+side*r*.8,z+r*.8)) throw Error('Quina invisível no vaso');
      if(!contact(p,p.x+side*r*.69,z+r*.69)) throw Error('Atravessou a lateral do vaso');
    }
  }
  const pier=pieces.find(p=>p.x===34 && p.width===4 && p.front===atriumZ+18);
  if(!contact(pier,36.25,atriumZ+18.25)) throw Error('Quina de concreto perdida');
}

// A perseguição sobrevive à perda de contato sem revelar o jogador oculto.
{
  const player=Object.assign(new Player(),{x:-18,z:atriumZ+4});
  const wall=new Three.Mesh(new Three.BoxGeometry(1,6,72));
  wall.position.set(0,2,atriumZ);
  wall.updateMatrixWorld();
  const squad=createGuards(new Three.Scene(),[wall],player,true);
  const stop=liftStops[0],top=stop.top;
  stop.top=-1;
  const [,a,b]=squad.agents;
  for(let i=0;i<10;i++) squad.update(1/60,i/60,true,()=>{});
  player.x=29;
  player.z=atriumZ-30;
  for(let i=0;i<720;i++) squad.update(1/60,i/60,true,()=>{throw Error('Tiro sem visão')});
  for(const g of [a,b]) {
    if(!g.searching || !g.memory.confirmed || g.memory.last.x!==-18 || g.draw<.99 ||
      Math.abs(g.root.position.x+18)>1.2) throw Error('Abandonou a perseguição');
  }
  squad.reset();
  if(a.searching || b.memory.last) throw Error('Alerta persistiu após reinício');
  stop.top=top;
}

// A visão periférica mantém o alcance, sem revelar o balcão da cabine.
{
  const player=new Player(),scene=new Three.Scene();
  const squad=createGuards(scene,[],player,true);
  const g=squad.agents[1];
  const savedStop=liftStops[0].top;liftStops[0].top=-1;
  function sees(distance,angle) {
    squad.reset();
    const eye=g.head.getWorldPosition(new Three.Vector3());
    player.x=eye.x+distance*Math.cos(angle*Math.PI/180);
    player.z=eye.z+distance*Math.sin(angle*Math.PI/180);
    squad.update(1/60,0,true,()=>{});
    return g.visible>0;
  }
  if(sees(70,0)||sees(64,0)||!sees(62,0)) throw Error('Alcance da cabine');
  for(const sign of [-1,1]) {
    if(!sees(61,sign*84)||sees(61,sign*86)||sees(5,sign*120)) throw Error('Visão periférica');
  }
  liftStops[0].top=savedStop;
}
{
  const p=Object.assign(new Player(),{x:-35,z:hallZ+8.45});
  for(let i=0;i<2200;i++) p.step({x:1,run:true});
  if(p.y!==0 || p.x<47 || p.x>=48) throw Error('Corredor fechado sem piso ou limite');
}

// Uma pessoa abaixada atrás do balcão fica oculta mesmo em visão periférica.
for(const [origin,deskX] of [[atriumZ,32.25],[hallZ+4,42.5]]) {
  const player=Object.assign(new Player(),{x:deskX+1.8,z:origin,height:.96,eye:.84,bend:1});
  const counter=new Three.Mesh(new Three.BoxGeometry(1.5,.91,6));
  counter.position.set(deskX,.455,origin);
  counter.updateMatrixWorld();
  const squad=createGuards(new Three.Scene(),[counter],player,origin===atriumZ?true:'hall');
  const g=squad.agents[1];
  g.departed=true;
  g.root.position.set(deskX-50,0,origin+1);
  g.root.rotation.y=-Math.PI/2+1.25;
  squad.update(.02,0,true,()=>{});
  if(g.visible || g.memory.confirmed) throw Error('Detecção através do balcão');
  Object.assign(player,{height:1.65,eye:1.53,bend:0});
  g.scan=0;
  squad.update(.02,.02,true,()=>{});
  if(g.visible<3 || !g.memory.confirmed) throw Error('Alvo exposto passou despercebido');
}

// Na quina da cabine o guarda precisa expor cabeça e arma antes do disparo.
for(const side of [-1,1]) {
  const scene=new Three.Scene(),solids=[],stop=liftStops[0],top=stop.top;
  const site=new Three.Group(),car=new Three.Group();
  site.position.z=atriumZ;
  car.position.z=atriumZ+4;
  station(site,4,false,solids);
  const doors=buildCabin(car,solids);
  doors.open(1);
  stop.top=-1;
  const player=Object.assign(new Player(),{x:-35.65,z:car.position.z+side*2.4});
  const squad=createGuards(scene,solids,player,true);
  const g=squad.agents[side<0?1:2];
  let fired=false;
  for(let i=0;i<240 && !fired;i++) {
    squad.update(1/60,i/60,true,origin=>{
      if(origin.distanceTo(g.flash.getWorldPosition(new Three.Vector3()))>.001) return;
      if(origin.x<=-35.73 || g.head.getWorldPosition(new Three.Vector3()).x<=-35.73 ||
         Math.abs(g.lean)>.05) throw Error('Tiro protegido pelo batente');
      fired=true;
    });
    if(g.root.position.x< -36.1 && g.visible>=3) throw Error('Visão através da moldura');
  }
  if(!fired) throw Error('Guarda não abriu a quina '+side);
  squad.reset();
  Object.assign(player,{x:-32,z:car.position.z});
  for(let i=0;i<120 && !g.lock;i++) squad.update(1/60,i/60,true,()=>{});
  if(!g.lock) throw Error('Sem mira antes do recuo');
  player.x=-35.65;
  player.z=car.position.z+side*2.4;
  for(let i=0;i<15;i++) squad.update(1/60,i/60,true,()=>{throw Error('Tiro após recuo para trás da quina')});
  if(g.lock || g.exposed) throw Error('Mira persistiu atrás da quina');
  stop.top=top;
}

// Entrada lateral, retorno fechado e obstáculos da espera.
for(const [x,start,dir,limit] of [[47.12,4.8,-1,-1.065],[-13,6,1,6.71],[-23,4,1,4.68],[-23.81,5,1,5.98],[-23,-4,-1,-4.68],[-23.81,-5,-1,-5.98]]) {
  const p=Object.assign(new Player(),{x,z:hallZ+4+start});
  for(let i=0;i<300;i++) p.step({z:dir});
  if(p.y!==0 || Math.abs(p.z-hallZ-4-limit)>.06) throw Error('Colisão da recepção em x='+x);
}

// Sem suspeita a dupla segue em frente. Sob suspeita só o mais próximo olha.
{
  const stop=liftStops[0],top=stop.top;
  stop.top=-1;
  const player=Object.assign(new Player(),{x:0,z:atriumZ+78});
  const squad=createGuards(new Three.Scene(),[],player,true);
  const [desk,a,b]=squad.agents;
  const step=()=>squad.update(1/60,0,true,()=>{throw Error('Disparo sem alvo')});
  for(let i=0;i<180;i++) step();
  if(a.cornerTime || b.cornerTime || b.root.position.x< -35) throw Error('Inspeção sem suspeita');
  squad.reset();
  squad.hearShot(new Three.Vector3(-33,1,atriumZ+4));
  let right=false,left=false;
  for(let i=0;i<147;i++) {
    step();
    right ||= b.lean>.5;
    left ||= b.lean<-.5;
    if(a.cornerTime || a.root.position.x!==a.home.x) throw Error('Dois guardas na abertura');
  }
  if(!right || !left) throw Error('Inspeção incompleta');
  desk.hp=0;
  desk.root.position.set(-30,0,atriumZ+5);
  b.bodyScan=0;
  for(let i=0;i<12;i++) step();
  if(!a.rush || !b.rush || !a.running || !b.found.has(desk)) throw Error('Dupla não reagiu ao corpo');
  stop.top=top;
}

{
  const door=hallDoors[0],saved={...door},leaf=stalls.at(-1),savedLeaf={...leaf};
  const player=Object.assign(new Player(),{x:-30,z:hallZ+84});
  const squad=createGuards(new Three.Scene(),[],player,'hall');
  const guard=squad.agents[1];
  door.angle=1.5;
  for(const suspicious of [false,true]) {
    squad.reset();
    if(suspicious) squad.hearShot(new Three.Vector3(-13,1,door.z+2));
    for(let i=0;i<240;i++) squad.update(1/60,i/60,true,()=>{});
    if((guard.cornerTime>1)!==suspicious || guard.root.position.z<=door.z)
      throw Error('Inspeção na porta lateral');
  }
  Object.assign(door,saved); Object.assign(leaf,savedLeaf);
}

if(!hallStaircase) {
  for(const x of [25,27,29]) {
    const p=Object.assign(new Player(),{x,z:hallZ+4});
    for(let i=0;i<260;i++) p.step({z:-1,run:true});
    if(p.z<hallZ-4 || p.z>hallZ-2.8) throw Error('Parede do bebedouro');
  }
}
// Percorre todos os patamares nos dois sentidos.
if(hallStaircase)
for(const sign of [-1,1]) {
  const p=Object.assign(new Player(),{x:27,z:hallZ+4-16.5});
  const route=[[1,0],[0,-1],[-1,0],[0,1]];
  if(sign<0) route.reverse();
  let y=0;
  for(const [x,z] of [...route,...route]) {
    for(let i=0;i<388;i++) p.step({x:x*sign,z:z*sign});
    y+=sign*2.56;
    if(Math.abs(p.y-y)>.01 || !p.grounded) throw Error('Desnível na escada quadrada');
  }
}
for(const side of [-1,1]) {
  const leaf={x:-.66,z:0,side:-1,single:true,angle:0,speed:0};
  const mesh=new Three.Mesh(new Three.BoxGeometry(1.31,2.62,.08));
  mesh.position.y=1.32;
  bindLeaf(mesh,leaf);
  const cam=new Three.PerspectiveCamera(72,1,.045,145);
  const focus=doorFocus(cam,[mesh]);
  for(const open of [true,false]) {
    mesh.rotation.y=-leaf.angle;
    mesh.position.set(-.66+.66*Math.cos(leaf.angle),1.32,.66*Math.sin(leaf.angle));
    cam.position.set(0,1.5,side*3);
    cam.lookAt(mesh.position);
    if(!focus(true)) throw Error('Interação perdida');
    for(let i=0;i<360;i++) pushLeaf(leaf,cam.position,1/120);
    if(Math.abs(leaf.angle+(open?side*1.55:0))>.01) throw Error('Sentido ou trava da porta');
  }
}
{
  const player=Object.assign(new Player(),{x:-34,z:hallZ+4});
  const squad=createGuards(new Three.Scene(),[],player,'hall');
  const [desk,smoker,...guests]=squad.agents.slice(0,4),door=hallDoors[0];
  const saved={...door};
  for(let i=0;i<720;i++) {
    squad.update(1/60,i/60,false,()=>{});
    pushLeaf(door,player,1/60);
    if(i<299 && smoker.departed) throw Error('Saída antecipada');
  }
  if(!desk.sleeping || guests.length!==2 || guests.some(g=>!g.sit) ||
     !smoker.cigarette.visible || smoker.root.position.z<door.z || door.angle<1.5)
    throw Error('Rotina do primeiro andar');
  Object.assign(door,saved);
}

// O box fica aberto até a próxima interação, de qualquer lado.
for(const side of [-1,1]) {
  const leaf={...stalls[0],origin:-656,x:-.66,z:0,angle:0,speed:0,latched:0};
  const mesh=new Three.Mesh(new Three.BoxGeometry(.075,2.74,1.31));
  mesh.position.set(0,1.5,leaf.origin);
  bindLeaf(mesh,leaf);
  const camera=new Three.PerspectiveCamera(72,1,.045,145);
  camera.position.set(side*2,1.5,leaf.origin);
  camera.lookAt(mesh.position);
  if(!doorFocus(camera,[mesh])(true)) throw Error('Interação com o box');
  const far={x:0,z:side*2,y:0};
  for(let i=0;i<90;i++) pushLeaf(leaf,far,1/120);
  if(leaf.angle*side> -1.4) throw Error('Sentido da porta do box');
  for(let i=0;i<350;i++) pushLeaf(leaf,far,1/120);
  if(Math.abs(leaf.angle)<1.5) throw Error('Box fechou sozinho');
  doorFocus(camera,[mesh])(true);
  for(let i=0;i<180;i++) pushLeaf(leaf,far,1/120);
  if(Math.abs(leaf.angle)>.003) throw Error('Box não fechou com E');
}

// A mureta tem inclinação contínua até o topo das junções dos patamares.
const rails=pieces.filter(p=>Math.abs(p.front-hallZ)<40 && p.railX!==undefined && !p.underside);
if(rails.length!==(hallStaircase?16:0)) throw Error('Faltam muretas');
for(const [i,p] of rails.entries()) {
  const dx=Math.sign(p.railX),dz=-Math.sign(p.slope);
  for(const t of [-3,-1.5,0,1.5,3]) {
    const x=p.x+dx*t,z=(p.front+p.back)/2+dz*t;
    const expected=(i-8)*2.56+1.04+(t+3)*2.56/6;
    if(Math.abs((contact(p,x,z,.00001)?.floor??Infinity)-expected)>.0001)
      throw Error('Inclinação da mureta '+i);
    if(Math.abs(t)===3 && !pieces.some(q=>q.width===.24 && q.depth===.24 &&
      Math.abs(q.top-expected)<.0001 && contact(q,x,z,.001))) throw Error('Quina aberta '+i);
  }
}

// Rotinas sem combate, interrupção no box e ausência da pistola.
for(const scenario of ['quiet','open','taken']) {
  const player=Object.assign(new Player(),{x:-38,z:hallZ+4});
  const squad=createGuards(new Three.Scene(),[],player,'hall');
  const [,smoker,,,occupant]=squad.agents;
  const leaf=stalls.at(-1),doors=[...hallDoors,leaf],saved=doors.map(d=>({...d}));
  if(scenario==='open') leaf.angle=.4;
  if(scenario==='taken') squad.sink.available=false;
  for(let i=0;i<65*30;i++) {
    squad.update(1/30,i/30,false,()=>{throw Error('Disparo sem alvo')});
    for(const d of hallDoors) pushLeaf(d,player,1/30);
    pushLeaf(leaf,{x:0,z:-38,y:0},1/30);
    if(i===12*30 && (!smoker.smoke || smoker.root.position.x>=-13)) throw Error('Fumante fora da posição');
    if(i===34*30 && smoker.sit!==1) throw Error('Lugar do meio vazio');
    if(i===34*30 && scenario==='quiet' && (!occupant.sit || !occupant.disarmed)) throw Error('Saída antes da hora');
    if(occupant.root.position.distanceTo(new Three.Vector3(17,0,hallZ+4-5.45))<.78) throw Error('Rota atravessou vaso');
  }
  if(scenario==='quiet') {
    if(occupant.phase!=='watch' || occupant.disarmed || squad.sink.available) throw Error('Posto desguarnecido');
  } else if(!occupant.disarmed || occupant.hands!==1 || occupant.gun.visible) throw Error('Rendição sem arma');
  if(scenario==='open' && (!occupant.sit || !squad.sink.available)) throw Error('Saiu do box após rendição');
  doors.forEach((d,i)=>Object.assign(d,saved[i]));
}
const sofa=pieces.filter(p=>p.sofa);
for(let i=0;i<120;i++) {
  const angle=-.6+i*4.34/120;
  const hits=r=>sofa.some(p=>contact(p,-13+r*Math.cos(angle),hallZ+4-18-r*Math.sin(angle),.01));
  if(hits(1.8) || !hits(2.3) || !hits(2.8) || hits(3.1)) throw Error('Contorno irregular do sofá');
}
{
  const falls=guardFalls(),model=guardModel(new Three.Scene(),0),{root}=model;
  root.position.set(-13,0,hallZ+4-20.3);
  root.rotation.y=Math.PI;
  model.pose(0,0,0,0,0,0,0,0,0,0,true,0,1);
  falls.start(model,new Three.Vector3(0,0,-1),root.position.clone().setY(1.1));
  for(let i=0;i<120;i++) falls.update(1/60);
  const center=model.coat.localToWorld(new Three.Vector3(0,1.29,0));
  if(center.y<.48) throw Error("Corpo atravessou o assento");
}
for(const [start,z] of [[-16.5,-1],[-22,1]]) {
  const p=Object.assign(new Player(),{x:-12.8,z:hallZ+4+start});
  for(let i=0;i<200;i++) p.step({z});
  if(Math.abs(p.x+12.8)<.3 || p.y!==0) throw Error('Movimento preso na curva');
}
{
  const player=Object.assign(new Player(),{x:-13,z:hallZ+4-14});
  const squad=createGuards(new Three.Scene(),[],player,'hall');
  const [a,b]=squad.agents.slice(2);
  squad.tableGuns[2].available=false;
  for(let i=0;i<125;i++) {
    squad.update(1/60,i/60,true,()=>{});
    if(i<60 && !a.disarmed) throw Error('Saque antecipado');
  }
  if(a.disarmed || squad.tableGuns[1].available || !b.disarmed || b.hands!==1)
    throw Error('Reação à arma na mesa');
}
for(const side of [-1,1]) {
  const player=Object.assign(new Player(),{x:-23.83,z:hallZ+4+side*5.45,height:.96,eye:.84,bend:1});
  const squad=createGuards(new Three.Scene(),[],player,'hall');
  const g=squad.agents[2];
  squad.agents[3].sleeping=true; // Isola o vigia alinhado com o vaso.
  g.root.position.set(-13,0,player.z);
  g.root.rotation.y=Math.PI/2;
  squad.hearStep(false);
  squad.update(.016,0,true,()=>{});
  if(g.visible || g.searching || !squad.concealed()) throw Error('Vaso não ocultou jogador');
  player.z+=1;
  squad.update(.1,.1,true,()=>{});
  if(!g.visible || squad.concealed()) throw Error('Vaso ocultou lateral exposta');
}
{
  const player=Object.assign(new Player(),{x:-33,z:hallZ+4});
  const wall=new Three.Mesh(new Three.BoxGeometry(80,5,.2));
  wall.position.set(0,1,hallZ-4);
  wall.updateMatrixWorld();
  const squad=createGuards(new Three.Scene(),[wall],player,'hall');
  const [desk,smoker,a,b]=squad.agents;
  const door=hallDoors[0],saved={...door};
  smoker.hp=0;
  smoker.root.position.y=-100;
  squad.hearShot(new Three.Vector3(player.x,1,player.z),true);
  if(a.searching || b.searching) throw Error('Som abafado atravessou distância excessiva');
  squad.hearShot(new Three.Vector3(player.x,1,player.z));
  if(!a.searching || !b.searching) throw Error('Tiro não chegou à sala');
  player.x=0;
  for(let i=0;i<720;i++) {
    pushLeaf(door,player,1/60);
    squad.update(1/60,i/60,true,()=>{});
    if(i===45 && (desk.draw || desk.duck<.9)) throw Error('Chamada sem agachar');
  }
  if(!a.cornerTime || b.cornerTime || [a,b].some(g=>g.root.position.z<door.z)) throw Error('Saída coordenada');
  if(squad.agents.filter(g=>g.reserve && !g.dormant && g.root.position.x<48 && g.searching).length!==4) throw Error('Reforços ausentes');
  Object.assign(door,saved);
}
{
  const player=Object.assign(new Player(),{x:32,z:hallZ+4});
  const squad=createGuards(new Three.Scene(),[],player,'hall');
  const desk=squad.agents[0];
  desk.sleeping=false;
  for(let i=0;i<360;i++) {
    if(i===50) desk.hp=0;
    squad.update(1/60,i/60,true,()=>{});
  }
  if(squad.team.arrival || squad.agents.some(g=>g.reserve && !g.dormant))
    throw Error('Chamada interrompida enviou reforços');
}

import {flight,projectiles} from './ballistics.js';
{
  const origin=new Three.Vector3(0,1.53,0);
  const target=origin.clone().setZ(-5);
  const player=Object.assign(new Player(),{z:-5});
  const wall=new Three.Mesh(new Three.BoxGeometry(3,3,.05));
  wall.position.set(0,1,-2);
  wall.updateMatrixWorld();
  const walls=[wall],shots=projectiles(new Three.Scene(),walls,player);
  let impacts=0,heads=0;
  const tick=()=>shots.step(.01,head=>heads+=Number(head),()=>impacts++);
  shots.launch(origin,target,0,false);
  tick();
  if(impacts || heads) throw Error('Disparo instantâneo');
  for(let i=0;i<10;i++) tick();
  if(impacts!==1 || heads) throw Error('Projétil atravessou a parede');
  walls.length=0;
  shots.launch(origin,target,0,false);
  for(let i=0;i<10;i++) tick();
  if(heads!==1) throw Error('Falha no impacto de cabeça');
  shots.launch(origin,target,0,false);
  tick();
  player.x=1;
  for(let i=0;i<10;i++) tick();
  if(heads!==1) throw Error('Projétil seguiu o jogador');
  const misses=d=>Array.from({length:100},(_,i)=>flight(origin,target.clone().setZ(-d),i))
    .filter(v=>Math.abs(v.x)*d>.23).length;
  if(misses(55)<=misses(5)+40) throw Error('Dispersão insuficiente');
}
{
  const p=Object.assign(new Player(),{x:40,z:hallZ+4});
  const squad=createGuards(new Three.Scene(),[],p,'hall');
  const desk=squad.agents[0];
  desk.sleeping=false;
  desk.rest=0;
  const run=n=>{for(let i=0;i<n;i++) squad.update(1/30,i/30,true,()=>{});};
  run(34);
  if(desk.draw<.9 || squad.team.calling) throw Error('Prioridade do saque');
  p.x=8;
  run(150);
  if(squad.agents.some(g=>g.reserve && !g.dormant)) throw Error('Reforço antecipado');
  run(180);
  if(squad.agents.filter(g=>g.reserve && !g.dormant).length!==4) throw Error('Primeira onda');
  run(600);
  if(squad.agents.filter(g=>g.reserve && !g.dormant).length!==7 ||
    squad.team.requests.join()!=='1,1') throw Error('Segunda onda');
}
{
  const scene=new Three.Scene(),impacts=guardImpacts(scene);
  const p=Object.assign(new Player(),{x:32,z:hallZ+4-16.5,y:11.5,eye:13.03});
  const squad=createGuards(scene,[],p,'hall');
  squad.update(.016,0,true,()=>{});
  const heavy=squad.agents.filter(g=>g.armored && !g.dormant);
  const dir=new Three.Vector3(1,0,0);
  if(!hallStaircase && squad.agents.some(g=>g.armored)) throw Error('Patrulha sem escada');
  if(hallStaircase && (heavy.length!==3 || heavy.some(g=>!g.rifle || g.sign!==1))) throw Error('Patrulha da escada');
  if(hallStaircase && impacts.knockout(heavy[0],dir,heavy[0].home)) throw Error('Colete ignorado');
  const rifle=squad.agents.find(g=>g.reserve && g.rifle);
  rifle.rounds=17;
  if(!impacts.knockout(rifle,dir,rifle.home) || !rifle.unconscious ||
    !impacts.loot.some(i=>i.rifle && i.rounds===17)) throw Error('Desarme do fuzil');
  const desk=squad.agents[0];
  impacts.knockout(desk,dir,desk.home);
  if(!impacts.loot.some(i=>i.card && i.pass)) throw Error('Cartão da escada ausente');
}
{
  const scene=new Three.Scene(),impacts=guardImpacts(scene);
  const p=Object.assign(new Player(),{x:-34,z:hallZ+4});
  const squad=createGuards(scene,[],p,'hall'),g=squad.agents[1];
  const gun={root:new Three.Group(),rifle:true,rounds:13};
  gun.root.position.copy(g.home).x+=1.4;
  let acquired=false;
  const inventory={groundGuns:()=>acquired?[]:[gun],takeGun:item=>acquired=item===gun};
  if(!impacts.knockout(g,new Three.Vector3(1,0,0),g.home)) throw Error('Soco');
  for(let i=0;i<450;i++){
    if(i%60===0) squad.hearShot(g.home);
    impacts.update(1/30,p);
    squad.update(1/30,i/30,true,()=>{},inventory);
    if(i<358 && (!g.unconscious || g.hp || !g.sleeping)) throw Error('Ruído interrompeu o nocaute');
  }
  if(!g.hp || g.unconscious || !g.rifle || !acquired || g.rounds!==13 || !g.searching) throw Error('Recuperação após nocaute');
}
for(const door of hallDoors) {
  const x=door.x+.66;
  const p=new Player(),squad=createGuards(new Three.Scene(),[],p,'hall');
  const team=squad.team,saved={...door};
  const group=squad.agents.filter(g=>g.reserve && g.wave===1);
  const desk=squad.agents[0];
  desk.shot={x,z:door.z-6};
  for(let i=0;i<54;i++) team.dispatch(desk,1/30);
  squad.hearShot(new Three.Vector3(x,1.5,door.z-6));
  Object.assign(door,{angle:0,latched:0,forced:false});
  const scouts=new Set();
  for(let i=0;i<750;i++) {
    team.tick(1/30);
    for(const g of group) {
      if(g.dormant) continue;
      if(team.route(g,1/30,1).checking) scouts.add(g);
    }
    pushLeaf(door,p,1/30);
  }
  const outside=group.filter(g=>g.root.position.z>door.z);
  if(scouts.size!==1 || outside.length!==1 || group.filter(g=>g.root.position.z<door.z-2).length!==3)
    throw Error('Entrada coordenada na sala');
  [...scouts][0].hp=0;
  for(let i=0;i<120;i++) {
    team.tick(1/30);
    team.route(outside[0],1/30,1);
  }
  if(outside[0].root.position.z>door.z-2) throw Error('Cobertura não avançou');
  Object.assign(door,saved);
}

// O segundo impacto soma mesmo quando troca de lado. O corpo continua físico.
{
  const scene=new Three.Scene(),p=Object.assign(new Player(),{x:1.4,z:31});
  const squad=createGuards(scene,[],p);
  const impacts=guardImpacts(scene),dir=new Three.Vector3(0,0,1);
  const [a,b,c]=squad.agents;
  const hit=(g,object)=>impacts.hit(g,{object,point:object.getWorldPosition(new Three.Vector3())},dir);
  const arm=(g,s)=>g.limbs.find(l=>l.s===s).upper;
  hit(a,arm(a,1));
  if(!a.hp || !a.stun || a.disarmed) throw Error('Impacto no braço de apoio');
  squad.update(.05,0,true,()=>{});
  if(a.root.position.z<=a.home.z) throw Error('Sem impulso no ombro');
  hit(a,arm(a,-1));
  if(a.hp || !a.hitFallen) throw Error('Dano não acumulou nos braços');
  const drops=impacts.loot.length;
  hit(a,a.head);
  if(impacts.loot.length!==drops) throw Error('Saque duplicado no corpo');
  impacts.knockout(b,dir,b.home);
  hit(b,b.head);
  if(b.unconscious || b.hp || b.sleeping) throw Error('Nocaute continuou após tiro fatal');
  hit(c,arm(c,-1));
  const item={root:new Three.Group(),rounds:9};
  item.root.position.copy(c.home);
  let taken=false;
  const inventory={groundGuns:()=>taken?[]:[item],takeGun:()=>taken=true};
  for(let i=0;i<90;i++) squad.update(1/30,i/30,false,()=>{},inventory);
  if(!taken || c.disarmed || c.injury!==-1 || c.rounds!==9) throw Error('Falha ao retomar a arma');
}
{
  const scene=new Three.Scene(),p=Object.assign(new Player(),{x:0,z:-3});
  const wall=new Three.Mesh(new Three.BoxGeometry(4,4,.1));
  wall.position.set(0,1,-3.4);
  wall.updateMatrixWorld();
  const shots=projectiles(scene,[wall],p);
  let near=0,walls=0;
  shots.launch(new Three.Vector3(.6,1.5,0),new Three.Vector3(.6,1.5,-3),0,false);
  shots.step(.06,()=>{throw Error('Tiro lateral acertou');},()=>walls++,()=>near++);
  if(near!==1 || walls!==1) throw Error('Passagem e impacto no mesmo quadro');
}

import {doorContacts} from './doors.js';
for(const pace of [.45,8]) {
  const player=Object.assign(new Player(),{x:.81,z:.38});
  const squad=createGuards(new Three.Scene(),[],player);
  const g=squad.agents[0],door={single:true,x:0,z:0,angle:0,speed:0,side:-1};
  g.root.position.set(1,0,-.48);
  for(let i=0;i<180 && !g.dazed;i++) {
    player.z-=pace/120;
    pushLeaf(door,player,1/120);
    doorContacts([g]);
  }
  if(!g.dazed || !g.hp) throw Error('Sem atordoamento pela porta em '+pace);
  const before=g.root.position.clone();
  squad.update(.2,0,true,()=>{throw Error('Disparo atordoado')});
  if(!before.equals(g.root.position)) throw Error('Andou atordoado');
}
{
  const g=guardModel(new Three.Scene(),0);
  let lift=0;
  for(let i=0;i<100;i++) {
    g.root.rotation.y+=.025;
    g.pose(.016,0,1,0,0,0);
    for(const l of g.limbs) lift=Math.max(lift,l.ankle.getWorldPosition(new Three.Vector3()).y);
  }
  if(lift<.12) throw Error('Giro sem levantar pés');
}

import {nearAim} from './interaction.js';
{
  const leaf={x:0,z:0,side:-1,angle:0,latched:1,single:true,speed:0};
  const far={x:4,y:0,z:4};
  for(let i=0;i<180;i++) pushLeaf(leaf,far,1/120);
  const p={x:-.6,y:0,z:.83};
  for(let i=0;i<17;i++) {
    p.x+=.04;
    pushLeaf(leaf,p,1/120);
  }
  const angle=leaf.angle;
  for(let i=0;i<240;i++) pushLeaf(leaf,far,1/120);
  if(angle<.6 || angle>1.3 || leaf.angle!==angle) throw Error('Porta voltou após empurrão');
  for(const a of [0,angle,1.55,2.9]) {
    const door=new Three.Mesh(new Three.BoxGeometry(1.31,2.62,.08));
    door.rotation.y=-a;
    door.position.set(.66*Math.cos(a),1.31,.66*Math.sin(a));
    door.updateMatrixWorld();
    const normal=new Three.Vector3(-Math.sin(a),0,Math.cos(a));
    const origin=door.position.clone().addScaledVector(normal,1.1);
    const dest=door.position.clone().addScaledVector(normal,-1.1);
    const ray=new Three.Ray(origin,normal.clone().negate());
    const item=dest.clone(); item.y+=.26;
    if(!Number.isFinite(nearAim(ray,item,3)) || nearAim(ray,item,3,[door])!==Infinity) throw Error('Seleção através da folha');
    const player=Object.assign(new Player(),{x:dest.x,z:dest.z});
    const shots=projectiles(new Three.Scene(),[door],player);
    let hits=0;
    shots.launch(origin,dest,0,false);
    shots.step(.06,()=>{throw Error('Atravessou porta')},()=>hits++);
    if(hits!==1) throw Error('Sem impacto na folha '+a);
  }
}

import {pipes} from './ducts.js';
{
  const [a,b]=pipes;
  const checkPipe=(ok,msg)=>{if(!ok) throw Error('Duto: '+msg)};
  const attach=()=> {
    const p=Object.assign(new Player(),{x:a.x,z:a.z+.49});
    p.step({jump:true});
    checkPipe(p.pipe && !p.grounded,'salto parado');
    return p;
  };
  for(const speed of [3.4,6.8,10.8,13.3]) {
    const p=Object.assign(new Player(),{x:a.x,z:a.z+1.6,y:1,grounded:false,
      airMotion:{x:0,z:-speed,maxSpeed:speed}});
    for(let i=0;i<60&&!p.pipe;i++) p.step({z:-1});
    checkPipe(p.pipe && !p.airMotion,'captura a '+speed);
  }
  const p=attach();
  const repeat=(input,n)=>{ for(let i=0;i<n;i++) p.step(input); };
  repeat({pipeAxis:1},120);
  const y=p.y;
  repeat({},120);
  checkPipe(p.y===y,'pausa');
  repeat({pipeAxis:1,run:true},60);
  checkPipe(p.y-y>.77 && p.y-y<.86,'subida rápida');
  repeat({fx:1,fz:0},70);
  checkPipe(p.pipe.side===1 && p.pipe.release>.99,'mão direita');
  repeat({fx:-1,fz:0},90);
  checkPipe(p.pipe.side===-1 && p.pipe.release>.99,'troca de apoio');
  repeat({},60);
  repeat({pipeAxis:-1},30);
  const before=p.y;
  repeat({pipeSlide:true},22);
  checkPipe(p.y<before-1.05 && p.y>0,'deslize');
  repeat({pipeSlide:true},40);
  checkPipe(!p.pipe && p.grounded && p.y===0,'saída pelo chão');
  for(const run of [false,true]) {
    const q=attach();
    q.step({jump:true,run,fx:0,fz:1});
    for(let i=0;i<30;i++) q.step({});
    checkPipe(!q.pipe && q.z>a.z+(run?2.7:1.75),'salto de costas');
  }
  const q=attach();
  for(let i=0;i<120;i++) q.step({pipeAxis:1});
  q.step({jump:true,fx:1,fz:0,run:true});
  for(let i=0;i<65&&!q.pipe;i++) q.step({});
  checkPipe(q.pipe?.pipe===b,'transferência');
}
{
  const [a,b]=pipes;
  const p=Object.assign(new Player(),{x:(a.x+b.x)/2,z:a.z,y:6.4,grounded:false,velocity:5.65});
  for(let i=0;i<30;i++) {
    p.step({});
    if(p.y+p.height>a.top+.336) throw Error('Atravessou a travessa do duto');
  }
}
{
  const a=pipes[0],p=Object.assign(new Player(),{x:a.x,z:a.z+.49});
  p.step({jump:true});
  for(let i=0;i<80;i++) p.step({fx:1,fz:0,pipeAxis:1,run:true});
  if(p.y>.06 || p.pipe.release<.98) throw Error('Subiu com apenas uma mão');
  let pauses=0;
  for(let i=0;i<900;i++) {
    const g=p.pipe;
    p.step({fx:-g.nx,fz:-g.nz,pipeOrbit:1});
    if(!g.delta) pauses++;
    if(Math.abs(g.delta)>.014) throw Error('Giro brusco');
    if(Math.abs(Math.hypot(p.x-a.x,p.z-a.z)-.485)>1e-6) throw Error('Órbita instável');
  }
  if(pauses<165 || Math.abs(p.pipe.orbit-Math.PI*2)>1e-6) throw Error('Volta incompleta');
  const wall={x:a.x+.74,left:a.x+.69,right:a.x+.79,front:a.z+1,back:a.z-1,top:5,thickness:5,slope:0};
  pieces.push(wall);
  try {
    for(let i=0;i<480;i++) {
      p.step({pipeOrbit:1});
      if(p.x>a.x+.371) throw Error('Giro atravessou parede');
    }
  } finally { pieces.pop(); }
}

// A ordem dos acessórios do lobby não define quais malhas se movem.
import {pieceMeshes} from './room.js';
import {bulkhead} from './doors.js';
{
  const scene=new Three.Scene(),extra=new Three.Mesh();
  for(const {x,z,leaves} of gates) {
    const meshes=leaves.map(p=>{
      const mesh=new Three.Mesh();
      pieceMeshes.set(p,mesh);
      return mesh;
    });
    const {doors}=bulkhead(scene,[extra,meshes[1],meshes[0]],x,z,leaves);
    if(extra.children.length || doors.some(({mesh},i)=>mesh!==meshes[i] || mesh.children.length!==2))
      throw Error('Moldura do portão presa à peça errada');
    for(const p of leaves) pieceMeshes.delete(p);
  }
}

// Segundo andar: o volume elevado é fechado e os dois lances dão no mesmo piso.
import {postDesk,warehouseHeight,blankZ,hallColumns,hallHeight,upperDeck,upperColumns} from './room.js';
{
  const center=blankZ+4;
  const {start,inner,level,edge,mid,landing}=upperDeck;
  const columns=pieces.filter(p=>p.taper && Math.abs(p.front-center)<10);
  if(columns.length!==6 || upperColumns.length!==6 || columns.some(p=>p.x===-3))
    throw Error('Segundo par de pilares não removido');
  for(const c of hallColumns.filter(c=>c.x!==-3)) {
    const base=c.x>edge?level:0;
    if(!columns.some(p=>p.x===c.x && p.wallSide===c.side && p.taper===c.base &&
      p.depth===c.top && p.width===c.width && p.top===hallHeight && Math.abs(p.thickness+base-hallHeight)<1e-6))
      throw Error('Perfil do pilar divergente');
  }
  for(const side of [-1,1]) {
    for(const run of [false,true]) {
      const p=Object.assign(new Player(),{x:start-2,z:center+side*6});
      for(const x of [1,-1]) {
        for(let i=0;i<800 && (x>0?p.x<edge+2:p.x>start-2);i++) {
          p.step({x,fx:x,fz:0,run});
          if(p.x>mid+.33 && p.x<mid+landing-.33 && Math.abs(p.y-level/2)>.001) throw Error('Descanso desnivelado');
          if(!p.grounded || p.impact) throw Error('Descontinuidade na escada lateral');
        }
        if(Math.abs(p.y-(x>0?level:0))>.001) throw Error('Altura da escada lateral');
      }
    }
    // Saltar rente ao espelho, no descanso e no segundo lance.
    for(const [takeoff,sprint] of [[start+.2,-1],[start+3,0],[mid+1,1.8],[mid+landing+.2,3.3]]) {
      const runner=Object.assign(new Player(),{x:start-2,z:center+side*6});
      let jumped=false;
      for(let i=0;i<810 && runner.x<edge+1;i++) {
        const before=runner.x,jump=!jumped && before>=takeoff;
        jumped ||= jump;
        runner.sprintTime=Math.max(0,sprint);
        runner.step({x:1,fx:1,fz:0,run:sprint>=0,jump,grab:true});
        if(runner.impact || runner.x<=before) throw Error('Salto travado na escada lateral '+before);
      }
      if(runner.x<edge+1) throw Error('Subida incompleta');
    }
    const p=Object.assign(new Player(),{x:edge+2,z:center+side*(inner-.1),y:level});
    for(let i=0;i<130;i++) p.step({x:-1});
    if(p.x<edge || p.y!==level) throw Error('Queda na quina do guarda-corpo');
    for(const run of [false,true]) {
      for(const [x,y] of [[start+3,.96],[mid+landing/2,level/2],[start+13,3.04]]) {
        const q=Object.assign(new Player(),{x,z:center+side*(inner+.38),y});
        for(let i=0;i<65;i++) q.step({jump:i===0,z:-side,run,fz:-side,grab:true});
        if(Math.abs(q.z-center)>=inner-.32 || q.impact) throw Error('Salto sobre corrimão '+x);
      }
      const r=Object.assign(new Player(),{x:edge+.38,z:center,y:level});
      for(let i=0;i<65;i++) r.step({jump:i===0,x:-1,fx:-1,fz:0,grab:true,run});
      if(r.x>=edge-.32 || r.impact) throw Error('Salto sobre guarda-corpo');
    }
    const q=Object.assign(new Player(),{x:mid+landing/2,z:center+side*6,y:level/2});
    for(let i=0;i<130;i++) q.step({z:-side});
    if(Math.abs(q.z-center)<inner || !q.grounded) throw Error('Corrimão lateral atravessado');
    q.tryGrab(0,-side);
    if(!q.climb?.piece.handrail) throw Error('Apoio no corrimão');
  }
  const p=Object.assign(new Player(),{x:start,z:center});
  for(let i=0;i<650;i++) p.step({x:1});
  if(p.x>postDesk.front || p.x<postDesk.front-.4 || p.y!==0) throw Error('Frente do balcão');
}

import {climbAudio} from './climb-audio.js';
{
  const sounds=[],listen=climbAudio(kind=>sounds.push(kind));
  const p=Object.assign(new Player(),{x:pipes[0].x,z:pipes[0].z+.49});
  function move(input,n) {
    for(let i=0;i<n;i++) {
      const y=p.y;
      p.step(input);
      listen(p,p.y-y);
    }
  }
  move({jump:true},1);
  move({},120);
  if(sounds.join()!=='railCatch') throw Error('Som repetido no duto');
  move({pipeAxis:1},150);
  if(sounds.filter(s=>s==='railGrip').length!==5) throw Error('Ritmo das pegadas');
  move({pipeSlide:true},40);
  if(!sounds.includes('railSlip')) throw Error('Atrito no duto');
  const climb={t:0};
  for(let i=0;i<100;i++){climb.t=i/100;listen({climb},0);}
  if(sounds.slice(-3).join()!=='ledgeGrip,pullUp,ledgeGrip') throw Error('Apoios da escalada');
}

import {securityCycle,scanX,scanRadius} from './security.js';
import {arrivalSides,shutter,shutterHeight} from './room.js';
for(const side of arrivalSides){
  const events=[];
  const cycle=securityCycle(side,e=>events.push(e),()=>{},()=>{});
  const p={x:scanX,y:upperDeck.level,z:blankZ+4};
  cycle.shoot();
  cycle.shoot();
  if(events.join()!=='cameraBreak') throw Error('Explosão da câmera');
  events.length=0;
  cycle.step(p,5);
  if(events.length || shutter.top!==p.y+2*shutterHeight) throw Error('Câmera destruída detectou jogador');
  cycle.reset();
  cycle.step({...p,x:scanX-scanRadius-1},tick);
  if(events.pop()!=='servo') throw Error('Motor da câmera');
  cycle.step({...p,x:scanX-scanRadius+.2},tick);
  cycle.shoot();
  for(let i=0;i<800;i++){
    cycle.step(p,tick);
    if(i*tick<5 && events.includes("deploy")) throw Error("Resposta instantânea da câmera");
  }
  if(events.join()!=='detect,cameraBreak,slam,deploy' || shutter.top!==p.y+shutterHeight ||
    liftStops[liftFloors.indexOf(blankZ-side)].top!==-1) throw Error('Trava ou reforços do armazém');
  cycle.reset();
}
{
  const center=blankZ+4;
  const inside=pieces.filter(p=>p.left>37.2 && p.right<77.01 &&
    p.back>=center-14.001 && p.front<=center+14.001 && p.top>upperDeck.level+.001);
  if(inside.filter(p=>p.top===warehouseHeight).length!==6)
    throw Error('Pilares da sala de espera');
  for(const z of [-7.8,0,10]){
    const p=Object.assign(new Player(),{x:40,y:upperDeck.level,z:center+z});
    for(let i=0;i<800 && p.x<71;i++){
      p.step({x:1,fx:1,fz:0,run:true});
      if(!p.grounded || p.impact || Math.abs(p.y-upperDeck.level)>.001) throw Error('Piso interrompido');
    }
    if(p.x<71) throw Error('Obstáculo na sala de espera');
    if(z===0){
      for(let i=0;i<90 && !p.impact;i++) p.step({x:1,fx:1,fz:0,run:true});
      if(p.x>72.25 || p.x<71.7) throw Error('Colisão do balcão curvo');
    }
  }
}
{
  const p=Object.assign(new Player(),{x:-16,z:blankZ+4,eye:1.53});
  const screen=new Three.Mesh(new Three.BoxGeometry(.2,8,16));
  screen.position.set(1,4,blankZ+4);
  screen.updateMatrixWorld();
  const squad=createGuards(new Three.Scene(),[screen],p,{side:arrivalSides[0]});
  const posts=squad.agents.filter(g=>!g.dormant && !g.clerk);
  const clerk=squad.agents.find(g=>g.clerk);
  if(!clerk?.disarmed || clerk.sit!==1 || clerk.gun.visible || clerk.rounds)throw Error("Funcionário do átrio");
  const desk=posts.find(g=>!g.rifle);
  if(posts.length!==3 || desk.sleeping || posts.filter(g=>g.rifle && g.home.y===upperDeck.level).length!==2) throw Error('Postos do segundo andar');
  let shots=0,high=0;
  for(let i=0;i<3/tick;i++){
    squad.update(tick,i*tick,100,(a,b,c,d,e,f,rifle)=>{if(!rifle) shots++;});
    high=Math.max(high,desk.root.position.y);
  }
  if(!shots || high>0 || !desk.root.position.equals(desk.home)) throw Error('Salto prematuro');
  p.x=-80;
  for(let i=0;i<2/tick;i++){
    squad.update(tick,3+i*tick,100,()=>{});
    high=Math.max(high,desk.root.position.y);
  }
  const sentries=posts.filter(g=>g.rifle);
  if(sentries.some(g=>!g.root.position.equals(g.home))) throw Error('Abandono do posto');
  squad.hearShot(new Three.Vector3(-22,1.5,blankZ+4));
  for(let i=0;i<13/tick;i++){
    squad.update(tick,5+i*tick,100,()=>{});
    for(const g of sentries){
      const {x,z}=g.root.position;
      if(x>upperDeck.start && x<upperDeck.edge && Math.abs(z-blankZ-4)<=upperDeck.inner)
        throw Error('Sentinela atravessou o corrimão');
    }
  }
  if(sentries.some(g=>Math.abs(g.root.position.x+22)>2 || g.root.position.y!==0)) throw Error('Investigação do disparo');
  if(!shots || high<1 || desk.root.position.x>=postDesk.front || desk.root.position.y!==0 ||
    squad.agents.filter(g=>g.dormant).length!==2) throw Error('Salto do guarda');
  squad.deploy();
  if(squad.agents.some(g=>g.dormant)) throw Error('Reforço da câmera');
}
{
  const scene=new Three.Scene(), impacts=guardImpacts(scene), p=new Player();
  const squad=createGuards(scene,[],p,{side:arrivalSides[0]});
  squad.deploy();
  const [stairs,lower,desk,left,right]=squad.agents;
  const center=blankZ+4;
  stairs.root.position.set(upperDeck.mid+1.5,upperDeck.level/2,center+6);
  lower.root.position.set(-21,0,center);
  const floors=[upperDeck.level/2,0,0,upperDeck.level,upperDeck.level,upperDeck.level];
  for(const g of squad.agents){
    const point=g.head.getWorldPosition(new Three.Vector3());
    const dir=new Three.Vector3(-1,0,0);
    if(g===right || g===lower) impacts.hit(g,{object:g.head,point},dir);
    else impacts.knockout(g,dir,point);
    if(g.hp) throw Error('Queda não iniciada');
  }
  for(let i=0;i<120;i++) impacts.update(1/30,p);
  for(const [i,g] of squad.agents.entries()){
    const y=g.pelvis.getWorldPosition(new Three.Vector3()).y;
    if(!(y>=floors[i] && y<=floors[i]+(g===desk?1.35:.65)))
      throw Error('Queda no segundo andar '+i+' altura '+y);
  }
}

for(const x of [-1,1]) for(const run of [false,true]){
  const p=Object.assign(new Player(),{x:x>0?68:75.6,y:upperDeck.level,z:blankZ+4});
  let jumped=false;
  for(let i=0;i<260;i++){
    const jump=!jumped && (x>0?p.x>=71.45:p.x<=73.99);
    jumped ||= jump;
    p.step({x,fx:x,fz:0,run,jump});
    if(p.impact) throw Error('Impacto ao saltar o balcão');
    if(x>0?p.x>73.6:p.x<71.8) break;
  }
  if(x>0?p.x<=73.6:p.x>=71.8) throw Error('Salto bloqueado no balcão');
}
import {rollingChair} from './chair.js';
import {chairParts} from './room.js';
{
  const model=new Three.Group(),chair=rollingChair(model);
  const p=Object.assign(new Player(),{x:74.4,z:blankZ+4.83,y:upperDeck.level});
  const input={x:1,z:0,fx:1,fz:0,run:true};
  for(let i=0;i<60;i++){chair.push(p,input,tick);p.step(input);}
  if(model.position.x<76 || model.position.x>76.55 || Math.abs(model.rotation.y+Math.PI/2)<.1 ||
     chairParts[0].x!==model.position.x) throw Error('Rodízios, giro ou colisão da cadeira');
  for(let i=0;i<600;i++) chair.push(p,{x:0,z:0},tick);
  const rest=model.rotation.y;
  chair.push(p,{x:0,z:0},tick);
  if(rest!==model.rotation.y) throw Error('Cadeira não parou');
  chair.reset();
  if(chairParts[0].x!==75.68) throw Error('Cadeira fora do ponto inicial');
}
{
  const squad=createGuards(new Three.Scene(),[],new Player(),{side:arrivalSides[0]});
  const g=squad.agents.findLast(a=>a.rifle);
  const point=g.home.clone();
  squad.hearShot(point,true);
  if(squad.agents.some(a=>a.searching || a.inquiry)) throw Error('Silenciador denunciou jogador');
  squad.hearShot(point);
  point.x=11;
  squad.hearShot(point);
  if(g.inquiry.at(-1)[0]!==11 || g.memory.last.x!==11) throw Error('Origem anterior do disparo');
}
for(const count of [1,3,4,7]){
  const p=new Player(),squad=createGuards(new Three.Scene(),[],p,'hall');
  const door=hallDoors[1], saved={...door},x=door.x+.66;
  const group=squad.agents.filter(g=>g.reserve).slice(0,count);
  for(const [i,g] of group.entries()){
    g.root.position.set(x+i*.34,0,door.z+4+i*.6);
    g.dormant=false;
    g.searching=true;
  }
  const point=new Three.Vector3(x,1.5,door.z-4);
  const step=()=>{
    squad.team.tick(1/30);
    for(const g of group) squad.team.route(g,1/30,1);
    pushLeaf(door,p,1/30);
  };
  squad.team.investigate(point);
  for(let i=0;i<240;i++) step();
  const held=group.filter(g=>g.root.position.z>door.z);
  if(held.length!==Math.max(0,Math.min(count-3,Math.floor(count/2)))) throw Error('Divisão da equipe '+count+' '+held.length);
  squad.hearShot(point);
  for(let i=0;i<150;i++) step();
  if(group.some(g=>g.root.position.z>=door.z)) throw Error('Cobertura não reagiu ao novo tiro');
  Object.assign(door,saved);
}
for(const n of [0,1,3]){
  const player=Object.assign(new Player(),{x:-90,z:hallZ+4});
  const squad=createGuards(new Three.Scene(),[],player,'hall');
  const group=squad.agents.filter(g=>g.reserve).slice(0,3);
  const body=squad.agents[0];
  body.hp=0;
  for(const other of squad.agents.slice(1,5)) other.dormant=true;
  body.root.position.set(0,0,hallZ+4);
  for(const [i,g] of group.entries()){
    g.dormant=false;
    g.rifle=i>=n;
    g.root.position.set(5,0,hallZ+4+i*.6);
    g.root.rotation.y=Math.PI/2;
  }
  const inspectors=new Set();
  for(let i=0;i<75;i++){
    squad.update(1/30,i/30,true,()=>{});
    for(const g of group) if(g.duck>.45) inspectors.add(g);
  }
  if(inspectors.size!==Math.min(1,n) || [...inspectors].some(g=>g.rifle) || group.some(g=>!g.searching))
    throw Error('Inspeção de corpo '+n+' '+inspectors.size);
}
{
  let rolls=0;
  const chair=rollingChair(new Three.Group(),()=>rolls++);
  for(const offset of [0,.18,-.18]){
    chair.reset();
    const p=Object.assign(new Player(),{x:74.48,z:blankZ+4.95+offset,y:upperDeck.level});
    for(let i=0;i<1200;i++){
      const input={x:Math.sign(chairParts[0].x-p.x),z:0,fx:1,fz:0,run:true,jump:i%99===22};
      chair.push(p,input,tick);
      p.step(input);
      if(!(p.y>=upperDeck.level-1e-5))throw Error('Queda pelo piso durante salto na cadeira');
    }
  }
  if(!rolls)throw Error('Rodízios sem som');
}

// A queda não depende da rotina que estava ativa antes do impacto.
{
  const scene=new Three.Scene(),player=new Player();
  const squad=createGuards(scene,[],player,{side:3.25});
  const g=squad.agents.find(a=>a.clerk);
  const impacts=guardImpacts(scene),leg=g.limbs[0].thigh;
  impacts.hit(g,{object:leg,point:leg.getWorldPosition(new Three.Vector3())},new Three.Vector3(1,0,0));
  for(let i=0;i<40;i++)squad.update(1/60,i/60,false,()=>{throw Error('Disparo rendido')});
  if(g.crawl!==1 || !g.disarmed || !g.hp || g.sit)throw Error('Queda do funcionário');
}
{
  const scene=new Three.Scene(),effects=bloodTrails(scene);
  const root=new Three.Group(),z=blankZ+4;
  root.position.set(20,upperDeck.level+.3,z);
  effects.pool({root},false);
  effects.update(2);
  const matrix=new Three.Matrix4();
  scene.children[1].getMatrixAt(0,matrix);
  if(Math.abs(matrix.elements[13]-upperDeck.level-.009)>.002)throw Error('Poça no patamar');
  effects.collide(root.position,new Three.Vector3(20,upperDeck.level-.2,z),.03);
  if(!scene.children[0].count)throw Error('Respingo atravessou o patamar');
}
{
  const shots=projectiles(new Three.Scene(),[],new Player());
  let distance=0;
  shots.launch(new Three.Vector3(),new Three.Vector3(1,0,0),0,false,ray=>{
    distance=ray.ray.origin.x+ray.far;
  });
  shots.step(.01);
  if(distance<5 || distance>6)throw Error('Tempo de voo da pistola');
}

for(const run of [false,true]){
  const p=Object.assign(new Player(),{x:38.7,y:upperDeck.level,z:blankZ+4});
  for(let i=0;i<480 && p.z>blankZ+4+gallery.z;i++)p.step({z:-1});
  for(let i=0;i<700 && p.x<gallery.door;i++)p.step({x:1,run});
  if(p.x<gallery.door || Math.abs(p.y-gallery.y)>.01)throw Error('Acesso à varanda de serviço');
  for(let i=0;i<480 && p.z>blankZ+4-22;i++)p.step({z:-1,run});
  if(!(p.z<=blankZ+4-22 && Math.abs(p.y-gallery.y)<.01))throw Error('Corredor de serviço');
}

// Um bloqueio distante e sem dimensões não pode capturar o salto com W.
{
  const stop={x:0,left:-1.4,right:1.4,front:atriumZ-34.81,back:atriumZ-34.99,
    top:2.7,thickness:2.7,slope:0};
  pieces.push(stop);
  try {
    for(const run of [false,true]) for(const delay of [0,36,180]) {
      const p=new Player();
      for(let i=0;i<delay+135;i++) {
        p.step({z:-1,run,grab:true,jump:i===delay});
        if(!Number.isFinite(p.x+p.y+p.z+p.eye) || p.climb?.piece===stop)
          throw Error('Salto capturado por bloqueio distante');
      }
    }
  } finally { pieces.pop(); }
}
