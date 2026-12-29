import * as T from '../novo-jogo/vendor/three.module.js';

// Cada acabamento compartilha textura e geometria entre as cargas do mesmo tipo.
function finish(type,lid){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const g=canvas.getContext('2d');
  const ink='#20282c',rail='#39444a',steel='#899598',accent='#d2833f';
  const color=['#889197','#557993','#b2b5ac','#d8a344'][type];
  function plate(x,y,w,h,c,r=0){
    g.fillStyle=c;
    g.beginPath();
    for(const [u,v] of [[r,0],[w-r,0],[w,r],[w,h-r],[w-r,h],[r,h],[0,h-r],[0,r]])g.lineTo(x+u,y+v);
    g.closePath();g.fill();
  }
  function bar(x,y,w,h,c){
    plate(x,y,w,h,c,3);
    plate(x+3,y+1,w-6,2,'#ffffff50');
    plate(x+3,y+h-4,w-6,3,'#00000060');
  }
  plate(0,0,512,512,rail);
  plate(8,8,496,496,color,32);
  if(lid){
    for(const u of [62,207,352]) for(const v of [65,277]){
      plate(u,v,98,170,ink,13);
      plate(u+4,v+8,90,158,color,10);
      plate(u+4,v+8,90,158,'#10151b48',10);
    }
  }else{
    plate(33,40,446,432,ink,48);
    plate(38,45,436,422,color,46);
    if(type===1){
      for(let i=0;i<9;i++)bar(80+i*44,92,22,320,'#3c5465');
      for(const u of [90,422]){
        g.save();g.translate(u,256);g.rotate(u===90?.47:-.47);
        bar(-12,-177,24,354,rail);g.restore();
      }
    }else if(type===0){
      plate(70,71,372,370,rail,25);
      for(let i=0;i<14;i++)bar(96,104+i*22,320,13,ink);
    }else{
      bar(0,88,512,7,ink);
      for(const u of [85,391]){
        bar(u,21,36,122,ink);bar(u+5,44,26,79,steel);bar(u+9,70,18,35,rail);
      }
      bar(189,115,134,51,rail);bar(196,121,120,38,ink);bar(203,124,106,13,steel);
    }
    const print=type<2?'#e4dcc4':ink;
    plate(182,217,148,100,type<2?rail:color,10);
    g.fillStyle=print;g.font='bold 62px monospace';g.textAlign='center';
    g.fillText(['14','08','27','06'][type],256,280);
    g.font='bold 11px monospace';g.fillText('V I V A   /   CARGO',256,301);
    plate(82,363,95,43,'#d6d0b9');
    for(let i=0;i<19;i++)plate(88+i*4.3,369,1+i%3,24,ink);
  }
  for(let i=0;i<4;i++){
    plate(0,0,78,78,ink,12);plate(3,3,70,70,type===2?accent:rail,12);
    plate(14,14,40,40,ink,9);
    plate(23,23,22,22,steel,7);
    g.translate(512,0);g.rotate(Math.PI/2);
  }
  const image=g.getImageData(0,0,512,512);
  let seed=1923;
  for(let i=0;i<image.data.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const noise=(seed>>>24)/14-9;
    for(let j=0;j<3;j++) image.data[i+j]+=noise;
  }
  g.putImageData(image,0,0);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return new T.MeshStandardMaterial({map,roughness:.77,metalness:.13});
}

export function cargoModels(site,panel,level){
  const groups=[[],[],[],[]];
  const rim=0x374047;
  function add(x,y,z,w,h,d,type){
    groups[type].push(new T.Matrix4().makeScale(w-.022,h-.016,d-.022).setPosition(x,level+y,z));
    const cap=Math.min(.17,h*.16,w*.13,d*.13);
    for(const s of [-1,1]){
      for(const t of [-1,1]){
        for(const v of [-1,1]){
          panel(type===2?0xac652e:rim,x+s*(w-cap)/2,y+t*(h-cap)/2,z+v*(d-cap)/2,cap,cap,cap);
        }
        if(type===3)panel(rim,x+s*w*.31,y+h/2-.01,z+t*(d/2-.15),.085,.035,.29);
      }
      if(type===1) panel(rim,x+s*.34*w,y,z,.047,h,d);
    }
  }
  function build(){
    // Chanfrar as arestas preservando as normais planas do centro de cada face.
    const geo=new T.BoxGeometry(1,1,1,3,3,3).toNonIndexed();
    const pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){
      const p=new T.Vector3().fromBufferAttribute(pos,i);
      const n=new T.Vector3();
      for(const k of ['x','y','z']){
        if(Math.abs(p[k])>.4)n[k]=Math.sign(p[k]);
        p[k]=Math.sign(p[k])*.452;
      }
      p.addScaledVector(n.normalize(),.048);
      pos.setXYZ(i,p.x,p.y,p.z);
      const face=Math.floor(i/54);
      const u=face<2?p.z:p.x,v=face===2||face===3?p.z:p.y;
      geo.attributes.uv.setXY(i,.5+u*([0,5].includes(face)?-1:1),.5+v);
    }
    geo.computeVertexNormals();
    groups.forEach((parts,type)=>{
      const side=finish(type,false),lid=finish(type,true);
      const batch=new T.InstancedMesh(geo,[side,side,lid,lid,side,side],parts.length);
      parts.forEach((m,i)=>batch.setMatrixAt(i,m));
      site.add(batch);
    });
  }
  return {add,build};
}
