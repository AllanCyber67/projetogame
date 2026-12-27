import {forearm,fabric as cloth,gloveCloth,gripLeather} from './outfit.js';
import * as T from '../novo-jogo/vendor/three.module.js';

const black=0x141c25,steel=0x455365,white=0x889daf,teal=0x39bcb6;
const materials=new Map();
export function group(parent) {
  const g=new T.Group();
  parent.add(g);
  return g;
}
function part(parent,geometry,color,x,y,z) {
  if (!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({
    color,roughness:.52,metalness:.24
  }));
  const mesh=new T.Mesh(geometry,materials.get(color));
  mesh.position.set(x,y,z);
  parent.add(mesh);
  return mesh;
}
export function box(parent,color,w,h,d,x,y,z) {
  return part(parent,new T.BoxGeometry(w,h,d),color,x,y,z);
}
function round(parent,color,w,h,d,x,y,z) {
  const mesh=part(parent,new T.SphereGeometry(1,14,10),color,x,y,z);
  mesh.scale.set(w/2,h/2,d/2);
  return mesh;
}
function shaft(parent,color,r,d,x,y,z) {
  const mesh=part(parent,new T.CylinderGeometry(r,r,d,18),color,x,y,z);
  mesh.rotation.x=Math.PI/2;
  return mesh;
}

export const capacity=8;
export function magazine(parent) {
  const root=group(parent);
  box(root,steel,.032,.126,.045,0,0,0);
  box(root,black,.042,.012,.056,0,-.065,0);
  box(root,teal,.043,.003,.057,0,-.06,0);
  // Janela lateral com uma posição visível por cartucho.
  box(root,black,.034,.116,.037,0,.005,0);
  const rounds=[];
  for(let i=0;i<capacity;i++) {
    const row=group(root);
    row.position.y=.041-i*.0125;
    for (const x of [-.014,.014]) {
      shaft(row,0xe7ae4e,.006,.025,x,0,.004);
      round(row,0xc97442,.011,.011,.016,x,0,-.01);
    }
    rounds.push(row);
  }
  return {root,fill(n) { rounds.forEach((r,i)=>r.visible=i<n); }};
}

export function suppressor(parent) {
  const root=group(parent);
  shaft(root,steel,.017,.028,0,0,-.012);
  shaft(root,black,.021,.148,0,0,-.097);
  for(const z of [-.028,-.036,-.044,-.157,-.168])
    shaft(root,0x374550,.022,.004,0,0,z);
  shaft(root,teal,.0215,.003,0,0,-.052);
  shaft(root,steel,.018,.004,0,0,-.173);
  shaft(root,0x06090c,.009,.002,0,0,-.176);
  return root;
}

export function pistol(parent) {
  const root=group(parent),slide=group(root);
  // Boca em -Z. A linha de mira passa pelos três pontos luminosos.
  box(root,black,.048,.035,.216,0,-.018,-.069);
  box(root,steel,.037,.015,.072,0,-.04,-.132);
  const grip=group(root);
  grip.rotation.x=-.16;
  box(grip,black,.046,.135,.066,0,-.088,.002);
  for (const s of [-1,1]) {
    box(grip,steel,.004,.095,.052,s*.023,-.095,.003);
    for (let i=0;i<8;i++) box(grip,black,.005,.004,.048,s*.024,-.06-i*.01,.003);
    box(grip,teal,.005,.012,.031,s*.024,-.043,.003);
  }
  box(root,black,.016,.036,.008,0,-.048,-.087);
  box(root,black,.016,.007,.064,0,-.065,-.061);
  box(root,steel,.009,.023,.008,0,-.043,-.052).rotation.x=.33;
  const contour=new T.Shape();
  contour.moveTo(-.026,0);
  for (const [x,y] of [[.026,0],[.026,.031],[.017,.041],[-.017,.041],[-.026,.031]]) contour.lineTo(x,y);
  contour.closePath();
  part(slide,new T.ExtrudeGeometry(contour,{depth:.223,bevelThickness:.001,bevelSize:.001,bevelSegments:1}),
    white,0,0,-.183);
  box(slide,steel,.056,.011,.224,0,.004,-.071);
  pad(slide,black,.039,.032,.008,0,.018,.044);
  pad(slide,steel,.031,.021,.005,0,.019,.048);
  for(let i=0;i<3;i++) box(slide,black,.024,.0016,.002,0,.013+i*.005,.051);
  for(const side of [-1,1]) {
    pad(slide,black,.007,.011,.17,side*.021,.037,-.068);
    pad(root,steel,.009,.019,.042,side*.024,-.019,.016);
    for(let j=0;j<5;j++) box(slide,steel,.004,.014,.004,side*.027,.019,-.16+j*.008).rotation.x=.3;
  }
  pad(slide,black,.032,.005,.066,0,.042,-.055);
  pad(slide,steel,.024,.005,.05,0,.044,-.055);
  box(slide,steel,.036,.008,.058,0,.039,-.048);
  for (const s of [-1,1]) {
    for(let i=0;i<6;i++) box(slide,steel,.004,.022,.003,s*.027,.021,.029-i*.007).rotation.x=.24;
    box(slide,black,.004,.014,.082,s*.027,.02,-.128);
    box(slide,teal,.005,.005,.045,s*.027,.02,-.14);
    box(slide,black,.009,.010,.016,s*.012,.047,.021);
    box(slide,teal,.005,.004,.002,s*.012,.049,.031);
  }
  shaft(slide,steel,.016,.018,0,.021,-.187);
  shaft(slide,black,.011,.003,0,.021,-.197);
  box(slide,black,.007,.016,.009,0,.048,-.165);
  box(slide,0xff862e,.005,.005,.003,0,.052,-.158);
  return {root,slide};
}

// Cantos arredondados mantendo as faces planas dos painéis da luva.
function pad(parent,color,w,h,d,x,y,z) {
  const geo=new T.BoxGeometry(w,h,d,6,6,6),pos=geo.attributes.position;
  const glovePart=color===gloveCloth || color===gripLeather;
  const r=Math.min(w,h,d)*(glovePart ? .46 : .32);
  const limit=new T.Vector3(w/2-r,h/2-r,d/2-r);
  const low=limit.clone().negate(),v=new T.Vector3(),c=new T.Vector3();
  for(let i=0;i<pos.count;i++) {
    v.fromBufferAttribute(pos,i);
    c.copy(v).clamp(low,limit);
    v.sub(c).setLength(r).add(c);
    pos.setXYZ(i,v.x,v.y,v.z);
  }
  geo.computeVertexNormals();
  const mesh=part(parent,geo,color,x,y,z);
  if(glovePart) mesh.material=cloth(color);
  return mesh;
}
export function glove(parent,side) {
  const root=group(parent),fabric=gloveCloth,leather=gripLeather;
  const palm=group(root);
  palm.rotation.set(-.19,-side*.23,side*.12);
  palm.position.set(side*.042,-.091,.023);
  pad(palm,leather,.046,.088,.084,0,0,0);
  pad(palm,fabric,.052,.092,.09,side*.004,-.005,.014);
  for(let i=0;i<4;i++) {
    const finger=group(root);
    if(!i) root.userData.indexFinger=finger;
    finger.position.set(side*(.04-i*.002),-.061-i*.021,.004+i*.004);
    finger.rotation.x=-.09+i*.065;
    const length=side===1&&!i?.079:.052-i*.003;
    pad(finger,fabric,.026,.021,length,0,0,-length*.42);
    pad(finger,leather,.028,.019,.022,side*.002,0,-length*.7);
    pad(finger,leather,.052,.019,.024,-side*.021,0,-length).rotation.y=-side*.21;
    pad(finger,fabric,.023,.018,.029,-side*.047,0,-length+.009);

  }
  pad(root,fabric,.044,.055,.043,side*.016,-.077,.049).rotation.z=-side*.48;
  pad(root,leather,.068,.027,.032,-side*.003,-.055,.044).rotation.z=-side*.33;
  pad(root,fabric,.029,.026,.064,-side*.036,-.049,.012).rotation.y=side*.25;
  const cuff=group(root);
  cuff.position.set(side*.052,-.118,.07);
  cuff.rotation.set(.55,side*.43,0);
  pad(cuff,fabric,.091,.081,.086,0,0,-.008);
  pad(cuff,leather,.093,.083,.022,0,0,.022);
  return root;
}
export function sleeve(parent) {
  const mesh=forearm(parent);
  mesh.geometry.scale(1,.5,1);
  mesh.geometry.rotateX(Math.PI/2);
  return mesh;
}
export function connectArm(arm,hand,end) {
  const wrist=new T.Vector3(Math.sign(end.x)*.052,-.118,.07);
  hand.localToWorld(wrist);
  arm.position.lerpVectors(wrist,end,.5);
  arm.scale.z=wrist.distanceTo(end)+.025;
  arm.lookAt(end);
}
