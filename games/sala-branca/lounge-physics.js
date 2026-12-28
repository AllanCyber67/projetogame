import * as C from './vendor/cannon-es.js';
import {sofaStart,sofaEnd} from './room.js';

// Assento e encosto usam trechos tangentes à curva, deixando livre o centro.
export function loungeBody(p) {
  const z=p.front-p.depth/2;
  const body=new C.Body({mass:0,position:new C.Vec3(p.x,p.top-p.thickness/2,z)});
  if(p.sofa) {
    const {inner,outer}=p.sofa,r=(inner+outer)/2;
    const span=(sofaEnd-sofaStart)/48;
    for(let i=0;i<48;i++) {
      const a=sofaStart+(i+.5)*span,q=new C.Quaternion();
      q.setFromAxisAngle(new C.Vec3(0,1,0),a);
      body.addShape(new C.Box(new C.Vec3((outer-inner)/2,p.thickness/2,r*Math.tan(span/2))),
        new C.Vec3(r*Math.cos(a),0,-r*Math.sin(a)),q);
    }
  } else if(p.roundRadius) body.addShape(new C.Cylinder(p.roundRadius,p.roundRadius,p.thickness,24));
  else body.addShape(new C.Box(new C.Vec3(p.width/2,p.thickness/2,p.depth/2)));
  return body;
}
