import * as THREE from './vendor/three.module.js';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
// All visual consumers use the resolved world vector and the very same gust
// envelope as physics/audio. Bend is a normalized quarter turn, not metres.
export function windVisualState(wind={}) {
  const level=wind.level??0,pulse=clamp(wind.forceMultiplier??0),strong=level===2;
  const relief=(wind.gustPhase??wind.phase)==='ALIVIO';
  const bend=strong?(relief?mix(.40,.85,clamp((pulse-.15)/.85)):mix(.65,.85,clamp((pulse-.2)/.8))):level===1?.25:.05;
  const direction=wind.visualVector??wind.worldVector??{x:0,z:0};
  return {level,pulse,bend,direction:{x:direction.x,z:direction.z},
    waveAmplitude:strong?mix(.045,.09,pulse):level===1?.085:.006,
    waveSpeed:strong?mix(1.4,7.5,pulse):level===1?1.65:.16,
    waveLength:strong?7:11,flutter:strong?mix(.025,.08,pulse):level===1?.018:.002,
    pollenRate:level===1?5:strong?2:0,
    streakRate:strong?mix(3,48,pulse*pulse):0,
    leafRate:strong?mix(1,9,pulse):0,
    particleSpeed:strong?mix(3,15,pulse)*(clamp((wind.speedKmh??35)/35,.65,1.5)):level===1?.45+(wind.speedKmh??12)*.035:0,
    impact:strong?clamp((pulse-.45)/.55):0};
}

export function createWindVisualMotion() {
  let phase=0,bend=.05,amplitude=.006,flutter=.002,roll=0,handX=0,handY=0,handRoll=0;
  return {update(dt,elapsed,wind,{heading=0,exposure=1,active=true}={}){
    const target=windVisualState(wind),t=1-Math.exp(-Math.max(0,dt)*8);
    bend=mix(bend,target.bend,t);amplitude=mix(amplitude,target.waveAmplitude,t);flutter=mix(flutter,target.flutter,t);
    phase=(phase+Math.max(0,dt)*target.waveSpeed)%(Math.PI*2000);
    const side=target.direction.x*Math.cos(heading)-target.direction.z*Math.sin(heading);
    const impact=target.impact*exposure*(active?1:0);
    // Bounded 1–2 degree peak roll, with slower equipment inertia. No yaw/pitch
    // input is changed; release of a gust returns smoothly to the neutral pose.
    const rollTarget=impact*(side*.022+Math.sin(elapsed*7.3)*.006+Math.sin(elapsed*12.1)*.003);
    roll=mix(roll,rollTarget,1-Math.exp(-dt*6));
    const handResponse=1-Math.exp(-dt*4.5);
    handX=mix(handX,impact*(side*.014+Math.sin(elapsed*6.1)*.005),handResponse);
    handY=mix(handY,impact*Math.sin(elapsed*8.3)*.0035,handResponse);
    handRoll=mix(handRoll,impact*(side*.025+Math.sin(elapsed*5.7)*.010),handResponse);
    return {...target,bend,waveAmplitude:amplitude,flutter,phase,roll,hand:{x:handX,y:handY,roll:handRoll}};
  }};
}

const particleVertex=`attribute float alpha; varying float opacity; uniform float pointScale;
void main(){opacity=alpha;vec4 p=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*p;gl_PointSize=clamp(pointScale/max(1.0,-p.z),1.0,5.0);}`;
function particleMaterial(color,points=false){return new THREE.ShaderMaterial({uniforms:{color:{value:new THREE.Color(color)},pointScale:{value:30}},vertexShader:particleVertex,fragmentShader:`varying float opacity; uniform vec3 color; uniform float opacityScale;
void main(){${points?'float d=length(gl_PointCoord-vec2(.5));if(d>.5)discard;float edge=1.0-smoothstep(.15,.5,d);':'float edge=1.0;'}gl_FragColor=vec4(color,opacity*opacityScale*edge);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,transparent:true,depthWrite:false,depthTest:true});}

export function createWindParticles(scene,{seed=74123}={}) {
  let rng=seed>>>0;const random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;};
  const root=new THREE.Group();root.name='Vento · pólen, traços e folhas';scene.add(root);
  const box={x:14,y:3.2,z:14},groups=[];
  function group(kind,capacity,vertices,color){
    const positions=new Float32Array(capacity*vertices*3),alpha=new Float32Array(capacity*vertices),geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));geometry.setAttribute('alpha',new THREE.BufferAttribute(alpha,1).setUsage(THREE.DynamicDrawUsage));
    const material=particleMaterial(color,kind==='pollen');material.uniforms.opacityScale={value:1};const object=kind==='pollen'?new THREE.Points(geometry,material):kind==='streak'?new THREE.LineSegments(geometry,material):new THREE.Mesh(geometry,material);material.side=THREE.DoubleSide;object.name=kind;object.frustumCulled=false;root.add(object);
    const state={kind,capacity,vertices,positions,alpha,geometry,material,object,budget:0,particles:Array.from({length:capacity},()=>({age:Infinity,life:1,x:0,y:0,z:0,spin:0,scale:0})),cursor:0};groups.push(state);return state;
  }
  group('pollen',48,1,0xd1d4a5);group('streak',128,2,0xd8e2d1);group('leaf',32,3,0xaaa471);
  const wrap=(value,center,size)=>center+((value-center+size)%(size*2)+size*2)%(size*2)-size;
  return {root,groups,update(dt,elapsed,camera,wind,{darkness=0,exposure=1,viewportHeight=800}={}){
    dt=clamp(dt,0,.1);const s=windVisualState(wind),v=s.direction,side={x:-v.z,z:v.x};
    for(const g of groups){const rate=(g.kind==='pollen'?s.pollenRate:g.kind==='streak'?s.streakRate:s.leafRate)*exposure;
      g.budget+=rate*dt;while(g.budget>=1){g.budget--;const p=g.particles[g.cursor++%g.capacity];Object.assign(p,{age:0,life:g.kind==='pollen'?5+random()*3:g.kind==='streak'?1+random()*1.2:2+random()*2,x:camera.x+(random()*2-1)*box.x,y:camera.y+(random()*2-1)*box.y,z:camera.z+(random()*2-1)*box.z,spin:random()*Math.PI*2,scale:.7+random()*.6});}
      for(let i=0;i<g.capacity;i++){const p=g.particles[i];p.age+=dt;const offset=i*g.vertices,live=p.age<p.life;
        if(live){if(g.kind==='leaf')p.spin+=dt*(3+s.pulse*5);const speed=s.particleSpeed*(g.kind==='pollen'?.22:1)*p.scale;p.x+=v.x*speed*dt;p.z+=v.z*speed*dt;p.y+=Math.sin(elapsed*1.7+p.spin)*dt*(g.kind==='pollen'?.06:.18);p.x=wrap(p.x,camera.x,box.x);p.z=wrap(p.z,camera.z,box.z);p.y=wrap(p.y,camera.y,box.y);}
        const distance=Math.max(Math.abs(p.x-camera.x)/box.x,Math.abs(p.z-camera.z)/box.z,Math.abs(p.y-camera.y)/box.y);
        const fade=live?clamp(p.age/.25)*clamp((p.life-p.age)/.4)*clamp((1-distance)/.15):0;
        const x=p.x,y=p.y,z=p.z;
        for(let j=0;j<g.vertices;j++){let px=x,py=y,pz=z;
          if(g.kind==='streak'){const length=mix(.13,1.05,s.pulse)*p.scale;px-=v.x*length*j;pz-=v.z*length*j;}
          if(g.kind==='leaf'){const spin=p.spin,a=spin+j*Math.PI*2/3,r=.065*p.scale;px+=side.x*Math.cos(a)*r+v.x*Math.sin(a)*r*.45;pz+=side.z*Math.cos(a)*r+v.z*Math.sin(a)*r*.45;py+=Math.sin(a)*r;}
          g.positions.set([px,py,pz],(offset+j)*3);g.alpha[offset+j]=fade*(g.kind==='streak'?(j?.03:.25):g.kind==='pollen'?.5:.75);
        }
      }
      g.geometry.attributes.position.needsUpdate=g.geometry.attributes.alpha.needsUpdate=true;
      g.material.uniforms.opacityScale.value=mix(1,.11,darkness);g.material.uniforms.pointScale.value=viewportHeight*.035;
    }
    root.visible=groups.some(g=>g.particles.some(p=>p.age<p.life));
  },dispose(){for(const g of groups){g.geometry.dispose();g.material.dispose();}root.removeFromParent();}};
}
