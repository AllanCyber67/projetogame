import {scanX} from './security.js';
import * as T from '../novo-jogo/vendor/three.module.js';
import {upperDeck,shutterX,shutterHeight as h} from './room.js';

export function checkpointArt(site,solids){
  const root=new T.Group();
  root.position.set(shutterX,upperDeck.level,0);
  site.add(root);
  const steel=(color)=>new T.MeshStandardMaterial({color,roughness:.76,metalness:.23});
  const iron=steel(0x484541),edge=steel(0x938a78),black=steel(0x211f1c),brass=steel(0x9c7145);
  const light=new T.MeshBasicMaterial({color:0xffd892});
  const cube=new T.BoxGeometry();
  function part(group,geometry,material,x,y,z){
    const mesh=new T.Mesh(geometry,material);
    mesh.position.set(x,y,z);
    group.add(mesh);
    return mesh;
  }
  function box(group,m,x,y,z,w,a,b){
    const mesh=part(group,cube,m,x,y,z);
    mesh.scale.set(w,a,b);
    return mesh;
  }
  // Perfis chanfrados nas duas faces do vão.
  function profile(n){
    const w=2+n,top=h+n;
    return [[-w,0],[-w,top-.49-n*.45],[-w+.49+n*.45,top],[w-.49-n*.45,top],[w,top-.49-n*.45],[w,0]];
  }
  for(const [inside,outside,depth,m] of [[0,.54,.44,black],[.09,.46,.48,iron],[.03,.08,.51,edge],[.39,.425,.5,brass]]){
    const points=[...profile(inside),...profile(outside).reverse()].map(([z,y])=>new T.Vector2(z,y));
    const geo=new T.ExtrudeGeometry(new T.Shape(points),{depth,bevelThickness:.014,bevelSize:.012,bevelSegments:2});
    const frame=part(root,geo,m,depth/2,0,0);
    frame.rotation.y=-Math.PI/2;
    solids.push(frame);
  }
  const leaf=new T.Group();
  root.add(leaf);
  box(leaf,iron,0,h/2,0,.12,h,4);
  box(leaf,black,0,.06,0,.16,.12,4);
  const screw=new T.CylinderGeometry(.028,.028,.022,6);
  const dot=new T.CylinderGeometry(.042,.042,.02,12);
  for(const face of [-1,1]){
    box(root,light,face*.265,h+.19,0,.02,.045,2.65);
    for(const s of [-1,1]){
      box(root,black,face*.264,1.48,s*2.235,.048,1.04,.21);
      for(let j=0;j<6;j++) part(root,dot,light,face*.294,1.09+j*.155,s*2.235).rotation.z=Math.PI/2;
      for(const v of [.52,2.41]) {
        box(root,edge,face*.264,v,s*2.275,.04,.68,.32);
        for(let j=-3;j<=3;j++) box(root,black,face*.29,v+j*.076,s*2.275,.02,.042,.24);
      }
      for(let j=0;j<9;j++) part(root,screw,edge,face*.273,.18+j*.313,s*2.065).rotation.z=Math.PI/2;
      for(const z of [.56,1.89]) box(leaf,black,face*.067,h/2,s*z,.02,h,.05);
      for(const sy of [-1,1]){
        box(leaf,edge,face*.077,1.6+sy*.74,s*1.23,.025,.12,1.54).rotation.x=-s*sy*.55;
        box(leaf,black,face*.073,1.6+sy*.59,s*1.23,.022,.042,1.55).rotation.x=-s*sy*.55;
      }
      box(leaf,brass,face*.078,1.6,s*.49,.016,2.94,.023);
    }
    box(leaf,black,face*.068,1.6,0,.02,2.86,.025);
  }
  solids.push(...leaf.children);
  const paint=steel(0xcaccc5);
  box(root,iron,-.25,4.69,0,.14,.43,.33);
  box(root,black,-.67,4.64,0,.84,.115,.14);
  box(root,iron,-1,4.47,0,.12,.34,.15);
  const cam=new T.Group();
  root.add(cam);
  cam.position.set(-1,4.28,0);
  cam.rotation.z=.94;
  box(cam,paint,0,0,0,.86,.33,.43);
  box(cam,edge,0,-.155,0,.72,.063,.39);
  box(cam,paint,-.075,.187,0,1.05,.055,.52);
  box(cam,black,-.44,0,0,.03,.27,.36);
  for(const [x,r,m] of [[-.48,.13,iron],[-.515,.095,black],[-.55,.038,light]])
    part(cam,new T.CylinderGeometry(r,r,.06,24),m,x,0,0).rotation.z=Math.PI/2;
  for(const s of [-1,1]){
    const curve=new T.CatmullRomCurve3([[.35,0,.2],[.51,-.32,.25],[.2,-.41,.26],[0,-.16,.13]].map(([x,y,z])=>new T.Vector3(x,y,z*s)));
    part(cam,new T.TubeGeometry(curve,20,.017,8),black,0,0,0);
  }
  const lens=cam.children.find(m=>m.material===light);
  lens.material=light.clone();
  const parts=cam.children.slice();
  solids.push(...parts);
  let lastGap;
  return {light,parts,move(gap,z,broken){
    if(lastGap!==gap){
      leaf.position.y=lastGap=gap;
      leaf.updateWorldMatrix(true,true);
    }
    cam.rotation.order='YXZ';
    cam.rotation.y=Math.atan2(z,shutterX-1-scanX);
    cam.rotation.z=broken?1.63:Math.atan2(4.28,Math.hypot(z,shutterX-1-scanX));
    lens.material.color.setHex(broken?0x131312:0xffbd68);
    cam.updateWorldMatrix(true,true);
  }};
}
