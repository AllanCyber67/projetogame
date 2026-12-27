import {finishes,palm} from './atrium-finish.js';
import * as T from '../novo-jogo/vendor/three.module.js';
import {atriumZ,atriumHeight,stairRun,piers,palms,deskBounds} from './room.js';
import {pushLeaf} from './doors.js';

export function deskDoor() {
  const leaf={x:-.66,z:36.2,side:-1,angle:0,speed:0};
  return (p,dt)=>{
    pushLeaf(leaf,{x:p.z-atriumZ,z:p.x,y:p.y},dt);
    return leaf.angle;
  };
}

export function createEntrance(scene,solids) {
  const site=new T.Group();
  site.position.z=atriumZ;
  site.visible=false;
  scene.add(site);
  const finish=finishes();
  const white=0xb4a78f,floor=0x686962,grey=0x5b584e,ink=0x252b2c,steel=0x999589;
  const cube=new T.BoxGeometry(),paints=new Map();
  function box(x,y,z,w,h,d,color,parent=site) {
    if(!paints.has(color)) paints.set(color,finish(color,color===white || color===floor));
    const mesh=new T.Mesh(cube,paints.get(color));
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    mesh.castShadow=mesh.receiveShadow=true;
    parent.add(mesh);
    return mesh;
  }

  const H=atriumHeight;
  box(0,-.5,0,72,1,72,floor);
  box(0,H/2,-36.5,74,H,1,white);
  box(-36.5,H/2,0,1,H,72,white);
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
    // Travessas em alturas diferentes.
    for(const y of [32,71,106]) {
      box(s*16,y,0,2,1.55,72,ink);
      box(0,y,s*16,72,1.55,2,ink);
      for(const d of [-1,1]) {
        box(s*16,y+d*.81,0,2.3,.16,72,grey);
        box(0,y+d*.81,s*16,72,.16,2.3,grey);
      }
    }
  }
  for(const [x,z] of piers) {
    box(x,H/2,z,4,H,4,white);
    box(x,1.45,z,4.12,2.9,4.12,ink);
    for(const side of [-1,1]) {
      box(x+side*1.81,55,z, .14,104,4.13,grey);
      box(x,55,z+side*1.81,4.13,104,.14,grey);
    }
    for(let y=8;y<110;y+=12) box(x,y,z,4.15,.19,4.15,grey);
  }
  for(const [x,z] of palms) palm(site,x,z,box);
  for(const {z,y} of stairRun) {
    box(0,y-.2,z,20,.4,.8,floor);
    box(0,y-.038,z+.401,20,.043,.008,ink);
  }
  for(const s of [-1,1]) box(s*10.5,1,52,1,18,32,white);
  box(0,10.5,52,20,1,32,ink);
  box(0,1,68.5,20,18,1,ink);

  // Duas portas de elevador fechadas, embutidas no lado esquerdo.
  for(const z of [-4,4]) {
    box(-35.94,1.79,z,.14,3.58,4.42,ink);
    for(const s of [-1,1]) {
      box(-35.84,1.58,z+s*.846,.1,3.14,1.66,steel);
      box(-35.84,1.71,z+s*1.98,.23,3.42,.42,white);
      box(-35.77,1.15,z+s*.12,.04,2.27,.034,grey);
    }
    box(-35.84,3.43,z,.22,.22,4.38,white);
    box(-35.61,.014,z,.78,.028,3.45,grey);
    box(-35.71,1.32,z+1.98,.06,.46,.19,ink);
    box(-35.67,1.32,z+1.98,.025,.09,.09,steel);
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
      finish(color,color===white || color===floor));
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
  const swing=deskDoor();

  // Lotes estáticos independentes da folha móvel.
  for(const material of paints.values()) {
    const parts=site.children.filter(m=>m.material===material);
    if(parts.length<2) continue;
    const batch=new T.InstancedMesh(cube,material,parts.length);
    parts.forEach((m,i)=>{
      m.updateMatrix();
      batch.setMatrixAt(i,m.matrix);
      site.remove(m);
    });
    batch.castShadow=batch.receiveShadow=true;
    site.add(batch);
  }
  const sky=new T.Color(0xfff7e0);
  function light(active,ambient,sun,renderer) {
    if(active!==site.visible) {
      site.visible=active;
      scene.background=active?sky:null;
      sun.position.set(active?-27:31,active?268:96,active?atriumZ+36:22);
      sun.target.position.set(0,active?0:36,active?atriumZ:0);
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
  return {light,step(p,dt) {
    pivot.rotation.y=swing(p,dt);
    pivot.updateMatrixWorld();
  }};
}
