import * as T from '../novo-jogo/vendor/three.module.js';
import {atriumZ,ceiling,deskBounds} from './room.js';
import {pushLeaf} from './doors.js';

export function deskDoor() {
  const leaf={x:-.66,z:24.2,side:-1,angle:0,speed:0};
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
  const white=0xe6e8e7,grey=0x81909c,ink=0x344453,steel=0xb3bdc2;
  const cube=new T.BoxGeometry(),paints=new Map();
  function box(x,y,z,w,h,d,color,parent=site) {
    if(!paints.has(color)) paints.set(color,new T.MeshStandardMaterial({color}));
    const mesh=new T.Mesh(cube,paints.get(color));
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    mesh.castShadow=mesh.receiveShadow=true;
    parent.add(mesh);
    return mesh;
  }

  // A luz do sol entra apenas pelo topo. O piso segue a modulação do lobby.
  box(0,-.5,0,48,1,48,0xcbd3dd);
  for(let i=-22;i<=22;i+=2) {
    box(i,.001,0,.014,.002,48,0x9daaba);
    box(0,.001,i,48,.002,.014,0x9daaba);
  }
  box(0,38,-24.5,50,ceiling,1,white);
  box(-24.5,38,0,1,ceiling,48,white);
  box(0,42,24.5,50,ceiling-8,1,white);
  box(24.5,39.325,0,1,ceiling-2.65,48,white);
  for(const s of [-1,1]) {
    box(s*17,4,24.5,14,8,1,white);
    box(24.5,1.325,s*12.33,1,2.65,23.34,white);
    if(s<0) box(0,.11,s*23.97,48,.22,.06,steel);
    box(s*17,.11,23.97,14,.22,.06,steel);
    box(-23.97,.11,s*14, .06,.22,20,steel);
    box(23.97,.11,s*12.35,.06,.22,23.3,steel);
    for(let i=-20;i<=20;i+=4) {
      const bottom=s>0 && Math.abs(i)<10?8:0;
      box(i,(76+bottom)/2,s*23.994,.022,76-bottom,.012,steel);
      box(s*23.994,40,i,.012,72,.022,steel);
    }
    for(let y=8;y<76;y+=8) {
      box(0,y,s*23.96,48,.074,.08,steel);
      box(s*23.96,y,0,.08,.074,48,steel);
    }
  }

  // Duas portas de elevador fechadas, embutidas no lado esquerdo.
  for(const z of [-4,4]) {
    box(-23.94,1.79,z,.14,3.58,4.42,ink);
    for(const s of [-1,1]) {
      box(-23.84,1.58,z+s*.846,.1,3.14,1.66,steel);
      box(-23.84,1.71,z+s*1.98,.23,3.42,.42,white);
      box(-23.77,1.15,z+s*.12,.04,2.27,.034,grey);
    }
    box(-23.84,3.43,z,.22,.22,4.38,white);
    box(-23.61,.014,z,.78,.028,3.45,grey);
    box(-23.71,1.32,z+1.98,.06,.46,.19,ink);
    box(-23.67,1.32,z+1.98,.025,.09,.09,steel);
  }

  // O tampo e a base seguem os mesmos arcos usados nas colisões.
  function counter(y,h,color,inset) {
    const shape=new T.Shape();
    shape.moveTo(24,-6+inset);
    for(let i=-96;i<=96;i++) {
      const z=i/16;
      shape.lineTo(deskBounds(z)[0]+inset,z*(1-inset/6));
    }
    shape.lineTo(24,6-inset);
    shape.lineTo(24,4.5+inset);
    for(let i=72;i>=-72;i--) {
      const z=i/16;
      shape.lineTo(deskBounds(z)[1]-inset,z*(1+inset/4.5));
    }
    shape.lineTo(24,-4.5-inset);
    const mesh=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false}),
      new T.MeshStandardMaterial({color}));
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
  pivot.position.set(24.2,0,-.66);
  site.add(pivot);
  const door=box(0,1.32,.66,.075,2.62,1.3,0xd0d8dc,pivot);
  door.userData.door=true;
  solids.push(door);
  for(const s of [-1,1]) {
    box(.047*s,1.17,1.1,.025,.45,.18,grey,pivot);
    box(.076*s,1.16,1.1,.04,.05,.16,steel,pivot);
    box(24.02,1.32,s*.72,.24,2.64,.12,ink);
    box(26.25,1.5,s*1.75,3.5,3,.5,grey);
  }
  box(23.98,2.7,0,.28,.13,1.56,ink);
  box(26,-.1,0,4,.2,3,steel);
  box(26.25,3.1,0,3.5,.2,3,ink);
  box(28,1.5,0,.5,3,3,grey);
  const swing=deskDoor();

  // O vão traseiro é cenográfico. O limite de movimento fica na crista.
  const black=new T.MeshBasicMaterial({color:0x010204});
  function tunnel(x,y,z,w,h,d) {
    box(x,y,z,w,h,d,ink).material=black;
  }
  tunnel(0,0,44.35,20,16,.22);
  for(let i=0;i<22;i++) {
    const shade=new T.Color(0xa4adb6).multiplyScalar(Math.exp(-i*.34));
    const z=24.46+i*.92;
    const tread=box(0,-.115*(i+1)-.06,z,20,.12,.92,ink);
    tread.material=new T.MeshBasicMaterial({color:shade});
    tunnel(0,-.115*(i+1),z+.44,20,.012,.024);
    const recess=new T.MeshBasicMaterial({color:shade.clone().multiplyScalar(.22)});
    for(const side of [-1,1]) box(side*10.08,0,z,.17,16,.92,ink).material=recess;
    box(0,8.07,z,20,.15,.92,ink).material=recess;
  }

  // Lotes estáticos independentes da folha móvel.
  for(const material of [...paints.values(),black]) {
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
  const sky=new T.Color(0xfff6dc);
  function light(active,ambient,sun,renderer) {
    if(active!==site.visible) {
      site.visible=active;
      scene.background=active?sky:null;
      sun.position.set(active?-18:31,96,active?atriumZ+28:22);
      sun.target.position.set(0,active?0:36,active?atriumZ:0);
      const shadow=sun.shadow.camera;
      Object.assign(shadow,active?
        {left:-42,right:42,bottom:-45,top:78,far:165}:
        {left:-36,right:36,bottom:-54,top:54,far:145});
      shadow.updateProjectionMatrix();
      sun.color.setHex(active?0xffdc8a:0xfff9ed);
      renderer.shadowMap.needsUpdate=true;
    }
    if(!active) return;
    ambient.color.setHex(0xe0ebff);
    ambient.groundColor.setHex(0xbabfc9);
    ambient.intensity=1.84;
    sun.intensity=2.45;
  }
  return {light,step(p,dt) {
    pivot.rotation.y=swing(p,dt);
    pivot.updateMatrixWorld();
  }};
}
