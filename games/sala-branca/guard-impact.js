import {bloodTrails} from './blood-trails.js';
import {guardFalls} from './guard-fall.js';
import * as T from '../novo-jogo/vendor/three.module.js';

export function impactZone(object) {
  for(let part=object;part;part=part.parent) {
    if(part.userData.zone) return part.userData.zone;
  }
  return 'chest';
}

// Coordenadas locais mantêm a mancha presa à roupa durante as animações.
function stain(mesh,point,radius,growth,head) {
  const local=mesh.worldToLocal(point.clone());
  const scale=mesh.getWorldScale(new T.Vector3());
  if(!mesh.userData.stains) {
    const marks=mesh.userData.stains=Array.from({length:4},()=>new T.Vector4(0,0,0,0));
    mesh.material=mesh.material.clone();
    const perforation=head && impactZone(mesh)==='head';
    mesh.material.customProgramCacheKey=()=>perforation?'perforation':'stain';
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
          vec3 offset=(clothPoint-marks[i].xyz)*partScale;
          vec3 q=offset/marks[i].w;
          float d=length(q)+.13*sin(13.*q.x+5.*q.z)*cos(10.*q.y-9.*q.z)
            +.085*sin(21.*q.y+32.*q.x);
          vec3 red=mix(vec3(.055,.001,.003),vec3(.32,.008,.012),smoothstep(.2,.85,d));
          diffuseColor.rgb=mix(diffuseColor.rgb,red,1.-smoothstep(.76,1.05,d));
          ${perforation ? 'if(length(offset)<.037+.004*sin(offset.x*280.)) discard;' : ''}
        }
      `);
    };
  }
  const marks=mesh.userData.stains;
  const mark=marks.pop();
  marks.unshift(mark.set(local.x,local.y,local.z,.055));
  growth.set(mark,{age:0,radius});
}

export function guardImpacts(scene) {
  const falls=guardFalls(),trails=bloodTrails(scene),growth=new Map();
  const drops=[],guns=[];
  const particle=new T.Object3D();
  const blood=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
    new T.MeshStandardMaterial({color:0x951321,roughness:.53}),480);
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
    const radius=head ? .62 : zone==='chest' ? .49 : .19;
    g.root.updateMatrixWorld(true);
    g.root.traverse(m=>{
      if(!m.isMesh || m===g.shadow || m.parent===g.gun || m===g.flash) return;
      if(m===contact.object || new T.Box3().setFromObject(m).distanceToPoint(contact.point)<radius)
        stain(m,contact.point,radius,growth,head);
    });
    if(head || zone==='chest') {
      g.hp=0;
      if(head) {
        const inside=new T.Mesh(new T.SphereGeometry(1,16,12),
          new T.MeshBasicMaterial({color:0x280308}));
        inside.scale.set(.096,.134,.109);
        g.head.add(inside);
      }
      trails.pool(g,head);
      falls.start(g,direction,contact.point);
      g.flash.visible=g.tracer.visible=false;
    } else if(zone==='gunArm' && !g.disarmed) dropGun(g);
    else if(zone==='leftLeg' || zone==='rightLeg') {
      g.legs.add(zone);
      if(g.legs.size===2) g.cover=null;
    }
    const count=head?210:g.hp?48:108;
    for(let i=0;i<count;i++) {
      const v=new T.Vector3().randomDirection().multiplyScalar(Math.random()*(head?5.5:3.3));
      v.addScaledVector(direction,(i%4===0?-1:1)*Math.random()*(head?12:8));
      v.y+=Math.random()*1.6;
      drops.push({p:contact.point.clone(),v,r:.012+Math.random()*(head ? .049 : .026),age:0});
    }
    if(drops.length>blood.instanceMatrix.count) drops.splice(0,drops.length-blood.instanceMatrix.count);
    return zone;
  }

  const next=new T.Vector3();
  function update(dt,player,yaw=0) {
    falls.update(dt);
    trails.update(dt,player,yaw);
    for(const [mark,state] of growth) {
      state.age+=dt;
      const t=Math.min(1,state.age/3.8);
      mark.w=.055+(state.radius-.055)*Math.sqrt(t);
      if(t===1) growth.delete(mark);
    }
    for(const gun of guns) {
      if(gun.item.position.y<=.036) continue;
      gun.vy-=dt*9.81;
      gun.item.position.y=Math.max(.036,gun.item.position.y+gun.vy*dt);
      gun.item.rotation.z+=dt*7;
      if(gun.item.position.y===.036) gun.item.rotation.set(0,.65,Math.PI/2);
    }
    if(!drops.length) return;
    let n=0;
    for(const drop of drops) {
      const {p,v,r}=drop;
      drop.age+=dt;
      v.y-=dt*9.81;
      next.copy(p).addScaledVector(v,dt);
      if(drop.age>3 || trails.collide(p,next,r)) continue;
      p.copy(next);
      particle.position.copy(p);
      particle.scale.set(r*.63,r*.63,r*1.45);
      particle.lookAt(next.add(v));
      particle.updateMatrix();
      drops[n]=drop;
      blood.setMatrixAt(n++,particle.matrix);
    }
    drops.length=n;
    blood.count=n;
    blood.instanceMatrix.needsUpdate=true;

  }
  return {hit,update};
}
