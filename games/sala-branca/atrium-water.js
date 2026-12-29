import * as T from '../novo-jogo/vendor/three.module.js';
import {warehouseHeight,upperDeck,shutterX} from './room.js';

// Two perpendicular sheets share a single scrolling noise texture.
function curtain(){
  const pixels=new Uint8Array(256*256);
  let seed=19;
  for(let i=0;i<pixels.length;i++){
    seed=Math.imul(seed,1664525)+1013904223|0;
    pixels[i]=seed>>>24;
  }
  const noise=new T.DataTexture(pixels,256,256,T.RedFormat);
  noise.wrapS=noise.wrapT=T.RepeatWrapping;
  noise.minFilter=T.LinearMipMapLinearFilter;
  noise.magFilter=T.LinearFilter;
  noise.generateMipmaps=noise.needsUpdate=true;
  return new T.ShaderMaterial({
    uniforms:{clock:{value:0},grain:{value:noise}},transparent:true,depthWrite:false,
    side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`varying vec2 v; void main(){
      v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 v;
    uniform float clock;
    uniform sampler2D grain;
    float n(vec2 p){return texture2D(grain,p).r;}
    void main(){
      float drop=1.-v.y;
      float y=sqrt(drop+.035);
      float x=v.x+.006*(n(vec2(v.x*1.2,y-clock*.22))-.5);
      float sheet=n(vec2(x*.28,y*.048-clock*.009));
      float strands=n(vec2(x*1.52,y*.19-clock*.046));
      float glints=n(vec2(x*2.6,y*.51-clock*.14));
      float foam=1.-smoothstep(0.,.018+.034*n(vec2(v.x*.2,clock*.065)),v.y);
      float veil=.24+.52*sheet+.32*strands;
      float sky=exp(-drop*7.);
      vec3 water=mix(vec3(.21,.36,.39),vec3(.79,.93,.98),sky);
      water+=vec3(.55,.74,.76)*(pow(strands,5.)*.39+pow(glints,7.)*.45+foam*.34);
      gl_FragColor=vec4(water,min(.93,veil*veil*.87+foam*.34+sky*.13));
    }`
  });
}

export function atriumWater(site){
  const base=upperDeck.level,height=warehouseHeight-base;
  const water=curtain(),cube=new T.BoxGeometry(),bars=[];
  const led=new T.MeshBasicMaterial({color:0xf3fbff});
  const trim=new T.MeshStandardMaterial({color:0x51616a,roughness:.38});
  const drain=new T.MeshStandardMaterial({color:0x101c22});
  function part(mat,x,y,z,w,h,d){
    const m=new T.Mesh(cube,mat);
    m.position.set(x,base+y,z);
    m.scale.set(w,h,d);
    site.add(m);
  }
  for(const side of [-1,1]){
    part(trim,73,height-.042,side*10,4.18,.08,4.18);
    part(led,73,height-.09,side*10,4,.024,4);
    for(const back of [true,false]){
      // Endpoints are the inside faces of the two pillars and the shared bend.
      const start=back?5.95:65.8,end=back?13.38:76.38;
      const len=end-start,mid=(start+end)/2;
      const sheet=new T.Mesh(new T.PlaneGeometry(len,height-.1),water);
      sheet.rotation.y=back?-Math.PI/2:side<0?0:Math.PI;
      sheet.position.set(back?76.38:mid,base+height/2,side*(back?mid:13.38));
      site.add(sheet);
      const span=back?14-start:75.76-start;
      const center=start+span/2;
      const line=(mat,y,h,offset,width)=>part(mat,back?77-offset:center,y,
        side*(back?center:14-offset),back?width:span,h,back?span:width);
      line(drain,.024,.046,.62,1.23);
      line(trim,.33,.034,1.33,.205);
      line(trim,height-.065,.13,.62,1.23);
      for(let i=0;i<Math.floor(span/.105);i++){
        const u=start+.055+i*.105;
        bars.push(new T.Matrix4().makeScale(back?1.21:.046,.035,back?.046:1.21)
          .setPosition(back?76.38:u,base+.061,side*(back?u:13.38)));
      }
    }
  }
  const grate=new T.InstancedMesh(cube,trim,bars.length);
  bars.forEach((m,i)=>grate.setMatrixAt(i,m));
  site.add(grate);
  let visited=false;
  return (player,dt)=>{
    water.uniforms.clock.value+=dt;
    if(!visited && player.x>shutterX+.45){
      visited=true;
      if(typeof document==='undefined')return;
      const title=document.createElement('div');
      title.className='place-title';
      title.textContent='Átrio das Águas';
      document.body.append(title);
      title.onanimationend=()=>title.remove();
    }
  };
}
