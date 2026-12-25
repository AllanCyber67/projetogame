// Coordenadas em metros. Cada peça vai de back a front no eixo Z.
// A inclinação é a elevação por metro percorrido em direção a -Z.
export const pieces = [];
function add(x, front, width, depth, top, thickness, slope=0, shell=false,stairs=false) {
  pieces.push({x, front, width, depth, top, thickness, slope, shell, stairs,
    left:x-width/2, right:x+width/2, back:front-depth});
}
add(0,24,48,48,0,1,0,true);
add(0,24,48,48,13,1,0,true);
for (const sign of [-1,1]) {
  add(sign*24.5,24,1,48,12,12,0,true);
  add(0,sign*24.5+.5,48,1,12,12,0,true);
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
export const surface = (p,z) => p.top+p.slope*(p.front-z);
