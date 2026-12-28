import * as T from '../novo-jogo/vendor/three.module.js';
const V=T.Vector3;

// Sequência fixa por guarda. O primeiro disparo à distância pode passar
// ao lado, mas a trajetória nunca é corrigida depois de sair do cano.
export function flight(origin,target,index,trained=false) {
  const dir=target.clone().sub(origin),d=dir.length();
  const error=Math.min(1.55,d*.014+d*d*.00024)*(trained?.62:1);
  const angle=index*2.39996;
  const radius=error*(.22+.78*((index*37+53)%101)/100);
  const side=new V(-dir.z,0,dir.x).normalize();
  dir.addScaledVector(side,radius*Math.cos(angle));
  dir.y+=radius*.62*Math.sin(angle);
  return dir.normalize();
}

export function projectiles(scene,solids,player) {
  const active=[],pool=[],ray=new T.Raycaster();
  const glow=new T.PointLight(0xffc373,0,3.2);
  scene.add(glow);
  const geometry=new T.CylinderGeometry(.019,.004,1,6).rotateX(Math.PI/2);
  const material=new T.MeshBasicMaterial({color:0xffe2ab,transparent:true,opacity:.96,blending:T.AdditiveBlending,depthWrite:false});
  const head=new T.Sphere(new V(),.171),body=new T.Box3(),point=new V();
  function launch(origin,target,index,rifle,resolve=null) {
    const mesh=pool.pop()||new T.Mesh(geometry,material);
    mesh.position.copy(origin);
    scene.add(mesh);
    mesh.visible=false;
    const dir=resolve?target.clone().normalize():flight(origin,target,index,rifle);
    active.push({mesh,pos:origin.clone(),dir,resolve,left:120,speed:resolve?(rifle?235:185):rifle?103:76});
  }
  function step(dt,damage,sparks,whiz) {
    if(dt<=0) return;
    glow.intensity*=Math.exp(-dt*36);
    let nearest=Infinity;
    const {x,y,z,height}=player;
    head.center.set(x,y+height-.12,z);
    body.min.set(x-.225,y,z-.225);
    body.max.set(x+.225,y+height-.265,z+.225);
    for(let i=active.length-1;i>=0;i--) {
      const b=active[i],length=Math.min(b.left,b.speed*dt);
      ray.set(b.pos,b.dir);
      ray.far=length;
      const wall=ray.intersectObjects(solids,false)[0];
      const distance=wall?.distance??length;
      let hit;
      if(b.resolve) hit=b.resolve(ray,wall,distance) || !!wall;
      else {
        const h=ray.ray.intersectSphere(head,point)?point.distanceTo(b.pos):Infinity;
        const chest=ray.ray.intersectBox(body,point)?point.distanceTo(b.pos):Infinity;
        hit=Math.min(h,chest)<=distance;
        if(hit) damage(h<chest);
        else {
          const along=point.subVectors(head.center,b.pos).dot(b.dir);
          if(!b.passed && along>=0 && along<=distance) {
            const offset=ray.ray.at(along,new V()).sub(head.center);
            if(offset.length()<1.55) whiz?.(offset);
            b.passed=true;
          }
          if(wall) sparks(wall.point,wall.face.normal.clone().transformDirection(wall.object.matrixWorld));
        }
      }
      b.left-=length;
      if(hit || wall || b.left<=0) {
        b.mesh.removeFromParent();
        pool.push(b.mesh);
        active.splice(i,1);
        continue;
      }
      const trail=Math.min(1.95,120-b.left);
      b.pos.addScaledVector(b.dir,length);
      const range=b.pos.distanceToSquared(head.center);
      if(range<nearest) {
        nearest=range;
        glow.position.copy(b.pos);
        glow.intensity=4.2;
      }
      b.mesh.visible=true;
      b.mesh.position.copy(b.pos).addScaledVector(b.dir,-trail*.5);
      b.mesh.scale.z=trail;
      b.mesh.lookAt(b.pos);
    }
  }
  function reset() {
    for(const b of active) { b.mesh.removeFromParent();pool.push(b.mesh); }
    glow.intensity=0;active.length=0;
  }
  return {step,launch,reset};
}
