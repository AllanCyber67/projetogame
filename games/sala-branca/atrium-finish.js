import * as T from '../novo-jogo/vendor/three.module.js';
import {atriumZ,blankZ} from './room.js';

export const cornerPower={value:new T.Vector2(1,1)};
export const beacon={value:0};
export const potShade={value:[new T.Vector3(),new T.Vector3()]};

// Máscara de concreto da galeria. Os recortes sobrepostos deixam quinas em L.
function formwork() {
  const n=1024,ids=new Uint16Array(n*n),data=new Uint8Array(n*n);
  let seed=731;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=1;i<=94;i++) {
    const x=Math.floor(random()*n),y=Math.floor(random()*n);
    const w=Math.floor(30+random()*(i<48?440:135));
    const h=Math.floor(40+random()*(i<48?380:190));
    for(let v=y;v<y+h;v++) for(let u=x;u<x+w;u++) ids[(v%n)*n+u%n]=i;
  }
  for(let i=0;i<ids.length;i++) {
    const id=ids[i];
    const seam=ids[i-i%n+(i+1)%n]!==id || ids[(i+n)%ids.length]!==id;
    data[i]=seam?88:220+(id*17)%35;
  }
  const map=new T.DataTexture(data,n,n,T.RedFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipMapLinearFilter;
  map.generateMipmaps=map.needsUpdate=true;
  return map;
}

// Textura contínua em metros, inclusive nas peças instanciadas.
export function finishes(origin=atriumZ,indoor=false) {
  const data=new Uint8Array(256*256);
  for(let i=0;i<data.length;i++) data[i]=Math.random()*256;
  const grain=new T.DataTexture(data,256,256,T.RedFormat);
  grain.wrapS=grain.wrapT=T.RepeatWrapping;
  grain.minFilter=T.LinearMipMapLinearFilter;
  grain.magFilter=T.LinearFilter;
  grain.generateMipmaps=grain.needsUpdate=true;
  const standard=origin===atriumZ || indoor;
  const forms=standard?null:formwork();
  return (color,stone=false)=>{
    const material=new T.MeshStandardMaterial({color,roughness:.86});
    material.customProgramCacheKey=()=>origin+':'+stone+':'+indoor;
    material.onBeforeCompile=s=>{
      s.uniforms.beacon=beacon;
      s.uniforms.cornerPower=cornerPower;
      s.uniforms.potShade=potShade;
      s.uniforms.forms={value:forms};
      s.uniforms.grain={value:grain};
      s.vertexShader='varying vec3 localPoint, texPoint; varying vec3 axis;\n'+s.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec4 point=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          point=instanceMatrix*point;
          texPoint=point.xyz;
        #else
          texPoint=position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));
        #endif
        localPoint=(modelMatrix*point).xyz-vec3(0.,0.,${origin.toFixed(1)});
        axis=abs(objectNormal);
      `);
      s.fragmentShader='uniform vec3 potShade[2]; uniform float beacon; uniform vec2 cornerPower; uniform sampler2D forms; uniform sampler2D grain; varying vec3 localPoint, texPoint; varying vec3 axis;\n'+s.fragmentShader;
      if(stone) s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        bool flatFace=axis.y>.8;
        vec2 uv=flatFace?texPoint.xz:(axis.x>.8?texPoint.zy:texPoint.xy);
        ${standard?'':'if(axis.x>.8 && abs(localPoint.x-36.)<.01) uv=localPoint.zy;'}
        ${indoor && stone!=='leaf'?'uv=flatFace?localPoint.xz:(axis.x>.8?localPoint.zy:localPoint.xy);':''}
        vec2 grid=uv/(flatFace?vec2(3.,2.):vec2(2.,4.));
        vec2 edge=abs(fract(grid+.5)-.5);
        vec2 joint=smoothstep(vec2(.001),vec2(.003)+fwidth(grid),edge);
        float pores=texture2D(grain,uv*.68).r;
        float mottling=texture2D(grain,uv*.046).r+texture2D(grain,uv*.009).r;
        float runs=texture2D(grain,uv*vec2(.14,.002)).r;
        float panel=texture2D(grain,(floor(grid)+.5)/256.).r;
        float tone=.99+.46*(pores-.5)+.17*(mottling-1.)+.11*(panel-.5)+.16*(runs-.5);
        ${standard?'':'if(localPoint.x<26.29 || (localPoint.x<67.99 && (!flatFace || localPoint.y>.01)))'} tone*=mix(.57,1.,min(joint.x,joint.y));
        if(!flatFace ${standard?'':'&& localPoint.x<67.99'}) {
          float tie=length((edge-vec2(.09,.06))*vec2(2.,4.));
          tone*=mix(.32,1.,smoothstep(.017,.034,tie));
          ${standard?'tone*=.61+.39*smoothstep(0.,2.5,localPoint.y);':''}
        }
        diffuseColor.rgb*=tone;
      `);
      if(stone==='leaf') s.fragmentShader=s.fragmentShader.replace('diffuseColor.rgb*=tone;',
        'diffuseColor.rgb*=.98+.32*(pores-.5)+.14*(mottling-1.)+.11*(runs-.5);');
      if(stone==='smooth') s.fragmentShader=s.fragmentShader.replace('diffuseColor.rgb*=tone;',`
        if(axis.x>.8 && abs(localPoint.x-36.)<.01) diffuseColor.rgb*=tone;
        else {
        vec2 plane=abs(axis.y)>.8 ? localPoint.xz : vec2(localPoint.x+localPoint.z,localPoint.y);
        float streak=texture2D(grain,plane*vec2(.09,.0016)).r;
        diffuseColor.rgb*=.98+.32*(pores-.5)+.18*(mottling-1.)+.19*(streak-.5);
        }
      `);
      if(stone==='metal') s.fragmentShader=s.fragmentShader.replace('diffuseColor.rgb*=tone;',`
        float brush=texture2D(grain,localPoint.zy*vec2(.003,.65)).r;
        diffuseColor.rgb*=.96+.27*(brush-.5)+.085*(mottling-1.);
      `);
      if(indoor) {
        // Luz indireta das faixas do teto e sombra de contato nas juntas.
        s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 p=localPoint;
          float side=8.-abs(p.z);
          float endWall=min(p.x+36.,48.-p.x);
          float edgeDist=axis.y>.8?min(side,endWall):min(p.y,16.-p.y);
          float bay=abs(mod(p.x+3.,10.)-5.);
          float wash=exp(-.115*bay*bay)*(1.-smoothstep(8.,10.,abs(p.z)));
          float high=smoothstep(0.,16.,p.y);
          outgoingLight*=.6+.38*smoothstep(0.,.95,edgeDist);
          outgoingLight+=diffuseColor.rgb*vec3(1.,.86,.63)*wash*(.27+high*.72);
          ${origin===blankZ+4?`
          float inside=smoothstep(37.16,38.5,p.x);
          float spill=exp(-.26*max(0.,p.x-37.))*exp(-.28*p.z*p.z);
          float shade=.22+.15*(1.-smoothstep(6.,22.,p.y));
          outgoingLight=mix(outgoingLight,diffuseColor.rgb*(vec3(.20,.29,.39)*shade+
            vec3(.32,.26,.18)*spill)*(.64+.36*smoothstep(.0,1.,side)),inside);
          // Luz indireta do painel quadrado mais próximo, restrita ao alto do átrio.
          if(p.x>77. && abs(p.z)<1.51 && p.y<7.1){
            vec3 delta=p-vec3(79.5,6.88,0.);
            outgoingLight+=diffuseColor.rgb*vec3(1.,.95,.85)*1.25/(1.5+dot(delta,delta));
          }
          // Os dois painéis contribuem em cada ponto, inclusive na linha central.
          vec3 deltaLight=p-vec3(73.,29.85,0.);
          float planar=dot(deltaLight.xy,deltaLight.xy);
          vec2 dz=deltaLight.z+vec2(10.,-10.);
          vec2 attenuation=vec2(1.)/(1.+.036*(planar+dz*dz));
          float glow=dot(cornerPower,attenuation*attenuation);
          outgoingLight+=diffuseColor.rgb*vec3(.78,.91,1.)*glow*inside;
          if(p.z< -14. && p.x>42. && p.x<50.){
            float corridor=smoothstep(14.,15.4,-p.z);
            vec3 d=p-vec3(45.2,8.19,-16.5);
            float light=1./(1.+dot(d,d)*.42);
            d.z+=4.;
            light+=1./(1.+dot(d,d)*.42);
            d=p-vec3(45.2,10.98,-26.);
            light+=1.6/(1.+dot(d,d)*.16);
            outgoingLight+=diffuseColor.rgb*vec3(.85,.91,.84)*light*corridor;
          }
`:''}
          #include <opaque_fragment>
        `);
        return;
      }
      s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 plan=abs(localPoint.xz);
        float wall=min(36.-plan.x,36.-plan.y);
        if(localPoint.z>30. && plan.x<10.) wall=10.-plan.x;
        float pot=length(max(abs(plan-vec2(33.3,9.2))-.8,0.));
        float contact=min(wall,pot);
        ${standard?'':`
          if(localPoint.x>31.) {
            contact=min(122.-localPoint.x,28.-plan.y);
            if(localPoint.x<36.) contact=min(length(max(abs(plan-vec2(33.3,5.4))-.8,0.)),length(vec2(36.-localPoint.x,max(0.,3.-plan.y))));
            else if(localPoint.x<68.) contact=3.-plan.y;
            else if(plan.y>3.) contact=min(contact,localPoint.x-68.);
            if(localPoint.x>68. && localPoint.x<78. && plan.y<12.)
              for(int j=0;j<2;j++) contact=min(contact,max(0.,length(localPoint-potShade[j])-.74));
          }
        `}
        ${standard?`
        if(localPoint.y<.01) outgoingLight*=.43+.57*smoothstep(0.,1.55,contact);
        else if(wall<.1) outgoingLight*=.6+.4*smoothstep(0.,4.,localPoint.y);
        `:'if(axis.y>.8) outgoingLight*=.43+.57*smoothstep(0.,1.55,contact);'}
        float haze=smoothstep(8.,116.,localPoint.y);
        vec3 sunMist=vec3(1.,.93,.76);
        ${standard?'':`
          // A luz fria começa na fenda. O concreto mantém o acabamento do átrio.
          float chamber=smoothstep(36.,68.,localPoint.x);
          float corridor=smoothstep(35.,41.,localPoint.x)*(1.-smoothstep(63.,70.,localPoint.x));
          outgoingLight*=1.-.64*corridor;
          // Luz difusa sem contribuição do sol ou de seu mapa de sombras.
          vec3 skylight=vec3(.001,.0015,.003);
          float fill=.58+.42*axis.y+.16*axis.x;
          vec3 dim=diffuseColor.rgb*vec3(.008,.011,.016)*fill;
          // Quatro luminárias verticais. Integra a luz junto à faixa mais próxima.
          if(beacon>0. && localPoint.x>66.) {
            float spill=0.;
            for(int i=0;i<4;i++) {
              float side=i<2?-1.:1.;
              vec3 lamp=i==0 || i==2 ? vec3(68.55,3.5,side*3.55) : vec3(118.8,5.,side*10.52);
              vec3 delta=lamp-localPoint;
              delta.y-=clamp(delta.y,-1.,1.);
              float d2=dot(delta,delta);
              float incidence=abs(dot(normalize(delta+vec3(.0001)),axis));
              float visibility=1.;
              if(axis.y>.8 && localPoint.y<1.) {
                // Arestas do patamar, degraus laterais e muretas do portão.
                float sideDrop=smoothstep(3.25,6.8,plan.y);
                visibility*=1.-.83*sideDrop*(1.-smoothstep(75.,79.,plan.x));
                visibility*=1.-.72*smoothstep(112.,120.,plan.x)*smoothstep(8.,11.,plan.y);
                if(plan.x>78. && plan.x<112.) visibility*=.2+.7*smoothstep(0.,1.6,2.3-plan.y);
              }
              if(plan.y>28.) visibility*=.3+.7*smoothstep(.6,2.6,abs(mod(localPoint.x-95.+3.725,7.45)-3.725));
              spill+=visibility*(.12+.88*incidence)*16./(9.+d2);
            }
            dim+=diffuseColor.rgb*beacon*spill*vec3(.94,.98,1.);
          }
          if(axis.y>.8) {
            dim*=.27+.73*smoothstep(0.,3.,contact);
            dim*=.48+.52*smoothstep(0.,7.,abs(plan.x-95.));
          }
          outgoingLight=mix(outgoingLight,dim,chamber);
          ${stone==='metal'?`
          float shine=dot(normalize(vViewPosition),normalize(vec3(.28,.78,.54)));
          outgoingLight+=vec3(.005,.006,.009)*pow(max(0.,shine),4.)+vec3(.002,.003,.004);
          `:''}
          sunMist=mix(sunMist,skylight,chamber);
          haze=mix(haze,smoothstep(18.,94.,localPoint.y),chamber);
        `}
        outgoingLight=mix(outgoingLight,sunMist,haze);
        ${standard?'':`
          // Modulação final: a luz difusa da galeria também preserva as juntas.
          ${stone ? `
          bool deck=axis.y>.8 && localPoint.x>26.29 && localPoint.y<.01 && localPoint.y>=-1.;
          if(deck && localPoint.x<67.99) {
            vec2 tile=localPoint.xz;
            float row=floor(tile.y/1.5);
            float size=1.5+.75*mod(row,3.);
            vec2 cell=vec2((tile.x+.75*mod(row,2.))/size,tile.y/1.5);
            vec2 seam=abs(fract(cell+.5)-.5)*vec2(size,1.5);
            vec2 joints=smoothstep(vec2(.002),vec2(.009)+fwidth(tile),seam);
            float slab=texture2D(grain,(floor(cell)+.5)/256.).r;
            outgoingLight*=mix(.52,1.,min(joints.x,joints.y))*(.91+.18*slab);
          }
          ${stone==='metal'?'':`
          if(localPoint.x>=67.99) {
            vec2 face=axis.y>.8?localPoint.xz:vec2(axis.x>.8?localPoint.z:localPoint.x,localPoint.y);
            outgoingLight*=texture2D(forms,face/44.).r*1.07;
          }`}
          `:''}
          float depth=smoothstep(0.,29.,-localPoint.y);
          outgoingLight*=pow(1.-depth,3.);
        `}
        float stair=1.-smoothstep(36.,80.,localPoint.z);
        float bounce=localPoint.y<0. && axis.y>.8 ? .017 : 0.;
        outgoingLight=outgoingLight*stair*stair+diffuseColor.rgb*bounce*(1.-stair);
        #include <opaque_fragment>
      `);
    };
    return material;
  };
}
