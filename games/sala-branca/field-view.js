import * as T from '../novo-jogo/vendor/three.module.js';

// A interferência passa pela imagem inteira do cenário, antes da arma e da interface.
export function fieldView() {
  const screen=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const size=new T.Vector2();
  const uniforms={world:{value:null},clock:{value:0},flux:{value:0}};
  const material=new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:`
      varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      varying vec2 coord;
      uniform sampler2D world;
      uniform float clock,flux;
      float noise(vec2 p){
        vec3 q=fract(vec3(p.xyx)*.1031);
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      void main(){
        float frame=floor(clock*36.);
        vec2 p=coord-.5;
        float r=dot(p,p);
        float stripe=noise(vec2(floor(gl_FragCoord.y/5.),frame))-.5;
        vec2 uv=coord-p*r*.105*flux;
        uv.x+=stripe*.004*flux;
        vec2 split=p*.011*flux;
        vec3 rgb=texture2D(world,uv).rgb;
        rgb.r=texture2D(world,uv+split).r;
        rgb.b=texture2D(world,uv-split).b;
        float grain=noise(gl_FragCoord.xy+frame*17.);
        rgb+=flux*(.047*(grain-.42)+vec3(.0,.006,.012));
        gl_FragColor=vec4(max(rgb,vec3(0.)),1.);
        #include <colorspace_fragment>
      }`
  });
  screen.add(new T.Mesh(new T.PlaneGeometry(2,2),material));
  let target;
  return (renderer,scene,camera,field)=>{
    if(!field?.flux) return renderer.render(scene,camera);
    renderer.getDrawingBufferSize(size);
    target??=new T.WebGLRenderTarget(size.x,size.y,{colorSpace:T.SRGBColorSpace});
    target.setSize(size.x,size.y);
    uniforms.world.value=target.texture;
    uniforms.clock.value=field.clock;
    uniforms.flux.value=field.flux;
    renderer.setRenderTarget(target);
    renderer.render(scene,camera);
    renderer.setRenderTarget(null);
    renderer.render(screen,lens);
  };
}
