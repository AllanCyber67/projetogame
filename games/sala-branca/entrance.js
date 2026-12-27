import * as T from '../novo-jogo/vendor/three.module.js';
import {pieces,streetZ,entranceDoors,approachSteps,flights,railXs,parapets,movePanel,landingY} from './room.js';

export function doorDrive() {
  let open=0;
  return (p,dt)=>{
    const near=Math.hypot(p.x-4,p.z-streetZ+14)<5;
    open=T.MathUtils.clamp(open+(near?5:-2)*dt,0,1);
    entranceDoors.forEach((piece,i)=>{
      piece.offset=(i?1:-1)*(1+2.05*T.MathUtils.smoothstep(open,0,1));
      const dx=piece.offset*Math.SQRT1_2;
      movePanel(piece,4.1+dx,-13.9-dx);
    });
  };
}

function texture(w,h,paint) {
  const canvas=document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  paint(canvas.getContext('2d'));
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

export function createEntrance(scene,solids) {
  const site=new T.Group();
  site.position.z=streetZ;
  scene.add(site);
  const cube=new T.BoxGeometry(),materials=new Map();
  function block(x,y,z,w,h,d,color,parent=site) {
    if(!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({color}));
    const mesh=new T.Mesh(cube,materials.get(color));
    mesh.scale.set(w,h,d);
    mesh.position.set(x,y,z);
    parent.add(mesh);
    return mesh;
  }
  function lit(color) {
    materials.set(color,new T.MeshBasicMaterial({color}));
    return color;
  }
  const warm=lit(0xffecc4),gold=lit(0xffb65b);
  const dark=0x1d293b,metal=0x566578,white=0xe0dfd6;
  function lamp(x,y,z,color,intensity,range) {
    const l=new T.PointLight(color,intensity,range,1.6);
    l.position.set(x,y,z);
    site.add(l);
  }

  // Escritórios distantes, com vidros e persianas em uma textura compartilhada.
  const windows=texture(1024,2048,c=>{
    c.fillStyle='#0c1422'; c.fillRect(0,0,1024,2048);
    for(let j=0;j<32;j++) {
      for(let i=0;i<32;i++) {
        const x=i*32,y=j*64;
        c.fillStyle=Math.random()<.063 ? (Math.random()<.7?'#739aaa':'#ac9270'):'#152338';
        c.fillRect(x,y,30,46);
        c.fillStyle='#050d1d88';c.fillRect(x,y+6,30,40);
        c.fillStyle='#30465b';c.fillRect(x,y+48,32,1);
      }
    }
  });
  const facade=new T.MeshBasicMaterial({map:windows});
  function tower(x,z,w,y,angle=0) {
    const mesh=new T.Mesh(new T.PlaneGeometry(w,128),facade);
    mesh.position.set(x,y+64,z);
    mesh.rotation.y=angle;
    site.add(mesh);
  }
  // As alas continuam além da recepção, com recuos entre os volumes.
  function wing(x,z,width,depth) {
    const mid=z-depth/2;
    tower(x,z,width,0);
    for(const side of [-1,1]) {
      const edge=x+side*width/2;
      tower(edge,mid,depth,0,side*Math.PI/2);
      block(edge,4.2,mid,.32,8.4,depth,metal);
      for(let i=1;i<depth;i+=3.2)
        block(edge,64,z-i,.65,128,.21,metal);
    }
    block(x,1.5,z+.08,width,3,.36,metal);
    block(x,7.86,z+.27,width,1.12,.85,dark);
    block(x,3.2,z+.23,width,.24,.6,dark);
    const bays=Math.round(width/3.15);
    for(let i=0;i<=bays;i++) {
      const px=x-width/2+i*width/bays;
      block(px,64,z+.13,.28,128,.64,metal);
      block(px,4.2,z+.32,.56,8.4,.83,metal);
    }
    block(x,8.8,mid,width,.8,depth,dark);
  }
  wing(-28,-11,20,31);
  wing(-46,-16,16,26);
  wing(14.5,-31,15,11);
  wing(29,-36,14,6);
  tower(-8.5,-11,19,8);
  tower(4,-14,6*Math.SQRT2,8,Math.PI/4);
  tower(7,-24,14,8,Math.PI/2);
  tower(0,26.6,100,0,Math.PI);
  for(const s of [-1,1]) {
    tower(s*32,-46,64,0);
    tower(s*61,-10,80,0,-s*Math.PI/2);
    const edge=s<0?-18:24;
    block(edge,1.06,8.22,.48,2.12,.1,metal);
  }
  block(-21,1.04,7.87,6,2.08,.26,metal);
  block(-18.14,5,-19,.28,10,16,metal);
  block(7,4.2,-29,.32,8.4,4,metal);
  // A rua continua além das muretas baixas, ao redor da esquina.
  block(0,-.19,-19,124,.26,54,0x263346);
  for(const x of [-23,27]) for(let z=-39;z<8;z+=5)
    block(x,-.05,z,.11,.015,2.5,metal);
  for(let i=0;i<=6;i++) block(1-i*3.15,72,-10.95,.26,128,.7,metal);
  for(let i=0;i<5;i++) block(7,72,-17-i*3,.64,128,.28,metal);
  const corner=new T.Group();
  corner.position.set(4,0,-14);
  corner.rotation.y=Math.PI/4;
  site.add(corner);
  block(0,72,.04,6.5,128,.16,dark,corner);
  for(const s of [-1,1]) block(3.26*s,72,.15,.06,128,.09,metal,corner);
  function crest(x,y,z,scale,color,parent=site) {
    for(let i=-1;i<=1;i++) {
      const blade=block(x+i*.47*scale,y+i*.18*scale,z,.26*scale,1.1*scale,.09,color,parent);
      blade.rotation.z=-.38;
    }
  }
  crest(0,12.6,.22,1.7,warm,corner);
  block(-1,8.8,-16,34,.8,22,dark);
  block(-1,8.32,-8,34,.15,6,metal);
  for(let i=-2;i<=2;i++) block(i*6-1,8.21,-8,.42,.05,.42,warm);
  for(const s of [-1,1]) lamp(s*6,4,-6,0xffdfad,42,12);

  // Dois lances separados por um patamar de três metros.
  for(const p of approachSteps) {
    const z=p.front-streetZ-p.depth/2;
    const end=22+(z+1)*2/9;
    const tread=block((end-18)/2,p.top/2,z,end+18,p.top,p.depth,0x8993a0);
    tread.geometry=cube.clone();
    const pos=tread.geometry.attributes.position;
    for(let i=0;i<pos.count;i++) if(pos.getX(i)>0)
      pos.setX(i,.5+pos.getZ(i)*p.depth*2/9/(end+18));
    block((end-18)/2,p.top-.035,p.front-streetZ+.004,end+17.6,.015,.01,0xb8b9b7);
  }
  for(const p of parapets) {
    const z=p.centerZ-streetZ;
    block(p.x,p.top/2,z,p.width,p.top,p.depth,dark).rotation.y=p.angle;
    block(p.x,p.top,z,p.width,.06,.56,metal).rotation.y=p.angle;
  }
  for(const z of [-7,-19]) lamp(19,4,z,0xc2ccde,9,10);
  for(const x of railXs) lamp(x,2.35,1,0xffe6bc,5,6);
  for(const x of railXs) for(const {front,count,depth,base} of flights) {
    const length=count*depth,rise=count*.16;
    for(let i=0;i<count;i++) {
      const z=front-depth*(i+.5),y=base+.16*(i+1);
      block(x,y+.46,z,.075,.92,.075,metal);
      block(x,y+.03,z,.19,.06,.19,dark);
    }
    for(const [h,w,c] of [[.54,.045,metal],[.98,.104,dark]]) {
      block(x,base+rise/2+h,front-length/2,w,w,Math.hypot(length,rise),c).rotation.x=Math.atan2(rise,length);
    }
  }

  // Passarela em L, balcão no fundo e dois elevadores atrás da divisória.
  block(2,landingY-.1,-14,40,.2,26,white);
  block(-5.5,5,-27.15,25,8,.3,0x878783);
  for(let i=-14;i<=18;i++) block(i*1.2,1.442,-14,.013,.003,26,metal);
  for(let i=0;i<22;i++) block(2,1.442,-1.5-i*1.2,40,.003,.013,metal);
  for(let i=0;i<3;i++) block(-5.5,8.37,-13-i*5,21,.05,.28,warm);
  for(const z of [-14,-18]) block(-17.5,4.92,z,1,6.96,1,white);
  block(-12,4.92,-21.5,12,6.96,.65,white);
  for(let i=0;i<35;i++) block(-17.8+i*.34,4.92,-21.14,.11,6.96,.08,metal);
  for(const x of [-15,-9.6]) {
    block(x,3.53,-26.92,4.4,4.2,.14,dark);
    for(const j of [-1,1]) block(x+j*.86,3.25,-26.81,1.69,3.6,.1,metal);
    block(x,5.34,-26.83,1.8,.054,.06,warm);
    lamp(x,5.8,-24,0xffdfad,38,7);
  }
  for(const x of [-12,-4,3]) lamp(x,5.8,-16,0xffefd4,85,15);
  lamp(1,5.6,-22,0xffc278,105,14);
  lamp(11,5,-18,0x9bd7ff,40,13);
  block(1,2,-24.4,8.6,1.12,1.5,0xb5713f);
  block(1,2.54,-24.4,8.68,.12,1.56,white);
  for(const x of [-1.4,3.4]) block(x,2.8,-24.4,.77,.43,.09,metal);
  block(1,4.9,-26.8,10,7,.3,dark);
  crest(1,4.85,-26.55,1.65,gold);
  for(const r of [2.1,3.55]) {
    const ring=new T.Mesh(new T.TorusGeometry(r,.056,8,96),materials.get(warm));
    ring.rotation.x=Math.PI/2;
    ring.position.set(0,6.14+r*.22,-20.4);
    site.add(ring);
    for(const s of [-1,1]) block(s*r,7.65,-20.4,.021,2.56-r*.44,.021,dark);
  }
  const glass=new T.MeshStandardMaterial({color:0x9bddf4,transparent:true,opacity:.13,depthWrite:false});
  function pane(x,y,w,h,parent,z) {
    block(x,y,z,w,h,.035,dark,parent).material=glass;
    for(const s of [-1,1]) block(x+s*w/2,y,z,.06,h,.12,dark,parent);
    if(y<5) block(x,2.83,z+.03,w,.042,.02,white,parent);
  }
  const sideGlass=new T.Group();
  sideGlass.position.set(7,0,-22);
  sideGlass.rotation.y=Math.PI/2;
  site.add(sideGlass);
  for(let i=0;i<6;i++) pane(-18+(i+.5)*19/6,4.92,19/6,6.96,site,-11);
  for(let i=0;i<4;i++) pane(-3.75+i*2.5,4.92,2.5,6.96,sideGlass,0);
  const span=3*Math.SQRT2;
  for(const s of [-1,1]) pane(s*(span+2)/2,4.92,span-2,6.96,corner,0);
  pane(0,6.8,4,3.2,corner,0);
  block(0,5.2,.06,span*2,.14,.21,dark,corner);
  block(0,5.12,.14,4,.045,.075,warm,corner);
  const doors=entranceDoors.map((piece,i)=>{
    const leaf=new T.Group(),side=i?1:-1;
    corner.add(leaf);
    leaf.position.x=side;
    pane(0,3.32,2,3.76,leaf,.14);
    block(-side*.79,2.78,.21,.045,.78,.055,white,leaf);
    return {piece,leaf,mesh:solids[pieces.indexOf(piece)]};
  });
  const advance=doorDrive();
  function step(p,dt) {
    advance(p,dt);
    for(const {piece,leaf,mesh} of doors) {
      leaf.position.x=piece.offset;
      mesh.position.x=piece.x;
      mesh.position.z=piece.centerZ;
      mesh.updateMatrixWorld();
    }
  }
  // Agrupa as peças fixas por material, mantendo as folhas móveis separadas.
  const batches=new Map();
  for(const child of site.children) {
    if(child.geometry!==cube || child.material.transparent) continue;
    if(!batches.has(child.material)) batches.set(child.material,[]);
    batches.get(child.material).push(child);
  }
  for(const [material,parts] of batches) {
    const mesh=new T.InstancedMesh(cube,material,parts.length);
    parts.forEach((part,i)=>{
      part.updateMatrix();
      mesh.setMatrixAt(i,part.matrix);
      site.remove(part);
    });
    site.add(mesh);
  }
  const pavement=new T.Group();
  site.add(pavement);
  pavement.position.z=4;
  block(0,.068,19,48,.144,6,0x6d778a,pavement);
  for(let i=-12;i<=12;i++) block(i*2,.141,19,.025,.002,6,dark,pavement);
  for(const z of [16.25,18,20]) block(0,.141,z,48,.002,.02,dark,pavement);
  for(let i=-6;i<=6;i++) block(i*4,.005,10,2.1,.01,.08,0xbba769,pavement);
  for(const z of [4.36,15.64]) block(0,.005,z,48,.01,.07,0x9ca2aa,pavement);
  // Reflexo de baixa resolução com perturbação alongada na direção da rua.
  const reflection=new T.WebGLRenderTarget(640,360);
  const mirror=new T.PerspectiveCamera();
  const asphalt=new T.ShaderMaterial({
    uniforms:{image:{value:reflection.texture},time:{value:0}},
    vertexShader:`
      varying vec4 clip; varying vec2 road;
      void main(){
        road=position.xy;
        clip=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_Position=clip;
      }`,
    fragmentShader:`
      uniform sampler2D image; uniform float time;
      varying vec4 clip; varying vec2 road;
      float hash(vec2 p){
        vec3 a=fract(p.xyx*.1031);
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      void main(){
        vec2 uv=.5+.5*clip.xy/clip.w; uv.y=1.-uv.y;
        float grain=hash(floor(road*vec2(46.,130.)));
        float ripple=hash(floor(road*vec2(5.,66.)+time*2.));
        uv+=vec2(.008,.063)*(.32*grain+.68*ripple-.5);
        vec3 light=texture2D(image,uv).rgb*.5;
        light+=.25*(texture2D(image,uv+vec2(.002,.029)).rgb+texture2D(image,uv-vec2(.002,.029)).rgb);
        gl_FragColor=vec4(vec3(.009,.015,.028)*(.5+grain)+light*(.18+.16*grain),1.);
        #include <colorspace_fragment>
      }`
  });
  const street=new T.Mesh(new T.PlaneGeometry(48,12),asphalt);
  street.position.z=10;
  street.rotation.x=-Math.PI/2;
  pavement.add(street);
  const rain=new T.BufferGeometry(),points=new Float32Array(2800*6);
  for(let i=0;i<points.length;i+=6) {
    points[i]=Math.random()*48-24;
    points[i+1]=Math.random()*23;
    points[i+2]=points[i]>16 ? Math.random()*53-27 : Math.random()*31-5;
  }
  rain.setAttribute('position',new T.BufferAttribute(points,3));
  const drops=new T.LineSegments(rain,new T.LineBasicMaterial({
    color:0xc4e1ff,transparent:true,opacity:.25,depthWrite:false
  }));
  drops.frustumCulled=false;
  site.add(drops);
  const night=new T.Color(0x15253b),fog=new T.FogExp2(night,.016);
  const sky=scene.background;
  function light(active,ambient,sun) {
    site.visible=active;
    scene.background=active?night:sky;
    scene.fog=active?fog:null;
    if(!active) return;
    ambient.color.setHex(0xb3d6ff);
    ambient.groundColor.setHex(0x6c708d);
    ambient.intensity=.59;
    sun.intensity=.19;
  }
  function draw(renderer,camera,dt) {
    asphalt.uniforms.time.value+=dt;
    for(let i=0;i<points.length;i+=6) {
      const y=points[i+1]-dt*(11+i%7);
      points[i+1]=y<0?y+23:y;
      points[i+3]=points[i]+.024;
      points[i+4]=points[i+1]+.19+(i%5)*.025;
      points[i+5]=points[i+2];
    }
    rain.attributes.position.needsUpdate=true;
    if(camera.position.z>streetZ-12) {
      mirror.copy(camera);
      mirror.position.y*=-1;
      mirror.rotation.x*=-1;
      mirror.rotation.z*=-1;
      pavement.visible=drops.visible=false;
      renderer.setRenderTarget(reflection);
      renderer.render(scene,mirror);
      renderer.setRenderTarget(null);
      pavement.visible=drops.visible=true;
    }
    renderer.render(scene,camera);
  }
  return {light,step,draw};
}
