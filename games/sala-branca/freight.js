import * as T from '../novo-jogo/vendor/three.module.js';

// Desenha as faces no sistema local de cada caixa. As ferragens conservam
// proporções próprias, mesmo nas malas rasas e nos módulos muito altos.
export function freight(site,level){
  const plate=new T.Shape();
  const corners=[[-.39,-.5],[.39,-.5],[.5,-.39],[.5,.39],[.39,.5],[-.39,.5],[-.5,.39],[-.5,-.39]];
  for(const [i,[u,v]] of corners.entries()) i?plate.lineTo(u,v):plate.moveTo(u,v);
  plate.closePath();
  const bevel=new T.ExtrudeGeometry(plate,{depth:.9,bevelThickness:.05,bevelSize:.012,bevelSegments:1}).translate(0,0,-.45);
  const bar=new T.BoxGeometry();
  const ring=new T.CylinderGeometry(.5,.5,1,16).rotateX(Math.PI/2);
  const groups=new Map();
  const dark=0x292e32, joint=0x40474c, edge=0x858b8d, trim=0x696f73;
  function add(geo,tint,frame,u,v,t,w,h,d,angle=0){
    if(!groups.has(geo)) groups.set(geo,[]);
    const m=new T.Matrix4().makeRotationZ(angle).scale(new T.Vector3(w,h,d));
    m.setPosition(u,v,t).premultiply(frame);
    groups.get(geo).push([m,tint]);
  }
  function bulk(x,y,z,w,h,d,style){
    const center=new T.Matrix4().makeTranslation(x,level+y,z);
    const size=Math.min(w,h,d),r=Math.min(.33,size*.155),skin=r*.22;
    const paint=[0x60676c,0x566168,0x696d6e][style];
    add(bar,joint,center,0,0,0,w-2*skin,h-2*skin,d-2*skin);
    function face(rotation,W,H,D,mode){
      const frame=center.clone().multiply(rotation);
      const t=D/2;
      const put=(geo,color,u,v,a,b,depth,angle)=>add(geo,color,frame,u,v,t-skin*(1-depth)/2,a,b,skin*depth,angle);
      const a=W-r*1.54,b=H-r*1.54;
      put(bevel,dark,0,0,a*.99,b*.99,.22);
      put(bevel,paint,0,0,a*.95,b*.95,.35);
      for(const s of [-1,1]){
        put(bar,trim,0,s*(H/2-r*.48),W-2*r,r*.65,.6);
        put(bar,trim,s*(W/2-r*.48),0,r*.65,H-2*r,.61);
        for(const j of [-1,1]){
          const u=s*(W/2-r*.62),v=j*(H/2-r*.62);
          put(bevel,edge,u,v,r*1.15,r*1.15,.78);
          if(mode==='lid'){
            put(ring,dark,u,v,r*.59,r*.59,.86);
            put(ring,joint,u,v,r*.39,r*.39,.94);
          }else{
            put(bar,dark,u,v,r*.78,r*.32,.89);
            put(bar,joint,u,v-r*.09,r*.69,r*.07,.96);
          }
        }
      }
      if(mode==='lid'){
        put(bevel,joint,0,0,a*.71,b*.74,.48);
        put(bevel,trim,0,0,a*.68,b*.71,.62);
        for(const s of [-1,1]){
          put(bevel,dark,s*a*.25,0,r*.54,b*.48,.72);
          put(bar,edge,s*a*.25,0,r*.27,b*.42,.85);
        }
      }else if(mode==='rib'){
        const count=Math.min(9,Math.max(3,Math.round(b/.36)));
        for(let i=0;i<count;i++){
          put(bevel,trim,0,((i+.5)/count-.5)*b*.82,a*.83,b*.47/count,.83);
        }
      }else{
        const dx=a*.79,dy=b*.79;
        for(const s of [-1,1]) put(bevel,trim,0,0,Math.hypot(dx,dy),Math.min(a,b)*.135,.72+s*.012,s*Math.atan2(dy,dx));
        put(bevel,trim,0,0,a*.27,b*.28,.79);
        for(const s of [-1,1]) put(bar,edge,0,s*(H/2-r*.48),r*1.5,r*.36,.9);
      }
    }
    for(const s of [-1,1]){
      face(new T.Matrix4().makeRotationY(s*Math.PI/2),d,h,w,style===1?'cross':'rib');
      face(new T.Matrix4().makeRotationY(s<0?Math.PI:0),w,h,d,style===1||h<w*.34?'rib':'cross');
    }
    face(new T.Matrix4().makeRotationX(-Math.PI/2),w,d,h,'lid');
  }
  function build(){
    const mat=new T.MeshStandardMaterial({metalness:.24,roughness:.71});
    for(const [geo,parts] of groups){
      const batch=new T.InstancedMesh(geo,mat,parts.length);
      parts.forEach(([m,c],i)=>{batch.setMatrixAt(i,m);batch.setColorAt(i,new T.Color(c));});
      site.add(batch);
    }
  }
  return {bulk,build};
}
