import * as T from '../novo-jogo/vendor/three.module.js';

const V=T.Vector3, {sin,cos,abs,PI}=Math;
const finish=(color,metalness=0,roughness=.55)=>new T.MeshStandardMaterial({color,metalness,roughness});
const walnut=finish(0x70341d,0,.32), cream=finish(0xffefd1,.08,.26);
const bronze=finish(0xd99c52,.42,.26), dark=finish(0x292321);
const cloth=[finish(0xc53f23),finish(0x12635d),finish(0xc77c30,0,.42)];
const cord=[finish(0x822512),finish(0x093736),finish(0x84401e)];
const templates=[];

// Trama fina sem depender das coordenadas UV nos polos das almofadas.
for(const material of cloth) {
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 weave;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n weave=position;');
    shader.fragmentShader='varying vec3 weave;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`#include <color_fragment>
      vec2 thread=vec2(weave.x+weave.z*.38,weave.y+weave.z*.84)*1150.;
      vec2 relief=sin(thread)*exp(-.15*fwidth(thread));
      diffuseColor.rgb*=1.+.055*(relief.x+relief.y);`);
  };
}

function mesh(parent,geometry,material) {
  const node=new T.Mesh(geometry,material);
  parent.add(node);
  return node;
}
function rail(p,material,r,points,closed=false) {
  const curve=new T.CatmullRomCurve3(points.map(v=>new V(...v)),closed);
  mesh(p,new T.TubeGeometry(curve,Math.max(28,points.length*3),r,10,closed),material);
}
function spindle(p,mat,a,b,r,R=r) {
  const start=new V(...a),end=new V(...b),dir=end.clone().sub(start);
  const m=mesh(p,new T.CylinderGeometry(R,r,dir.length(),20),mat);
  m.position.lerpVectors(start,end,.5);
  m.quaternion.setFromUnitVectors(new V(0,1,0),dir.normalize());
}
function revolve(p,mat,profile) {
  mesh(p,new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),56),mat);
}

// A mesma superfície define o volume da almofada e o traçado do vivo.
function cushion(p,mat,seam,map,power=.54) {
  const pow=x=>Math.sign(x)*abs(x)**power;
  const point=(a,b)=>map(pow(sin(a)*cos(b)),pow(sin(b)),pow(cos(a)*cos(b)));
  const shape=new T.PlaneGeometry(1,1,112,32);
  const pos=shape.attributes.position;
  for(let j=0;j<=32;j++) for(let k=0;k<=112;k++)
    pos.setXYZ(j*113+k,...point(2*PI*k/112,PI*(.5-j/32)));
  shape.computeVertexNormals();
  mesh(p,shape,mat);
  if(seam) rail(p,seam,.0045,Array.from({length:96},(_,k)=>point(2*PI*k/96,0)),true);
}

function tulip(p) {
  revolve(p,dark,[[0,.015],[.29,.015],[.29,.028],[0,.028]]);
  revolve(p,cream,[[.298,.025],[.305,.037],[.29,.05],[.19,.067],[.124,.085],[.081,.115],[.057,.16],[.048,.222],[.054,.288],[.088,.322],[.22,.37],[0,.37]]);
  spindle(p,bronze,[0,.19,0],[0,.214,0],.05);
  cushion(p,cream,null,(x,y,z)=>[x*.374,.38+y*.065,z*.351],.74);
  // Concha contínua, descendo para formar os braços.
  function wrap(x,y,z,inner) {
    const a=x*2.21, rise=((1+cos(a))/2)**1.5;
    const r=(inner ? .334:.38)+z*(inner ? .04:.035);
    const h=.405+(.59*rise+.07)*(y+1)/2;
    return [sin(a)*r,h-(inner ? .019:0),-cos(a)*r*.91-.073*(h-.4)];
  }
  for(const inner of [false,true]) {
    const mat=inner?cloth[0]:cream;
    cushion(p,mat,null,(x,y,z)=>wrap(x,y,-z,inner),.39);
  }
  cushion(p,cloth[0],cord[0],(x,y,z)=>[.326*x,.454+.061*y-.016*z,.298*z+.063],.71);
}

function club(p) {
  for(const s of [-1,1]) for(const t of [-1,1]) {
    const tip=[s*.321,.02,t*.298],joint=[s*.255,.373,t*.211];
    const boot=tip.map((v,i)=>v+.16*(joint[i]-v));
    spindle(p,bronze,tip,boot,.017,.02);
    spindle(p,walnut,boot,joint,.02,.036);
    if(t<0) spindle(p,walnut,joint,[s*.302,.786,-.265],.035,.023);
  }
  cushion(p,walnut,null,(x,y,z)=>[.37*x,.36+.039*y,.313*z],.42);
  cushion(p,cloth[1],cord[1],(x,y,z)=>[.366*x,.431+.066*y,.315*z+.013]);
  const arc=(x,y,z)=>[x*.402,.796+y*.238-.035*x*x,-.32+.168*x*x-.045*y+z*.044];
  cushion(p,walnut,null,arc,.38);
  for(let k=-3;k<=3;k++) {
    cushion(p,cloth[1],null,(x,y,z)=>{
      const u=(k+x*.506)/7*1.91;
      return arc(u,y*.936,1.45+z*.94);
    },.46);
  }
  for(const s of [-1,1]) {
    rail(p,walnut,.026,[[s*.295,.388,.19],[s*.353,.61,.195],[s*.361,.654,.117],[s*.336,.678,-.202]]);
    spindle(p,bronze,[s*.351,.59,.195],[s*.356,.616,.189],.027);
  }
}

function lounge(p) {
  for(const s of [-1,1]) {
    const x=s*.364;
    rail(p,bronze,.019,[[x,.041,-.32],[x,.041,.192],[x,.049,.26],[x,.09,.303],
      [x,.17,.308],[x,.554,.257],[x,.617,.239],[x,.646,.19],[x,.646,-.21],
      [x,.616,-.268],[x,.514,-.275],[x,.397,-.254],[x,.358,-.211],[x,.358,.28]]);
    cushion(p,walnut,null,(u,v,w)=>[x+.052*u,.672+.026*v,.268*w],.44);
    rail(p,walnut,.028,[[s*.264,.386,.277],[s*.264,.332,-.21],[s*.264,.38,-.267],[s*.264,.907,-.35]]);
    spindle(p,dark,[x,.022,-.285],[x,.042,-.285],.025);
  }
  for(const z of [-.18,.23]) spindle(p,bronze,[-.364,.358,z],[.364,.358,z],.018);
  spindle(p,bronze,[-.364,.041,-.32],[.364,.041,-.32],.019);
  cushion(p,cloth[2],cord[2],(x,y,z)=>[.335*x,.414+.078*y+.031*z,.332*z+.032],.48);
  for(const k of [0,1]) {
    cushion(p,cloth[2],cord[2],(x,y,z)=>[.338*x,.606+k*.238-.119*z,.083*y-.246-.056*k+.055*x*x+.027*z],.49);
  }
}

// Instâncias compartilham as geometrias e os materiais.
export function chair(parent,index) {
  if(!templates[index]) {
    const model=new T.Group();
    [tulip,club,lounge][index](model);
    templates[index]=model;
  }
  parent.add(templates[index].clone());
}
