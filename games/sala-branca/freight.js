import * as T from '../novo-jogo/vendor/three.module.js';

// Desenha as faces no sistema local de cada caixa. As ferragens conservam
// proporções próprias, mesmo nas malas rasas e nos módulos muito altos.
export function freight(site,level){
  const plate=new T.Shape();
  const corners=[[-.39,-.5],[.39,-.5],[.5,-.39],[.5,.39],[.39,.5],[-.39,.5],[-.5,.39],[-.5,-.39]];
  for(const [i,[u,v]] of corners.entries()) i?plate.lineTo(u,v):plate.moveTo(u,v);
  plate.closePath();
  const bevel=new T.ExtrudeGeometry(plate,{depth:.9,bevelThickness:.05,bevelSize:.012,bevelSegments:1}).translate(0,0,-.45);
  const bar=new T.BoxGeometry();
  const ring=new T.CylinderGeometry(.5,.5,1,16).rotateX(Math.PI/2);
  const groups=new Map();
  const dark=0x292e32, joint=0x40474c, edge=0x858b8d, trim=0x696f73;
  function add(geo,tint,frame,u,v,t,w,h,d,angle=0){
    if(!groups.has(geo)) groups.set(geo,[]);
    const m=new T.Matrix4().makeRotationZ(angle).scale(new T.Vector3(w,h,d));
    m.setPosition(u,v,t).premultiply(frame);
    groups.get(geo).push([m,tint]);
  }
  function bulk(x,y,z,w,h,d,style){
    const center=new T.Matrix4().makeTranslation(x,level+y,z);
    const size=Math.min(w,h,d),r=Math.min(.33,size*.155),skin=r*.22;
    const container=h>1.6 && Math.max(w,d)>2.45;
    const paint=container?[0x92928a,0x78838a,0x878882][style]:[0x5e666b,0x50595e,0x74787b][style];
    add(bar,joint,center,0,0,0,w-2*skin,h-2*skin,d-2*skin);
    function face(rotation,W,H,D,mode){
      const frame=center.clone().multiply(rotation);
      const t=D/2;
      const put=(geo,color,u,v,a,b,depth,angle)=>add(geo,color,frame,u,v,t-skin*(1-depth)/2,a,b,skin*depth,angle);
      const a=W-r*1.54,b=H-r*1.54;
      put(bevel,dark,0,0,a*.99,b*.99,.22);
      put(bevel,paint,0,0,a*.95,b*.95,.35);
      for(const s of [-1,1]){
        put(bar,trim,0,s*(H/2-r*.48),W-2*r,r*.65,.6);
        put(bar,trim,s*(W/2-r*.48),0,r*.65,H-2*r,.61);
        for(const j of [-1,1]){
          const u=s*(W/2-r*.62),v=j*(H/2-r*.62);
          put(bar,edge,u,v,r*1.15,r*1.15,.78);
          if(mode==='lid'){
            put(ring,dark,u,v,r*.59,r*.59,.86);
            put(ring,joint,u,v,r*.39,r*.39,.94);
          }else{
            put(bar,dark,u,v,r*.78,r*.32,.89);
            put(bar,joint,u,v-r*.09,r*.69,r*.07,.96);
          }
        }
      }
      if(mode==='lid'){
        put(bevel,joint,0,0,a*.71,b*.74,.48);
        put(bevel,trim,0,0,a*.68,b*.71,.62);
        for(const s of [-1,1]){
          put(bevel,dark,s*a*.25,0,r*.54,b*.48,.72);
          put(bar,edge,s*a*.25,0,r*.27,b*.42,.85);
        }
      }else if(mode==='doors'){
        for(const s of [-1,1]){
          put(bevel,dark,s*a*.237,0,a*.464,b*.94,.45);
          for(const v of [-1,0,1]) put(bar,joint,s*a*.237,v*b*.295,a*.39,b*.257,.52);
          for(const u of [.104,.359]){
            put(bar,edge,s*a*u,0,r*.135,b*.91,.76);
            for(const v of [-.39,0,.39])put(bar,trim,s*a*u,b*v,r*.39,r*.25,.92);
          }
          put(bar,edge,s*a*.18,-b*.18,a*.19,r*.21,.95);
          put(bar,0xab9258,s*a*.235,b*.44,a*.39,r*.19,.56);
        }
      }else if(mode==='flank'){
        const count=Math.min(18,Math.max(5,Math.round(a/.34)));
        for(let i=0;i<count;i++)
          put(bar,style===1?0x647077:0x727570,((i+.5)/count-.5)*a*.88,0,a*.3/count,b*.83,.59);
        for(const s of [-1,1]){
          put(bar,edge,0,s*b*.435,a*.88,r*.12,.68);
          put(bar,joint,s*a*.44,0,r*.12,b*.88,.71);
        }
      }else{
        // Mala rígida: tampa saliente, junta de vedação, travas e alça.
        put(bevel,trim,0,b*.29,a*.94,b*.32,.56);
        put(bar,dark,0,b*.115,a*.95,b*.033,.63);
        put(bevel,dark,0,b*.15,a*.33,b*.16,.72);
        put(bar,edge,0,b*.15,a*.26,b*.044,.94);
        for(const s of [-1,1]){
          put(bevel,joint,s*a*.367,b*.228,a*.136,b*.343,.71);
          put(bevel,edge,s*a*.367,b*.223,a*.079,b*.203,.88);
          put(bar,dark,s*a*.367,b*.215,a*.055,b*.061,.97);
          put(bevel,joint,s*a*.38,-b*.35,a*.17,b*.21,.69);
        }
      }
    }
    for(const s of [-1,1]){
      face(new T.Matrix4().makeRotationY(s*Math.PI/2),d,h,w,container?(w>=d?'doors':'flank'):'case');
      face(new T.Matrix4().makeRotationY(s<0?Math.PI:0),w,h,d,container?(w>=d?'flank':'doors'):'case');
    }
    face(new T.Matrix4().makeRotationX(-Math.PI/2),w,d,h,'lid');
    if(y-h/2>1) face(new T.Matrix4().makeRotationX(Math.PI/2),w,d,h,'lid');
  }
  function build(){
    // Textura de chapa fosca com poros, manchas e riscos, em escala métrica.
    const pixels=new Uint8Array(512*512*4);
    let seed=417;
    const noise=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(let i=0;i<pixels.length;i+=4){
      const grain=198+noise()*45+6*Math.sin(i*.0184);
      pixels.fill(grain,i,i+3);pixels[i+3]=255;
    }
    for(let i=0;i<600;i++){
      const x=noise()*512|0,y=noise()*512|0,length=2+noise()*38;
      for(let j=0;j<length;j++){
        const k=4*(512*((y+(j>>4))%512)+(x+j)%512);
        pixels.fill(i%3?171:248,k,k+3);
      }
    }
    const map=new T.DataTexture(pixels,512,512);
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.generateMipmaps=map.needsUpdate=true;
    map.minFilter=T.LinearMipmapLinearFilter;
    map.magFilter=T.LinearFilter;
    const mat=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.003,metalness:.19,roughness:.76});
    mat.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
        vec3 n=abs(mat3(instanceMatrix)*normal);
        vec2 st=n.x>max(n.y,n.z)?p.zy:(n.y>n.z?p.xz:p.xy);
        vMapUv=st*.67;
        vBumpMapUv=vMapUv;
      `);
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        diffuseColor.rgb*=.76+.32*texture2D(map,vMapUv*.16).r;
      `);
    };
    for(const [geo,parts] of groups){
      const batch=new T.InstancedMesh(geo,mat,parts.length);
      parts.forEach(([m,c],i)=>{batch.setMatrixAt(i,m);batch.setColorAt(i,new T.Color(c));});
      site.add(batch);
    }
  }
  return {bulk,build};
}
