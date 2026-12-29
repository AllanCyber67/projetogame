import * as T from '../novo-jogo/vendor/three.module.js';

// A tolerância só muda a seleção. O alcance e o caminho até o alvo continuam físicos.
const offset=new T.Vector3(),probe=new T.Raycaster(),point=new T.Vector3();
export function nearAim(ray,p,reach,solids=[],ignore=null) {
  offset.subVectors(p,ray.origin);
  const d=offset.length();
  if(!d || d>reach || offset.dot(ray.direction)<=0) return Infinity;
  const score=ray.distanceSqToPoint(p)/Math.min(.42,.1+d*.125)**2;
  if(score>1) return Infinity;
  probe.set(ray.origin,offset.normalize());
  probe.far=d-.01;
  if(probe.intersectObjects(solids,false).some(h=>h.object!==ignore)) return Infinity;
  return score;
}
export function meshAim(ray,mesh,reach,solids) {
  mesh.getWorldPosition(point);
  return nearAim(ray,point,reach,solids,mesh);
}
