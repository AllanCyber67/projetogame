import * as T from '../novo-jogo/vendor/three.module.js';
import {hallCenter,hallShell,hallDoors,hallPlants,hallHeight,waitingSeats} from './room.js';
import {finishes} from './atrium-finish.js';

import {station} from './campaign-lift.js?v=edge1';
import {bindLeaf,pushLeaf} from './doors.js';
import {box as detail} from './pistol.js';

export function createHall(scene,solids,tree) {
  const site=new T.Group();
  site.position.z=hallCenter;
  scene.add(site);
  const finish=finishes(site.position.z,true);
  const materials={
    bench:finish(0x9f9887,true),wall:finish(0xb4a78f,true),floor:finish(0x686962,true),ceiling:finish(0x958b78,true),
    trim:new T.MeshStandardMaterial({color:0x514c42,roughness:.85}),
    lamp:new T.MeshBasicMaterial({color:0xffefc9})
  };
  const cube=new T.BoxGeometry();
  function box(x,y,z,w,h,d,paint) {
    const mesh=new T.Mesh(cube,materials[paint]);
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    site.add(mesh);
    if(paint==='trim') solids.push(mesh);
    return mesh;
  }
  for(const {x,y,z,w,h,d,paint} of hallShell) box(x,y,z,w,h,d,paint);
  for(const s of [-1,1]) {
    if(s>0) box(6,.095,7.987,84,.19,.024,'trim');
    const end=new T.Group();
    end.rotation.y=Math.PI;
    end.position.set(12,0,0);
    site.add(end);
    station(end,s*5.3,true,solids);
    box(-35.94,1.61,s*1.81,.12,3.22,.22,'trim');
  }
  box(-35.94,3.32,0,.12,.22,3.84,'trim');
  for(let x=-30;x<48;x+=12) {
    box(x,hallHeight-.04,0,.68,.08,15.96,'trim');
    box(x,hallHeight-.09,0,.34,.02,13.8,'lamp');
  }
  for(const [x,z] of hallPlants) {
    const plant=tree.clone();
    plant.position.set(x,0,z);
    plant.rotation.y=x*.6;
    plant.scale.setScalar(1.77);
    site.add(plant);
  }
  for(const x of waitingSeats) {
    for(const side of [-1,1]) {
      detail(site,0x615d51,.062,.26,.062,x+side*2.68,.71,6.86);
      detail(site,0x615d51,.065,.056,.63,x+side*2.68,.858,7.14);
    }
    for(const offset of [-1.4,0,1.4]) detail(site,0x645f53,.012,.004,.83,x+offset,.581,7.02);
  }
  const paintings=new T.TextureLoader().load(new URL('./renaissance.png',import.meta.url).href);
  paintings.colorSpace=T.SRGBColorSpace;
  const art=new T.MeshBasicMaterial({map:paintings});
  const pivots=hallDoors.map((leaf,i)=>{
    const x=leaf.x+.66;
    const pivot=new T.Group();
    pivot.position.set(leaf.x,0,-8);
    site.add(pivot);
    const door=detail(pivot,0xd6d0bf,1.31,2.62,.08,.66,1.32,0);
    door.userData.door=true;
    bindLeaf(door,leaf);
    solids.push(door);
    for(const s of [-1,1]) {
      box(x+.713*s,1.34,-7.98,.105,2.68,.1,'trim');
      detail(door,0x726454,.095,.32,.03,.5,-.19,.052*s);
      detail(door,0x423f35,.2,.04,.058,.44,-.164,.091*s);
    }
    box(x,2.705,-7.98,1.53,.11,.1,'trim');
    detail(door,0xa39e91,1.28,.23,.018,0,-1.18,.045);
    for(const side of [-1,1]) {
      const px=x+side*4.1;
      detail(site,0x403629,1.94,3.21,.1,px,2.22,-7.945);
      detail(site,0xb29868,1.84,3.11,.04,px,2.22,-7.874);
      const plane=new T.PlaneGeometry(1.76,3.03),uv=plane.attributes.uv;
      for(let k=0;k<uv.count;k++) uv.setX(k,((i+(side>0?1:0))%3+.01+.98*uv.getX(k))/3);
      const portrait=new T.Mesh(plane,art);
      portrait.position.set(px,2.22,-7.847);
      site.add(portrait);
    }
    return pivot;
  });
  site.updateMatrixWorld(true);
  function step(player,dt) {
    hallDoors.forEach((leaf,i)=>{
      pushLeaf(leaf,player,dt);
      pivots[i].rotation.y=-leaf.angle;
      pivots[i].updateMatrixWorld(true);
    });
  }
  return {site,step,light(active,ambient,sun){
    site.visible=active;
    if(!active) return;
    scene.background=null;
    ambient.color.setHex(0xfff2d8);
    ambient.groundColor.setHex(0xc4bcae);
    ambient.intensity=1.86;
    sun.intensity=0;
  }};
}
