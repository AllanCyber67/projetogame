import * as T from '../novo-jogo/vendor/three.module.js';

// União suave em milímetros. A palma, o pulso e o polegar pertencem
// ao mesmo campo de distância e compartilham vértices na transição.
function blend(a,b,k) {
  const h=Math.max(k-Math.abs(a-b),0);
  return Math.min(a,b)-h*h/(4*k);
}

function segment(a,b) {
  const [x,y,z,r]=a,dx=b[0]-x,dy=b[1]-y,dz=b[2]-z;
  const length2=dx*dx+dy*dy+dz*dz;
  return (u,v,w)=>{
    u-=x; v-=y; w-=z;
    const t=Math.min(1,Math.max(0,(u*dx+v*dy+w*dz)/length2));
    return Math.sqrt((u-t*dx)**2+(v-t*dy)**2+(w-t*dz)**2)-r-t*(b[3]-r);
  };
}

function field(side,open) {
  const path=open?[[34,-84,39,19],[21,-56,24,16],[15,-33,-4,13],[8,-24,-28,10]]:
    side>0?[[36,-99,64,23],[14,-83,66,21],[-8,-68,63,16],
      [-24,-61,55,14],[-35,-58,34,13],[-38,-57,2,11]]:
    [[39,-82,39,18],[34,-60,33,16],[31,-41,15,14],[29,-31,-11,12],[26,-32,-35,11]];
  const segments=path.slice(1).map((p,i)=>segment(path[i],p));
  return (u,y,z)=>{
    const x=u*side;
    const base=(Math.sqrt(((x-39)/27)**2+((y+93)/47)**2+((z-23)/43)**2)-1)*27;
    const knuckles=(Math.sqrt(((x-42)/23)**2+((y+88)/45)**2+((z-9)/29)**2)-1)*23;
    const wrist=(Math.sqrt(((x-50)/30)**2+((y+114)/35)**2+((z-63)/29)**2)-1)*29;
    let thumb=segments[0](x,y,z);
    for(let i=1;i<segments.length;i++) thumb=blend(thumb,segments[i](x,y,z),5);
    return blend(blend(blend(base,knuckles,9),wrist,14),thumb,16);
  };
}

// Surface nets: uma amostra por célula cortada e uma face por aresta
// que atravessa a superfície. A malha é gerada uma vez por pose.
const cache=new Map();
export function palm(side,open) {
  const key=side*(open?2:1);
  if(cache.has(key)) return cache.get(key);
  const distance=field(side,open),n=61,size=n**3,step=3;
  const values=new Float32Array(size),ids=new Uint16Array(size);
  const pos=[],faces=[],stride=[1,n,n*n];
  for(let i=0;i<size;i++)
    values[i]=distance(i%n*step-90,Math.floor(i/n)%n*step-162,Math.floor(i/n/n)*step-60);
  for(let z=0;z<n-1;z++) for(let y=0;y<n-1;y++) for(let x=0;x<n-1;x++) {
    const i=x+n*(y+n*z);
    if(Math.abs(values[i])>step*2) continue;
    const p=[0,0,0];
    let count=0;
    for(let d=0;d<3;d++) {
      const j=(d+1)%3,k=(d+2)%3;
      for(let a=0;a<2;a++) for(let b=0;b<2;b++) {
        const q=i+a*stride[j]+b*stride[k],v=values[q],w=values[q+stride[d]];
        if((v<0)===(w<0)) continue;
        p[d]+=v/(v-w); p[j]+=a; p[k]+=b;
        count++;
      }
    }
    if(!count) continue;
    ids[i]=pos.length/3;
    pos.push(((x+p[0]/count)*step-90)/1000,((y+p[1]/count)*step-162)/1000,
      ((z+p[2]/count)*step-60)/1000);
    for(let d=0;d<3;d++) {
      if((values[i]<0)===(values[i+stride[d]]<0)) continue;
      const j=stride[(d+1)%3],k=stride[(d+2)%3];
      const a=ids[i],b=ids[i-j],c=ids[i-j-k],e=ids[i-k];
      if(values[i]<0) faces.push(a,b,c,a,c,e);
      else faces.push(a,e,c,a,c,b);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  cache.set(key,geometry);
  return geometry;
}
