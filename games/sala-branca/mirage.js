import * as T from '../novo-jogo/vendor/three.module.js';

// O mundo passa pela lente antes de desenhar mãos, arma e interface.
export function mirage() {
  const screen=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const size=new T.Vector2();
  let buffer;
  const uniforms={bandsPulse:{value:0},world:{value:null},time:{value:0},amount:{value:0},aspect:{value:1}};
  const material=new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:`
      varying vec2 coord;
      void main(){
        coord=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader:`
      varying vec2 coord;
      uniform sampler2D world;
      uniform float bandsPulse,time,amount,aspect;
      void main(){
        vec2 p=coord-.5;
        vec2 q=p*vec2(aspect,1.);
        float r=length(q);
        float t=time;
        // O centro permanece alinhado ao ponto de interação.
        float a=amount*smoothstep(.015,.24,r);
        vec2 swell=sin(vec2(9.*q.y+1.6*t,7.*q.x-1.3*t)+2.*sin(4.*r-t));
        vec2 flow=sin(18.*q.yx+2.*swell+vec2(t,-t));
        vec2 uv=coord+a*(.25-p*p)*(.42*swell+.08*flow);
        vec2 split=.009*a*sin(11.*r-t)*q;
        vec3 col=texture2D(world,uv).rgb;
        col.r=texture2D(world,uv+split).r;
        col.b=texture2D(world,uv-split).b;
        float phase=54.*r+5.*swell.x+3.*swell.y-3.*t;
        float bands=pow(.5+.5*cos(phase),22.);
        vec3 iris=.5+.5*cos(vec3(0.,2.1,4.2)+r*9.+t+swell.x);
        col+=a*bandsPulse*bands*iris*(.13+.11*sin(7.*q.x+t));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  });
  screen.add(new T.Mesh(new T.PlaneGeometry(2,2),material));
  return (renderer,scene,camera,amount,clock,bandsPulse)=>{
    if(!amount) {
      if(buffer) {
        buffer.dispose();
        buffer=null;
        uniforms.world.value=null;
      }
      renderer.render(scene,camera);
      return;
    }
    renderer.getDrawingBufferSize(size);
    const ratio=Math.min(1,1600/size.x,1000/size.y);
    size.multiplyScalar(ratio).floor();
    buffer??=new T.WebGLRenderTarget(size.x,size.y,{colorSpace:T.SRGBColorSpace});
    buffer.setSize(size.x,size.y);
    uniforms.world.value=buffer.texture;
    uniforms.time.value=clock;
    uniforms.bandsPulse.value=bandsPulse;
    uniforms.amount.value=amount;
    uniforms.aspect.value=camera.aspect;
    renderer.setRenderTarget(buffer);
    renderer.render(scene,camera);
    renderer.setRenderTarget(null);
    renderer.render(screen,lens);
  };
}
