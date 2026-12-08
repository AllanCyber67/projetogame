import * as THREE from "./vendor/three.module.js";

export function createWatcherRig(scene) {
  const root=new THREE.Group();root.name="O Vigia · anatomia articulada";scene.add(root);
  const noise=new Uint8Array(128*128*4);
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){const i=(y*128+x)*4,n=128+Math.sin(x*.35+Math.sin(y*.18)*2)*25+Math.sin(y*1.8)*8;noise[i]=noise[i+1]=noise[i+2]=n;noise[i+3]=255;}
  const texture=new THREE.DataTexture(noise,128,128);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(3,4);texture.needsUpdate=true;
  const skin=new THREE.MeshPhysicalMaterial({color:0x344039,roughness:.40,metalness:.05,clearcoat:.45,clearcoatRoughness:.3,bumpMap:texture,bumpScale:.012});
  const ridge=new THREE.MeshStandardMaterial({color:0x36443a,roughness:.55});
  const black=new THREE.MeshBasicMaterial({color:0x010102});
  const toothMaterial=new THREE.MeshStandardMaterial({color:0xa4aa94,roughness:.65});
  const sphere=new THREE.SphereGeometry(1,24,18),v=(x,y,z)=>new THREE.Vector3(x,y,z);
  function ellipsoid(parent,material,x,y,z,sx,sy,sz){const mesh=new THREE.Mesh(sphere,material);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);parent.add(mesh);return mesh;}
  function curved(points,radius,material=ridge){const mesh=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),16,radius,5,false),material);root.add(mesh);return mesh;}
  const spine=new THREE.Group();root.add(spine);
  const profile=[[-.12,.14],[.08,.20],[.3,.17],[.55,.25],[.95,.37],[1.22,.39],[1.4,.22]].map(([y,r])=>new THREE.Vector2(r,y));
  const thorax=new THREE.Mesh(new THREE.LatheGeometry(profile,24),skin);thorax.scale.z=.62;spine.add(thorax);
  ellipsoid(spine,skin,0,1.83,-.02,.11,.58,.13);
  for(const side of [-1,1]) {
    ellipsoid(spine,skin,side*.31,1.20,-.02,.115,.18,.13);
    for(let i=0;i<9;i++) {
      const y=.27+i*.105,r=.18+i*.024;
      const rib=curved([v(side*.025,y,.13),v(side*r*.62,y+.035,.19),v(side*r,y+.14,.065),v(side*r*.86,y+.20,-.12)],.012);
      root.remove(rib);spine.add(rib);
    }
    const tendon=curved([v(side*.15,1.18,.08),v(side*.10,1.8,.09),v(side*.10,2.30,.03)],.024,skin);root.remove(tendon);spine.add(tendon);
  }
  const head=new THREE.Group();head.position.set(0,2.47,.02);spine.add(head);
  ellipsoid(head,skin,0,.12,-.035,.285,.36,.24);
  ellipsoid(head,black,0,-.20,.196,.174,.272,.045);
  for(const side of [-1,1]) {
    ellipsoid(head,skin,side*.205,-.09,.055,.07,.235,.14);
    ellipsoid(head,black,side*.105,.065,.183,.045,.026,.022);
    const brow=ellipsoid(head,skin,side*.105,.11,.17,.085,.024,.045);brow.rotation.z=-side*.25;
  }
  const jaw=new THREE.Group();jaw.position.set(0,-.1,.015);head.add(jaw);
  ellipsoid(jaw,skin,0,-.235,.035,.19,.17,.15);
  for(let i=0;i<15;i++) {
    const x=(i-7)*.020,depth=.285-Math.abs(x)*.18;
    const tooth=new THREE.Mesh(new THREE.ConeGeometry(.009+(i%3)*.001,.07+(i%4)*.019,5),toothMaterial);
    tooth.position.set(x,-.065-Math.abs(x)*.25,depth);tooth.rotation.z=Math.PI+(i%2?.10:-.10);head.add(tooth);
    const lower=new THREE.Mesh(tooth.geometry,toothMaterial);lower.position.set(x,-.12,depth-.005);lower.rotation.z=i%2?.12:-.12;jaw.add(lower);
  }
  const abdomen=[];
  for(let i=0;i<7;i++)abdomen.push(ellipsoid(root,skin,0,0,0,.24-i*.017,.22-i*.016,.25));
  function organicLimb(segments=18,sides=7){
    const geometry=new THREE.BufferGeometry(),positions=new Float32Array((segments+1)*sides*3),uv=new Float32Array((segments+1)*sides*2),indices=[];
    for(let i=0;i<=segments;i++)for(let j=0;j<sides;j++) {uv[(i*sides+j)*2]=j/(sides-1);uv[(i*sides+j)*2+1]=i/segments;
      if(i<segments&&j<sides-1){const a=i*sides+j;indices.push(a,a+sides,a+1,a+1,a+sides,a+sides+1);}}
    geometry.setAttribute("position",new THREE.BufferAttribute(positions,3));geometry.setAttribute("uv",new THREE.BufferAttribute(uv,2));geometry.setIndex(indices);
    const mesh=new THREE.Mesh(geometry,skin);root.add(mesh);
    return {mesh,update(points,radius){
      const curve=new THREE.CatmullRomCurve3(points,false,"catmullrom",.18);curve.arcLengthDivisions=36;const frames=curve.computeFrenetFrames(segments,false);
      for(let i=0;i<=segments;i++){const t=i/segments,p=curve.getPointAt(t),r=radius*(1-t*.58)*(1+.12*Math.sin(t*Math.PI*3));
        for(let j=0;j<sides;j++){const a=j/(sides-1)*Math.PI*2,k=(i*sides+j)*3;
          positions[k]=p.x+r*(Math.cos(a)*frames.normals[i].x+Math.sin(a)*frames.binormals[i].x);
          positions[k+1]=p.y+r*(Math.cos(a)*frames.normals[i].y+Math.sin(a)*frames.binormals[i].y);
          positions[k+2]=p.z+r*(Math.cos(a)*frames.normals[i].z+Math.sin(a)*frames.binormals[i].z);}}
      geometry.attributes.position.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
    }};
  }
  const limbs=Array.from({length:8},()=>({limb:organicLimb(),hand:ellipsoid(root,skin,0,0,0,.065,.055,.09),claws:Array.from({length:3},()=>organicLimb(7,5))}));
  let distance=0,lastPose=-1;
  const gazePoints=[head,thorax,...limbs.slice(0,4).map(part=>part.hand)];
  return {root,head,gazePoints,
    update(dt,elapsed,ai,player,groundAt=()=>ai.position.feet??0) {
      const p=ai.pose;distance+=ai.speed*dt;
      root.position.set(ai.position.x,ai.position.feet??0,ai.position.z);
      const target=Math.atan2(player.x-ai.position.x,player.z-ai.position.z);
      root.rotation.y+=Math.atan2(Math.sin(target-root.rotation.y),Math.cos(target-root.rotation.y))*(1-Math.exp(-dt*8));
      spine.position.y=THREE.MathUtils.lerp(1.02,.23,p);spine.rotation.x=p*1.42;spine.scale.y=1-p*.25;
      spine.scale.z=1+Math.sin(elapsed*1.4)*.015;spine.rotation.z=Math.sin(elapsed*.43)*.018*(1-p);
      head.rotation.x=-p*1.25;head.rotation.z=Math.sin(elapsed*.47)*.065*(1-p);
      jaw.rotation.x+=( (ai.state==="watching"?.22:1.0)-jaw.rotation.x)*(1-Math.exp(-dt*13));
      abdomen.forEach((mesh,i)=>{mesh.position.set(0,THREE.MathUtils.lerp(.95+i*.045,.37,p),-.2-i*.19);mesh.rotation.x=THREE.MathUtils.lerp(-.35,.10,p);});
      if(p<.001&&lastPose>=0&&lastPose<.001){lastPose=p;return;}
      lastPose=p;
      limbs.forEach((part,i)=>{
        const side=i%2?1:-1,pair=Math.floor(i/2),cycle=(distance*.64/1.8+pair*.215+(i%2)*.5)%1;
        const stance=cycle<.64,u=stance?cycle/.64:(cycle-.64)/.36;
        const stride=stance?.9-u*1.8:-.9+u*1.8,lift=stance?0:Math.sin(u*Math.PI)*.20;
        const z=[1.05,.4,-.35,-.95][pair],spread=[1.12,1.35,1.30,1.02][pair];
        const folded=[
          [v(side*.36,2.23,0),v(side*.61,1.91,-.16),v(side*.51,2.62,.08)],
          [v(side*.27,1.58,-.05),v(side*.51,1.34,-.18),v(side*.37,1.98,.10)],
          [v(side*.20,1.05,.04),v(side*.51,.68,.25),v(side*.31,.05,.30)],
          [v(side*.20,1.02,-.25),v(side*.54,.85,-.55),v(side*.35,.36,-.48)],
        ][pair];
        const narrow=(ai.position.feet??0)>.08?.82:1;
        const start=folded[0].lerp(v(side*.28,.50-pair*.055,z),p);
        const end=folded[2].lerp(v(side*spread*narrow,.045+lift,z+stride),p);
        const worldX=root.position.x+Math.cos(root.rotation.y)*end.x+Math.sin(root.rotation.y)*end.z;
        const worldZ=root.position.z-Math.sin(root.rotation.y)*end.x+Math.cos(root.rotation.y)*end.z;
        const support=groundAt(worldX,worldZ)-root.position.y;
        end.y+=p*THREE.MathUtils.clamp(support,-.65,.65);
        const elbow=folded[1].lerp(v(side*(spread*.70)*narrow,.55+Math.max(0,Math.sin(cycle*Math.PI*2))*.1,z+stride*.45-.12),p);
        const wrist=elbow.clone().lerp(end,.78).add(v(side*.05,.035,-.05));
        part.limb.update([start,elbow,wrist,end],pair<2?.078:.09);part.hand.position.copy(end);part.hand.scale.y=.055*(1-p*.3);
        part.claws.forEach((claw,j)=>{
          const base=end.clone().add(v((j-1)*.045,0,.04));
          const middle=base.clone().add(v((j-1)*.025,-.10*(1-p),.11));
          const tip=middle.clone().add(v((j-1)*.01,-.13,.035));
          claw.update([base,middle,tip],.016);
        });
      });
    },
  };
}
