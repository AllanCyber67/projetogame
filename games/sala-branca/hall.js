import * as T from '../novo-jogo/vendor/three.module.js';
import {hallZ,hallShell} from './room.js';
import {finishes} from './atrium-finish.js';

export function createHall(scene) {
  const site=new T.Group();
  site.position.z=hallZ+4;
  scene.add(site);
  const finish=finishes(site.position.z,true);
  const materials={
    wall:finish(0xb4a78f,true),floor:finish(0x686962,true),ceiling:finish(0x958b78,true),
    trim:new T.MeshStandardMaterial({color:0x514c42,roughness:.85}),
    lamp:new T.MeshBasicMaterial({color:0xffefc9})
  };
  const cube=new T.BoxGeometry();
  function box(x,y,z,w,h,d,paint) {
    const mesh=new T.Mesh(cube,materials[paint]);
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    site.add(mesh);
  }
  for(const {x,y,z,w,h,d,paint} of hallShell) box(x,y,z,w,h,d,paint);
  for(const s of [-1,1]) {
    box(6,.095,s*7.987,84,.19,.024,'trim');
    box(-35.98,1.61,s*1.76,.04,3.22,.12,'trim');
  }
  box(-35.98,3.26,0,.04,.12,3.64,'trim');
  for(let x=-30;x<48;x+=12) {
    box(x,15.96,0,.68,.08,15.96,'trim');
    box(x,15.91,0,.34,.02,13.8,'lamp');
  }
  return {site,step(){},light(active,ambient,sun){
    site.visible=active;
    if(!active) return;
    scene.background=null;
    ambient.color.setHex(0xfff2d8);
    ambient.groundColor.setHex(0xc4bcae);
    ambient.intensity=1.86;
    sun.intensity=0;
  }};
}
