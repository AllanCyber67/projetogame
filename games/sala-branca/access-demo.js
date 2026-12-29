import * as T from '../novo-jogo/vendor/three.module.js';
import {station,cabin} from './campaign-lift.js?v=flow41';
import {blankZ,upperDeck,pieces} from './room.js';

export function accessDemo(scene,solids,access){
  const root=new T.Group(),z0=blankZ+4;
  root.position.set(67,upperDeck.level,z0);
  root.rotation.y=-Math.PI/2;
  scene.add(root);
  function barrier(x,z,w,d,h,b=0){
    const p={x:67-z,width:d,depth:w,top:upperDeck.level+h,thickness:h-b,slope:0,shell:true,
      left:67-z-d/2,right:67-z+d/2};
    pieces.push(p);
    return u=>{p.back=z0+u-w/2;p.front=z0+u+w/2;};
  }
  function wall(x,w,h,b=0,color=0x918b80,d=.32){
    const mesh=new T.Mesh(new T.BoxGeometry(w,h-b,d),new T.MeshStandardMaterial({color}));
    mesh.position.set(x,(h+b)/2,0);
    root.add(mesh);solids.push(mesh);
    const move=barrier(x,0,w,d,h,b);
    move(x);
    return u=>{move(u);mesh.position.x=u;mesh.updateWorldMatrix(true,false);};
  }
  wall(-5.175,3.65,5);wall(0,2.7,5);wall(5.875,2.25,5);
  wall(-2.35,2,5,2.75);wall(3.05,3.4,5,3.2);
  const slide=wall(-2.35,2,2.75,0,0x42505a,.14);
  const car=new T.Group();
  car.rotation.y=-Math.PI/2;car.position.set(3.05,0,36);
  root.add(car);
  station(car,0,false);
  const lift=cabin(car,solids);
  const leaves=[-1,1].map(s=>{
    barrier(0,-2,.2,4,3.2)(3.05+s*1.67);
    const move=barrier(0,0,1.7,.22,3.2);
    return t=>move(3.05+s*(.85+1.71*t));
  });
  barrier(0,-4,3.4,.2,3.2)(3.05);
  function open(t){lift.open(t);leaves.forEach(move=>move(t));}
  open(0);
  const light=new T.PointLight(0xffeed9,16,9);
  light.position.set(0,3.6,2.4);root.add(light);
  let doorTime=-1,liftTime=-1;
  access.mount(root,{sequence:[1,2,3],onUnlock(){doorTime=0;}}).position.set(-.78,1.36,.162);
  access.mount(root,{onUnlock(){liftTime=0;}}).position.set(.49,1.36,.162);
  return dt=>{
    if(doorTime>=0 && doorTime<1)slide(-2.35-2.03*T.MathUtils.smoothstep(doorTime+=dt,0,1));
    if(liftTime>=0 && liftTime<1)open(T.MathUtils.smoothstep(liftTime+=dt,0,1));
  };
}
