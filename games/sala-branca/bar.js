import {nearAim} from './interaction.js';
import {hallCenter} from './room.js';
import {drinking} from './drinking.js';
import * as T from '../novo-jogo/vendor/three.module.js';
import {barPhysics} from './bar-physics.js';

import {drinks} from './drinks.js';

function labelMap({paper,ink,name,type}) {
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=128;
  const c=canvas.getContext('2d');
  c.fillStyle=paper;c.fillRect(0,0,512,128);
  c.fillStyle=ink;c.textAlign='center';
  for(const x of [128,384]){
    c.strokeStyle='#d5a758';c.strokeRect(x-108,6,216,116);
    c.font='bold 31px serif';c.fillText(name,x,60);
    c.font='17px serif';c.fillText(type.split("").join(" "),x,91);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

export function createBar(scene,player,camera,solids,lamps) {
  const flicker=barDamage(scene,lamps);
  let sim=barPhysics();
  const batches=[],targets=[];
  const mat=(color,metalness=.15)=>new T.MeshStandardMaterial({color,metalness,roughness:.33});
  const brass=mat(0xd6a263,.54),steel=mat(0x343032,.38),red=mat(0xb72b24);
  const glass=new T.MeshPhongMaterial({color:0xc9e5ed,transparent:true,opacity:.34,
    specular:0xffffff,shininess:80,depthWrite:false,emissive:0x273337,side:T.DoubleSide});
  const amber=mat(0xa84c0d);
  amber.emissive.setHex(0x552000);
  const edge=new T.MeshBasicMaterial({color:0xcacac1});

  function batch(bodies,geometry,material,max=bodies.length) {
    const mesh=new T.InstancedMesh(geometry,material,max);
    scene.add(mesh);
    batches.push({mesh,bodies});
    return mesh;
  }
  for(const kind of ['stool',...Object.keys(drinks),'glass','goblet']) {
    const bodies=[...sim.items].filter(b=>b.kind===kind);
    function lathe(material,profile) {
      const shape=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h-bodies[0].base)),24);
      const mesh=batch(bodies,shape,material);
      targets.push({mesh,bodies});
    }
    if(kind==='stool') {
      lathe(steel,[[0,0],[.23,0],[.25,.025],[.245,.055],[.11,.094],[.055,.164],[.055,.674],[.08,.728],[.24,.766],[.25,.8],[0,.8]]);
      lathe(brass,[[.056,.18],[.062,.18],[.062,.25],[.056,.25]]);
      lathe(brass,[[.21,.268],[.22,.28],[.21,.295],[.195,.282],[.21,.268]]);
      for(const angle of [0,Math.PI/2]) batch(bodies,new T.BoxGeometry(.408,.018,.018)
        .rotateY(angle).translate(0,.28-.47,0),brass);
      lathe(red,[[0,.778],[.266,.778],[.299,.806],[.302,.866],[.285,.896],[.245,.911],[0,.913]]);
      lathe(brass,[[.302,.816],[.304,.817],[.304,.827],[.302,.828]]);
    } else if(drinks[kind]) {
      const spec=drinks[kind],{r,body,h,neck,tint,foil}=spec;
      const finish=mat(tint,.19);
      finish.roughness=.18;
      finish.emissive.setHex(tint).multiplyScalar(.24);
      const neckStart=body+(h-body)*(kind==='whiteWine' ? .72:.42);
      lathe(finish,[[0,0],[r*.88,0],[r,.013],[r,body],[r*.87,body+.019],
        [neck*1.16,neckStart-.012],[neck,neckStart],[neck,h-.011],[0,h-.011]]);
      lathe(new T.MeshBasicMaterial({map:labelMap(spec)}),
        [[r+.001,body*.24],[r+.001,body*.81]]);
      lathe(mat(foil),[[neck+.001,h-.046],[neck+.001,h-.021],
        [neck+.005,h-.019],[neck+.005,h],[0,h]]);
    } else if(kind==='glass') {
      lathe(glass,[[0,0],[.062,0],[.075,.156],[.07,.156],[.058,.02],[0,.02]]);
      lathe(edge,[[.075,.152],[.075,.156],[.07,.156]]);
      lathe(amber,[[0,.022],[.057,.022],[.061,.071],[0,.071]]);
    } else {
      lathe(glass,[[0,0],[.065,0],[.064,.009],[.009,.018],[.009,.127],[.053,.137],[.08,.169],[.075,.207],[.059,.264],[.055,.264],[.07,.205],[.075,.17],[0,.132]]);
      lathe(edge,[[.06,.26],[.059,.264],[.055,.264]]);
      lathe(amber,[[0,.14],[.046,.14],[.072,.172],[.069,.196],[0,.196]]);
    }
    // A última malha representa o líquido ou a tampa.
    if(kind!=='stool') batches.at(-1).contents=true;
  }
  const cigarettes=Array.from({length:3},(_,i)=>({
    kind:'cigarette',base:0,id:800+i,position:new T.Vector3(-13+.048*i,.812,hallCenter-17.46),
    quaternion:new T.Quaternion().setFromEuler(new T.Euler(Math.PI/2,.32*i-.37,0,'YXZ'))
  }));
  for(const [r,a,b,color] of [[.011,-.084,.048,0xe8dfca],[.011,.048,.086,0xb17b48]]) {
    const geo=new T.LatheGeometry([[0,a],[r,a],[r,b],[0,b]].map(v=>new T.Vector2(...v)),12);
    targets.push({mesh:batch(cigarettes,geo,mat(color)),bodies:cigarettes});
  }
  let held;
  const drink=drinking(scene,camera,targets,throwing=>{
    const direction=camera.getWorldDirection(new T.Vector3());
    const pitch=T.MathUtils.clamp(direction.y,-.35,.45);
    direction.setY(0).normalize().setY(pitch).normalize();
    const origin=camera.position.clone().addScaledVector(direction,.61);
    origin.y=Math.max(player.y+.32,camera.position.y-.14);
    origin.x-=direction.z*.16;
    origin.z+=direction.x*.16;
    const path=origin.clone().sub(camera.position);
    const reach=path.length();
    const wall=new T.Raycaster(camera.position,path.normalize(),0,reach+.09)
      .intersectObjects(solids,false)[0];
    if(wall) {
      // Sem espaço entre o jogador e a parede, o vidro quebra no contato.
      sim.scatter(wall.point.addScaledVector(path,-.06));
    } else {
      sim.discard(held.body,origin,direction,throwing);
      held.bodies.push(held.body);
    }
    held=null;
    sync();
  });
  const chips=batch(sim.shards,new T.TetrahedronGeometry(.031),edge,48);
  chips.count=0;
  const matrix=new T.Matrix4(),rotation=new T.Quaternion(),scale=new T.Vector3(1,1,1);
  function sync() {
    for(const {mesh,bodies,contents} of batches){
      mesh.count=bodies.length;
      for(let i=0;i<bodies.length;i++) {
        const b=bodies[i];
        const factor=drink.size(b);
        scale.setScalar(contents && b.empty ? 0 : factor);
        matrix.compose(b.position,rotation.copy(b.quaternion),scale);
        if(factor!==1) matrix.elements[13]+=b.base*(factor-1);
        mesh.setMatrixAt(i,matrix);
      }
      mesh.instanceMatrix.needsUpdate=true;
      mesh.boundingSphere=null;
    }
  }
  function detach(body) {
    const bodies=targets.find(t=>t.bodies.includes(body)).bodies;
    bodies.splice(bodies.indexOf(body),1);
    return bodies;
  }
  function breakItem(body) {
    detach(body);
    sim.shatter(body);
  }
  function step(x,z,dt) {
    if(player.z>-69) return;
    if(player.z>=-94) flicker(dt);
    sim.step(player,x,z,dt);
    for(const b of sim.broken)breakItem(b);
  }
  const center=new T.Vector2(),hand=new T.Raycaster();
  function interact(ray,limit,shot,probe=false) {
    if(player.z>-69) return false;
    let selected;
    for(const {mesh,bodies} of targets) {
      const hit=ray.intersectObject(mesh,false)[0];
      if(hit && hit.distance<limit) {
        limit=hit.distance;
        selected=bodies[hit.instanceId];
      }
    }
    if(!shot && !selected) {
      let best=Infinity;
      for(const b of [...sim.items,...cigarettes]) {
        if(b.empty || b.kind==='stool') continue;
        const score=nearAim(ray.ray,b.position,1.85,solids);
        if(score<best) {selected=b;best=score;}
      }
    }
    const drinkable=selected && !selected.empty && selected.kind!=='stool';
    if(probe) return drinkable ? selected : null;
    if(!shot && drinkable) {
      if(selected.kind==='cigarette') {
        detach(selected);
        sync();
        drink.start('cigarette');
        return true;
      }
      held={body:selected,bodies:detach(selected)};
      sim.remove(selected);
      sync();
      drink.start(selected.kind);
      return true;
    }
    let target;
    if(shot) for(const lamp of lamps) {
      if(!lamp.shade.visible) continue;
      const hit=ray.intersectObject(lamp.shade,true)[0];
      if(hit && hit.distance<limit) {
        limit=hit.distance;
        target=lamp;
      }
    }
    if(target) {
      target.shade.visible=false;
      target.glow.intensity=0;
      sim.scatter(target.shade.getWorldPosition(new T.Vector3()));
      sync();
      return true;
    }
    if(!selected) return false;
    if(selected.kind==='cigarette') { detach(selected);sync();return true; }
    if(shot && selected.kind!=='stool') breakItem(selected);
    else sim.push(selected,ray.ray.direction,selected.mass*(shot?2.2:1.85));
    sync();
    return true;
  }
  function reach(probe) {
    if(player.z>-69 || drink.active || player.impact || player.climb || player.onWall) return false;
    camera.updateMatrixWorld();
    hand.setFromCamera(center,camera);
    if(probe && ![...sim.items,...cigarettes].some(({position,kind})=>kind!=='stool' &&
      camera.position.distanceToSquared(position)<4.6 && hand.ray.distanceSqToPoint(position)<.18)) return false;
    return interact(hand,Math.min(1.85,hand.intersectObjects(solids,false)[0]?.distance??Infinity),false,probe);
  }
  sync();
  const pack=[...cigarettes];
  function reset(canvas) {
    held=null;
    drink.reset(canvas);
    const old=sim;
    sim=barPhysics();
    for(const list of new Set(batches.map(b=>b.bodies))) {
      if(list===cigarettes) list.splice(0,list.length,...pack);
      else if(list===old.shards) {
        for(const b of batches) if(b.bodies===list) b.bodies=sim.shards;
      } else {
        const kind=initial.get(list);
        if(kind) list.splice(0,list.length,...[...sim.items].filter(b=>b.kind===kind));
      }
    }
    sync();
  }
  const initial=new Map(batches.map(b=>[b.bodies,b.bodies[0]?.kind]));
  return {reset,step,drink,sync,press:()=>reach(false),focus:()=>drink.focus(reach(true)),hit:(ray,distance)=>interact(ray,distance,true)};
}

// Os fragmentos antigos permanecem no tapete sem ocupar o conjunto de cacos físicos.
function barDamage(scene,lamps) {
  const piles=[[-2.78,-74.92],[-3.38,-80.23],[-2.45,-85.4],[-4.18,-86.27]];
  const glass=new T.InstancedMesh(new T.TetrahedronGeometry(1),
    new T.MeshStandardMaterial({roughness:.16,transparent:true,opacity:.72,emissive:0x302c23}),piles.length*29);
  const piece=new T.Object3D();
  const colors=[0xe4f9ff,0x80b9a1,0xffd293,0xfafafa];
  for(let i=0;i<glass.count;i++) {
    const [x,z]=piles[Math.floor(i/29)];
    const angle=i*2.4,r=.05+1.08*((i%29)/29)**1.6;
    piece.position.set(x+r*Math.cos(angle),.015,z+r*Math.sin(angle));
    piece.rotation.y=angle*4;
    piece.scale.set(.039+.035*Math.cos(i*5),.014,.064+.053*Math.sin(i*7));
    piece.updateMatrix();
    glass.setMatrixAt(i,piece.matrix);
    glass.setColorAt(i,new T.Color(colors[i%4]));
  }
  scene.add(glass);
  const ember=new T.MeshBasicMaterial({color:0xffcd73,blending:T.AdditiveBlending,depthWrite:false});
  const streak=new T.BoxGeometry(.016,.016,1);
  function faulty({shade,glow},delay) {
    const bulbs=shade.children.filter(m=>m.material?.emissiveIntensity && m.material.emissive.getHex());
    const power=glow.intensity;
    const sparks=new T.InstancedMesh(streak,ember,18);
    sparks.position.copy(glow.position);
    sparks.visible=false;
    sparks.frustumCulled=false;
    scene.add(sparks);
    let age=-delay;
    return dt=>{
      if(!shade.visible) {
        sparks.visible=false;
        return;
      }
      age+=dt;
      if(age<0) return;
      const dim=age<.16 || (age>.27 && age<.59);
      const level=dim ? .04:1;
      glow.intensity=power*level;
      for(const m of bulbs) m.material.emissiveIntensity=.69*level;
      sparks.visible=age<.84;
      if(sparks.visible) {
        for(let i=0;i<sparks.count;i++) {
          const t=age-(i%3)*.135;
          const vx=Math.cos(i*2.4)*1.9,vz=Math.sin(i*2.4)*1.9,vy=.8-i*.13;
          piece.position.set(vx*t,vy*t-4.9*t*t,vz*t);
          piece.lookAt(vx*t+vx,piece.position.y+vy-9.8*t,vz*t+vz);
          piece.scale.set(1,1,t>0 ? Math.max(0,.62-t)*.28:0);
          piece.updateMatrix();
          sparks.setMatrixAt(i,piece.matrix);
        }
        sparks.instanceMatrix.needsUpdate=true;
      } else age=-3-Math.random()*5;
    };
  }
  const left=faulty(lamps[1],.8),right=faulty(lamps[4],3.2);
  return dt=>{left(dt);right(dt);};
}
