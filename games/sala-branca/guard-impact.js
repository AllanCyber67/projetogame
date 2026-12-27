import {guardFalls} from './guard-fall.js';
import * as T from '../novo-jogo/vendor/three.module.js';

export function impactZone(object) {
  for(let part=object;part;part=part.parent) {
    if(part.userData.zone) return part.userData.zone;
  }
  return 'chest';
}

// Coordenadas locais mantêm a mancha presa à roupa durante as animações.
function stain(mesh,point,radius) {
  const local=mesh.worldToLocal(point.clone());
  const scale=mesh.getWorldScale(new T.Vector3());
  if(!mesh.userData.stains) {
    const marks=mesh.userData.stains=Array.from({length:4},()=>new T.Vector4(0,0,0,0));
    mesh.material=mesh.material.clone();
    mesh.material.onBeforeCompile=shader=>{
      shader.uniforms.marks={value:marks};
      shader.uniforms.partScale={value:scale};
      shader.vertexShader='varying vec3 clothPoint;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\n clothPoint=position;');
      shader.fragmentShader=`
        varying vec3 clothPoint;
        uniform vec4 marks[4];
        uniform vec3 partScale;
      `+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        for(int i=0;i<4;i++){
          if(marks[i].w<=0.) continue;
          vec3 q=(clothPoint-marks[i].xyz)*partScale/marks[i].w;
          float d=length(q)+.13*sin(13.*q.x+5.*q.z)*cos(10.*q.y-9.*q.z)
            +.085*sin(21.*q.y+32.*q.x);
          vec3 red=mix(vec3(.055,.001,.003),vec3(.32,.008,.012),smoothstep(.2,.85,d));
          diffuseColor.rgb=mix(diffuseColor.rgb,red,1.-smoothstep(.76,1.05,d));
        }
      `);
    };
  }
  const marks=mesh.userData.stains;
  marks.unshift(marks.pop().set(local.x,local.y,local.z,radius));
}

export function guardImpacts(scene) {
  const falls=guardFalls();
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
    const radius=zone==='chest' ? .115 : .072;
    g.root.updateMatrixWorld(true);
    g.root.traverse(m=>{
      if(!m.isMesh || m===g.shadow || m.parent===g.gun || m===g.flash) return;
      if(m===contact.object || new T.Box3().setFromObject(m).distanceToPoint(contact.point)<radius)
        stain(m,contact.point,radius);
    });
    if(head || zone==='chest') {
      g.hp=0;
      g.head.visible=!head;
      falls.start(g,direction,contact.point);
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
    falls.update(dt);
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
