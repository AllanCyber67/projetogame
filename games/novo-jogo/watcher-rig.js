import * as THREE from "./vendor/three.module.js";

export function createWatcherRig(scene) {
  const root=new THREE.Group();root.name="O Vigia · corpo articulado";scene.add(root);
  const skin=new THREE.MeshStandardMaterial({color:0x34433b,roughness:.33,metalness:.12});
  const ridge=new THREE.MeshStandardMaterial({color:0x35463c,roughness:.65});
  const sole=new THREE.MeshStandardMaterial({color:0x101b15,roughness:.85});
  const cavity=new THREE.MeshBasicMaterial({color:0x010203});
  const enamel=new THREE.MeshStandardMaterial({color:0x8b9381,roughness:.7});
  const sphere=new THREE.SphereGeometry(1,22,16);
  function ellipsoid(parent,material,x,y,z,sx,sy,sz) {
    const mesh=new THREE.Mesh(sphere,material);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);parent.add(mesh);return mesh;
  }
  function bone(radius,material=skin){const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius*.65,radius,1,7),material);root.add(mesh);return mesh;}
  const up=new THREE.Vector3(0,1,0),delta=new THREE.Vector3();
  function connect(mesh,a,b){delta.subVectors(b,a);mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.scale.y=delta.length();mesh.quaternion.setFromUnitVectors(up,delta.normalize());}
  const spine=new THREE.Group();root.add(spine);
  const profile=[[-.12,.13],[.05,.17],[.22,.20],[.42,.24],[.64,.32],[.82,.31],[.96,.23],[1.02,.13]].map(([y,r])=>new THREE.Vector2(r,y));
  const thorax=new THREE.Mesh(new THREE.LatheGeometry(profile,24),skin);thorax.scale.z=.64;spine.add(thorax);
  ellipsoid(spine,skin,0,.03,-.01,.16,.23,.14);
  for(const side of [-1,1]) {
    ellipsoid(spine,skin,side*.29,.89,0,.08,.14,.10);
    const clavicle=ellipsoid(spine,ridge,side*.15,.91,.105,.17,.025,.03);clavicle.rotation.z=side*.16;
  }
  ellipsoid(spine,skin,0,1.10,0,.105,.39,.10);
  const head=new THREE.Group();head.position.set(0,1.59,.025);spine.add(head);
  ellipsoid(head,skin,0,.04,0,.20,.30,.175);
  for(const side of [-1,1]) {
    ellipsoid(head,cavity,side*.075,.045,.151,.035,.030,.02);
    ellipsoid(head,ridge,side*.072,.052,.174,.012,.012,.008);
    const brow=ellipsoid(head,skin,side*.075,.10,.14,.065,.018,.035);brow.rotation.z=-side*.18;
    ellipsoid(head,skin,side*.16,-.12,.09,.052,.16,.07);
  }
  const mouth=ellipsoid(head,cavity,0,-.14,.149,.107,.06,.04);
  const jaw=new THREE.Group();jaw.position.set(0,-.12,.03);head.add(jaw);
  ellipsoid(jaw,skin,0,-.105,.05,.15,.13,.115);
  for(let i=0;i<9;i++) {
    const x=(i-4)*.024;
    const tooth=new THREE.Mesh(new THREE.ConeGeometry(.009,.05+(i%3)*.008,5),enamel);
    tooth.position.set(x,-.07,.16-Math.abs(x)*.15);tooth.rotation.z=Math.PI;head.add(tooth);
    const lower=new THREE.Mesh(tooth.geometry,enamel);lower.position.set(x,-.025,.12);jaw.add(lower);
  }
  for(let i=0;i<8;i++) {
    const y=.12+i*.10,r=.17+i*.016;
    for(const side of [-1,1]) {
      const points=[new THREE.Vector3(side*.018,y,.145),new THREE.Vector3(side*r*.60,y+.025,.18),new THREE.Vector3(side*r,y+.11,.065),new THREE.Vector3(side*r*.9,y+.16,-.10)];
      const rib=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),12,.010,4,false),ridge);spine.add(rib);
    }
    ellipsoid(spine,ridge,0,y,-.16,.026,.030,.02);
  }
  const pelvis=ellipsoid(root,skin,0,.9,-.02,.24,.2,.18);
  const arms=Array.from({length:4},()=>({upper:bone(.06),lower:bone(.04),hand:ellipsoid(root,skin,0,0,0,.065,.10,.05),joint:ellipsoid(root,skin,0,0,0,.045,.065,.045),fingers:Array.from({length:3},()=>[bone(.013),bone(.008)])}));
  const legs=Array.from({length:2},()=>({upper:bone(.075),lower:bone(.042),foot:ellipsoid(root,sole,0,0,0,.075,.035,.17)}));
  let gait=0;
  const vector=(x,y,z)=>new THREE.Vector3(x,y,z);
  function blend(a,b,t){return a.lerp(b,t);}
  return {root,head,
    update(dt,elapsed,ai,player) {
      const p=ai.pose;gait+=dt*(ai.speed>0?ai.speed*3.7:.3);
      root.position.set(ai.position.x,0,ai.position.z);
      const target=Math.atan2(player.x-ai.position.x,player.z-ai.position.z);
      root.rotation.y+=Math.atan2(Math.sin(target-root.rotation.y),Math.cos(target-root.rotation.y))*(1-Math.exp(-dt*7));
      spine.position.y=THREE.MathUtils.lerp(1.10,.27,p)+Math.sin(gait*2)*.025*p;
      spine.scale.z=1+Math.sin(elapsed*1.7)*.02;
      spine.rotation.x=p*1.27;spine.rotation.z=Math.sin(elapsed*.7)*.025*(1-p);
      pelvis.position.y=THREE.MathUtils.lerp(1.14,.38,p);
      head.rotation.z=Math.sin(elapsed*.47)*.07*(1-p);head.rotation.y=Math.sin(elapsed*.8)*.04;
      const rage=ai.state==="hunting"||ai.state==="warning"||ai.state==="dead";
      jaw.rotation.x+=( (rage?.95+.07*Math.sin(elapsed*34):.18)-jaw.rotation.x)*(1-Math.exp(-dt*14));
      mouth.scale.y=rage?.19:.08;mouth.position.y=rage?-.21:-.16;
      arms.forEach((arm,i)=>{
        const side=i%2?1:-1,lower=i>=2,phase=gait+(i%2)*Math.PI+(lower?Math.PI*.65:0);
        const lift=Math.max(0,Math.sin(phase))*.18,step=Math.cos(phase)*.42;
        const shoulder=blend(vector(side*(lower?.25:.32),lower?1.40:2.01,0),vector(side*.28,lower?.40:.62,lower?-.24:.38),p);
        const hand=blend(vector(side*(lower?.72:.92),lower?1.30:2.23+side*.08,.15+Math.sin(elapsed+i)*.035),vector(side*(lower?.42:.70),lower?.43+Math.sin(phase)*.035:.07+lift,lower?-.10:.65+step),p);
        const elbow=shoulder.clone().lerp(hand,.5).add(vector(side*.23,lower?-.18:-.27,-.12));
        arm.joint.position.copy(shoulder);connect(arm.upper,shoulder,elbow);connect(arm.lower,elbow,hand);arm.hand.position.copy(hand);
        arm.hand.rotation.x=p*1.1;
        arm.fingers.forEach((finger,j)=>{
          const base=hand.clone().add(vector((j-1)*.045,-.02,.035));
          const knuckle=base.clone().add(vector(side*.02,-.10*(1-p),.09+p*.02));
          const tip=knuckle.clone().add(vector(side*.01,-.08,.035));
          connect(finger[0],base,knuckle);connect(finger[1],knuckle,tip);
        });
      });
      legs.forEach((leg,i)=>{
        const side=i?1:-1,phase=gait+i*Math.PI+Math.PI,step=Math.cos(phase)*.26,lift=Math.max(0,Math.sin(phase))*.12;
        const hip=vector(side*.17,pelvis.position.y,-.06);
        const walking=Math.min(1,ai.speed/1.3),direction=ai.state==="retreating"?-1:1;
        const knee=blend(vector(side*.27,.60,.08+step*.6*walking*direction),vector(side*.46,.28,-.48+step*.5),p);
        const foot=blend(vector(side*.24,.045+lift*walking,.03+step*walking*direction),vector(side*.57,.04+lift,-.91+step),p);
        connect(leg.upper,hip,knee);connect(leg.lower,knee,foot);leg.foot.position.copy(foot);
      });
    },
  };
}
