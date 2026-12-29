import {stridePhase} from './gait.js';
import * as T from '../novo-jogo/vendor/three.module.js';
import {box,group,suppressor,carbine} from './pistol.js';

const V=T.Vector3,white=0xfaf9f5,cloth=0xdce1e5,face=0xfff3df,ink=0x202831;
const globe=new T.SphereGeometry(1,16,12),materials=new Map();
function mesh(parent,geo,color,x,y,z) {
  if(!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({color,roughness:.78}));
  const part=new T.Mesh(geo,materials.get(color));
  parent.add(part);
  part.position.set(x,y,z);
  return part;
}
function oval(p,color,x,y,z,w,h,d) {
  const m=mesh(p,globe,color,x,y,z);
  m.scale.set(w,h,d);
  return m;
}
function section(p,color,x,y,z,top,bottom,h,depth) {
  const m=mesh(p,new T.CylinderGeometry(top,bottom,h,12),color,x,y,z);
  m.scale.z=depth;
  return m;
}
function hair(head,style) {
  if(style===3) return;
  const color=[0x302c2c,0x644536,0x494e56][style];
  oval(head,color,0,.069,.022,.119,.091,.125);
  oval(head,color,0,.015,.088,.104,.111,.056);
  if(style===0) { // Risca lateral
    oval(head,color,.027,.11,-.047,.109,.059,.102).rotation.z=.28;
    oval(head,color,-.077,.086,-.047,.049,.048,.084).rotation.z=-.4;
  } else if(style===1) { // Cachos curtos
    for(let i=0;i<13;i++) {
      const a=i*2.4,r=.108*Math.sqrt(i/13);
      oval(head,color,r*Math.sin(a),.153-r*.52,r*Math.cos(a),.055,.06,.06);
    }
  } else { // Penteado para trás
    for(let i=-2;i<=2;i++) {
      oval(head,color,i*.044,.136-.01*i*i,.02,.041,.057,.154).rotation.x=.23;
    }
  }
}

export function guardModel(scene,style,smoker=false,rifle=false,armored=false) {
  const root=group(scene),waist=group(root),coat=group(waist),head=group(coat);
  waist.position.y=.87;
  const shadow=new T.Mesh(new T.CircleGeometry(1,24),
    new T.MeshBasicMaterial({color:0x273743,transparent:true,opacity:.21,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;
  shadow.scale.set(.32,.21,1);
  shadow.position.y=.006;
  root.add(shadow);
  head.userData.zone="head";
  head.position.y=1.72;
  oval(head,face,0,0,0,.113,.151,.126);
  hair(head,style);
  section(coat,face,0,1.55,0,.069,.08,.16,1);
  section(coat,white,0,1.28,0,.256,.182,.48,.57);
  const pelvis=section(coat,cloth,0,.963,0,.186,.216,.19,.66);
  section(coat,white,0,1.51,0,.094,.13,.077,1);
  box(coat,ink,.038,.285,.018,0,1.357,-.145);
  box(coat,ink,.05,.05,.03,0,1.49,-.152).rotation.z=.78;
  for(const y of [1.04,1.14]) oval(coat,ink,0,y,-.115,.013,.013,.009);
  box(coat,0x768899,.072,.017,.016,.132,1.358,-.135);
  const limbs=[];
  for(const s of [-1,1]) {
    oval(head,face,.111*s,-.01,0,.021,.039,.024);
    const lapel=box(coat,cloth,.076,.337,.024,s*.085,1.354,-.145);
    lapel.rotation.set(-.09,0,-s*.39);
    box(coat,white,.075,.111,.02,s*.103,1.466,-.163).rotation.z=s*.65;
    box(coat,cloth,.114,.019,.024,s*.145,1.015,-.103).rotation.z=s*.17;
    const thigh=group(root),shin=group(thigh);
    thigh.position.set(s*.108,.935,0);
    shin.position.y=-.426;
    section(thigh,cloth,0,-.206,0,.108,.08,.464,1.04);
    section(shin,white,0,-.218,0,.083,.07,.474,1.07);
    const ankle=group(shin);
    ankle.position.y=-.449;
    oval(ankle,ink,0,0,-.052,.083,.062,.147);
    oval(ankle,0x10151e,0,-.034,-.052,.084,.028,.15);
    const cap=oval(coat,white,s*.216,1.433,0,.097,.1,.102);
    const upper=section(coat,white,0,0,0,.092,.075,1,1);
    const lower=section(coat,cloth,0,0,0,.078,.06,1,1);
    const hand=oval(coat,face,0,0,0,.052,.062,.065);
    thigh.userData.zone=s<0?'rightLeg':'leftLeg';
    if(s<0) hand.name="guardGunHand";
    for(const part of [upper,lower,hand,cap]) part.userData.zone=s<0?'gunArm':'supportArm';
    limbs.push({s,thigh,shin,ankle,upper,lower,hand});
  }
  // O coldre permanece no cinto enquanto a mesma pistola passa para a mão.
  const holster=group(coat);
  holster.position.set(-.249,1.025,-.053);
  holster.rotation.x=-1.4;
  box(holster,ink,.081,.099,.117,0,0,-.141);
  box(holster,0x404852,.087,.106,.018,0,0,-.087);
  box(holster,0x303740,.067,.082,.094,.043,0,-.113);
  box(holster,0x899199,.006,.015,.015,-.043,0,-.123);
  const gun=group(coat);
  gun.userData.zone="gunArm";
  box(gun,ink,.057,.063,.236,0,0,-.075);
  box(gun,0x516072,.06,.033,.224,0,.018,-.076);
  box(gun,ink,.052,.129,.07,0,-.08,.002).rotation.x=-.14;
  const pistolParts=[...gun.children];
  let longGun;
  function changeWeapon(long) {
    rifle=long;
    if(long && !longGun) longGun=carbine(gun).root;
    for(const part of pistolParts) part.visible=!long;
    if(longGun) longGun.visible=long;
  }
  changeWeapon(rifle);
  if(armored) {
    section(coat,white,0,1.29,0,.283,.213,.49,.64);
    const tie=0x88382f;
    box(coat,tie,.048,.295,.019,0,1.345,-.179);
    box(coat,tie,.052,.05,.026,0,1.493,-.183).rotation.z=.78;
    box(coat,0xc19c65,.059,.011,.025,0,1.31,-.181);
    for(const side of [-1,1])
      box(coat,0xd7d8d4,.047,.254,.026,side*.09,1.377,-.155).rotation.z=-side*.38;
  }
  const muzzle=suppressor(gun);
  muzzle.position.z=-.191;
  const flash=oval(gun,white,0,0,-.375,.044,.044,.087);
  flash.material=new T.MeshBasicMaterial({color:0xffda78});
  flash.visible=false;
  const tracer=new T.Mesh(new T.CylinderGeometry(.004,.009,1,5),flash.material);
  tracer.geometry.rotateX(Math.PI/2);
  tracer.visible=false;
  scene.add(tracer);
  const up=new V(0,1,0),axis=new V();
  function link(m,a,b) {
    m.position.lerpVectors(a,b,.5);
    axis.subVectors(a,b);
    m.scale.y=axis.length()+.028;
    m.quaternion.setFromUnitVectors(up,axis.normalize());
  }
  const legs=new Set();
  let phase=style*2.17,moving=false,lastYaw,turnStep=0,readyPose=0;
  const cigarette=smoker ? group(coat):null;
  if(cigarette) {
    box(cigarette,0xecdabb,.013,.013,.11,0,0,-.046);
    box(cigarette,0xff5722,.014,.014,.009,0,0,-.104);
    for(let i=0;i<7;i++) {
      const puff=new T.Mesh(globe,new T.MeshBasicMaterial({color:0xe8e6dd,transparent:true,depthWrite:false}));
      cigarette.add(puff);
    }
    cigarette.traverse(m=>m.raycast=()=>{});
  }
  let bend=0,raised=0,seat=0,brace=0,pickup=0;
  function pose(dt,speed,draw,aim,pitch,kick,lean=0,lateral=0,forward=0,crawl=0,disarmed=false,rest=0,sit=0,smoke=0,time=0,hands=0,take=0,duck=0,vault=0) {
    const blend=dt?1-Math.exp(-dt*19):1;
    duck=bend+=(duck-bend)*blend;
    aim=raised+=(aim-raised)*blend;
    sit=seat+=(sit-seat)*blend;
    take=pickup+=(take-pickup)*blend;
    brace+=((coat.userData.bracing||0)-brace)*blend;
    const delta=root.rotation.y-(lastYaw??root.rotation.y);
    lastYaw=root.rotation.y;
    const turn=T.MathUtils.clamp(Math.atan2(Math.sin(delta),Math.cos(delta))/Math.max(dt,.001),-4,4);
    const pivot=speed<.32 && !sit && !crawl && !rest?turn:0;
    turnStep+=(pivot-turnStep)*(1-Math.exp(-dt*14));
    const motion=Math.max(speed,Math.abs(turnStep)*.59);
    const run=T.MathUtils.smoothstep(speed,2.3,5);
    if(speed>.05 && !moving && Math.abs(lateral)>Math.abs(forward)) phase=lateral>0?Math.PI:0;
    moving=speed>.05;
    const previous=phase;
    const side=Math.min(1,Math.abs(lateral)/Math.max(.35,speed));
    const cadence=Math.min(15,Math.max(4.3+motion*(1.68+style*.087)+side*3,10*Math.abs(lateral)));
    if(motion>.05) phase+=dt*cadence*(1+.037*(1-side)*Math.sin(phase*.37+style));
    const landed=Math.floor(phase/Math.PI)!==Math.floor(previous/Math.PI);
    const travel=Math.PI/(2*cadence);
    const smooth=T.MathUtils.smoothstep;
    const reach=smooth(draw,.06,.36);
    const extract=smooth(draw,.36,.59);
    const glance=reach*(1-smooth(draw,.44,.88));
    draw=smooth(draw,.56,1);
    aim*=smooth(draw,.48,1);
    const stride=Math.min(1,motion/2);
    const crouch=Math.min(1,motion)*(.037+.047*side+.022*Math.cos(phase*2)+run*(.051+.029*Math.cos(phase*2)));
    const limp=legs.size===1 ? (legs.has('rightLeg')?-1:1):0;
    const hobble=limp*Math.min(1,speed)*Math.sin(phase);
    waist.position.y=.87-.68*crawl-.043*Math.max(0,hobble);
    waist.position.y-=.345*sit+.47*duck;
    waist.rotation.x=-1.23*crawl+.14*smoke-.77*duck-.28*take;
    const puff=smoke*smooth(Math.sin(time*1.35),-.2,.75);
    if(cigarette) cigarette.visible=smoke>.27;
    // Flexão a partir do quadril, com a têmpora apoiada a 91 cm do chão.
    waist.rotation.x-=1.355*rest+.46*vault;
    head.rotation.set(1.07*crawl+.77*duck+.26*rest-.83*glance,.58*rest+.46*glance,.19*rest);
    waist.rotation.z=-lean*.62+.11*hobble;
    waist.position.x=lean*.11+.026*stride*Math.sin(phase);
    waist.rotation.y=.105*stride*Math.sin(phase)*(1-aim)+(coat.userData.twist||0)*brace;
    if(legs.size)waist.rotation.y+=(coat.userData.twist||0)*Math.sin(Math.PI*crawl);
    waist.rotation.x+=.27*brace;
    coat.position.y=-.87-crouch;
    const {injury}=coat.userData;
    const swap=injury===-1;
    gun.visible=!disarmed;
    gun.position.copy(holster.position);
    gun.position.y+=.214*extract;
    gun.position.x-=.069*extract;
    gun.position.z+=.036*extract;
    gun.position.lerp(new V(-.032,1.23+.25*aim,-.55+.05*kick),draw);
    gun.position.y+=.075*Math.sin(draw*Math.PI);
    gun.rotation.x=-1.4*(1-draw)-.43*draw*(1-aim)+pitch*aim+.19*kick;
    gun.position.lerp(new V(-.13,1.92,.04),crawl);
    gun.rotation.x+=crawl*1.23;
    if(take && !disarmed) {
      gun.position.lerp(new V(-.055,1.16,-.54),take);
      gun.rotation.z=take*1.5;
    } else gun.rotation.z=0;
    head.rotation.x-=take*.43;
    const watch=draw*(1-aim)*(1-take)*(1-crawl)*(1-rest);
    readyPose+=(watch*(1-smooth(speed,.1,1.3))-readyPose)*(1-Math.exp(-10*dt));
    gun.rotation.x+=watch*.39+readyPose*.94;
    gun.position.z+=readyPose*.19;
    gun.position.y+=readyPose*.065;
    head.rotation.y+=watch*.29*Math.sin(time*2.1+style);
    waist.rotation.x-=run*.14*(1-aim);
    const carry=injury?0:run*watch;
    gun.position.x+=carry*.05*Math.sin(phase);
    gun.position.y+=carry*(.036*Math.cos(phase*2)-.089);
    gun.position.z+=carry*.115;
    gun.rotation.x+=carry*(.23+.084*Math.sin(phase));
    const cradle=rifle?draw*(1-aim)*(1-crawl)*(1-take):0;
    gun.rotation.order='YXZ';
    gun.rotation.y=-1.29*cradle;
    gun.rotation.x=T.MathUtils.lerp(gun.rotation.x,-.69,cradle);
    gun.position.lerp(new V(-.071,1.28,-.244),cradle);
    if(swap) gun.position.x*=-1;
    for(const {s,thigh,shin,ankle,upper,lower,hand} of limbs) {
      const step=s*Math.sin(phase)*stride;
      const wave=s*Math.sin(phase);
      const sprint=run*(1-side)*(1-crawl);
      const {swing,heel,reach:offset}=stridePhase(phase,s,sprint);
      const width=Math.min(.16,Math.abs(lateral)*travel);
      const dx=s*width+T.MathUtils.clamp(lateral*travel,-.16,.16)*offset;
      const extension=.35+.17*run;
      const dz=-T.MathUtils.clamp(forward*travel,-extension,extension)*(offset-.25*heel*sprint)+s*turnStep*.039*offset;
      const lift=swing**.35*heel*(.065+.07*stride+.18*run)*Math.min(1,motion)*(limp===s?.36:1);
      const down=.873-crouch-lift-.47*duck;
      const length=Math.min(.875,Math.hypot(dx,down,dz));
      const bend=Math.acos(T.MathUtils.clamp((length*length-.426**2-.449**2)/(2*.426*.449),-1,1));
      const flex=Math.atan2(.449*Math.sin(bend),.426+.449*Math.cos(bend));
      const pitchLeg=flex-Math.atan2(dz,Math.hypot(dx,down));
      thigh.position.y=.935-crouch-.75*crawl;
      thigh.rotation.set(T.MathUtils.lerp(pitchLeg,-1.55+.07*wave,crawl),0,
        T.MathUtils.lerp(Math.atan2(dx,down),s*.13,crawl),'ZXY');
      shin.rotation.x=-bend*(1-crawl);
      thigh.position.y-=.345*sit+.47*duck;
      thigh.rotation.x=T.MathUtils.lerp(thigh.rotation.x,1.42,sit);
      shin.rotation.x=T.MathUtils.lerp(shin.rotation.x,-1.42,sit);
      thigh.rotation.x+=vault*(s>0?1.48:1.09);
      shin.rotation.x-=vault*(s>0?1.78:2.02);
      ankle.quaternion.copy(thigh.quaternion).multiply(shin.quaternion).invert();
      ankle.rotateY(-s*(.07+.21*side)+turnStep*.1*offset);
      ankle.rotateX(-(.21+.59*run)*heel*stride);
      const shoulder=new V(s*.22,1.44,0);
      const elbow=new V(s*(.265+.04*draw),1.135+.2*aim,.024+.14*step*(1-draw)-.28*draw);
      hand.position.set(s*(s<0?.339:.258),.866,.28*step);
      const free=run*(1-draw)*(1-sit)*(1-crawl)*(1-rest);
      const front=(1-offset)*.5;
      elbow.lerp(new V(s*.316,1.115+.088*front,.241-.41*front),free);
      hand.position.lerp(new V(s*(.28-.15*front),.932+.462*front,.42-.92*front),free);
      const grip=new V(s<0?0:rifle?.012:.065,s>0 && rifle?-.051:-.075,s<0?0:rifle?-.308:-.033).applyQuaternion(gun.quaternion).add(gun.position);
      if(s<0) {
        elbow.z+=.09*glance;
        elbow.x-=.105*glance;
      }
      hand.position.lerp(grip,s<0 ? reach:draw);
      if(crawl) {
        elbow.lerp(new V(s*.31,1.54,-.31),crawl);
        if(s>0 || disarmed) hand.position.lerp(new V(s*.29,1.72+.16*wave*Math.min(1,speed*3),-.42),crawl);
      }
      if(disarmed && s<0 && !crawl) hand.position.set(-.26,.85,.05);
      if(rest) {
        elbow.lerp(new V(s*.29,1.36,.062),rest);
        hand.position.lerp(new V(s*.12,1.66,-.052),rest);
      }
      if(sit) {
        elbow.lerp(new V(s*.28,1.12,-.1),sit);
        hand.position.lerp(new V(s*.16,1.02,-.38),sit);
      }
      if(s>0 && cigarette && smoke) {
        elbow.lerp(new V(.33,1.18,-.13),smoke);
        hand.position.lerp(new V(.25,1.1,-.28),smoke);
        hand.position.lerp(new V(.07,1.625,-.173),puff);
        cigarette.position.copy(hand.position);
        for(let i=0;i<7;i++) {
          const m=cigarette.children[i+2],t=(time*.85+i/7)%1;
          m.position.set(.08*t*Math.sin(i+time),.45*t,-.103-.13*t);
          m.scale.setScalar(.009+.055*t);
          m.material.opacity=.32*(1-t)*smoke;
        }
      }
      if(injury && !hands) {
        if(s===injury) {
          elbow.set(s*.28,1.11,-.06);
          hand.position.set(s*.079,1.05,-.24);
        } else {
          const amount=disarmed?1:brace;
          elbow.lerp(new V(s*.29,1.13,-.19),amount);
          hand.position.copy(gun.position).add(new V(0,-.075,0)).lerp(new V(injury*.21,1.34,-.11),amount);
        }
      }
      if(hands) {
        elbow.lerp(new V(s*.46,1.56,0),hands);
        hand.position.lerp(new V(s*.41,1.91,-.05),hands);
      }
      if(take && (swap?s>0:s<0)) {
        elbow.lerp(new V(-.27,1.22,-.24),take);
        hand.position.lerp(new V(-.06,1.12,-.46),take);
      }
      if(cradle) elbow.lerp(new V(s*.314,1.06,-.08),cradle);
      if(vault && s>0){
        elbow.lerp(new V(.32,1.16,-.1),vault);
        hand.position.lerp(new V(.27,.87,-.29),vault);
      }
      link(upper,shoulder,elbow);
      link(lower,elbow,hand.position);
    }
    return landed && speed>.1 && !crawl && !rest;
  }
  return {holster,changeWeapon,root,cigarette,head,coat,pelvis,limbs,gun,legs,pose,muzzle,flash,tracer,shadow};
}
