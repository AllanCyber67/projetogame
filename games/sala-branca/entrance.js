import * as T from '../novo-jogo/vendor/three.module.js';
import {pieces,streetZ,entranceDoors,stairsCount,landingY} from './room.js';

export function doorDrive() {
  let open=0;
  return (p,dt)=>{
    const near=Math.abs(p.x)<3.9 && Math.abs(p.z-streetZ+8)<4.6;
    open=T.MathUtils.clamp(open+(near?5:-2)*dt,0,1);
    entranceDoors.forEach((piece,i)=>{
      piece.x=(i?1:-1)*(1+2.05*T.MathUtils.smoothstep(open,0,1));
      piece.left=piece.x-1;
      piece.right=piece.x+1;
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
  const warm=lit(0xffecc4),ice=lit(0xc0f6ff),gold=lit(0xffb65b);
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
  tower(0,-8.6,48,8);
  tower(0,22.6,100,0,Math.PI);
  for(const s of [-1,1]) {
    tower(s*49,-10,50,0);
    tower(s*61,8,64,0,-s*Math.PI/2);
    for(let i=0;i<6;i++) {
      const x=s*(4.6+i*3.75);
      block(x,72,-8,.48,128,1.45,metal);
      block(x-s*.26,72,-7.5,.07,128,.8,dark);
    }
    block(s*3.6,72,-7.4,.09,128,.09,ice);
    block(s*21,4,-6,6,8,4,dark);
  }
  block(0,72,-7.95,7,128,1.6,dark);
  for(let i=-11;i<=11;i++) block(i*.29,72,-7.08,.075,128,.21,metal);
  // Emblema de três lâminas sobre a marquise.
  function crest(y,z,scale,color) {
    for(let i=-1;i<=1;i++) {
      const blade=block(i*.47*scale,y+i*.18*scale,z,.26*scale,1.1*scale,.09,color);
      blade.rotation.z=-.38;
    }
  }
  crest(12.55,-6.83,1.65,warm);
  block(0,8.22,-4.9,37,.84,7.8,dark);
  block(0,8.25,-.96,37,.04,.07,metal);
  block(0,7.79,-4.9,36,.05,7.7,metal);
  for(let i=-6;i<=6;i++) block(i*2.7,7.75,-4.7,.105,.045,6.5,warm);
  block(0,7.72,-1.28,35,.055,.1,warm);

  for(let i=0;i<stairsCount;i++) {
    const y=(i+1)*.16;
    block(0,y-.08,3.5-i,15,.16,1,0x8993a0);
    block(0,y-.039,4.005-i,14.96,.018,.012,0xb8b9b7);
    for(const s of [-1,1]) block(s*6.95,y-.08,4.018-i,.75,.033,.02,warm);
  }
  for(const s of [-1,1]) {
    block(s*15.75,.72,-.5,16.5,1.44,9,metal);
    block(s*8,.985,-2,1,1.97,12,dark);
    block(s*8,1.97,-2,.69,.033,11.9,warm);
    block(s*8,1.15,4.02,.065,1.52,.04,warm);
    lamp(s*6,3.9,-4.5,0xffdfad,36,12);
  }
  // Recepção
  block(0,landingY-.1,-16,36,.2,22,white);
  block(0,8.52,-17,36,.24,20,white);
  block(0,4.7,-27.15,36,8,.3,0x878783);
  for(let i=-14;i<=14;i++) block(i*1.2,1.442,-16,.013,.003,22,metal);
  for(let i=0;i<18;i++) block(0,1.442,-5.1-i*1.2,36,.003,.013,metal);
  for(let i=0;i<7;i++) block(0,8.37,-9-i*2.8,35,.05,.62,warm);
  for(const s of [-1,1]) {
    block(18.1*s,5,-16,.2,8,22,white);
    for(const z of [-12,-20]) {
      block(s*9,4.9,z,1.4,7,1.4,white);
      block(s*9,4.9,z+.71,.12,6.9,.02,warm);
    }
    lamp(s*6,5.8,-14,0xffefd4,81,17);
    lamp(s*12,5,-22,0xffc985,65,15);
    block(s*11,3.53,-26.95,5,4.2,.1,dark);
    for(const j of [-1,1]) block(s*11+j*.95,3.25,-26.87,1.88,3.6,.1,metal);
    block(s*11,5.34,-26.87,2,.054,.06,warm);
  }
  block(0,2,-16,6,1.12,1.6,0xb5713f);
  block(0,2.54,-16,6.1,.12,1.69,white);
  block(0,1.62,-15.19,5.9,.06,.02,warm);
  block(0,4.9,-26.8,12,7,.42,dark);
  crest(4.8,-26.52,1.9,gold);
  lamp(0,5.4,-21,0xffc278,95,14);
  lamp(0,5.6,-8,0xffe7b9,76,13);

  // Anéis suspensos e frisos no fundo da recepção.
  for(const r of [2.1,3.55]) {
    const ring=new T.Mesh(new T.TorusGeometry(r,.056,8,96),materials.get(warm));
    ring.rotation.x=Math.PI/2;
    ring.position.set(0,6.14+r*.22,-16);
    site.add(ring);
    for(const s of [-1,1]) block(s*r,7.65,-16,.021,2.56-r*.44,.021,dark);
  }
  for(const s of [-1,1]) {
    for(let i=0;i<10;i++) block(s*(6.2+i*.22),4.9,-26.8,.105,6.86,.4,metal);
    for(const z of [-11,-15,-19,-23]) block(s*17.93,4.93,z,.16,6.9,.14,metal);
    block(s*2.76,2.08,-15.18,.07,.69,.02,dark);
    block(s*1.64,2.82,-16,.77,.43,.08,metal);
    block(s*1.64,2.64,-16,.08,.28,.1,dark);
  }
  const glass=new T.MeshStandardMaterial({color:0x9bddf4,transparent:true,opacity:.13,depthWrite:false});
  function pane(x,y,w,h,parent=site,z=-8) {
    block(x,y,z,w,h,.035,dark,parent).material=glass;
    for(const s of [-1,1]) block(x+s*w/2,y,z,.06,h,.12,dark,parent);
    block(x,y-h/2+1.36,z+.03,w,.042,.02,white,parent);
  }
  for(const s of [-1,1]) for(let i=0;i<5;i++) pane(s*(3.6+3.2*i),4.62,3.2,6.36);
  pane(0,6.5,4,2.6);
  block(0,5.2,-8,36,.11,.2,dark);
  const doors=entranceDoors.map((piece,i)=>{
    const leaf=new T.Group(),side=i?1:-1;
    site.add(leaf);
    pane(0,3.32,2,3.76,leaf,-7.84);
    block(-side*.79,2.78,-7.75,.045,.78,.055,white,leaf);
    return {piece,leaf,mesh:solids[pieces.indexOf(piece)]};
  });
  const advance=doorDrive();
  function step(p,dt) {
    advance(p,dt);
    for(const {piece,leaf,mesh} of doors) {
      leaf.position.x=mesh.position.x=piece.x;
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
    points[i+2]=Math.random()*23-1;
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
    if(camera.position.z>streetZ-8) {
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
