import {relaxedHand} from './gloves.js';
import {nearAim} from './interaction.js';
import {projectiles} from './ballistics.js';
import {Handling} from './handling.js';
import * as T from '../novo-jogo/vendor/three.module.js';
import {bench,hallCenter,blankZ,upperDeck} from './room.js';
import {box,group,pistol,carbine,suppressor,rifleMagazine,magazine,capacity,glove,sleeve,connectArm} from './pistol.js';

const V=T.Vector3, ease=T.MathUtils.smoothstep;
function groundPistol(root,suppressed) {
  const gun=pistol(root);
  if(suppressed) suppressor(gun.root).position.set(0,.021,-.196);
}

function pickup(root,gun,card=false) {
  const white=new T.MeshBasicMaterial({color:0xffffff,side:T.BackSide});
  const parts=[],outline=group(root);
  root.traverse(m=>{if(m.isMesh) parts.push(m);});
  root.updateMatrixWorld(true);
  const inverse=root.matrixWorld.clone().invert();
  for(const part of parts) {
    const shell=new T.Mesh(part.geometry,white);
    shell.applyMatrix4(inverse.clone().multiply(part.matrixWorld));
    part.geometry.computeBoundingBox();
    const size=part.geometry.boundingBox.getSize(new V());
    for(const axis of ['x','y','z']) shell.scale[axis]+=.009/size[axis];
    outline.add(shell);
  }
  outline.visible=false;
  return {root,gun,card,parts,outline};
}

function keyModel(root){
  const brass=0xd79c41;
  const ring=new T.Mesh(new T.TorusGeometry(.039,.009,8,24),new T.MeshStandardMaterial({color:brass,metalness:.4}));
  ring.rotation.x=Math.PI/2;
  root.add(ring);
  box(root,brass,.16,.014,.025,.11,0,0);
  for(const u of [.112,.147,.181])box(root,brass,.016,.012,.022,u,0,.021);
}

export function accessCard(root,type='white') {
  const blue=type==='blue',employee=type==='employee';
  const profile=new T.Shape();
  for(const [x,y,start] of [[.083,.048,0],[-.083,.048,1],[-.083,-.048,2],[.083,-.048,3]])
    profile.absarc(x,y,.011,start*Math.PI/2,(start+1)*Math.PI/2);
  const plastic=new T.ExtrudeGeometry(profile,{depth:.006,curveSegments:5,
    bevelSegments:2,bevelThickness:.001,bevelSize:.001});
  plastic.translate(0,0,-.003).rotateX(-Math.PI/2);
  root.add(new T.Mesh(plastic,new T.MeshStandardMaterial({color:blue?0x175ac7:0xfff6dd,roughness:.42})));
  box(root,blue?0x09285d:0x123039,.188,.002,.03,0,.005,-.033);
  box(root,blue?0x70c7ff:employee?0xffc500:0x00cbb6,.036,.002,.118,-.063,.007,0);
  box(root,0xe9ad38,.034,.002,.026,-.02,.005,.019);
  for(let i=0;i<9;i++) box(root,blue?0xbde3ff:0x123039,.003,.002,.028,.02+i*.007,.005,.022);
}

function workbench(scene) {
  const {x,y,z}=bench;
  box(scene,0x223244,1.7,.012,.72,x,y+.006,z);
  for(const side of [-1,1]) box(scene,0x36b7af,1.64,.004,.009,x,y+.014,z+side*.33);
  const items=[];
  for(let i=0;i<4;i++) {
    const root=group(scene),gun=i===0;
    root.position.set(x+(gun?-.35:(i-1)*.29),y+(gun?.062:.05),z);
    root.rotation.set(0,Math.PI/2,Math.PI/2,'YXZ');
    root.scale.setScalar(1.65);
    if(gun) pistol(root);
    else magazine(root);
    items.push(pickup(root,gun));
  }
  for(let i=0;i<2;i++) {
    const root=group(scene);
    rifleMagazine(root).fill(24);
    root.position.set(x-.46+i*.24,y+.044,z-.215);
    root.rotation.z=Math.PI/2;
    items.push({...pickup(root,false),rifleMag:true});
  }
  const testGun=group(scene);
  carbine(testGun);
  testGun.position.set(x+.24,y+.065,z+.205);
  testGun.rotation.set(0,-Math.PI/2,Math.PI/2,'YXZ');
  items.push({...pickup(testGun,true),rifle:true,rounds:24});
  const accessory=suppressor(scene);
  accessory.scale.setScalar(1.65);
  accessory.rotation.y=Math.PI/2;
  accessory.position.set(x-.28,y+.052,z+.225);
  items.push({...pickup(accessory,false),suppressor:true});
  return items;
}

export function createWeapon(scene,camera,solids,player,burst,wing,lobby,bar) {
  const shots=projectiles(scene,solids,player);
  const blast=new T.PointLight(0xffbf79,0,4);
  scene.add(blast);
  const items=workbench(lobby),dot=document.querySelector('i');
  const melee=new T.Raycaster(undefined,undefined,0,1.65);
  const ray=new T.Raycaster(),center=new T.Vector2(),marks=[];
  const markGeometry=new T.CircleGeometry(.026,12);
  const markMaterial=new T.MeshBasicMaterial({color:0x27303a});
  const view=new T.Scene(),lens=new T.PerspectiveCamera(64,1,.01,3);
  const light=new T.DirectionalLight(0xfff6e6,2);
  light.position.set(-3,5,2);
  view.add(light,new T.HemisphereLight(0xeaf6ff,0x909cb5,2));
  const rig=group(view);
  const grip=group(rig),gun=pistol(grip),mag=magazine(rig);
  const longGun=carbine(grip),longMag=rifleMagazine(rig);
  longGun.mag.visible=false;
  let pass=false,punch=0,automatic=false,nextHand=-1,hand=-1,queued=false;
  const silencer=suppressor(gun.root);
  silencer.position.set(0,.021,-.196);
  let loose=0,suppressed=false;
  const looseView=suppressor(grip);
  looseView.position.set(-.025,-.075,.055);
  const keyView=group(grip);
  keyModel(keyView);
  keyView.position.set(-.012,-.012,-.036);
  keyView.rotation.set(1.14,2.5,0);
  const cardView=group(grip);
  const variants=['white','employee','blue'].map(type=>{
    const model=group(cardView);
    accessCard(model,type);
    return {type,model};
  });
  cardView.rotation.x=1.22;
  cardView.position.set(-.056,-.013,-.035);
  const right=glove(grip,1),left=glove(rig,-1);
  // Recolhe o polegar que normalmente envolve o cabo, sem deformar o punho.
  const palmMesh=right.children[0],shape=palmMesh.geometry.clone();
  const closed=shape.clone(),vertices=closed.attributes.position;
  for(let i=0;i<vertices.count;i++) {
    const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i);
    const weight=1-T.MathUtils.smoothstep(x,-.031,.017);
    vertices.setXYZ(i,x+.041*weight,y-.013*weight,z-.034*weight);
  }
  closed.computeVertexNormals();
  shape.morphAttributes.position=[vertices];
  shape.morphAttributes.normal=[closed.attributes.normal];
  palmMesh.geometry=shape;
  palmMesh.updateMorphTargets();
  const free=[relaxedHand(rig,-1),relaxedHand(rig,1)];
  const arms=[sleeve(view),sleeve(view)];
  const flash=new T.PointLight(0xffbf72,0,1.4);
  flash.position.set(0,.02,-.25);
  grip.add(flash);
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d');
  const glow=ctx.createRadialGradient(64,64,0,64,64,64);
  glow.addColorStop(0,'#ffffff');
  glow.addColorStop(.18,'#fff3a3');
  glow.addColorStop(.42,'#ff9d27b0');
  glow.addColorStop(1,'#ff742000');
  ctx.fillStyle=glow;
  ctx.fillRect(0,0,128,128);
  const spark=new T.Sprite(new T.SpriteMaterial({
    map:new T.CanvasTexture(canvas),depthWrite:false,transparent:true
  }));
  let firstFlash=false;
  flash.add(spark);
  let diameter=18;
  let armed=false,aim=false,rounds=0,selected=null;
  let handYaw=0,handPitch=0,yawRate=0,pitchRate=0;
  let action='',time=0,lift=0,ads=0,turn=0,lastYaw=null;
  const spare=[],rifleSpare=[];
  let amplitude=0,lastFoot=0;
  const shock=new T.Vector3(),speed=new T.Vector3();
  const sightOffset=new T.Vector2();
  let handling=new Handling();
  const busy=()=>player.pipe||bar.drink.active||player.impact||player.climb||player.onWall;
  let held=null,cards=[],hasKey=false;
  const badgePoint=new V();
  let badge;
  function syncBadge(){
    const clerk=wing.clerk;
    if(badge && badge.owner!==clerk){
      items.splice(items.indexOf(badge),1);
      badge=null;
    }
    if(!clerk || clerk.badgeTaken || badge)return;
    for(const side of [-1,1]){
      const strap=box(clerk.coat,0x184586,.018,.306,.014,side*.062,1.362,-.196);
      strap.rotation.z=-side*.35;
    }
    box(clerk.coat,0x909ba1,.034,.046,.022,0,1.197,-.204);
    const root=group(clerk.coat);
    root.position.set(0,1.12,-.208);
    root.rotation.x=-Math.PI/2;
    accessCard(root,'blue');
    badge={...pickup(root,false,true),type:'blue',owner:clerk};
    items.push(badge);
  }
  function employeeSpare(){
    if(cards.includes('employee') || items.some(i=>i.spareBadge))return;
    const root=group(scene);
    accessCard(root,'employee');
    root.position.set(72.66,upperDeck.level+.98,blankZ+4.45);
    root.rotation.y=.38;
    items.push({...pickup(root,false,true),type:'employee',spareBadge:true});
  }
  function placeCredentials(x,y,z){
    const key=group(lobby);
    for(const [i,type] of ['white','employee','blue'].entries()){
      const card=group(lobby);
      card.position.set(x-.09+i*.285,y,z);
      accessCard(card,type);
      items.push({...pickup(card,false,true),type,lobbyCard:true});
    }
    key.position.set(x-.57,y,z);

    keyModel(key);
    items.push({...pickup(key,false),key:true});
  }
  // Uma única lista para o jogador e os guardas. Só entram armas já assentadas.
  wing.groundGuns=()=>items.filter(i=>i.gun && (i.source?i.source.available:i.rounds>0));
  wing.takeGun=item=>{
    const index=items.indexOf(item);
    if(index<0) return false;
    if(item.source) {
      item.source.available=false;
      item.source.item=null;
    }
    items.splice(index,1);
    item.root.removeFromParent();
    if(selected===item) selected=null;
    return true;
  };
  const falling=[];
  const downRay=new T.Raycaster(),vertical=new V(0,-1,0);
  function toss(root,isGun) {
    camera.updateMatrixWorld();
    const dir=camera.getWorldDirection(new V());
    dir.y=0;
    dir.normalize();
    const origin=camera.position.clone();
    origin.y-=isGun?.15:.32;
    downRay.set(origin,dir);
    const clearance=downRay.intersectObjects(solids,false)[0]?.distance??2;
    origin.addScaledVector(dir,T.MathUtils.clamp(clearance-.26,0,isGun?.86:.56));
    fall(root,isGun?held:null,origin,camera.rotation.y+.7);
  }
  function fall(root,item,origin,yaw) {
    downRay.set(origin,vertical);
    const floor=downRay.intersectObjects(solids,false)[0];
    const end=floor?.point.clone()??new V(origin.x,0,origin.z);
    const normal=floor?floor.face.normal.clone().transformDirection(floor.object.matrixWorld):new V(0,1,0);
    end.addScaledVector(normal,item?.card ? .012 : item?.gun ? .064 : .042);
    root.position.copy(origin);
    root.rotation.set(.25,camera.rotation.y,.28);
    const target=new T.Quaternion().setFromUnitVectors(new V(0,1,0),normal)
      .multiply(new T.Quaternion().setFromEuler(new T.Euler(0,yaw,item?.card ? 0 : Math.PI/2,'YXZ')));
    if(!root.parent) scene.add(root);
    falling.push({root,end,target,start:root.quaternion.clone(),age:0,speed:1,item});
  }
  function gravity(dt) {
    while(wing.loot.length) {
      const {position,gun,card,rounds,suppressed,rifle,pass}=wing.loot.pop();
      const root=group(position.z< -170?scene:lobby);
      if(card) {
        accessCard(root,pass?'employee':'white');
      }
      else if(rifle) carbine(root);
      else {
        groundPistol(root,suppressed);
        root.scale.setScalar(1.65);
      }
      fall(root,{...pickup(root,gun,card),rounds,suppressed,rifle,pass},position,Math.random()*Math.PI*2);
    }
    for(let i=falling.length-1;i>=0;i--) {
      const f=falling[i];
      f.age+=dt;
      f.speed+=14*dt;
      f.root.position.y-=f.speed*dt;
      f.root.quaternion.slerpQuaternions(f.start,f.target,ease(f.age,0,.4));
      if(f.root.position.y<=f.end.y) {
        f.root.position.copy(f.end);
        f.root.quaternion.copy(f.target);
        if(f.item) items.push(f.item);
        falling.splice(i,1);
      }
    }
  }
  function syncPickups() {
    if(Math.abs(player.z-hallCenter)>=32) return;
    for(const slot of wing.pickups??[]) {
      if(slot.available && !slot.item) {
        const root=group(scene);
        groundPistol(root,slot.suppressed);
        root.scale.setScalar(1.4);
        root.rotation.set(slot.tilt??0,slot.yaw,Math.PI/2,"YXZ");
        root.position.set(slot.x,slot.y??.84,hallCenter+slot.z);
        slot.item=pickup(root,true);
        slot.item.suppressed=slot.suppressed;
        slot.item.source=slot;
        items.push(slot.item);
      } else if(!slot.available && slot.item) {
        slot.item.root.removeFromParent();
        items.splice(items.indexOf(slot.item),1);
        slot.item=null;
      }
    }
  }
  function select() {
    syncPickups();
    syncBadge();
    if(badge)badge.root.getWorldPosition(badgePoint);
    selected=null;
    if(!items.length) return;
    if(busy()) {
      for(const item of items) item.outline.visible=false;
      return;
    }
    const reach=2.45;
    let distance=reach;
    camera.updateMatrixWorld();
    ray.setFromCamera(center,camera);
    for(const item of items) {
      if((item.owner?badgePoint:item.root.position).distanceToSquared(camera.position)>12.25) continue;
      item.root.updateWorldMatrix(true,true);
      const hit=ray.intersectObjects(item.parts,false)[0];
      if(hit && hit.distance<distance) {
        distance=hit.distance;
        selected=item;
      }
    }
    if(selected && ray.intersectObjects(solids,false)[0]?.distance<distance) selected=null;
    // O acerto direto tem prioridade. A margem no cabo cobre os vãos do modelo.
    if(!selected) {
      let best=1;
      for(const item of items) {
        if(!item.root.visible) continue;
        const miss=nearAim(ray.ray,item.owner?badgePoint:item.root.position,reach,solids);
        if(miss>=best) continue;
        selected=item;
        best=miss;
      }
    }
    for(const item of items) item.outline.visible=item===selected;
    return selected;
  }
  const swipeDuration=.43;
  let swipe=swipeDuration;
  function swipeCard(){swipe=0;burst('swing');}
  let slot='empty',lastScroll=-Infinity;
  function equip(next) {
    automatic=false;
    swipe=swipeDuration;
    slot=next;
    armed=slot==='gun';
    aim=false;
    lift=ads=0;
    dot.classList.remove("aimed");
    dot.style.transform=dot.style.opacity="";
    dot.classList.toggle('armed',armed);
  }
  function cycle(direction) {
    if(busy() || punch || action || !direction || (Math.abs(direction)<50 && performance.now()-lastScroll<110)) return;
    const slots=['empty'];
    if(held) slots.push('gun');
    slots.push(...cards);
    if(hasKey) slots.push('key');
    if(loose) slots.push('suppressor');
    if(slots.length===1) return;
    lastScroll=performance.now();
    equip(slots[(slots.indexOf(slot)+Math.sign(direction)+slots.length)%slots.length]);
  }
  function release() {
    if(!!held.suppressed!==suppressed) {
      const root=group(scene);
      groundPistol(root,suppressed);
      root.scale.copy(held.root.scale);
      held=pickup(root,true);
    }
    held.suppressed=suppressed;
    held.rounds=rounds;
    held.outline.visible=false;
    toss(held.root,true);
    held=null;
    suppressed=false;
  }
  function fitSilencer() {
    if(!armed) equip('gun');
    action=suppressed?'detach':'attach';
    time=0;
  }
  function key(code) {
    if(busy()||action||(punch && code!=='KeyE')) return;
    if(code==='KeyE') {
      if(!select()) return;
      punch=0;
      queued=false;
      burst();
      if(selected.source) {
        selected.source.available=false;
        selected.source.item=null;
        selected.source=null;
      }
      selected.root.removeFromParent();
      items.splice(items.indexOf(selected),1);
      if(selected.suppressor) {
        loose++;
      }
      else if(selected.key){hasKey=true;if(!armed)equip('key');}
      else if(selected.card){
        const type=selected.type || (selected.pass?'employee':'white');
        if(!cards.includes(type))cards.push(type);
        pass ||= type==='employee';
        if(selected.owner){selected.owner.badgeTaken=true;badge=null;}
        if(!armed)equip(type);
      }
      else if(selected.gun) {

        if(held) release();
        held=selected;
        equip('gun');
        rounds=selected.rounds??capacity;
        suppressed=!!held.suppressed;
      } else if(selected.rifleMag) rifleSpare.push(24);
      else spare.push(capacity);
      selected=null;

    } else if(code==='KeyB' && held && !held.rifle && (suppressed || loose)) {
      fitSilencer();
    } else if(armed) {
      if(code==='KeyG') {
        release();
        equip('empty');
        handling=new Handling();

      }
      if(code==='KeyQ'||(code==='KeyR'&&Math.max(...(held.rifle?rifleSpare:spare))>rounds)) {
        action=code;
        time=0;
      }
    }
  }
  function strike() {
    if(busy() || action || wing.dead) return;
    if(punch) { queued=true;return; }
    hand=nextHand;
    nextHand=-hand;
    automatic=false;
    aim=false;
    punch=.39;
    burst('swing');
  }
  function fire() {
    if(wing.dead || busy() || action) return;
    if(slot==='empty') return strike();
    if(!armed) return;
    if(!rounds) return burst('dryFire');
    if(punch) return;
    if(held.rifle) automatic=true;
    if(held.rifle?handling.age<.088:handling.cooldown) return;

    wing.hearShot(camera.position,suppressed);
    burst(held.rifle?'rifle':suppressed?'suppressed':true,0,0,false,wing.echo(camera.position));
    firstFlash=true;
    rounds--;

    lift=Math.max(lift,.89);
    const spread=handling.shoot(ads)*Math.sqrt(Math.random())*(held.rifle?.62:1);
    if(!rounds) automatic=false;
    const angle=Math.random()*2*Math.PI;
    camera.updateMatrixWorld();
    ray.setFromCamera(new T.Vector2(Math.cos(angle)*spread/camera.aspect,Math.sin(angle)*spread).add(sightOffset),camera);
    const muzzle=camera.localToWorld(new V(.11*(1-ads),-.105,-.58));
    blast.position.copy(muzzle);
    blast.intensity=suppressed?0:held.rifle?15:9;
    shots.launch(ray.ray.origin,ray.ray.direction,0,held.rifle,resolve,muzzle);
  }
  function resolve(segment,hit,distance) {
    if(bar.hit(segment,distance) || wing.hit(segment,distance)) return true;
    if(!hit) return false;
    wing.impact(hit.point,hit.face.normal.clone().transformDirection(hit.object.matrixWorld));
    if(hit.object.userData.shootCamera){ hit.object.userData.shootCamera(); return true; }
    if(hit.object.userData.door) return false;
    const mark=marks.length<32?new T.Mesh(markGeometry,markMaterial):marks.shift();
    const normal=hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    scene.add(mark);
    mark.position.copy(hit.point).addScaledVector(normal,.003);
    mark.lookAt(mark.position.clone().add(normal));
    // A marca acompanha a folha quando a porta desliza.
    hit.object.userData.carrier?.attach(mark);
    marks.push(mark);
  }
  function update(dt,yaw,pitch) {
    blast.intensity*=Math.exp(-dt*38);
    shots.step(dt);
    // O braço mantém a orientação anterior e recupera o atraso com uma mola amortecida.
    // Solução analítica para não mudar a resposta com o FPS.
    const clamp=T.MathUtils.clamp;
    const dy=(handling.yaw??yaw)-yaw,dp=(handling.pitch??pitch)-pitch;
    handling.update(dt,yaw,pitch,player,ads);
    if(!armed && !player.pipe && player.speed>3.5 && !player.slide) {
      const w=11,decay=Math.exp(-w*dt);
      const x=clamp(handYaw+Math.atan2(Math.sin(dy),Math.cos(dy)),-.39,.39);
      const y=clamp(handPitch+dp,-.22,.22);
      const vx=yawRate+w*x,vy=pitchRate+w*y;
      handYaw=(x+vx*dt)*decay;
      handPitch=(y+vy*dt)*decay;
      yawRate=(yawRate-w*vx*dt)*decay;
      pitchRate=(pitchRate-w*vy*dt)*decay;
    } else handYaw=handPitch=yawRate=pitchRate=0;
    if(automatic && armed && held.rifle && !busy()) fire();
    if(punch>0) {
      if(punch>.24 && punch-dt<=.24 && !wing.dead && !busy()) {
        camera.updateMatrixWorld();
        melee.setFromCamera(center,camera);
        wing.hit(melee,melee.intersectObjects(solids,false)[0]?.distance??melee.far,true);
      }
      punch=Math.max(0,punch-dt);
      if(!punch && queued) {queued=false;strike();}
    }
    if(!armed||busy()) return;
    const {heat,twist}=handling,kick=handling.kick*(held.rifle?.29:1);
    camera.rotation.x+=kick*.033+heat*heat*(held.rifle?.011:.043);
    camera.rotation.y+=kick*twist*.24;
    camera.rotation.z+=kick*twist*.36;
  }
  function draw(renderer,dt,yaw,pitch,gait,holdingQ) {
    dot.classList.remove("aimed");
    syncPickups();
    gravity(dt);
    turn=T.MathUtils.clamp(turn*Math.exp(-4*dt)+yaw-(lastYaw??yaw),-1,1);
    lastYaw=yaw;
    if(busy()) {
      action='';
      lift=ads=0;
      return;
    }

    // Retirar, girar para conferir a janela lateral e encaixar de volta.
    const attaching=action==='attach',fitting=attaching || action==='detach';
    const reload=action==='KeyR',duration=fitting?1.12:reload?1.65:1.6;
    const eject=reload && !rounds && time<duration*.23 && time+dt>=duration*.23;
    if(reload && time<duration*.42 && time+dt>=duration*.42) {
      const stock=held.rifle?rifleSpare:spare;
      const i=stock.indexOf(Math.max(...stock));
      if(!rounds) rounds=stock.splice(i,1)[0];
      else [rounds,stock[i]]=[stock[i],rounds];
    }
    if(reload) {
      for(const point of [.18,.79]) {
        if(time<duration*point && time+dt>=duration*point) burst();
      }
      time+=dt;
    } else if(fitting) {
      const click=duration*(attaching?.76:.24);
      if(time<click && time+dt>=click) {
        loose+=attaching?-1:1;
        suppressed=attaching;
        burst();
      }
      time+=dt;
    } else if(action==='KeyQ') {
      // A mesma curva em sentido inverso permite soltar Q no meio do gesto.
      const next=holdingQ?Math.min(duration*.45,time+dt):Math.max(0,time-dt*1.25);
      if((time<duration*.19)!==(next<duration*.19)) burst();
      time=next;
      if(!holdingQ && !time) action='';
    }
    const t=action?Math.min(1,time/duration):0;
    const envelope=(a,b)=>ease(t,a,b)*ease(1-t,a,b);
    const inspect=fitting?0:envelope(0,.18),out=fitting?0:envelope(.16,.31);
    if(t===1) action='';

    const approach=(v,target)=>T.MathUtils.lerp(v,+target,1-Math.exp(-16*dt));
    const carrying=!armed && slot!=='empty';
    lift=approach(lift,armed || carrying);
    const {phase}=gait;
    const {glide,air,lagX,lagY,twist,age}=handling,kick=handling.kick*(armed && held.rifle?.29:1);
    const steps=player.slide?0:1-glide;
    const motion=gait.motion*steps,pace=gait.run*steps;
    if(armed) {
      const stride=18+motion*13+pace*31;
      const momentum=ease(player.speed,0,11);
      const targetDiameter=!player.grounded ? 66+16*momentum :
        player.slide ? 56+18*momentum : stride;
      diameter=approach(diameter,targetDiameter);
      dot.style.setProperty("--diameter",diameter.toFixed(1)+"px");
    }
    ads=approach(ads,armed&&aim&&!action&&!punch);
    if(armed) {
      const blend=ease(ads,0,.95);
      dot.style.transform="scale("+(1-.94*blend)+")";
      dot.style.opacity=String(1-ease(ads,.68,.94));
    }
    const down=ease(-pitch,.24,1.32);
    // O pulso acompanha a perna oposta com um pequeno atraso.
    const swing=-Math.cos(phase-.18)*gait.forward;
    function rest(side) {
      const edge=pace*ease(-side*turn,.05,.55)*(1-down);
      const reach=side*swing;
      const rise=side*Math.sin(phase-.42)*gait.forward;
      return new V(side*(.22+.13*edge+pace*(.065-.052*reach))+gait.lateral*.035*Math.sin(phase),
        -.59+.54*down+edge*.34+pace*(.099*reach+.04*rise-.036*Math.cos(2*phase-.85)),
        -.43-.09*down-reach*(.042+.095*pace));
    }

    // Movimento comum às duas mãos para manter o encaixe durante a corrida.
    const carry=inspect*pace*motion;
    rig.position.set(.017*carry*Math.sin(phase-.26),.012*carry*Math.cos(2*phase-.5),0);
    rig.rotation.set(.014*carry*Math.cos(2*phase),0,.055*carry*Math.sin(phase-.4));
    // O impacto varia a cada apoio, sem sorteios a cada quadro.
    const target=motion*Math.sqrt(pace)*(.62+.38*ease(player.speed,6.8,10.8));
    amplitude+=(target-amplitude)*(1-Math.exp(-9*dt));
    const foot=phase<Math.PI?1:-1;
    if(foot!==lastFoot && lastFoot && pace>.1 && player.grounded) {
      speed.x+=foot*(7+Math.random()*18);
      speed.y-=13+Math.random()*24;
      speed.z+=foot*(6+Math.random()*22);
    }
    lastFoot=foot;
    // Mola amortecida com um breve retorno depois de cada pisada.
    const decay=Math.exp(-13*dt),cos=Math.cos(27*dt),sin=Math.sin(27*dt);
    for(const axis of ['x','y','z']) {
      const x=shock[axis],v=speed[axis];
      shock[axis]=decay*(x*cos+(v+13*x)*sin/27);
      speed[axis]=decay*(v*cos-(898*x+13*v)*sin/27);
    }
    const shake=ads*amplitude*(1-inspect);
    const weight=(1-inspect)*(1-.55*ads)*(1-.85*ads*pace);
    const sway=motion*weight*Math.sin(phase-.24);
    const bounce=motion*weight*Math.cos(2*phase-.48);
    const side=gait.lateral*weight*steps;
    const service=reload?new V(Math.min(.19,camera.aspect*.145),.006,-.49):new V(Math.min(.31,camera.aspect*.175),.045,-.48);
    grip.position.copy(rest(1)).lerp(new V(.012,-.126,-.43),lift)
      .lerp(new V(.003135,-.055945,-.264),ads).lerp(service,inspect);
    grip.position.x+=lift*(sway*(.008+.014*pace)-side*.022);
    grip.position.y+=lift*(bounce*(.005+.009*pace)-.008*pace*(1-inspect)*(1-ads))+kick*.032;
    // Reserva cinco pixels entre a ponta do ferro e o centro do disparo.
    const gap=10/innerHeight;
    grip.position.y-=gap*.428/lens.projectionMatrix.elements[5]*ads;
    grip.position.z+=kick*.054+lift*pace*.012*bounce;
    grip.rotation.set((-.83+.64*down)*(1-lift)-.047*lift+.071*ads+.06*lift*(1-ads)*(1-inspect)+kick*.29-.045*pace*lift*(1-inspect)*(1-ads)
        +bounce*.023*lift+inspect*(reload?.23:.07),
      (.135-.116*ads-.22*(1-ads)*(1-inspect)+.027*sway+.06*side)*lift+inspect*(reload?.7:.85),
      (-.075*(1-ads)-.09*side+sway*(.026+.058*pace))*lift+inspect*(reload?-.54:-.08));
    const freedom=lift*(1-inspect)*(1-.68*ads);
    const drag=lift*(1-inspect)*(1-.08*ads);
    grip.position.x+=freedom*.045*glide-drag*.29*lagY;
    grip.position.y+=freedom*(-.028*glide+.024*air)+drag*.24*lagX;
    grip.position.z+=freedom*(.028*glide+.014*air);
    grip.rotation.x+=drag*lagX+freedom*(.16*air+.054*glide);
    grip.rotation.y+=drag*lagY+freedom*.092*glide+kick*twist;
    grip.rotation.z+=-freedom*.36*glide-drag*.46*lagY+kick*twist;
    // Inclina a empunhadura em torno da linha de mira, preservando a ponta.
    const carrySide=pace*lift*(1-inspect);
    const roll=lift*(1-inspect)*(.49-.43*ads);
    grip.rotation.z+=roll;
    grip.position.x+=.052*Math.sin(roll)*ads;
    grip.position.y+=.052*(1-Math.cos(roll));
    // O peso passa de um braço ao outro e o corpo sobe duas vezes por ciclo.
    const swingWidth=carrySide*(.051-.013*ads);
    const push=carrySide*Math.cos(2*phase-.85);
    grip.position.x+=swingWidth*Math.sin(phase-.53);
    grip.position.y-=push*(.033-.004*ads);
    grip.position.z+=push*.012;
    grip.rotation.x-=push*.042;
    const drift=shake*(.54*Math.sin(phase-.6)+shock.x);
    const rise=shake*(.27*Math.cos(2*phase-.4)+shock.y);
    grip.position.x+=.026*drift;
    grip.position.y+=.009*rise;
    grip.rotation.x+=.033*rise;
    grip.rotation.y-=.055*drift;
    grip.rotation.z+=.09*shake*(.48*Math.sin(phase-.85)+shock.z);
    const pump=pace*swing*(1-lift);
    // Em repouso, mínimo e anelar se fecham mais que o indicador.
    for(const hand of [left,right]) {
      const side=hand===right?1:-1;
      const relaxed=carrying && side<0 ? 1 : 1-lift;
      hand.userData.fingers.forEach((finger,i)=>{
        finger.rotation.x=-.09+i*.065+relaxed*(i-.9)*.094;
        finger.rotation.y=side*relaxed*(.07+i*.103);
        finger.scale.x=1;
        finger.scale.z=i===0 ? 1-.29*relaxed : 1;
      });
    }
    grip.rotation.x+=pump*.31;
    grip.rotation.z-=pump*.14;
    looseView.visible=slot==='suppressor';
    keyView.visible=slot==='key';
    cardView.visible=cards.includes(slot);
    for(const {type,model} of variants)model.visible=slot===type;
    if(carrying) {
      grip.position.x+=.105*lift;
      grip.rotation.y+=.24*lift;
    }
    const rifle=armed && held.rifle;
    gun.root.visible=armed && !rifle;
    longGun.root.visible=!!rifle;

    if(rifle) grip.position.z-=.075;
    flash.position.z=rifle?-.56:-.25;
    gun.slide.position.z=.045*(1-ease(age,.026,.095));
    const flashTime=firstFlash?Math.min(age,.025):age;
    firstFlash=false;
    // A mão e o acessório seguem o mesmo eixo local, inclusive durante a corrida.
    const progress=attaching?t:1-t;
    const present=fitting?envelope(0,.23):0;
    const reach=fitting?ease(progress,.07,.21)*(1-ease(progress,.77,.97)):0;
    const approachBarrel=fitting?1-ease(progress,.18,.46):0;
    const twistAngle=fitting ? 1.65*(ease(progress,.47,.60)+ease(progress,.64,.77)) : 0;
    grip.position.addScaledVector(new V(.105,.064,.105),present);
    grip.rotation.y+=1.12*present;
    grip.rotation.x+=.09*present;
    silencer.visible=fitting ? progress>.07 : suppressed;
    silencer.position.set(-.12*approachBarrel,.021-.48*approachBarrel,
      -.196-.095*approachBarrel-(fitting?.014*(1-ease(progress,.44,.77)):0));
    silencer.rotation.z=twistAngle;
    flash.visible=armed && !suppressed && flashTime<.065;
    flash.intensity=(rifle?7:5)*(1-ease(flashTime,.01,.065));
    spark.scale.set(.29,.25,1).multiplyScalar(1-ease(flashTime,.015,.065));
    const loaded=rifle?longMag:mag;
    loaded.fill(rounds);
    mag.root.visible=longMag.root.visible=false;
    const m=loaded.root;
    // Q mantém o topo dentro da empunhadura e segue o eixo do encaixe.
    const pull=reload ? .15*ease(t,.16,.29)*(1-ease(t,.66,.8)) : .106*out;
    if(rifle) m.position.set(0,-.044-pull*1.23,-.13-.15*pull);
    else m.position.set(0,-.098-pull,.018+.161*pull);
    m.position.applyQuaternion(grip.quaternion).add(grip.position);
    // Na troca, a mão busca o novo carregador abaixo do campo de visão.
    const emptyDrop=reload && !rounds && t>=.23;
    const pocket=reload ? ease(t,.24,.4)*(1-ease(t,.45,.64)) : 0;
    if(eject) {
      // Converte a saída do cabo da câmera da arma para a câmera do mundo.
      const empty=rifle?rifleMagazine(scene):magazine(scene);
      empty.fill(0);
      const origin=rig.localToWorld(m.position.clone());
      const ratio=Math.tan(camera.fov*Math.PI/360)/Math.tan(lens.fov*Math.PI/360);
      origin.x*=ratio;
      origin.y*=ratio;
      camera.localToWorld(origin);
      empty.root.scale.setScalar(ratio);
      fall(empty.root,null,origin,camera.rotation.y+.7);
      const drop=falling.at(-1);
      drop.start.copy(camera.quaternion).multiply(rig.quaternion).multiply(grip.quaternion);
      empty.root.quaternion.copy(drop.start);
      drop.speed=1.9;
    }
    m.visible=armed && !emptyDrop;
    m.position.lerp(new V(-.11,-.44,-.34),pocket);
    m.rotation.set(rifle?0:-.16,0,0);
    m.quaternion.premultiply(grip.quaternion);
    right.position.set(0,.016*lift,-.003*lift);
    left.position.copy(rest(-1)).lerp(new V(-.013,-.005,-.024).applyQuaternion(grip.quaternion).add(grip.position),lift)
      .lerp(m.position,inspect);
    if(reload) {
      // A palma acompanha a base do pente até o encaixe e volta ao cabo.
      left.position.addScaledVector(new V(-.004,.058,.003).applyQuaternion(grip.quaternion),inspect);
    } else left.position.y-=.009*inspect;
    left.quaternion.copy(grip.quaternion);
    left.rotateX(-.62*pump);
    left.rotateX(.28*lift);
    left.rotateY(.08*lift);
    left.rotateZ(-.16*lift);
    left.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(0,0,-.23)),inspect);
    if(reach) {
      const wrist=new T.Quaternion().setFromEuler(new T.Euler(Math.PI/2,0,
        -.48+.95*Math.sin(twistAngle*2),'ZXY'));
      const palm=new V(0,.09,.009).applyQuaternion(wrist)
        .add(silencer.position).add(new V(0,0,-.082))
        .applyQuaternion(grip.quaternion).add(grip.position);
      left.position.lerp(palm,reach);
      left.quaternion.slerp(wrist.premultiply(grip.quaternion),reach);
    }
    if(carrying) left.position.copy(rest(-1));
    if(rifle) {
      const hold=new T.Quaternion().setFromEuler(new T.Euler(.04,.04,1.39)).premultiply(grip.quaternion);
      const under=new V(-.038,-.062,-.295).applyQuaternion(grip.quaternion).add(grip.position);
      under.sub(new V(-.04,-.09,.016).applyQuaternion(hold));
      left.position.copy(under).lerp(m.position.clone().add(new V(0,.012,.012).applyQuaternion(grip.quaternion)),inspect);
      left.quaternion.copy(hold).slerp(grip.quaternion,inspect);
    }
    const jogging=pace*(1-lift)*(1-glide);
    palmMesh.morphTargetInfluences[0]=0;
    const running=!armed && !carrying && !punch && jogging>.04;
    // A câmera acompanha a inclinação sem trocar a pose nem separar mão e braço.
    const empty=!armed && !carrying && !punch;
    lens.rotation.x=empty && pitch>0 ? pitch*(1-lift) :
      running ? -Math.min(.85,-.68*pitch-.21*ease(-pitch,.85,1.56))*ease(jogging,.04,.55) : 0;
    left.visible=right.visible=!running;
    free.forEach((h,i)=>{
      h.visible=running;
      if(!running) return;
      const s=i*2-1;
      // O ombro lança o cotovelo para trás. Na volta o punho se recolhe junto ao peito.
      const fast=gait.fast||0;
      const beat=phase+(s<0?Math.PI:0);
      const swing=-Math.cos(beat-.07);
      const forward=.5+.5*swing;
      const rise=.5-.5*s*Math.cos(phase+.17);
      const angle=swing*(.86+.38*fast);
      const arc=Math.sin(beat);
      const tuck=Math.max(0,arc)*forward;
      h.position.set(s*(.325-.13*forward-.023*tuck),
        -.47+jogging*(.216*rise+.045*arc+.035*(1-Math.cos(angle))),
        -.213-(.222+.095*fast*(1-forward))*Math.sin(angle)+.082*tuck);
      h.position.y-=.40*gait.vault;
      h.rotation.set(.27+.46*rise+.13*arc,s*(.19+.18*forward+.1*tuck),s*.09*arc);
      h.position.x-=handYaw*.48*jogging;
      h.position.y+=handPitch*.42*jogging;
      h.rotation.y+=handYaw*jogging;
      h.rotation.x+=handPitch*jogging;
      h.rotation.z-=handYaw*.45*jogging;
      h.flex(phase,jogging);
    });
    let driveShoulder=0;
    if(punch) {
      const t=.39-punch,wind=ease(t,0,.064),drive=ease(t,.044,.154);
      const release=ease(t,.19,.39),pose=wind*(1-release);
      const extend=drive*(1-ease(t,.163,.315));
      driveShoulder=extend;
      // Os punhos partem da guarda, convergem no impacto e voltam em arco.
      const fist=hand<0?left:right;
      grip.position.lerp(new V(.24,-.47,-.25),ease(t,0,.09)*(1-release));
      grip.rotation.x-=pose*.84;
      if(hand>0) {
        palmMesh.morphTargetInfluences[0]=pose;
        right.position.set(0,.016*lift,-.003*lift);
        if(armed || carrying) {
          gun.root.visible=longGun.root.visible=m.visible=false;
          keyView.visible=cardView.visible=looseView.visible=false;
        }
        left.position.lerp(new V(-.19,-.17,-.35),pose);
      }
      const anchor=new V(hand*(.205-.26*extend+.04*Math.sin(extend*Math.PI)),
        -.17+.138*extend+.017*Math.sin(t*18),-.29-.30*extend);
      const rot=new T.Quaternion().setFromEuler(new T.Euler(-.21+.38*extend,hand*(.28-.23*extend),hand*(.71+.75*extend)));
      if(hand>0) {
        grip.position.lerp(anchor,pose);
        grip.quaternion.slerp(rot,pose);
      } else {
        fist.position.lerp(anchor,pose);
        fist.quaternion.slerp(rot,pose);
      }
      rig.rotation.y+=hand*.09*extend;
      rig.rotation.z+=hand*.048*extend;
      fist.userData.fingers.forEach((f,i)=>{
        f.rotation.x*=1-pose;
        f.rotation.y+=(hand*.12-f.rotation.y)*pose;
        f.scale.x=1-.39*pose;
        f.scale.z+=((i===0 && hand>0?.54:.73)-f.scale.z)*pose;
      });
    }
    // Move o mesmo punho que prende o cartão antes de resolver o cotovelo.
    cardView.rotation.x=1.22;
    if(swipe<swipeDuration){
      swipe=Math.min(swipeDuration,swipe+dt);
      const reach=ease(swipe,0,.155)*(1-ease(swipe,.275,swipeDuration));
      const sweep=ease(swipe,.14,.28);
      grip.position.lerp(new V(.30-.53*sweep,-.025-.035*sweep,-.56),reach);
      grip.rotation.z+=reach*(.44-.17*sweep);
      grip.rotation.y-=reach*(.15+.28*sweep);
      grip.rotation.x-=reach*.39;
      cardView.rotation.x-=reach*.75;
    }
    const twistBody=driveShoulder*hand-.52*(running?jogging:0)*Math.cos(phase-.07);
    const elbow=.35-.105*ads+.14*pace*(1-inspect);
    for(let i=0;i<2;i++) {
      const s=i*2-1;
      connectArm(arms[i],running?free[i]:i?right:left,
        new V(s*.224,-.205,.045-s*.076*twistBody),rifle?new V(s*elbow,-.47,.05):null);
    }
    if(gait.vault>.001) {
      // Mesmo no ar a simulação da arma segue ativa.
      const clear=ease(gait.vault,0,.76);
      rig.position.y-=.86*clear;
      for(const arm of arms) {
        arm.position.y-=.86*clear;
        arm.userData.upper.position.y-=.86*clear;
        arm.userData.joint.position.y-=.86*clear;
      }
    }
    lens.aspect=camera.aspect;
    lens.updateProjectionMatrix();
    // Correndo, o tiro acompanha a posição visível da massa de mira.
    sightOffset.set(0,0);
    if(ads>.01) {
      const tip=(rifle?longGun.root:gun.slide).localToWorld(new V(0,.052,rifle?-.368:-.165)).project(lens);
      sightOffset.set(tip.x,tip.y+gap*ads).multiplyScalar(ease(ads,.7,.98));
      if(armed && ads>.92) {
        dot.classList.add("aimed");
        dot.style.opacity="1";
        dot.style.transform=`translate(${tip.x*innerWidth/2}px,${-tip.y*innerHeight/2-5}px)`;
      }
    }
    renderer.autoClear=false;
    renderer.clearDepth();
    renderer.render(view,lens);
    renderer.autoClear=true;
  }
  let saved;
  function checkpoint() {
    saved={held:!!held,rifle:!!held?.rifle,rounds,suppressed,loose,cards:[...cards],hasKey,pass,slot,rifleSpare:[...rifleSpare],spare:[...spare]};
  }
  function restore() {
    shots.reset();
    // Reiniciar uma parada não deve limpar os objetos das outras.
    const local=root=>Math.abs(root.getWorldPosition(new V()).z-player.z)<100;
    for(const list of [marks,falling])for(let i=list.length-1;i>=0;i--){
      const root=list[i].root || list[i];
      if(local(root)){root.removeFromParent();list.splice(i,1);}
    }
    for(let i=items.length-1;i>=0;i--) {
      const item=items[i];
      if(local(item.root)) {
        item.root.removeFromParent();
        if(item.source) item.source.item=null;
        items.splice(i,1);
      }
    }
    startCampaign();
    if(!saved) return;
    ({rounds,suppressed,loose,hasKey,pass}=saved);
    cards=[...saved.cards];
    spare.push(...saved.spare);
    rifleSpare.push(...saved.rifleSpare);
    held=null;
    if(saved.held) {
      const root=new T.Group();
      if(saved.rifle) carbine(root);
      else { groundPistol(root,suppressed);root.scale.setScalar(1.65); }
      held={...pickup(root,true),rifle:saved.rifle,suppressed};
    }
    equip(saved.slot);
    if(Math.abs(player.z-blankZ)<32)employeeSpare();
  }
  function startCampaign() {
    punch=0;hasKey=false;cards=[];nextHand=-1;queued=false;
    pass=false;
    const root=new T.Group();
    pistol(root);
    root.scale.setScalar(1.65);
    held=pickup(root,true);
    spare.length=rifleSpare.length=0;
    loose=0;
    suppressed=false;
    action='';
    selected=null;
    handling=new Handling();
    rounds=capacity;
    equip('gun');
  }
  return {employeeSpare,placeCredentials,get keyInHand(){return hasKey && slot==='key';},swipeCard,get hasBlue(){return cards.includes('blue');},get cardInHand(){return cards.includes(slot)?slot:null;},startCampaign,restore,checkpoint,get zoom(){return armed?ads:0;},get pass(){return pass;},stop(){automatic=queued=false;},key,cycle,update,fire,draw,focus:select,get accessCards(){return cards.length;},
    aim(value){aim=armed && value;}
  };
}
