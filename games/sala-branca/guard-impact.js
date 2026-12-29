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
  const drops=[],loot=[],bleeding=new Set();
  const particle=new T.Object3D();
  const blood=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
    new T.MeshStandardMaterial({color:0x951321,roughness:.53}),480);
  blood.count=0;
  blood.frustumCulled=false;
  scene.add(blood);

  function dropGun(g) {
    if(g.disarmed) return;
    loot.push({position:g.gun.getWorldPosition(new T.Vector3()),gun:true,rifle:g.rifle,rounds:g.rounds,suppressed:g.suppressed});
    g.gun.visible=false;
    g.disarmed=true;
    g.lock=null;
    g.flash.visible=g.tracer.visible=false;
  }

  function knockout(g,direction,point) {
    if(g.armored || !g.hp) return false;
    dropGun(g);
    if(g.accessCard) {
      loot.push({position:g.reception?g.home.clone().add(new T.Vector3(-1.36,1.19,.42)):point.clone(),card:true,pass:g.hall});
      g.accessCard=false;
    }
    g.hp=0;
    g.unconscious=true;
    g.wakeIn=12;
    g.recoverRig=falls.start(g,direction,point);
    g.visible=g.warning=g.recoil=0;
    g.sleeping=true;
    g.state='guard';
    return true;
  }
  function hit(g,contact,direction) {
    const zone=impactZone(contact.object);
    const leg=zone==='leftLeg' || zone==='rightLeg';
    if(g.armored && !leg) return 'armor';
    const head=zone==='head';
    const radius=head ? .62 : zone==='chest' ? .49 : .19;
    g.root.updateMatrixWorld(true);
    g.root.traverse(m=>{
      if(!m.isMesh || m===g.shadow || m.parent===g.gun || m===g.flash) return;
      if(m===contact.object || new T.Box3().setFromObject(m).distanceToPoint(contact.point)<radius)
        stain(m,contact.point,radius,growth,head);
    });
    const arm=zone==='gunArm' || zone==='supportArm';
    if(arm) g.armHits=(g.armHits||0)+1;
    if(!g.hp) g.hitFallen?.(contact.point,direction);
    if((g.hp || g.unconscious) && (head || zone==='chest' || g.armHits>=2)) {
      const standing=!!g.hp;
      g.unconscious=g.sleeping=false;
      g.recoverRig=null;
      dropGun(g);
      if(g.accessCard) {
        // O crachá escorrega sobre o tampo, ao alcance de quem está na frente.
        const position=g.reception ? g.home.clone().add(new T.Vector3(-1.36,1.19,.42))
          : g.root.localToWorld(new T.Vector3(.29,.95,.06));
        loot.push({position,card:true,pass:g.hall});
        g.accessCard=false;
      }
      g.hp=0;
      if(head) {
        const inside=new T.Mesh(new T.SphereGeometry(1,16,12),
          new T.MeshBasicMaterial({color:0x280308}));
        inside.scale.set(.096,.134,.109);
        g.head.add(inside);
      }
      trails.pool(g,head);
      if(standing) falls.start(g,direction,contact.point);
      g.flash.visible=g.tracer.visible=false;
    } else if(g.hp && arm) {
      if(zone==='gunArm') dropGun(g);
      g.injury=g.coat.userData.injury=zone==='gunArm'?-1:1;
      g.stun=.83;
      g.pushDir=direction.clone().setY(0).normalize();
      g.sleeping=false;
      g.searching=true;
      g.aim=g.rest=g.sit=g.hands=0;
      g.coat.userData.twist=g.injury*.58;
      g.lock=g.cover=null;
      g.bleed=4.5;g.drip=0;
      bleeding.add(g);
    }
    else if(g.hp && leg) {
      g.legs.add(zone);
      g.cover=g.lock=g.inquiry=null;
      g.sleeping=false;
      g.searching=true;
      g.rest=g.sit=g.duck=g.reach=g.hands=g.aim=g.dazed=0;
      g.phase=g.disarmed?'surrender':'alert';
      g.pushDir=direction.clone().setY(0).normalize();
      g.stun=g.coat.userData.bracing=0;
      g.legImpulse=3.2;
      g.coat.userData.twist=zone==='leftLeg'?.35:-.35;
      g.bleed=5;g.drip=0;g.wound=contact.object;
      bleeding.add(g);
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
    for(const g of bleeding) {
      g.bleed-=dt;
      if(!g.hp || g.bleed<=0) {bleeding.delete(g);continue;}
      g.drip-=dt;
      if(g.drip<=0 && drops.length<blood.instanceMatrix.count) {
        g.drip=.115;
        const p=(g.wound || g.limbs.find(l=>l.s===g.injury).upper).getWorldPosition(new T.Vector3());
        drops.push({p,v:new T.Vector3(0,-1,0),r:.026,age:0});
      }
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
  return {hit,knockout,update,loot};
}
