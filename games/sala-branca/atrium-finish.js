import * as T from '../novo-jogo/vendor/three.module.js';
import {atriumZ} from './room.js';

export const fieldPulse={value:0};

// Textura contínua em metros, inclusive nas peças instanciadas.
export function finishes(origin=atriumZ) {
  const data=new Uint8Array(256*256);
  for(let i=0;i<data.length;i++) data[i]=Math.random()*256;
  const grain=new T.DataTexture(data,256,256,T.RedFormat);
  grain.wrapS=grain.wrapT=T.RepeatWrapping;
  grain.minFilter=T.LinearMipMapLinearFilter;
  grain.magFilter=T.LinearFilter;
  grain.generateMipmaps=grain.needsUpdate=true;
  return (color,stone=false)=>{
    const material=new T.MeshStandardMaterial({color,roughness:.86});
    material.customProgramCacheKey=()=>origin+':'+stone;
    material.onBeforeCompile=s=>{
      s.uniforms.fieldPulse=fieldPulse;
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
      s.fragmentShader='uniform float fieldPulse; uniform sampler2D grain; varying vec3 localPoint, texPoint; varying vec3 axis;\n'+s.fragmentShader;
      if(stone) s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        bool flatFace=axis.y>.8;
        vec2 uv=flatFace?texPoint.xz:(axis.x>.8?texPoint.zy:texPoint.xy);
        vec2 grid=uv/(flatFace?vec2(3.,2.):vec2(2.,4.));
        vec2 edge=abs(fract(grid+.5)-.5);
        vec2 joint=smoothstep(vec2(.001),vec2(.003)+fwidth(grid),edge);
        float pores=texture2D(grain,uv*.68).r;
        float mottling=texture2D(grain,uv*.046).r+texture2D(grain,uv*.009).r;
        float runs=texture2D(grain,uv*vec2(.14,.002)).r;
        float panel=texture2D(grain,(floor(grid)+.5)/256.).r;
        float tone=.99+.46*(pores-.5)+.17*(mottling-1.)+.11*(panel-.5)+.16*(runs-.5);
        ${origin===atriumZ?'':'if(!flatFace || localPoint.x<26.29 || localPoint.y>.01)'} tone*=mix(.57,1.,min(joint.x,joint.y));
        if(!flatFace) {
          float tie=length((edge-vec2(.09,.06))*vec2(2.,4.));
          tone*=mix(.32,1.,smoothstep(.017,.034,tie));
          ${origin===atriumZ?'tone*=.61+.39*smoothstep(0.,2.5,localPoint.y);':''}
        }
        diffuseColor.rgb*=tone;
      `);
      if(stone==='smooth') s.fragmentShader=s.fragmentShader.replace('diffuseColor.rgb*=tone;',`
        vec2 plane=abs(axis.y)>.8 ? localPoint.xz : vec2(localPoint.x+localPoint.z,localPoint.y);
        if(axis.y<.2 && localPoint.x>=35.9) {
          vec2 face=vec2(axis.x>.8?localPoint.z:localPoint.x,localPoint.y);
          float course=floor(face.y/2.4);
          float width=2.4+1.2*mod(course,3.);
          vec2 cell=vec2((face.x+1.2*mod(course,2.))/width,face.y/2.4);
          vec2 seam=abs(fract(cell+.5)-.5)*vec2(width,2.4);
          vec2 lines=smoothstep(vec2(.003),vec2(.014)+fwidth(face),seam);
          float slab=texture2D(grain,(floor(cell)+.5)/256.).r;
          float blend=.4+.6*smoothstep(.45,1.5,mottling);
          diffuseColor.rgb*=mix(1.,(.92+.16*slab)*mix(.48,1.,min(lines.x,lines.y)),blend);
        }
        float streak=texture2D(grain,plane*vec2(.09,.0016)).r;
        diffuseColor.rgb*=.98+.32*(pores-.5)+.18*(mottling-1.)+.19*(streak-.5);
      `);
      if(stone && origin!==atriumZ) s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
        if(axis.y>.8 && localPoint.x>26.29 && localPoint.y<.01 && localPoint.y>=-1.) {
          vec2 tile=localPoint.xz;
          float row=floor(tile.y/1.5);
          float size=1.5+.75*mod(row,3.);
          vec2 cell=vec2((tile.x+.75*mod(row,2.))/size,tile.y/1.5);
          vec2 seam=abs(fract(cell+.5)-.5)*vec2(size,1.5);
          vec2 jointMask=smoothstep(vec2(.002),vec2(.009)+fwidth(tile),seam);
          float slab=texture2D(grain,(floor(cell)+.5)/256.).r;
          outgoingLight*=mix(.57,1.,min(jointMask.x,jointMask.y))*(.91+.18*slab);
        }
        #include <opaque_fragment>
      `);
      if(stone==='metal') s.fragmentShader=s.fragmentShader.replace('diffuseColor.rgb*=tone;',`
        float brush=texture2D(grain,localPoint.zy*vec2(.003,.65)).r;
        diffuseColor.rgb*=.96+.27*(brush-.5)+.085*(mottling-1.);
      `);
      s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 plan=abs(localPoint.xz);
        float wall=min(36.-plan.x,36.-plan.y);
        if(localPoint.z>30. && plan.x<10.) wall=10.-plan.x;
        float pot=length(max(abs(plan-vec2(33.3,9.2))-.8,0.));
        float contact=min(wall,pot);
        ${origin===atriumZ?'':`
          if(localPoint.x>31.) {
            contact=min(122.-localPoint.x,28.-plan.y);
            if(localPoint.x<36.) contact=min(length(max(abs(plan-vec2(33.3,5.4))-.8,0.)),length(vec2(36.-localPoint.x,max(0.,3.-plan.y))));
            else if(localPoint.x<68.) contact=3.-plan.y;
            else if(plan.y>3.) contact=min(contact,localPoint.x-68.);
            contact=min(contact,length(max(abs(plan-vec2(69.35,10.7))-.8,0.)));
          }
        `}
        ${origin===atriumZ?`
        if(localPoint.y<.01) outgoingLight*=.43+.57*smoothstep(0.,1.55,contact);
        else if(wall<.1) outgoingLight*=.6+.4*smoothstep(0.,4.,localPoint.y);
        `:'if(axis.y>.8) outgoingLight*=.43+.57*smoothstep(0.,1.55,contact);'}
        float haze=smoothstep(8.,116.,localPoint.y);
        vec3 sunMist=vec3(1.,.93,.76);
        ${origin===atriumZ?'':`
          // A luz fria começa na fenda. O concreto mantém o acabamento do átrio.
          float chamber=smoothstep(36.,68.,localPoint.x);
          float corridor=smoothstep(35.,41.,localPoint.x)*(1.-smoothstep(63.,70.,localPoint.x));
          outgoingLight*=1.-.64*corridor;
          // Luz difusa sem contribuição do sol ou de seu mapa de sombras.
          vec3 skylight=vec3(.001,.0015,.003);
          float fill=.58+.42*axis.y+.16*axis.x;
          vec3 dim=diffuseColor.rgb*vec3(.108,.14,.185)*fill;
          outgoingLight=mix(outgoingLight,dim,chamber);
          if(fieldPulse>0. && chamber>.0) {
            float frame=floor(fieldPulse*28.);
            float line=floor(gl_FragCoord.y/7.);
            float band=texture2D(grain,vec2(line,frame)/256.).r;
            float strength=chamber*smoothstep(0.,.5,fieldPulse);
            outgoingLight+=strength*(.006+step(.89,band)*vec3(.012,.031,.044));
          }
          ${stone==='metal'?`
          float shine=dot(normalize(vViewPosition),normalize(vec3(.28,.78,.54)));
          outgoingLight+=vec3(.065,.081,.096)*pow(max(0.,shine),4.)+vec3(.013,.016,.019);
          `:''}
          sunMist=mix(sunMist,skylight,chamber);
          haze=mix(haze,smoothstep(18.,94.,localPoint.y),chamber);
        `}
        outgoingLight=mix(outgoingLight,sunMist,haze);
        ${origin===atriumZ?'':`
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
