import * as T from '../novo-jogo/vendor/three.module.js';

const black=0x141c25,steel=0x455365,white=0xcbd7da,teal=0x39bcb6;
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
    row.position.y=.056-i*.014;
    for (const x of [-.014,.014]) {
      shaft(row,0xe7ae4e,.006,.025,x,0,.004);
      round(row,0xc97442,.011,.011,.016,x,0,-.01);
    }
    rounds.push(row);
  }
  return {root,fill(n) { rounds.forEach((r,i)=>r.visible=i<n); }};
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
  box(slide,black,.041,.03,.005,0,.018,.043);
  box(slide,steel,.036,.008,.058,0,.039,-.048);
  for (const s of [-1,1]) {
    for(let i=0;i<6;i++) box(slide,steel,.004,.022,.003,s*.027,.021,.029-i*.007).rotation.x=.24;
    box(slide,black,.004,.014,.082,s*.027,.02,-.128);
    box(slide,teal,.005,.005,.045,s*.027,.02,-.14);
    box(slide,black,.013,.014,.019,s*.015,.047,.021);
    box(slide,teal,.005,.004,.002,s*.015,.05,.031);
  }
  shaft(slide,steel,.016,.018,0,.021,-.187);
  shaft(slide,black,.011,.003,0,.021,-.197);
  box(slide,black,.009,.015,.012,0,.048,-.165);
  box(slide,0xff862e,.005,.005,.003,0,.052,-.158);
  return {root,slide};
}

export function glove(parent,side) {
  const root=group(parent);
  round(root,0x233547,.091,.112,.096,side*.027,-.088,.025);
  for(let i=0;i<4;i++) {
    round(root,black,.084,.024,.043,side*.009,-.062-i*.021,-.034);
    round(root,0x344758,.033,.024,.056,side*.047,-.062-i*.021,-.015);
  }
  round(root,0x293c52,.035,.038,.094,-side*.032,-.059,.004).rotation.x=-.27;
  box(root,0x426681,.04,.014,.007,side*.027,-.081,.071);
  return root;
}
export function sleeve(parent) {
  return round(parent,0x213246,.106,.1,1,0,0,0);
}
export function connectArm(arm,hand,end) {
  const wrist=new T.Vector3(0,-.105,.043);
  hand.localToWorld(wrist);
  arm.position.lerpVectors(wrist,end,.5);
  arm.scale.z=(wrist.distanceTo(end)+.08)/2;
  arm.lookAt(end);
}
