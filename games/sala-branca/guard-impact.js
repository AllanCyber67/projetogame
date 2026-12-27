import * as T from '../novo-jogo/vendor/three.module.js';

export function impactZone(object) {
  for(let part=object;part;part=part.parent) {
    if(part.userData.zone) return part.userData.zone;
  }
  return 'chest';
}

export function guardImpacts(scene) {
  const drops=[],guns=[];
  const particle=new T.Object3D();
  const blood=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
    new T.MeshStandardMaterial({color:0x951321,roughness:.53}),192);
  blood.count=0;
  blood.frustumCulled=false;
  scene.add(blood);

  function dropGun(g) {
    const item=g.gun.clone();
    item.children.at(-1).visible=false;
    item.visible=true;
    g.gun.getWorldPosition(item.position);
    g.gun.getWorldQuaternion(item.quaternion);
    scene.add(item);
    guns.push({item,vy:1.1});
    g.gun.visible=false;
    g.disarmed=true;
    g.lock=null;
    g.flash.visible=g.tracer.visible=false;
  }

  function hit(g,contact,direction) {
    const zone=impactZone(contact.object);
    const head=zone==='head';
    if(head || zone==='chest') {
      g.hp=0;
      g.head.visible=!head;
      g.flash.visible=g.tracer.visible=false;
    } else if(zone==='gunArm' && !g.disarmed) dropGun(g);
    else if(zone==='leftLeg' || zone==='rightLeg') {
      g.legs.add(zone);
      if(g.legs.size===2) g.cover=null;
    }
    const count=head?52:g.hp?14:26;
    for(let i=0;i<count;i++) {
      const v=new T.Vector3().randomDirection().multiplyScalar(Math.random()*(head?4:2));
      v.addScaledVector(direction,Math.random()*1.8);
      v.y+=Math.random()*1.6;
      drops.push({p:contact.point.clone(),v,r:.012+Math.random()*(head ? .049 : .026),age:0});
    }
    if(drops.length>blood.instanceMatrix.count) drops.splice(0,drops.length-blood.instanceMatrix.count);
  }

  function update(dt) {
    for(const gun of guns) {
      if(gun.item.position.y<=.036) continue;
      gun.vy-=dt*9.81;
      gun.item.position.y=Math.max(.036,gun.item.position.y+gun.vy*dt);
      gun.item.rotation.z+=dt*7;
      if(gun.item.position.y===.036) gun.item.rotation.set(0,.65,Math.PI/2);
    }
    if(!drops.length) return;
    while(drops.length && drops[0].age+dt>=12) drops.shift();
    let n=0;
    for(const drop of drops) {
      const {p,v,r}=drop;
      drop.age+=dt;
      if(p.y>.014) {
        v.y-=dt*9.81;
        p.addScaledVector(v,dt);
        p.y=Math.max(.014,p.y);
      }
      particle.position.copy(p);
      if(p.y===.014) particle.scale.set(1.6*r,.004,r);
      else particle.scale.set(r*.65,r,r*.65);
      particle.scale.multiplyScalar(Math.min(1,12-drop.age));
      particle.updateMatrix();
      blood.setMatrixAt(n++,particle.matrix);
    }
    blood.count=n;
    blood.instanceMatrix.needsUpdate=true;

  }
  return {hit,update};
}
