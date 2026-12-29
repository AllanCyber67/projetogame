import {palm} from './palm.js';
import * as T from '../novo-jogo/vendor/three.module.js';
import {forearm,fabric,gloveCloth,gripLeather} from './outfit.js';

const V=T.Vector3, thread=0x8a8880;
// A trama segue as coordenadas da luva, inclusive nas dobras dos dedos.
function weave(color,ribbed=false) {
  const n=256,data=new Uint8Array(n*n);
  for(let i=0;i<data.length;i++) {
    const x=i%n,y=Math.floor(i/n),a=Math.PI/4;
    const yarn=Math.cos(a*(y+(ribbed?0:x)));
    const cross=Math.cos(a*(x-y));
    const grain=Math.sin(i*1543.12)*Math.cos(i*74.6);
    data[i]=176+(ribbed?59:36)*yarn+(ribbed?4:23)*cross+15*grain;
  }
  const rgba=new Uint8Array(n*n*4);
  data.forEach((value,i)=>{
    rgba.fill(value,i*4,i*4+3);
    rgba[i*4+3]=255;
  });
  const map=new T.DataTexture(rgba,n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.anisotropy=4;
  map.needsUpdate=true;
  return new T.MeshStandardMaterial({color,roughness:.82,map,bumpMap:map,bumpScale:.001});
}
const knit=weave(0x69696c),elastic=weave(0x49494c,true);
// Projeção em três planos locais para manter a trama sem polos no polegar.
const continuous=knit.clone();
continuous.bumpMap=null;
continuous.onBeforeCompile=shader=>{
  const vary='varying vec3 clothPoint,clothNormal;\n';
  shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    clothPoint=position*10.;
    clothNormal=normal;
  `);
  shader.fragmentShader=vary+shader.fragmentShader.replace('#include <map_fragment>',`
    vec3 weight=pow(abs(normalize(clothNormal)),vec3(4.));
    weight/=weight.x+weight.y+weight.z;
    diffuseColor.rgb*=texture2D(map,clothPoint.yz).rgb*weight.x
      +texture2D(map,clothPoint.xz).rgb*weight.y
      +texture2D(map,clothPoint.xy).rgb*weight.z;
  `);
};
function mesh(parent,geometry,color) {
  const m=new T.Mesh(geometry,color===gloveCloth?knit:color===gripLeather?elastic:fabric(color));
  parent.add(m);
  return m;
}

// Superfície contínua de seções ovais, com bordas arredondadas.
function loft(parent,color,rows) {
  const g=new T.BufferGeometry(),pos=[],uv=[],indices=[],n=32;
  for(const [z,x,y,w,h] of rows) {
    const base=pos.length/3;
    for(let j=0;j<=n;j++) {
      const a=j*2*Math.PI/n,u=base+j,v=u+1;
      pos.push(x+w*Math.cos(a),y+h*Math.sin(a),z);
      uv.push(3*j/n,z*12);
      if(base && j<n) indices.push(u-n-1,v-n-1,u,v-n-1,v,u);
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  g.computeVertexNormals();
  // As duas bordas da trama compartilham a normal para não marcar o cilindro.
  const normals=g.attributes.normal;
  for(let i=0;i<pos.length/3;i+=n+1) {
    const v=new V().fromBufferAttribute(normals,i)
      .add(new V().fromBufferAttribute(normals,i+n)).normalize();
    normals.setXYZ(i,v.x,v.y,v.z);
    normals.setXYZ(i+n,v.x,v.y,v.z);
  }
  return mesh(parent,g,color);
}

function curve(points) {
  return new T.CatmullRomCurve3(points.map(p=>new V(...p)));
}
function seam(parent,points) {
  mesh(parent,new T.TubeGeometry(curve(points),16,.00065,5),thread);
}

// A malha segue a curva das falanges. As duas pregas estreitam o tecido.
function digit(parent,points,r) {
  const path=curve(points),steps=36,n=12;
  const g=new T.TubeGeometry(path,steps,1,n);
  const pos=g.attributes.position,p=new V();
  for(let j=0;j<=steps;j++) {
    const t=j/steps,center=path.getPointAt(t);
    const fold=x=>Math.exp(-(((t-x)/.026)**2));
    const taper=1.08-.24*t-.09*fold(.43)-.08*fold(.71);
    const tip=t===0 ? 0 : t===1 ? 0 : Math.sqrt(1-Math.max(0,(t-.84)/.16)**2);
    for(let k=0;k<=n;k++) {
      const i=j*(n+1)+k;
      p.fromBufferAttribute(pos,i).sub(center).multiplyScalar(r*taper*tip).add(center);
      pos.setXYZ(i,p.x,p.y,p.z);
    }
  }
  g.computeVertexNormals();
  return mesh(parent,g,gloveCloth);
}

export function glove(parent,side,open=false) {
  const root=new T.Group();
  parent.add(root);
  const x=side*.052;
  root.userData.wrist=new V(x,-.118,.07);
  root.add(new T.Mesh(palm(side,open),continuous));
  // Reforço flexível sobre os nós dos dedos e costura do dorso.
  const guard=loft(root,gripLeather,[
    [-.009,.051,-.091,0,0],[.001,.053,-.091,.01,.035],
    [.013,.055,-.093,.014,.039],[.026,.056,-.096,.012,.036],
    [.038,.054,-.1,.009,.029],[.044,.052,-.102,0,0]
  ]);
  guard.scale.x=side;
  seam(root,[[side*.058,-.073,.038],[side*.066,-.097,.041],
    [side*.061,-.12,.039],[side*.055,-.132,.03]]);
  root.userData.fingers=[];
  for(let i=0;i<4;i++) {
    const finger=new T.Group();
    root.add(finger);
    root.userData.fingers.push(finger);
    finger.position.set(side*(.043-.002*i),-.059-i*.021,.009+i*.003);
    const length=[.082,.089,.082,.067][i],r=[.011,.0115,.0106,.0094][i];
    const spread=(1.3-i)*.006;
    const reach=(!i && side>0) ? .077 : [.055,.059,.052,.043][i];
    const points=open ? [[0,0,0],[.003,spread*.3,-length*.36],
      [.002,spread*.65,-length*.69],[-.004,spread,-length]] :
      [[0,0,0],[.001,0,-reach*.49],[-.006,0,-reach*.86],
       [-.026,0,-reach],[-.046,spread*.25,-reach+.005],[-.055,spread*.4,-reach+.02]];
    points.unshift([0,0,.014]);
    digit(finger,points.map(([a,b,c])=>[side*a,b,c]),r);
  }
  return root;
}

export function sleeve(parent) {
  const arm=forearm(parent);
  arm.geometry.scale(1,.5,1);
  arm.geometry.rotateX(Math.PI/2);
  // A braçadeira mantém a largura mesmo quando o cotovelo se afasta.
  const cuff=new T.Group();
  arm.add(cuff);
  arm.userData.cuff=cuff;
  const upper=forearm(parent);
  upper.geometry.scale(1.28,.5,1.28);
  upper.geometry.rotateX(Math.PI/2);
  const joint=new T.Mesh(new T.SphereGeometry(.055,16,12),arm.material);
  parent.add(joint);
  arm.userData.upper=upper;
  arm.userData.joint=joint;
  loft(cuff,gloveCloth,[
    [-.032,0,0,0,0],[-.022,0,0,.03,.028],[-.008,0,0,.037,.034],
    [.009,0,0,.038,.035],[.034,0,0,.039,.035],[.039,0,0,.037,.033],
    [.04,0,0,.032,.027],[.035,0,0,0,0]
  ]);
  loft(cuff,gripLeather,[[.006,0,0,.037,.034],[.009,0,0,.039,.036],
    [.029,0,0,.04,.036],[.032,0,0,.038,.034]]);
  for(const z of [.011,.027]) loft(cuff,thread,[[z,0,0,.04,.0364],[z+.0009,0,0,.04,.0364]]);
  return arm;
}

export function connectArm(arm,hand,shoulder,fixedEnd=null,bend=null) {
  const wrist=hand.localToWorld(hand.userData.wrist.clone());
  const {upper,joint}=arm.userData;
  // Duas articulações. O cotovelo aponta para fora e desce no recolhimento.
  const axis=wrist.clone().sub(shoulder);
  const d=Math.max(.001,axis.length());
  axis.divideScalar(d);
  const pole=bend || new V(Math.sign(shoulder.x)*.64,-1,.19);
  pole.addScaledVector(axis,-axis.dot(pole)).normalize();
  const along=(d*d+.335**2-.305**2)/(2*d);
  upper.visible=joint.visible=!fixedEnd;
  const end=fixedEnd || joint.position.copy(shoulder).addScaledVector(axis,along)
    .addScaledVector(pole,Math.sqrt(Math.max(0,.335**2-along**2)));
  upper.position.lerpVectors(end,shoulder,.5);
  upper.scale.z=end.distanceTo(shoulder)+.04;
  upper.lookAt(shoulder);
  arm.position.lerpVectors(wrist,end,.5);
  arm.scale.z=wrist.distanceTo(end)+.025;
  arm.lookAt(end);
  const cuff=arm.userData.cuff;
  cuff.scale.z=1/arm.scale.z;
  cuff.position.z=-.5+.0125*cuff.scale.z;
}

// Luva livre no espaço do pulso. Eixo -Z acompanha os metacarpos.
export function relaxedHand(parent,side) {
  const root=new T.Group(),wrist=new T.Bone();
  parent.add(root);
  root.add(wrist);
  root.userData.wrist=new V();
  const surface=rows=>{
    const shell=loft(wrist,gloveCloth,rows);
    shell.material=continuous;
    return shell;
  };
  surface([
    [-.106,0,.007,0,0],[-.101,0,.006,.013,.029],
    [-.094,0,.003,.019,.041],[-.081,0,0,.022,.045],
    [-.063,0,0,.023,.044],[-.042,-side*.003,.002,.026,.041],
    [-.023,-side*.002,.002,.027,.036],[0,0,0,.029,.033],
    [.019,0,0,.028,.03],[.025,0,0,0,0]
  ]);
  const chains=[];
  for(let i=0;i<5;i++) {
    const thumb=i===4,r=[.0112,.0115,.0107,.0096,.014][i];
    const length=[.082,.09,.084,.066,.076][i];
    const bones=[new T.Bone(),new T.Bone(),new T.Bone()];
    const anchor=new T.Group();
    wrist.add(anchor);
    anchor.position.set(thumb?-side*.016:0,thumb?.019:.033-i*.022,
      thumb?-.027:-[.091,.094,.09,.079][i]);
    anchor.add(bones[0]);
    const cuts=[0,.44,.75];
    for(let j=1;j<3;j++) {
      bones[j-1].add(bones[j]);
      bones[j].position.z=-length*(cuts[j]-cuts[j-1]);
    }
    const profile=[[1,0],[.98,.47],[.94,.74],[.88,.81],[.8,.82],
      [.75,.89],[.69,.87],[.55,.9],[.49,.98],[.44,1],[.38,.98],
      [.21,1],[.08,1.06],[0,1.11],[-.12,1.05],[-.21,0]];
    const shell=surface(profile.map(([t,k])=>[-t*length,0,0,r*k,r*k]));
    const geo=shell.geometry,indices=[],weights=[];
    wrist.remove(shell);
    for(const [t] of profile) {
      const j=t<.59?0:1;
      const w=T.MathUtils.smoothstep(t,cuts[j+1]-.13,cuts[j+1]+.13);
      for(let v=0;v<=32;v++) {
        indices.push(j,j+1,0,0);
        weights.push(1-w,w,0,0);
      }
    }
    geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));
    geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
    const skin=new T.SkinnedMesh(geo,continuous);
    anchor.add(skin);
    anchor.updateWorldMatrix(true,true);
    skin.bind(new T.Skeleton(bones));
    skin.frustumCulled=false;
    chains.push(bones);
  }
  root.flex=(phase,run,spread=null)=>{
    const sway=-side*Math.cos(phase-.22)*run;
    wrist.rotation.set(.04+.085*sway,side*(.055+.045*sway),side*(.64+.065*sway));
    chains.forEach(([base,mid,tip],i)=>{
      const curl=spread===null?.79+.30*run-.075*sway+.05*i:.55-.43*spread+.024*i;
      if(i===4) {
        base.rotation.set(.36+.04*sway,side*.49,side*.22);
        mid.rotation.set(-.24,-side*.33,0);
        tip.rotation.set(-.36-.07*sway,-side*.17,0);
      } else {
        base.rotation.set((1.5-i)*(.012+.095*(spread||0)),side*curl*.74,0);
        mid.rotation.y=side*curl*1.26;
        tip.rotation.y=side*curl*.69;
      }
    });
  };
  return root;
}
