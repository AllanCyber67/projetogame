import {pipes} from './ducts.js';
// Coordenadas em metros. Cada peça vai de back a front no eixo Z.
// A inclinação é a elevação por metro percorrido em direção a -Z.
export const ceiling=76;
export const pieces = [];
// A lista de objetos atingíveis também contém acessórios sem peça física.
export const pieceMeshes=new WeakMap();
export function movingMesh(piece) {
  const mesh=pieceMeshes.get(piece);
  if(!mesh) throw Error('Peça móvel sem malha registrada');
  return mesh;
}
function add(x, front, width, depth, top, thickness, slope=0, shell=false,stairs=false) {
  pieces.push({x, front, width, depth, top, thickness, slope, shell, stairs,
    left:x-width/2, right:x+width/2, back:front-depth});
}
add(0,24,48,48,0,1,0,true);
add(0,24,48,48,ceiling+1,1,0,true);
for (const sign of [-1,1]) {
  add(sign*24.5,24,1,48,ceiling,ceiling,0,true);
  if(sign<0) add(0,-24,48,1,ceiling,ceiling,0,true);
}

// Duas rotas até a passarela, com espaço livre sob ambas.
add(-7,10,4,10,0,.32,.36);
for (let i=0;i<20;i++) add(7,10-i*.5,4,.5,(i+1)*.18,.36,0,false,true);
add(0,0,18,3,3.6,.35);
for (const x of [-8,8]) add(x,-1, .5,1,3.25,3.25);
add(0,-5,4,3,4.05,.35);
add(0,-10,4,3,4.55,.35);
add(0,-15.5,9,4,4.55,.35);
add(6,-15.5,3,4,3.8,.35);
add(10,-15.5,3,4,3,.35);
add(14,-15.5,3,4,2.2,.35);
add(18,-15.5,3,4,1.4,.35);
add(21,-15.5,2,4,.7,.35);

// Passagens de 1,20 m e 1,08 m.
for (const [x,z,h] of [[0,8,1.2],[-15,1,1.08]]) {
  add(x,z,4,5,h+.3,.3);
  for (const side of [-1,1]) add(x+side*1.85,z,.3,5,h,h);
}
for (let i=0;i<4;i++) add(15,12-i*4,3,2,.6*(i+1),.32);
// Vão de 80 cm exclusivo para a rasteira.
add(-11,9,3,1.5,1.1,.3);
for (const x of [-12.35,-9.65]) add(x,9,.3,1.5,.8,.8);
// Escada de queda na parede esquerda. Cada lance tem 25 degraus.
export const landings=[];
for (let flight=0;flight<2;flight++) {
  const start=13-15.5*flight;
  const top=(flight+1)*4.5;
  for (let i=0;i<25;i++) {
    add(-21.5,start-i*.5,3.5,.5,flight*4.5+(i+1)*.18,.36,0,false,true);
  }
  const width=flight ? 13:11.25;
  add(-23.25+width/2,start-12.5,width,3,top,.35);
  landings.push(pieces.at(-1));
}
// Três voltas de 12 m. A faixa central fica livre para a queda do topo.
export const highRoute=[];
function deck(x,z,w,d,y,slope=0) {
  add(x,z+d/2,w,d,y,.32,slope);
  highRoute.push(pieces.at(-1));
}
for (let level=0;level<3;level++) {
  const base=9+12*level;
  const width=3-level*.4;
  // Saltos para leste. A última volta exige agarrar a borda mais alta.
  for (let i=0;i<4;i++) {
    const rise=level===2 ? [.24,.48,1.68,1.92][i] : (i+1)*.48;
    const offset=i===3 ? 0 : (i%2 ? 1:-1)*level*.35;
    deck(-6.75+5.25*i,-16.5+offset,i===3?3:width,i===3?3:width,base+rise);
  }
  deck(9,-8,width,14,base+6.96,-.36);
  deck(9,.5,3,3,base+6.96);
  // Passarelas para oeste, com vãos maiores a cada volta.
  const span=17.75, gap=1.3+.45*level, length=(span-2*gap)/3;
  for (let i=0;i<3;i++) {
    deck(7.5-length/2-i*(length+gap),.5,length,1.85-.35*level,base+6.96);
  }
  deck(-11.75,.5,3,3,base+6.96);
  deck(-11.75,-8,width,14,base+6.96,.36);
  deck(-11.75,-16.5,3,3,base+12);
  if (level<2) landings.push(pieces.at(-1));
}
// Mirante de 45 m, com saída sobre o piso livre entre os dois percursos.
deck(-11.75,-19.5,3,3,45);
deck(-6,-19.5,8.5,2,45);
deck(-3.25,-14.5,3,8,45);
deck(-3.25,-9,4,3,45);
landings.push(pieces.at(-1));

// Galeria superior. Os módulos são sólidos e têm faces livres para as mãos.
export const modules=[], tunnels=[], planters=[];
function block(x,z,w,d,y,thickness) {
  add(x,z+d/2,w,d,y,thickness);
  return pieces.at(-1);
}
// A travessa tem colisão de corpo. Os raios acertam os próprios tubos.
const [pipeA,pipeB]=pipes;
const crossbar=block((pipeA.x+pipeB.x)/2,pipeA.z,pipeB.x-pipeA.x,.25,pipeA.top+.585,.25);
crossbar.display=crossbar.bodyOnly=true;
function tunnel(x,z,y,clearance,length,span=length) {
  block(x,z,4,span,y,.35);
  for (const side of [-1,1]) block(x+side*1.88,z,.24,length,y+clearance,clearance);
  block(x,z,4,length,y+clearance+.24,.24);
  tunnels.push({x,z,y,clearance,length});
}
for (let i=0;i<4;i++) {
  const shift=i%2 ? .43:-.43;
  modules.push(block(-3.25+shift,-6+i*3,3,3,47+i*2,2));
  modules.push(block(.25+i*3,13.5+shift,3,3,55+i*2,2));
  modules.push(block(13+shift,4-i*3,3,3,63+i*2,2));
}
tunnel(-3.25,8,53,2.65,7);
block(-3.25,13.5,4,4,53,.35);
block(13,13.5,4.5,4,61,.35);
tunnel(13,8.5,61,1.32,3,6);
export const wall=block(13,-15.5,4,4,73,4);
landings.push(wall);
landings.push(block(13,-10,7,7,69,.4));

// Vasos fora das linhas de salto. A folhagem é flexível e decorativa.
for (const [x,z,y] of [[-4.55,14.85,53],[14.55,14.85,61],[10.4,-12.6,69],
  [10.4,-7.4,69],[-4,11,0],[4,11,0],[19,8,0],[-16,12,0],[3.4,-18.5,4.55],
  [-2.25,-68.55,0],[2.25,-68.55,0],
  [-2.85,-94.45,0],[2.85,-94.45,0]]) {
  block(x,z,1,1,y+.66,.66);
  planters.push({x,z,y});
}

export const surface = (p,z,x=p.x) => p.yaw
  ? p.top+p.gradeX*(x-p.x)-p.slope*(z-p.cz)
  : p.top+p.slope*(p.front-z)+(p.railX||0)*(x-p.x);

// Bancada ao lado do ponto de entrada, com vão livre entre os pés.
export const bench={x:-1.85,z:14.7,y:.94};
block(bench.x,bench.z,1.8,.82,bench.y,.105);
for (const side of [-1,1]) block(bench.x+side*.76,bench.z,.09,.69,.835,.835);

// Ala de treino atrás da bancada. As folhas são as próprias peças de colisão.
export const gates=[];
function panel(x,z,w,h,d,y,color) {
  const p=block(x,z,w,d,y+h/2,h);
  p.shell=true;
  p.color=color;
  return p;
}
export const halfGate=2.8;
const metal=0x617686;
panel(0,24.5,48,ceiling-4.3,1,(ceiling+4.3)/2);
for(const s of [-1,1]) panel(s*13.4,24.5,21.2,4.3,1,2.15);
panel(0,78.5,24,1,109,-.5,0xbac6ce);
panel(0,78.5,24,.4,109,6.2,0x8495a4);
panel(0,132.5,24,6,1,3);
for(const s of [-1,1]) panel(s*12.25,78,.5,6,108,3);
for(let i=0;i<3;i++) {
  const z=24+i*26,x=[0,7,-7][i];
  if(i) {
    for(const s of [-1,1]) {
      const w=12-s*x-halfGate;
      panel(s*(12-w/2),z+.5,w,4.3,1,2.15);
    }
    panel(0,z+.5,24,1.7,1,5.15);
  }
  const leaves=[-1,1].map(s=>panel(x+s*halfGate/2,z+.22,halfGate,4.3,.44,2.15,metal));
  const covers=[
    [[-4,6,4,1.6],[4,9,5,2],[-6,14,4,2.2],[0,18,5,1.2],[8,19,4,1.7]],
    [[5,6,6,1.8],[-6,8,5,2.4],[0,12,5,1.4],[7,16,5,2.3],[-6,19,7,1.8]],
    [[-6,6,5,1.6],[6,6,5,1.6],[0,10,6,2.4],[-7,15,4,2],[7,15,4,2],[0,20,5,1.2]]
  ][i].map(([x,d,w,h])=>block(x,z+d,w,1.2,h,h));
  gates.push({x,z,leaves,covers});
}

// Salas de passagem com portas de vaivém.
export const passages=[{x:0,z:102},{x:5,z:117}];
for(const {x,z} of passages) {
  for(const side of [-1,1]) {
    const width=12-side*x-1.32;
    panel(side*(12-width/2),z+.5,width,2.65,1,1.325);
  }
  panel(0,z+.5,24,3.35,1,4.325);
}
for(const [x,z,w,h] of [[-5,109,5,1.2],[4,110,6,1.7],[-4,124,4,1.6],[5,125,3,1.25]]) {
  block(x,z,w,2,h,h);
}

// Elevador da sala principal, com saída para a primeira volta do percurso alto.
export const lift={x:10.8,z:13,height:15.96};
const graphite=0x36404a;
lift.floor=panel(lift.x,13,4,.22,4,0,graphite);
lift.rails=[-1,1].map(s=>panel(lift.x+1.94*s,13,.1,.72,4,.47,graphite));
for(const s of [-1,1]) {
  panel(lift.x+s*1.78,10.84,.43,18.7,.32,9.35,graphite);
  panel(lift.x+s*2.17,15.12,.31,1.52,.32,.76,graphite);
  panel(lift.x+s*2.17,15.35,.31,1.52,.32,lift.height+.76,graphite);
}
panel(lift.x,10.86,3.15,18.7,.28,9.35,0x58626e);
panel(lift.x,11.21,.92,18.7,.42,9.35,0x222b36);
panel(12.05,16.2,7.5,.3,2.4,lift.height-.15,0x9baab5);
panel(14.55,7,2.5,.3,16,lift.height-.15,0x9baab5);
panel(11.9,.5,2.8,.3,3,lift.height-.15,0x9baab5);
lift.rails.push(panel(lift.x,11.68,1.12,1.62,.44,.92,graphite));

// Campanha isolada ao norte do lobby.
export const campaignX=-9, corridorHeight=6;
const h=corridorHeight;
const end=-70;
panel(0,-50.25,6,1,40.5,-.5);
panel(0,-50.25,6,.4,40.5,h+.2);
panel(0,-29.8,6,h,.4,h/2);
// Recepção de 22 m por 22 m depois do batente.
export const receptionHeight=8.5;
const rh=receptionHeight;
panel(0,-81.5,22,1,22,-.5);
panel(0,-81.5,22,.4,22,rh+.2);
// Corredor das missões, com um metro de batente na saída da recepção.
export const missionHall={half:3.6,front:-92.5,back:-113};
const {half,front,back}=missionHall;
const length=front-back;
panel(0,(front+back)/2,2*half,1,length,-.5);
panel(0,(front+back)/2,2*half,.4,length,h+.2);
// Modelo padrão de sala. A abertura acompanha a largura do corredor de acesso.
export const standardRoom={size:22,height:h,tileCount:18,light:0xffedc5};
export const standardRooms=[];
function buildStandardRoom(entry,opening) {
  const {size,height}=standardRoom;
  const center=entry-size/2;
  const wing=(size-opening)/2;
  panel(0,center,size,1,size,-.5);
  panel(0,center,size,.4,size,height+.2);
  panel(0,entry-size-.2,size,height,.4,height/2);
  for(const side of [-1,1]) {
    panel(side*(size/2+.2),center,.4,height,size,height/2);
    panel(side*(size-wing+.4)/2,entry+.2,wing-.4,height,.4,height/2);
  }
  standardRooms.push({center,...standardRoom});
}
buildStandardRoom(back,2*half);
for(const s of [-1,1]) {
  panel(s*(half+.2),(front-1+back)/2,.4,h,length-1,h/2);
  panel(s*6.16,front-.5,9.68,rh,1,rh/2);
}
panel(0,front-.5,2.64,rh-2.65,1,(rh+2.65)/2);
for(const s of [-1,1]) {
  panel(s*3.2,-49.75,.4,h,39.5,h/2);
  panel(s*7,end,8,rh,1,rh/2);
  if(s>0) panel(11.2,-81.5,.4,rh,22,rh/2);
  panel(s*2.16,end,1.68,2.65,1,1.325);
}
panel(0,end,6,rh-2.65,1,(rh+2.65)/2);
passages.push({x:0,z:end-.5,campaign:true},{x:0,z:front-1,campaign:true});

// Ateliê do lobby. Os tampos usam faixas estreitas para acompanhar a curva.
export const atelier=[-13.5,-16.3,-19.1,-21.9];
function roundPot(x,z,r,h,base=0) {
  const p=block(x,z,2*r,2*r,base+h,h);
  Object.assign(p,{roundRadius:r,display:true,shell:true});
  return p;
}
function display(x,z,w,d,top,h) {
  block(x,z,w,d,top,h).display=true;
}
atelier.forEach((x,i)=>{
  for(let j=-3;j<=3;j++) display(x,22+j*.18,2*Math.sqrt(.63**2-(j*.18)**2),.18,.8,.08);
  display(x,22,.36,.36,.72,.72);
  const height=[.65,.72,.66,.51][i];
  display(x,22,i===3 ? .57:.4,.4,.8+height,height);
});

export const salons=[
  {z:-6.8,r:.8,y:.76},
  {z:-12.8,r:1.08,y:.84},
  {z:-18.8,r:1.32,y:.64}
];
for(const {z,r,y} of salons) {
  const x=-21.3;
  display(-21.65,z,4.7,5.94,4.55,.14);
  for(let j=-4;j<=4;j++) {
    const offset=j*r/4.5;
    display(x,z+offset,2*Math.sqrt(r*r-offset*offset),r/4.5,y,.09);
  }
  display(x,z,.52,.52,y-.09,y-.09);
  for(const side of [-1,1]) {
    const seat=z+side*(r+.56);
    display(x,seat,.76,.76,.48,.48);
    display(x,seat+side*.32,.74,.13,1.04,.56);
  }
}

// Mostruário de corredor junto à parede norte do lobby.
export const alcoves=[-16.5,-11.5,-6.5];
display(alcoves[0],-23.6,2.54,.61,.49,.21);
display(alcoves[0],-23.83,2.46,.19,.85,.36);
for(const side of [-1,1]) display(alcoves[0]+side*.97,-23.6,.11,.48,.28,.28);
display(alcoves[1],-23.71,2.7,.46,.9,.32);
for(const side of [-1,1]) display(alcoves[2]+side*1.39,-23.55,.56,.56,side<0 ? .7:1.95,side<0 ? .7:1.95);

// Cobertura do mostruário técnico. As grelhas usam o próprio piso do lobby.
export const utilityBay={x:0,z:-24,height:4.2};
display(utilityBay.x,utilityBay.z+1.9,7.96,3.8,utilityBay.height+.14,.14);

// Viveiro do ateliê. Apenas os suportes rígidos têm colisão.
export const nursery=[5.65,8.85,12.05,15.25,18.45,21.65];
nursery.forEach((x,i)=>{
  if(i<2) roundPot(x,-22.72,.45,.78);
  if(i===2) display(x,-23.83,2.34,.34,3.48,2.8);
  if(i===3) display(x,-23.67,2.1,.61,.62,.62);
  if(i>=4) {
    display(x,-23,3.18,2,4.65,.13);
    display(x,-22.9,.76,.76,3.49,.46);
  }
});

// Sala 2. O balcão separa a faixa esquerda de parede a parede.
export const reception={
  pots:[],
  desk:{x:-5.4,z:-81.5,length:22},
};
for(const z of [-71.15,-91.85]) for(const side of [-1,1]) {
  const x=side*2.1;
  reception.pots.push({x,z});
  roundPot(x,z,.273,.68);
}
const desk=reception.desk;
display(desk.x,desk.z,1,desk.length,1.12,1.12);
display(desk.x-.666,desk.z,.48,desk.length,.8085,.067);
for(const s of [-1,1]) {
  if(s>0) display(10.94,desk.z,.12,22,rh,rh);
  display(s*6.165,-70.56,9.43,.12,rh,rh);
}
for(const s of [-1,1]) display(s*6.165,-92.44,9.43,.12,rh,rh);
display(0,-92.44,2.9,.12,rh,rh-2.79);
display(0,-70.56,2.9,.12,rh,rh-2.79);

// Banquetas corridas. Cada faixa acompanha o arco até a parede direita.
export const booths={start:6.25,wall:10.86,radius:1.18,half:2.17,centers:[]};
for(let i=-2;i<=2;i++) {
  const {start,wall,radius,half}=booths;
  const z=desk.z+2*half*i;
  booths.centers.push(z);
  for(const [depth,top] of [[.88,.52],[.23,1.22]]) {
    const length=wall-radius-start;
    for(const s of [-1,1]) {
      display(start+length/2,z+s*(half-depth/2),length,depth,top,top);
      const step=radius/10;
      for(let j=0;j<10;j++) {
        const u=(j+.5)*step;
        const outer=Math.sqrt(radius**2-u*u);
        const inner=Math.sqrt(Math.max(0,(radius-depth)**2-u*u));
        display(wall-radius+u,z+s*(half-radius+(outer+inner)/2),step,outer-inner,top,top);
      }
    }
    display(wall-depth/2,z,depth,2*(half-radius),top,top);
  }
}

export const boothTable={x:8.04,width:2.36,depth:1.1,height:.82};
for(const z of booths.centers) {
  const {x,width,depth,height}=boothTable;
  display(x,z,width,depth,height,.084);
  for(const s of [-1,1]) display(x+s*.66,z,.17,.17,height-.084,height-.084);
}

// Vão real na parede oeste. A face do ripado fica em x=-10.88.
export const barShelves={x:-11.25,z:-79.5,width:12,levels:[1.22,2.03,2.84],
  sides:[[-89.1,6.8],[-71.9,2.8]],opening:12.4,top:4.9};
for(const [z,width] of barShelves.sides) {
  panel(-11.2,z,.4,rh,width,rh/2);
  display(-10.94,z,.12,width,rh,rh);
}
const {z,opening,top,levels}=barShelves;
panel(-11.2,z,.4,rh-top,opening,(rh+top)/2);
panel(-11.85,z,.4,top,opening,top/2,0x41261e);
display(-11.26,z,.76,opening,levels[0],levels[0]);
for(const s of [-1,1]) display(-11.26,z+s*6.1,.76,.2,top,top);
for(const level of levels.slice(1)) display(-11.26,z,.76,12,level,.09);
for(const s of [-1,1]) display(-11.26,z+s*2,.76,.085,levels[2],levels[2]-levels[0]);
export const coolers={x:-10.32,centers:[-87.02,-88.64,-90.26]};
for(const z of coolers.centers) display(coolers.x,z,1.08,1.52,2.68,2.68);

// Átrio da campanha. Coordenadas locais centradas no vão aberto.
export const atriumZ=-260, atriumHeight=216;
export const deskZ=2.4,deskScale=.78,cardLiftZ=-5.05;
export const receptionWalls=[[-36,cardLiftZ-1.7],[cardLiftZ+1.7,deskZ-.66],[deskZ+.66,36]];
export let cardStop;
export function deskBounds(z) {
  const d=Math.max(0,Math.abs(z)-3);
  return [34.5-Math.sqrt(Math.max(0,9-d*d)),34.5-Math.sqrt(Math.max(0,2.25-d*d))];
}
function atriumBox(x,z,w,d,top,base=0) {
  add(x,atriumZ+z+d/2,w,d,top,top-base,0,true);
  pieces.at(-1).display=true;
}
export const stairRun=Array.from({length:55},(_,i)=>({z:36.4+i*.8,y:-(i+1)*.16}));
export const startStep=stairRun.at(-2);
export const palms=[],piers=[];
atriumBox(0,0,72,72,0,-1);
export const groundStairs=[];
for(const s of [-1,1])atriumBox(s*18.7,-36.5,34.6,1,atriumHeight);
atriumBox(0,-36.5,2.8,1,atriumHeight,2.7);
// Poço junto à escada. A cabine é repetida no espaço isolado da fase seguinte.
export const arrivalZ=atriumZ-200;
// Cada parada conserva seu próprio espaço e colisões.
export const hallZ=atriumZ-400;
export const blankZ=hallZ-200;
export const arrivalSides=[-3.25,3.25];
export const hallArrival=hallZ+arrivalSides[1];
export const blueZ=blankZ-200;
export const liftFloors=[atriumZ,arrivalZ,hallArrival,...arrivalSides.map(z=>blankZ+z),atriumZ-8,blueZ,hallZ-3.25];
export const liftStops=[];
for(const origin of liftFloors) {
  const dz=origin-atriumZ;
  const height=atriumHeight;
  const center=dz+4;
  if(origin===atriumZ){
    atriumBox(-36.5,0,1,4.6,height);
    for(const s of [-1,1])atriumBox(-36.5,s*20.85,1,30.3,height);
  }
  atriumBox(-36.5,center,1,3.4,height,3.2);
  for(const side of [-1,1]) {
    const edge=dz+side*36;
    const jamb=center+side*1.7;
    if(origin===arrivalZ) atriumBox(-36.5,(edge+jamb)/2,1,Math.abs(edge-jamb),height);
    atriumBox(-38.5,center+side*1.8,3,.2,3.5);
  }
  atriumBox(-40.1,center,.2,3.8,3.5);
  atriumBox(-38,center,4,3.4,0,-1);
  atriumBox(-38,center,4,3.4,3.5,3.2);
  atriumBox(-36.12,center,.22,3.4,3.2);
  liftStops.push(pieces.at(-1));
}
// Galeria fechada centrada na porta da cabine, de x=-36 até x=48.
export const hallShell=[];
function hallBox(x,y,z,w,h,d,paint) {
  atriumBox(x,hallZ-atriumZ+4+z,w,d,y+h/2,y-h/2);
  hallShell.push({x,y,z,w,h,d,paint});
}
export const hallHeight=14.5,hallCenter=hallZ+4;
export const blueShell=[];
function blueBox(x,y,z,w,h,d,paint='wall'){
  atriumBox(x,blueZ+4-atriumZ+z,w,d,y+h/2,y-h/2);
  blueShell.push({x,y,z,w,h,d,paint});
}
blueBox(6,-.5,0,84,1,16,'floor');
blueBox(6,15,0,84,1,16,'ceiling');
blueBox(48.5,7.25,0,1,14.5,16);
blueBox(-36.5,8.85,0,1,11.3,16);
for(const side of [-1,1]){
  blueBox(6,7.25,side*8.5,84,14.5,1);
  blueBox(-36.5,1.6,side*4.85,1,3.2,6.3);
  for(const x of [-23,-3,17,37])blueBox(x,7.25,side*6.95,2,14.5,2.1);
}
export const blankShell=[];
function blankBox(x,y,z,w,h,d,paint) {
  atriumBox(x,blankZ+4-atriumZ+z,w,d,y+h/2,y-h/2);
  blankShell.push({x,y,z,w,h,d,paint});
}
// Dois lances por lado. Degraus, corrimãos e colisões compartilham o perfil.
export const upperDeck={start:-16,count:24,tread:.56,rise:.16,inner:4.4,landing:3.2};
const {start,count,tread,rise,inner,landing}=upperDeck;
const mid=start+count/2*tread,edge=mid+landing+count/2*tread,level=count*rise;
const profile=[[start,0],[mid,level/2],[mid+landing,level/2],[edge,level]];
Object.assign(upperDeck,{mid,edge,level,profile});
blankBox((-36+edge)/2,-.5,0,36+edge,1,16,'floor');
blankBox((37+edge)/2,(level-.13)/2,0,37-edge,level-.13,16,'wall');
blankBox((37+edge)/2,level-.065,0,37-edge,.13,16,'floor');
// Uma colisão por degrau, com revestimento independente no topo.
function stairBlock(x,h,z,w,depth=8-inner,base=0) {
  const skin=.052;
  atriumBox(x,blankZ+4-atriumZ+z,w,depth,h,base);
  Object.assign(pieces.at(-1),{stairs:true,stepRise:rise,stepRun:tread});
  blankShell.push({x,y:(base+h-skin)/2,z,w,h:h-base-skin,d:depth,paint:'wall'},
    {x,y:h-skin/2,z,w,h:skin,d:depth,paint:'floor'});
}
for(const side of [-1,1]) {
  const z=side*(8+inner)/2;
  for(let i=0;i<count;i++) {
    const h=(i+1)*rise,x=start+(i+.5)*tread+(i>=count/2?landing:0);
    stairBlock(x,h,z,tread);
  }
  stairBlock(mid+landing/2,level/2,z,landing);
  for(let i=1;i<profile.length;i++) {
    const [x,y]=profile[i-1],[end,top]=profile[i];
    atriumBox((x+end)/2,blankZ+4-atriumZ+side*inner,end-x,.1,(y+top)/2+1.103,-1);
    Object.assign(pieces.at(-1),{railX:(top-y)/(end-x),baseY:0,handrail:true});
  }
}
atriumBox(edge,blankZ+4-atriumZ,.1,2*inner,level+1.103,level-.16);
pieces.at(-1).handrail=true;
// Mobiliário do patamar inferior, espelhado em torno do eixo do corredor.
export const lowerStations=[-32.5,-27.5];
export const lowerPots=[-34.8,-30,-25.2];
for(const x of lowerStations) {
  blankBox(x,.51,-7.62,2.44,1.02,.76,'bench');
  atriumBox(x,blankZ+4-atriumZ+7.6,2.44,.8,.55,.34);
}
for(const x of lowerPots) for(const side of [-1,1])
  roundPot(x,blankZ+4+side*7.28,.45,.78);
export const cornerPots=[-1,1].map(side=>[edge-.93,side*(inner-.93)]);
for(const [x,z] of cornerPots) roundPot(x,blankZ+4+z,.54,.936);
export const warehouseHeight=30;
blankBox(57,level-.065,0,40,.13,28,'floor');
blankBox(.5,hallHeight+.5,0,73,1,16,'ceiling');
blankBox(57,warehouseHeight+.5,0,40,1,28,'ceiling');
blankBox(37,(warehouseHeight+hallHeight)/2,0,.36,warehouseHeight-hallHeight,16,'wall');
// Sanitário individual da recepção, além da parede do fundo.
for(const side of [-1,1]){
  blankBox(77.5,warehouseHeight/2,side*7.33,1,warehouseHeight,13.34,'wall');
  blankBox(79.55,level+1.65,side*1.5,3.1,3.3,.2,'wall');
}
blankBox(77.5,(warehouseHeight+level+2.65)/2,0,1,warehouseHeight-level-2.65,1.32,'wall');
blankBox(79.05,level-.1,0,4.1,.2,2.8,'floor');
blankBox(79.05,level+3.25,0,4.1,.2,2.8,'ceiling');
blankBox(81.2,level+1.65,0,.2,3.3,2.8,'wall');
blankBox(78.91,level+.8,-1.12,1.12,.22,.56,'marble');
blankBox(80.77,level+.32,.28,.66,.28,.49,'marble');
for(const s of [-1,1]) {
  blankBox(.5,hallHeight/2,s*8.5,73,hallHeight,1,'wall');
  blankBox(37,warehouseHeight/2,s*11,.36,warehouseHeight,6,'wall');
  if(s>0)blankBox(57,warehouseHeight/2,14.5,40,warehouseHeight,1,'wall');
  const outer=arrivalSides[1]+1.7;
  blankBox(-36.5,1.6,s*(8+outer)/2,1,3.2,8-outer,'wall');
}
blankBox(-36.5,1.6,0,1,3.2,2*(arrivalSides[1]-1.7),'wall');
blankBox(-36.5,(hallHeight+3.2)/2,0,1,hallHeight-3.2,16,'wall');
export const fountains=[23.55,27,30.45];
export const fountainPots=[21.18,25.275,28.725,32.82];
export const hallStaircase=false;
export const hallExits=(hallStaircase?[-13,7,27]:[-13,7]).map((x,i)=>({open:i===2,departure:5*(i+1),x:x-.66,z:hallCenter-8,side:-1,
  angle:0,speed:0,hold:0,latched:0,openSign:1,single:true}));
export const hallDoors=hallExits.filter(exit=>!exit.open);
const doorColumns=[-23,-3,17,37];
export const hallPlants=doorColumns.flatMap(x=>[[x,-5.45],[x,5.45]]);
for(const [x,z] of hallPlants) roundPot(x,hallCenter+z,.45,.78);
for(const side of [-1,1]) roundPot(43.55,hallCenter+side*2.05,.45*.32,.78*.32,.91);
hallBox(6,-.5,0,84,1,16,'floor');
hallBox(6,hallHeight+.5,0,84,1,16,'ceiling');
export const hallStops=[];
hallBox(48.5,1.6,0,1,3.2,7.2,'wall');
hallBox(48.5,(hallHeight+3.2)/2,0,1,hallHeight-3.2,16,'wall');
for(const s of [-1,1]) {
  hallBox(48.5,1.6,s*7.5,1,3.2,1,'wall');
  const z=hallCenter-atriumZ+s*5.3;
  atriumBox(50,z,4,3.4,0,-1);
  atriumBox(50,z,4,3.4,3.5,3.2);
  atriumBox(52.1,z,.2,3.8,3.5);
  for(const side of [-1,1]) atriumBox(50,z+side*1.8,4,.2,3.5);
  atriumBox(48.12,z,.22,3.4,3.2);
  hallStops.push(pieces.at(-1));
}
hallBox(6,hallHeight/2,8.5,84,hallHeight,1,'wall');
for(const s of [-1,1]) hallBox(-36.5,1.6,s*6.475,1,3.2,3.05,'wall');
hallBox(-36.5,1.6,0,1,3.2,3.1,'wall');

hallBox(-36.5,(hallHeight+3.2)/2,0,1,hallHeight-3.2,16,'wall');
let edgeX=-36;
for(const door of hallExits) {
  const x=door.x+.66,half=door.open?2.5:.66,height=door.open?4.5:2.65;
  hallBox((edgeX+x-half)/2,hallHeight/2,-8.5,x-half-edgeX,hallHeight,1,'wall');
  edgeX=x+half;
  hallBox(x,(hallHeight+height)/2,-8.5,2*half,hallHeight-height,1,'wall');
  if(door.open) continue;
  const lounge=x<0,w=lounge?18:12,d=lounge?18:11,h=lounge?11:7;
  hallBox(x,-.25,-8.5-d/2,w,.5,d+1,lounge?'carpet':'floor');
  hallBox(x,h+.25,-9-d/2,w,.5,d,'ceiling');
  hallBox(x,h/2,-9.25-d,w,h,.5,'wall');
  for(const side of [-1,1]) hallBox(x+side*(w/2+.25),h/2,-9-d/2,.5,h,d,'wall');
}
for(const x of [1.29,12.71]) for(const z of [-9.29,-19.71])
  hallBox(x,3.5,z,.58,7,.58,'wall');
export const loungePlants=[];
for(const sx of [-1,1]) for(const sz of [-1,1]) {
  const x=-13+sx*6.45,z=-18+sz*6.45;
  loungePlants.push([x,z]);
  roundPot(x,hallCenter+z,.56,.975);
  // A face chanfrada ocupa os três metros finais de cada parede.
  for(let i=0;i<16;i++) {
    const depth=(i+.5)*3/16;
    atriumBox(-13+sx*(6+depth),hallCenter-atriumZ-18+sz*(9-depth/2),3/16,depth,11);
  }
}
export const sofaStart=-.64,sofaEnd=Math.PI+.64;
// Duas faixas concêntricas contínuas, sem saliências entre almofadas.
for(const [inner,outer,h] of [[1.95,2.6,.48],[2.6,2.92,1.08]]) {
  const p=block(-13,hallCenter-18,2*outer,2*outer,h,h);
  Object.assign(p,{display:true,shell:true,sofa:{inner,outer}});
}
roundPot(-13,hallCenter-18,.945,.08,.72).table=true;
roundPot(-13,hallCenter-18,.16,.72);
roundPot(-13,hallCenter-18,.57,.1);
// Portas de retorno nos boxes, em coordenadas locais da parede direita.
export const stalls=[-11,-14.5,-18].map(z=>({
  x:z-.66,z:9.5,origin:hallCenter,side:-1,angle:0,speed:0,hold:0,single:true,latched:0
}));
// Os boxes usam os limites do banheiro como paredes externas.
for(const z of [-12.75,-16.25]) hallBox(11.33,1.55,z,3.34,3.1,.22,'wall');
let jamb=-9;
for(const leaf of stalls) {
  const z=leaf.x+.66;
  hallBox(9.55,1.55,(jamb+z+.66)/2,.22,3.1,jamb-z-.66,'wall');
  jamb=z-.66;
  roundPot(12.46,hallCenter+z,.43,.28,.22);
  hallBox(12.874,.352,z,.25,.24,.48,'marble');
}
hallBox(9.55,1.55,(jamb-20)/2,.22,3.1,jamb+20,'wall');
atriumBox(1.68,hallCenter-atriumZ-14.5,1.36,11,.94,.64);
export const parapets=[],undersides=[];
if(hallStaircase) {
// Quatro lances ao redor do vazio, dois circuitos em cada sentido.
hallBox(27,-.2,-11,5,.4,6,'floor');
hallBox(27,4.75,-11.5,5,.5,5,'ceiling');
for(const s of [-1,1]) hallBox(27+2.75*s,2.25,-11.5,.5,4.5,5,'wall');
// Desembarque lateral no primeiro circuito completo.
hallBox(40.75,2,-22,.5,50,16,'wall');
hallBox(24.25,2,-24.5,.5,50,11,'wall');
hallBox(24.25,-6.38,-16.5,.5,33.24,5,'wall');
hallBox(24.25,20.87,-16.5,.5,12.26,5,'wall');
hallBox(21.25,9.99,-16.5,6.5,.5,5,'floor');
hallBox(21.25,14.99,-16.5,6.5,.5,5,'ceiling');
for(const s of [-1,1]) {
  hallBox(21.25,12.49,-16.5+s*2.75,6.5,4.5,.5,'wall');
  hallBox(17.75,11.84,-16.5+s*2.1,.5,3.2,.8,'wall');
}
hallBox(17.75,14.09,-16.5,.5,1.3,5,'wall');
const stairStop=hallCenter-atriumZ-16.5;
atriumBox(16,stairStop,4,3.4,10.24,9.74);
atriumBox(16,stairStop,4,3.4,13.74,13.44);
atriumBox(13.9,stairStop,.2,3.8,13.74,10.24);
for(const s of [-1,1]) atriumBox(16,stairStop+s*1.8,4,.2,13.74,10.24);
atriumBox(17.88,stairStop,.22,3.4,13.44,10.24);
hallStops.push(pieces.at(-1));
hallBox(32.5,2,-30.25,16,50,.5,'wall');
hallBox(35,2,-13.75,11,50,.5,'wall');
hallBox(27,-11.7,-13.75,5,22.6,.5,'wall');
hallBox(27,15.75,-13.75,5,22.5,.5,'wall');
hallBox(32.5,27.25,-22,16,.5,16,'ceiling');
hallBox(32.5,-22.75,-22,16,.5,16,'floor');
const corners=[[27,-16.5],[38,-16.5],[38,-27.5],[27,-27.5]];
for(let flight=-8;flight<=8;flight++) {
  const k=(flight+8)%4,[x,z]=corners[k],[nx,nz]=corners[(k+1)%4];
  const dx=Math.sign(nx-x),dz=Math.sign(nz-z),y=flight*2.56;
  hallBox(x,y-.26,z,5,.52,5,'floor');
  // Junção horizontal comum aos dois lances, sem faces superiores sobrepostas.
  const cx=x+Math.sign(32.5-x)*2.38,cz=z+Math.sign(-22-z)*2.38;
  hallBox(cx,y+.52,cz,.24,1.04,.24,'bench');
  if(flight===8) {
    hallBox(x+2.38,y+.52,z+.12,.24,1.04,4.76,'bench');
    continue;
  }
  if(flight===-8) hallBox(x-.12,y+.52,z-2.38,4.76,1.04,.24,'bench');
  const w=dx?6:.24,d=dz?6:.24,px=cx+dx*3.12,pz=cz+dz*3.12;
  const h=y+1.28+1.04;
  atriumBox(px,hallCenter-atriumZ+pz,w,d,h,h-1.22);
  const rail=pieces.at(-1);
  rail.railX=dx*2.56/6;
  rail.slope=-dz*2.56/6;
  rail.top-=rail.slope*d/2;
  parapets.push({x:px,y:h-.61,z:pz,w,d,riseX:rail.railX,riseZ:-rail.slope});
  // A laje inclinada penetra a base dos degraus, sem mudar a superfície pisável.
  const midX=x+dx*5.5,midZ=z+dz*5.5,top=y+1.28-.17;
  const width=dx?6:5,depth=dz?6:5;
  atriumBox(midX,hallCenter-atriumZ+midZ,width,depth,top,top-.35);
  const slab=pieces.at(-1);
  slab.railX=rail.railX;
  slab.slope=rail.slope;
  slab.top-=slab.slope*depth/2;
  slab.underside=true;
  undersides.push({thickness:.35,x:midX,y:top-.175,z:midZ,w:width,d:depth,riseX:rail.railX,riseZ:-rail.slope});
  for(let i=0;i<16;i++) {
    const t=2.5+(i+.5)*.375,h=y+(i+1)*.16;
    const px=x+dx*t,pz=z+dz*t;
    hallBox(px-dz*.12,h-.17,pz+dx*.12,dx?.375:4.76,.34,dz?.375:4.76,'floor');
  }
}
} else {
  for(const x of fountains) hallBox(x,.51,-7.62,2.44,1.02,.76,'bench');
  for(const x of fountainPots) roundPot(x,hallCenter-7.48,.288,.50);
}
hallBox((48+edgeX)/2,hallHeight/2,-8.5,48-edgeX,hallHeight,1,'wall');
export const waitingSeats=[-13,7,27];
export const hallColumns=[],upperColumns=[];
for(const side of [-1,1]) {
  const centers=doorColumns;
  const width=1.86,base=1.35,top=4.25;
  for(const x of centers) {
    hallColumns.push({x,side,width,base,top});
    atriumBox(x,hallCenter-atriumZ+side*(8-top/2),width,top,hallHeight);
    Object.assign(pieces.at(-1),{taper:base,wallSide:side});
    if(x===doorColumns[1]) continue;
    const bottom=x>edge?level:0;
    const cut=base+(top-base)*bottom/hallHeight;
    upperColumns.push({x,side,width,base:cut,top,bottom});
    atriumBox(x,blankZ+4-atriumZ+side*(8-top/2),width,top,hallHeight,bottom);
    Object.assign(pieces.at(-1),{taper:base,wallSide:side});
  }
}
// Os cortes horizontais seguem os mesmos contornos do assento e do balcão.
export function seatExtent(d) {
  return 7.92+Math.sqrt(Math.max(0,.48**2-Math.max(0,d-.48)**2));
}
for(const x of waitingSeats) {
  for(let i=0;i<8;i++) {
    const depth=i===0?.48:.48/7,d=i===0?.24:.48+(i-.5)*depth;
    atriumBox(x,hallCenter-atriumZ+8-d,2*seatExtent(d),depth,.55,.34);
  }
}
// Retorno esquerdo até a parede. À direita ficam 1,7 m livres para entrar.
export function deskEdge(z,inner=false,inset=0) {
  const radius=inner?.92+inset:2.42-inset;
  return 44.17-Math.sqrt(Math.max(0,radius**2-Math.max(0,z-.48)**2));
}
export const postDesk={front:-3.6,scale:.57,width:.88,origin:deskEdge(0),end:upperDeck.edge};
export const deskEnds=[48,46.3];
for(const side of [-1,1]) {
  const end=deskEnds[side>0?1:0];
  for(let i=0;i<29;i++) {
    const d=(i+.5)/10,front=deskEdge(d),back=d<1.4?deskEdge(d,true):end;
    const {front:x,scale,width,origin}=postDesk;
    const left=x+scale*(front-origin);
    const right=d<1.4?x+scale*(back-origin):postDesk.end;
    atriumBox((left+right)/2,blankZ+4-atriumZ+side*d*width,right-left,.1*width,.91);
    atriumBox((front+back)/2,hallCenter-atriumZ+side*d,back-front,.1,.91);
  }
}
atriumBox(0,36.5,72,1,atriumHeight,10);
for(const {z,y} of stairRun) {
  add(0,atriumZ+z+.4,20,.8,y,.4,0,false,true);
  pieces.at(-1).display=true;
}
atriumBox(0,58,20,44,11,10);
atriumBox(0,80.5,20,1,10,-10);
for(const s of [-1,1]) {
  atriumBox(s*23,36.5,26,1,10);
  atriumBox(s*10.5,58,1,44,10,-10);
  for(const t of [-1,1]) {
    piers.push([s*34,t*16],[s*16,t*34],[s*34,t*34]);
    palms.push([s*33.3,t*9.2]);
  }
}
// Ponte do andar superior. As dimensões também alimentam a malha visível.
// Uma única lista descreve as superfícies sólidas e o concreto desenhado.
export const crossing=[];
export const portalFrames=[[121.23,.18,0],[120.6,1,.18],[120.04,2,1],[119.48,3,2]];
export const portalCut=extra=>1.9+extra*.35;
function structure(x,z,w,d,top,base,stairs=false) {
  crossing.push({x,z,w,d,top,base,stairs});
}
structure(52,0,32,6,0,-1);
structure(52,0,32,72,atriumHeight,27);
structure(67.5,0,1,56,-1,-80);
structure(95,0,34,4.6,0,-.75);
structure(122.5,0,1,56,atriumHeight,-80);
structure(117,0,10,24,0,-1.95);
structure(73,0,10,7,0,-1.95);
// Geometria e volumes físicos compartilham as mesmas dimensões.
export const labBlocks=[], consoles=[], potBodies=[];
for(const sign of [-1,1]) {
  for(const x of [74.3,115.7]) labBlocks.push([x,14,sign*40.4,1.65,8,1.85]);
  consoles.push([95,sign]);
}
// Ressaltos rasos em posições fixas para conservar as rotas a cada visita.
export const consoleCurve=u=>.11*u*u;
for(const [side,x,y,w,h,d] of [
  [-1,83.6,25,4.1,2.2,.68],[-1,98,31,3.6,5.2,.92],[-1,106,39,5.6,3.5,.52],
  [1,76.4,30,3.4,4.8,.47],[1,91.1,26,5.1,2.8,.76],[1,105.7,33,3.8,3.7,1.05],
  [1,98.4,43,5.7,6.4,.81],[-1,91,48,4.5,3.8,.69]
]) labBlocks.push([x,y,side*(28-d/2),w,h,d]);
for(const [side,z,y,w,h,d] of [
  [-1,-13,28,5.1,3.5,.85],[-1,8,33,6.8,4.2,.61],[-1,1,40,3.7,6,.93],
  [1,-6,26,4,3,.57],[1,4.6,31,6,4.3,.96],[1,11,39,3.8,5.8,.73],[1,-10,44,7,3,.48]
]) labBlocks.push([95+side*(27-d/2),y,z,d,h,w]);
export const terracePots=[-1,1].map(s=>[69.35,-.9,s*10.7]);
for(const s of [-1,1]) {
  structure(52,s*19.5,32,33,27,-1);
  for(let i=0;i<5;i++) structure(73,s*(3.8+i*.6),10,.6,-.15*(i+1),-1.95,true);
  structure(73,s*9.25,10,5.5,-.9,-1.95);
}
for(const dz of [0,arrivalZ-atriumZ]) {
  const block=(x,z,...args)=>atriumBox(x,z+dz,...args);
  for(const [x,z] of piers) block(x,z,4,4,atriumHeight,dz ? -80 : 0);
  for(const [x,z] of palms) roundPot(x,atriumZ+dz+(dz && x>0 ? Math.sign(z)*5.4 : z),.8,1.38);
  if(dz) {
    for(const [x,y,z] of terracePots) {
      potBodies.push(roundPot(x,atriumZ+dz+z,.8,1.38,y));
    }
    for(const [x,y,z,w,h,d] of labBlocks) {
      block(x,z,w,d,y+h/2,y-h/2);
      pieces.at(-1).shell=false;
    }
    for(const [x,sign] of consoles) {
      for(let i=-10;i<10;i++) {
        const u=(i+.5)*.28;
        block(x+u,sign*(31+consoleCurve(u)),.28,1.04,11.09,10);
        Object.assign(pieces.at(-1),{slope:sign*.29,top:11.09-sign*.52*.29,baseY:10,shell:false});
      }
    }
    for(const {x,z,w,d,top,base,stairs} of crossing) {
      block(x,z,w,d,top,base);
      pieces.at(-1).stairs=stairs;
    }
    for(const s of [-1,1]) {
      block(35.58,s*4.18,.84,.76,1.39);
      block(95,s*28.5,54,1,10,-80);
      block(95,s*28.5,54,1,atriumHeight,18);
      block(95,s*35,44,14,10,9);
      block(95,s*34,44,16,19,18);
      block(95,s*42.5,46,1,19,9);
      // Face inclinada da cobertura sobe seis metros entre |z|=24 e 27,96.
      block(95,s*25.98,46,3.96,24,18);
      Object.assign(pieces.at(-1),{slope:-s*6/3.96,top:s>0?24:18,baseY:18,shell:false});
      block(95,s*27.98,46,.04,24,18);
      for(let j=0;j<3;j++) block(120,s*(13+j*1.42),4,1.38,atriumHeight,-80);
      block(95,s*27.15,46,1.7,10,9.62);
      for(const end of [-1,1]) {
        block(95+24.5*end,s*28.5,5,1,18,10);
        block(95+22.5*end,s*35,1,14,18,10);
        for(let j=0;j<3;j++) block(95+end*(26.3-j*1.22),s*(23.5+j*1.6),1.2,9-j*3.2,atriumHeight,-80);
      }
      for(let i=-3;i<=3;i++) {
        const x=95+7.45*i;
        block(x,s*24.95,1.05,1.3,atriumHeight,18);
        for(let j=1;j<=8;j++) {
          const depth=1.4+2.3*j/8;
          block(x,s*(28-depth/2),1.05,depth,10+j,9+j);
        }
      }
      for(const [face,outer,inner] of portalFrames) {
        const width=121.91-face, x=face+width/2, edge=8+inner;
        block(x,s*(edge+(outer-inner)/2),width,outer-inner,19+outer-portalCut(outer),-.9);
        // Coroa de cada aro, com o chanfro superior recortado em ambos os lados.
        const zMax=8+outer,cut=portalCut(outer);
        block(x,s*(zMax-cut)/2,width,zMax-cut,19+outer,19+inner);
        const soffit={edge,cut:portalCut(inner),height:19+inner};
        Object.assign(pieces.at(-1),{cz:arrivalZ,soffit,shell:false});
        block(x,s*(zMax-cut/2),width,cut,19+outer,19+outer-cut);
        Object.assign(pieces.at(-1),{cz:arrivalZ,soffit,slope:s,top:19+outer-(s>0?cut:0),shell:false});
        // Arestas inferiores a 45 graus, recortadas no nível do piso.
        const rise=portalCut(inner)-inner;
        add(x,arrivalZ+s*edge+(s<0?rise:0),width,rise,s>0?rise:0,3,-s,true);
        pieces.at(-1).display=true;
      }
    }
    block(121.75,0,.5,16,19,-.9);
    continue;
  }
  for(const [a,b] of receptionWalls)block(36.5,(a+b)/2,1,b-a,atriumHeight);
  block(36.5,cardLiftZ,1,3.4,atriumHeight,3.2);
  block(38,cardLiftZ,4,3.4,0,-1);
  block(38,cardLiftZ,4,3.4,3.5,3.2);
  block(40.1,cardLiftZ,.2,3.8,3.5);
  block(36.12,cardLiftZ,.22,3.4,3.2);
  cardStop=pieces.at(-1);
  for(const s of [-1,1]) {
    block(38,cardLiftZ+s*1.8,4,.2,3.5);
    block(38,deskZ+s*1.75,4,.5,3);
    for(let i=0;i<24;i++) {
      const z=3+(i+.5)/8;
      const [from,to]=deskBounds(z);
      const end=z>4.5 ? 36 : to;
      block((from+end)/2,deskZ+s*z*deskScale,end-from,.125*deskScale,.91);
    }
  }

  block(32.25,deskZ,1.5,6*deskScale,.91);
  block(36.25,deskZ,.5,1.32,atriumHeight,2.65);
  block(38,deskZ,4,3,0,-1);
  block(40,deskZ,.5,3,3);
  block(38,deskZ,4,3,3.5,3);
}

const upperOffset=arrivalZ-atriumZ;
for(const s of [-1,1]) {
  atriumBox(0,upperOffset+s*36.5,74,1,atriumHeight,-80);
  atriumBox(s*36.5,upperOffset,1,72,0,-80);
}

// As mesmas lajes definem o desenho e as colisões. Coordenadas locais do andar.
export const ruins=[];
let island=0;
function slab(from,to,z,depth,top,thickness=.82,step=false) {
  const x=(from+to)/2,width=to-from;

  add(x,arrivalZ+z+depth/2,width,depth,top,thickness,0,false,step);
  const piece=pieces.at(-1);
  piece.display=true;
  piece.island=island;
  piece.stairsX=step;
  ruins.push({x,z,width,depth,top,thickness,step,island,piece});
}
function flight(start,count,z,depth,base,direction) {
  for(let i=0;i<count;i++) {
    const x=start+i*.65;
    const chip=i===count-1 ? .74 : .36*Math.sin(i*12.7+start)**2;
    slab(x,x+.65,z+chip*.5,depth-chip,base+direction*.16*(i+1),.48,true);
    if(i===count-1) ruins.at(-1).piece.stairEnd=true;
  }
}
slab(-36,-29,0,24,0,1.4);
slab(-29,-24,4,7,0);
island=1;
slab(-21.2,-17.9,4,6,0);
flight(-17.9,6,4,5.6,0,1);
island=2;
slab(-10.3,-5,2.9,6.8,.96,1.35);
slab(-5,-2,2.2,5.4,.96);
island=3;
slab(2.2,6.8,1,6.2,.96);
flight(6.8,6,1,5.4,.96,-1);
island=4;
slab(15,21.5,0,5.8,0,1.2);
island=0;
slab(26.3,36,0,24,0,1.4);
// Trechos interrompidos nas laterais, fora da linha de corrida.
flight(-29,5,-7,3,0,1);
island=2;
flight(-10.3,4,7.6,2.6,.96,-1);
island=3;
slab(3.4,6.8,-3.2,2.2,.96);
island=4;
slab(15,18,4,2.2,0);
island=0;
slab(24,26.3,-7,4,0);

// Desvio opcional. O primeiro bloco pede uma escalada a partir da laje central.
island=5;
slab(-10,-6,-2.83,4,2.70,2.35);
island=6;
slab(-10,-6,-8,3.6,3.22,1.48);
island=7;
slab(-4.9,-1.1,-8,3.8,4.65,2.6);

// Fragmentos estreitos e um pilar tombado no desvio oposto.
island=8;
slab(11.9,14.1,3.7,1.9,.12,.22);
island=9;
slab(14.1,15.9,8,4,.65,.72);
island=10;
slab(-1.1,.9,4.5,1.65,.85,.19);
island=11;
slab(22.7,24.9,-2.8,1.7,.12,.23);
island=12;
slab(-13.65,-11.55,-.05,1.7,.79,.24);

// A transformação é compartilhada pelo concreto, degraus e colisores.
export const spans=[
  {id:1,x:-17.6,z:4,yaw:.23,gx:.012,gz:.018},
  {id:2,x:-7.8,z:2.9,yaw:.16,gx:-.015,gz:-.012},
  {id:3,x:6.4,z:1,yaw:-.19,gx:.017,gz:.022},
  {id:4,x:18.25,z:0,yaw:.25,gx:-.021,gz:-.016}
];
for(const {id,x,z,yaw,gx,gz} of spans) {
  const c=Math.cos(yaw),s=Math.sin(yaw);
  for(const r of ruins.filter(r=>r.island===id)) {
    const dx=r.x-x,dz=r.z-z,p=r.piece;
    p.x=x+c*dx+s*dz;
    p.front=arrivalZ+z-s*dx+c*dz+r.depth/2;
    p.left=p.x-p.width/2;
    p.right=p.x+p.width/2;
    p.back=p.front-p.depth;
    r.base=r.top;
    p.top=r.top+=gx*dx-gz*dz;
    orient(p,yaw,gx,gz);
  }
}

// Inclinações locais em X e -Z, giradas junto com o contorno da peça.
for(const [id,yaw,riseX,riseZ] of [
  [5,.13,.12,.06],[6,-.29,-.09,.15],[7,.21,.14,-.09],
  [8,-.24,.08,-.08],[9,.16,.04,.29],[10,.36,-.12,.06],[11,-.44,.12,-.11],[12,.37,-.09,.12]
]) {
  const r=ruins.find(q=>q.island===id),p=r.piece;
  orient(p,yaw,riseX,riseZ);
}

// Referência fixa para aplicar o peso sem acumular inclinação entre quadros.
for(const r of ruins) if(r.island) {
  r.baseX=r.piece.gradeX;
  r.baseSlope=r.piece.slope;
}

function orient(p,yaw,riseX,riseZ) {
  const c=Math.cos(yaw),s=Math.sin(yaw);
  Object.assign(p,{yaw,cz:p.front-p.depth/2,riseX,riseZ,
    gradeX:c*riseX-s*riseZ,slope:s*riseX+c*riseZ,
    bound:Math.hypot(p.width,p.depth)/2,
    faces:[[c,-s,p.width/2],[-c,s,p.width/2],[s,c,p.depth/2],[-s,-c,p.depth/2]]});
}

// Escombros diante da porta inativa, à esquerda de quem sai da cabine.
export const debris=[
  [-34.6,-4.35,2.3,2.8,1.18],[-34.94,-2.48,1.45,1.02,.74],
  [-32.96,-4.76,1.02,1.53,.56],[-34.98,-4.7,1.46,1.7,2.12],
  [-33.35,-3.32,.64,.69,.36],
  [-33.4,-5.58,4.2,.56,1.395,.51,.24,-.51],
  [-33.7,-2.91,3.45,.56,1.075,.51,-.42,-.39]
].map(([x,z,w,d,h,thickness,yaw,grade])=>{
  add(x,arrivalZ+z+d/2,w,d,h,thickness ?? (h>2?h-1.18:h));
  const p=pieces.at(-1);
  p.display=true;
  p.beam=!!thickness;
  orient(p,yaw ?? .32*Math.cos(z*9),grade ?? (h>2?.32:.17*Math.sin(z*8)),.21*Math.sin(x*7));
  return p;
});

// Divisória do último par de pilares. A folha sobe dentro da verga.
export const shutterX=doorColumns.at(-1), shutterHeight=3.2;
for(const s of [-1,1]) blankBox(shutterX,(hallHeight+level)/2,s*5,.36,hallHeight-level,6,'wall');
blankBox(shutterX,(hallHeight+level+shutterHeight)/2,0,.36,hallHeight-level-shutterHeight,4,'wall');
atriumBox(shutterX,blankZ+4-atriumZ,.16,4,level+2*shutterHeight,level+shutterHeight);
export const shutter=pieces.at(-1);

// Sala de espera. Dois pilares por parede, exceto na entrada.
for(const side of [-1,1]){
  for(const x of [50,64])
    blankBox(x,(level+warehouseHeight)/2,side*12.69,3.6,warehouseHeight-level,2.62,'bench');
  blankBox(75.67,level+.16,side*9.975,.18,.32,8.05,'bench');
  blankBox(70.69,level+.16,side*12.67,9.78,.32,.18,'bench');
  blankBox(75.7,(level+warehouseHeight)/2,side*4.35,2.6,warehouseHeight-level,3.2,'bench');
}

// Coordenadas locais da sala de espera, a partir do piso elevado.
export const chairParts=[];
export const waitingHall={seat:40.1,fern:42.7,water:45.3,lifts:[54.15,59.85],palm:57};
export const receptionArc=z=>72.25+2.15*(z/3.45)**2;
{
  const center=blankZ+4;
  const solid=(x,z,w,d,h,base=0)=>atriumBox(x,center+z-atriumZ,w,d,level+h,level+base);
  for(const s of [-1,1]){
    if(s>0){
      solid(waitingHall.seat,s*13.6,2.44,.8,.55,.34);
      solid(waitingHall.water,s*13.62,2.44,.76,1.07);
      roundPot(waitingHall.fern,center+s*13.28,.45,.78,level);
    }
    roundPot(waitingHall.palm,center+s*13.14,.54,.936,level);
    for(const x of waitingHall.lifts) solid(x,s*13.88,4.4,.24,3.7);
  }
  for(const offset of [0,-.15,.15]){
    const part=offset ? roundPot(75.95,center+.95+offset,.134,.65,level+.54)
                      : roundPot(75.68,center+.95,.34,.54,level);
    part.offset=offset;
    chairParts.push(part);
  }
  for(let i=-23;i<23;i++){
    const z=(i+.5)*.15,front=receptionArc(z);
    const back=Math.min(front+.94,74.4);
    solid((front+back)/2,z,back-front,.15,.96);
    pieces.at(-1).vaultable=true;
  }
}

// Passarela lateral antes do primeiro pilar.
export const gallery={start:39.6,n:8,tread:.4,rise:.16,z:-12.85,width:2.3,finish:47.7,door:45.2};
const {start:gx,n:gn,tread:gt,rise:gr,z:gz,width:gw}=gallery;
gallery.end=gx+gn*gt;
gallery.y=level+gn*gr;
for(let i=0;i<gn;i++){
  stairBlock(gx+(i+.5)*gt,level+(i+1)*gr,gz,gt,gw,level);
}
const landingWidth=gallery.finish-gallery.end,landingX=gallery.end+landingWidth/2;
stairBlock(landingX,gallery.y,gz,landingWidth,gw,level);
atriumBox((gx+gallery.end)/2,blankZ+4-atriumZ+gz+gw/2,gn*gt,.08,level+gn*gr/2+1.05,level+gn*gr/2-.1);
Object.assign(pieces.at(-1),{railX:gr/gt,handrail:true});
for(const [x,z,w,d] of [[landingX,gz+gw/2,landingWidth,.08],[gallery.finish,gz,.08,gw]]){
  atriumBox(x,blankZ+4-atriumZ+z,w,d,gallery.y+1.05,gallery.y);
  pieces.at(-1).handrail=true;
}

{
  const {door:x,y}=gallery;
  // Parede vazada, corredor e caixa de escada compartilham o piso do patamar.
  for(const [a,b] of [[37,x-1.4],[x+1.4,77]])
    blankBox((a+b)/2,warehouseHeight/2,-14.5,b-a,warehouseHeight,1,'wall');
  const lintel=y+2.7;
  blankBox(x,(warehouseHeight+lintel)/2,-14.5,2.8,warehouseHeight-lintel,1,'wall');
  // A mesma caixa de escada aparece nas duas extremidades da transição.
  function corridor(ground){
    const shell=ground?groundStairs:blankShell;
    const center=ground?atriumZ:blankZ+4;
    const floor=ground?0:y,door=ground?0:x,origin=ground?-36:-14;
    function block(u,h,v,w,height,d,paint='wall',solid=false){
      const a=door+u,b=floor+h,c=origin+v;
      shell.push({x:a,y:b,z:c,w,h:height,d,paint});
      if(solid)atriumBox(a,center+c-atriumZ,w,d,b+height/2,b-height/2);
    }
    block(0,-.09,-4.5,2.8,.18,9,'floor',true);
    block(0,3.3,-5,3.2,.2,8,'ceiling',true);
    for(const side of [-1,1]){
      block(side*1.5,1.6,-5,.2,3.2,8,'wall',true);
      block(1.5+side*3,0,-12.5,.2,19,7);
    }
    // Impede alcançar o cenário de fundo mesmo em salto com impulso.
    atriumBox(door,center+origin-8.68-atriumZ,2.8,.1,floor+3.3,floor);
    block(3,0,-8.9,3,19,.2);
    block(1.5,0,-16,6,19,.2);
    block(1.5,9.5,-12.5,6,.2,7,'ceiling');
    block(1.5,-9.5,-12.5,6,.2,7,'floor');
    for(const h of [-3.84,0,3.84]){
      for(let i=0;i<12;i++){
        block(0,h-.16*(i+1)-.08,-9.2-i*.4,2.8,.16,.4,'floor');
        block(3,h+.16*(i+1)-.08,-9.2-i*.4,2.8,.16,.4,'floor');
      }
      block(1.5,h+1.92-.1,-14.85,5.8,.2,2.1,'floor');
      if(h)block(1.5,h-.1,-8.1,5.8,.2,1.8,'floor');
    }
    block(1.5,-5.86,-14.85,5.8,.2,2.1,'floor');
    block(3,-.1,-8,2.9,.2,2,'floor');
  }
  corridor(false);
  corridor(true);
}
