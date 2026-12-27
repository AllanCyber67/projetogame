import * as T from '../novo-jogo/vendor/three.module.js';

export const skin=0xe0ae8d,gloveCloth=0x302f2b,gripLeather=0x262622;
const canvas=0x46483c,rubber=0x23231f,suede=0x49473c;
const fabrics=new Map();
export function fabric(color) {
  if(!fabrics.has(color)) fabrics.set(color,new T.MeshStandardMaterial({
    color,metalness:0,roughness:color===skin?.68:.89
  }));
  return fabrics.get(color);
}

// Seções elípticas ao longo do membro, com raios e centro independentes.
function form(parent,color,sections,power=1) {
  const vertices=[],faces=[],n=24;
  const curve=v=>Math.sign(v)*Math.abs(v)**power;
  for(const [y,w,d,z=0] of sections) {
    const base=vertices.length/3;
    for(let j=0;j<n;j++) {
      const a=j*2*Math.PI/n,u=base+j,v=base+(j+1)%n;
      vertices.push(w*curve(Math.cos(a)),y,z+d*curve(Math.sin(a)));
      if(base) faces.push(u-n,u,v,v,v-n,u-n);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setIndex(faces);
  g.computeVertexNormals();
  const m=new T.Mesh(g,fabric(color));
  parent.add(m);
  return m;
}

export function forearm(parent) {
  return form(parent,skin,[
    [-1,0,0],[-.94,.032,.027],[-.75,.037,.031],[-.32,.043,.038],
    [.25,.056,.048],[.56,.061,.055],[.86,.057,.052],[1,0,0]
  ]);
}

export function trouser(parent,upper) {
  return form(parent,canvas,upper?[
    [-1,0,0],[-.92,.063,.069],[-.76,.08,.085],[-.62,.075,.083],
    [-.56,.081,.09],[.3,.094,.101],[.93,.098,.106],[1,0,0]
  ]:[
    [-1,0,0],[-.86,.051,.054],[-.69,.052,.057],[-.62,.065,.069],
    [-.55,.059,.062],[-.47,.064,.067],[.04,.073,.079,.008],
    [.42,.069,.076],[.56,.077,.082],[.66,.073,.079],
    [.79,.08,.085],[.92,.071,.073],[1,0,0]
  ],.86);
}

export function trainer(foot) {
  // Perfil do solado e da gáspea da ponta ao calcanhar.
  function shoe(color,sections) {
    const mesh=form(foot,color,sections,.69);
    mesh.geometry.rotateX(Math.PI/2);
  }
  shoe(rubber,[[-.163,0,0,-.038],[-.15,.049,.017,-.031],[-.09,.074,.019,-.021],
    [-.03,.072,.019,-.021],[.045,.061,.019,-.024],[.122,.066,.023,-.025],[.145,0,0,-.03]]);
  shoe(suede,[[-.157,0,0,-.045],[-.14,.05,.028,-.052],[-.095,.07,.038,-.061],
    [-.05,.068,.045,-.066],[.015,.06,.062,-.082],[.094,.061,.067,-.087],[.135,.05,.049,-.072],[.143,0,0,-.06]]);
  shoe(0x32332c,[[-.16,0,0,-.046],[-.15,.05,.023,-.05],[-.125,.064,.034,-.055],[-.111,.069,.038,-.058]]);
  const lace=new T.CylinderGeometry(.003,.003,.083,8);
  for(let i=0;i<5;i++) {
    const cord=new T.Mesh(lace,fabric(0x948873));
    cord.rotation.set(.46,(i%2?1:-1)*.19,Math.PI/2);
    cord.position.set(0,.104+i*.009,-.086+i*.017);
    foot.add(cord);
  }
}
