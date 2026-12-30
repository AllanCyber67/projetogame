import * as T from '../novo-jogo/vendor/three.module.js';

export function combatEffects(scene) {
  const canvas=document.createElement('canvas');
  canvas.width=1280;
  canvas.height=800;
  canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;opacity:0';
  document.body.append(canvas);
  const ctx=canvas.getContext('2d');
  function blood() {
    ctx.clearRect(0,0,1280,800);
    ctx.save();
    ctx.scale(1.6,1);
    const stain=ctx.createRadialGradient(400,400,65,400,400,545);
    stain.addColorStop(0,'#75000000');
    stain.addColorStop(.55,'#9d09076b');
    stain.addColorStop(1,'#530000ff');
    ctx.fillStyle=stain;
    ctx.fillRect(0,0,800,800);
    ctx.restore();
    for(let i=0;i<36;i++) {
      const theta=Math.random()*Math.PI*2,r=.53+Math.random()*.75;
      const x=640+640*r*Math.cos(theta),y=400+400*r*Math.sin(theta);
      ctx.fillStyle=i%2?'#800606bf':'#4b0000af';
      for(let j=0;j<25;j++) {
        const radius=1+Math.random()**4*(j?10:47);
        ctx.beginPath();
        ctx.ellipse(x+Math.random()*105-52,y+Math.random()*90-45,radius,radius*1.35,theta,0,Math.PI*2);
        ctx.fill();
      }
    }
  }
  const particles=[],up=new T.Vector3(0,1,0);
  const geometry=new T.BoxGeometry(.021,1,.021);
  const colors=[0xff820e,0xffeb79,0xfffbea].map(color=>new T.MeshBasicMaterial({color}));
  const flash=new T.PointLight(0xffb65e,0,3.8);
  scene.add(flash);
  function sparks(point,normal=up) {
    flash.position.copy(point).addScaledVector(normal,.19);
    flash.intensity=9;
    for(let i=0;i<24;i++) {
      const spark=new T.Mesh(geometry,colors[i%3]);
      spark.position.copy(point);
      scene.add(spark);
      const v=new T.Vector3().randomDirection().multiplyScalar(2+Math.random()*5);
      if(v.dot(normal)<0) v.reflect(normal);
      v.addScaledVector(normal,1.4);
      particles.push({spark,v,life:.13+Math.random()*.21});
    }
  }
  const strike=new T.Group();
  scene.add(strike);
  strike.visible=false;
  const yellow=new T.MeshBasicMaterial({color:0xffcf29,depthWrite:false,transparent:true,toneMapped:false});
  const streak=new T.ConeGeometry(.013,1,4);
  for(let i=0;i<10;i++) strike.add(new T.Mesh(streak,yellow));
  let age=1;
  function punch(point,camera) {
    age=0;
    strike.visible=true;
    strike.position.copy(point).lerp(camera.position,.09);
    strike.quaternion.copy(camera.quaternion);
  }
  const blackout=document.createElement('div');
  blackout.style.cssText='position:fixed;inset:0;z-index:1;pointer-events:none;background:black;opacity:0;border:0;padding:0';
  document.body.append(blackout);
  let fade=0;
  function update(dt,hp) {
    if(strike.visible) {
      age+=dt;
      const t=Math.min(1,age/.205);
      yellow.opacity=1-t*t;
      strike.children.forEach((line,i)=>{
        const a=i*.62832+.14*Math.sin(i*24),r=.055+.17*Math.sqrt(t);
        line.position.set(Math.cos(a)*r,Math.sin(a)*r,0);
        line.rotation.z=a-Math.PI/2;
        line.scale.y=(i%2?.112:.068)*(1-t);
      });
      strike.visible=t<1;
    }
    flash.intensity*=Math.exp(-dt*29);
    fade=hp>0?0:Math.min(1,fade+dt/.48);
    blackout.style.opacity=.65*fade*fade;
    const wound=1-hp/100;
    canvas.style.opacity=wound?Math.min(1,wound*1.45):0;
    canvas.style.backgroundColor='rgba(0,0,0,'+wound*wound*(hp ? .91 : .38)+')';
    for(let i=particles.length-1;i>=0;i--) {
      const p=particles[i];
      p.life-=dt;
      if(p.life<=0) {
        scene.remove(p.spark);
        particles.splice(i,1);
        continue;
      }
      p.v.y-=16*dt;
      p.spark.position.addScaledVector(p.v,dt);
      p.spark.scale.y=p.life*.56;
      p.spark.quaternion.setFromUnitVectors(up,p.v.clone().normalize());
    }
  }
  return {blood,sparks,punch,update};
}
