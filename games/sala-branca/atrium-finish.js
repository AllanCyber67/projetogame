import * as T from '../novo-jogo/vendor/three.module.js';
import {atriumZ} from './room.js';

// Textura contínua em metros, inclusive nas peças instanciadas.
export function finishes() {
  const data=new Uint8Array(256*256);
  for(let i=0;i<data.length;i++) data[i]=Math.random()*256;
  const grain=new T.DataTexture(data,256,256,T.RedFormat);
  grain.wrapS=grain.wrapT=T.RepeatWrapping;
  grain.minFilter=T.LinearMipMapLinearFilter;
  grain.magFilter=T.LinearFilter;
  grain.generateMipmaps=grain.needsUpdate=true;
  return (color,stone=false)=>{
    const material=new T.MeshStandardMaterial({color,roughness:.86});
    material.customProgramCacheKey=()=>stone?'stone':'trim';
    material.onBeforeCompile=s=>{
      s.uniforms.grain={value:grain};
      s.vertexShader='varying vec3 localPoint; varying vec3 axis;\n'+s.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec4 point=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          point=instanceMatrix*point;
        #endif
        localPoint=(modelMatrix*point).xyz-vec3(0.,0.,${atriumZ.toFixed(1)});
        axis=abs(objectNormal);
      `);
      s.fragmentShader='uniform sampler2D grain; varying vec3 localPoint; varying vec3 axis;\n'+s.fragmentShader;
      if(stone) s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        bool flatFace=axis.y>.8;
        vec2 uv=flatFace?localPoint.xz:(axis.x>.8?localPoint.zy:localPoint.xy);
        vec2 grid=uv/(flatFace?vec2(3.,2.):vec2(2.,4.));
        vec2 edge=abs(fract(grid+.5)-.5);
        vec2 joint=smoothstep(vec2(.001),vec2(.003)+fwidth(grid),edge);
        float pores=texture2D(grain,uv*.68).r;
        float mottling=texture2D(grain,uv*.046).r+texture2D(grain,uv*.009).r;
        float runs=texture2D(grain,uv*vec2(.14,.002)).r;
        float panel=texture2D(grain,(floor(grid)+.5)/256.).r;
        float tone=.99+.46*(pores-.5)+.17*(mottling-1.)+.11*(panel-.5)+.16*(runs-.5);
        tone*=mix(.57,1.,min(joint.x,joint.y));
        if(!flatFace) {
          float tie=length((edge-vec2(.09,.06))*vec2(2.,4.));
          tone*=mix(.32,1.,smoothstep(.017,.034,tie));
          tone*=.61+.39*smoothstep(0.,2.5,localPoint.y);
        }
        diffuseColor.rgb*=tone;
      `);
      s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 plan=abs(localPoint.xz);
        float wall=min(36.-plan.x,36.-plan.y);
        if(localPoint.z>30. && plan.x<10.) wall=10.-plan.x;
        float pot=length(max(abs(plan-vec2(33.3,9.2))-.8,0.));
        float contact=min(wall,pot);
        if(localPoint.y<.01) outgoingLight*=.43+.57*smoothstep(0.,1.55,contact);
        else if(wall<.1) outgoingLight*=.6+.4*smoothstep(0.,4.,localPoint.y);
        float haze=smoothstep(8.,116.,localPoint.y);
        vec3 sunMist=vec3(1.,.93,.76);
        outgoingLight=mix(outgoingLight,sunMist,haze);
        float stair=1.-smoothstep(36.,65.,localPoint.z);
        outgoingLight*=stair*stair;
        #include <opaque_fragment>
      `);
    };
    return material;
  };
}

// Copas em leque com folhas arqueadas e nervura central.
export function palm(site,x,z,box) {
  const h=x>0?3.3:4.2;
  box(x,.42,z,1.6,.84,1.6,0x343b38);
  box(x,.85,z,1.45,.04,1.45,0x31291e);
  box(x,.84+h/2,z,.15,h,.15,0x695440);
  const points=[],colors=[],indices=[];
  for(let i=0;i<60;i++) {
    const low=i>=30,a=i*2.4,r=.6+Math.random()*(low?.7:1.45);
    const rise=(low?.65:1.1)+Math.random()*.8;
    const base=points.length/3;
    const tint=new T.Color([0x40794b,0x6e903e,0x2e633e,0x809443][i%4]);
    for(let j=0;j<=9;j++) {
      const t=j/9,w=(low?.115:.16)*Math.sin(Math.PI*t);
      const y=.86+(low?0:h)+rise*t-(low?.7:1.85)*t*t;
      for(const k of [-1,0,1]) {
        points.push(Math.cos(a)*r*t-k*w*Math.sin(a),y-Math.abs(k)*w*.66,Math.sin(a)*r*t+k*w*Math.cos(a));
        colors.push(tint.r,tint.g,tint.b);
      }
      if(j) for(const b of [base+j*3,base+j*3+1]) indices.push(b-3,b-2,b,b,b-2,b+1);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  const leaves=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}));
  leaves.position.set(x,0,z);
  leaves.castShadow=leaves.receiveShadow=true;
  site.add(leaves);
}
