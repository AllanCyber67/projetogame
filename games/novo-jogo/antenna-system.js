import {createWindMotion,moveWindObject,windExposure} from "./wind-effects.js";
import * as THREE from "./vendor/three.module.js";
import {createAntennaModel} from "./antenna-model.js";
import {footprintContact} from "./world-motion.js";
import {findSupport} from "./character-controller.js";
import {hasWatcherSight} from "./watcher-ai.js";
export const ANTENNA_CARRY_SPEED=2.05;
const smooth=t=>THREE.MathUtils.smoothstep(t,0,1);
export function createAntennaSystem({scene,camera,airdrop,colliders=[],onCarry=()=>{}}){
  const model=createAntennaModel();scene.add(model.root);model.root.visible=false;
  let state="packed",elapsed=0,phase=0,assembly=0,verticalSpeed=0,dropFloor=0,placingHeight=0,baseHeight=0,anchored=false,stress=0,deploymentYaw=0,fallenLift=0,foldTilt=false;
  const looseMotion=createWindMotion({factor:.25,maxSpeed:3}),tipStart=new THREE.Quaternion(),tipTarget=new THREE.Quaternion(),upright=new THREE.Quaternion(),bounds=new THREE.Box3();
  const raycaster=new THREE.Raycaster(),position=new THREE.Vector3(),parts=[];
  function facing(distance){const yaw=camera.rotation.y;return {x:camera.position.x-Math.sin(yaw)*distance,z:camera.position.z-Math.cos(yaw)*distance,yaw};}
  function clear(point,radius,floor=0){return !colliders.some(wall=>wall.top>floor+.04&&wall.bottom<floor+3.4&&footprintContact(point,wall,radius).depth>0);}
  function aimed(maxDistance=2.7){
    if(!model.root.visible)return false;camera.updateMatrixWorld(true);model.root.updateWorldMatrix(true,true);raycaster.setFromCamera(new THREE.Vector2(),camera);
    const hit=raycaster.intersectObject(model.root,true)[0];if(!hit||hit.distance>maxDistance)return false;
    if(state==="packed"){const obstruction=raycaster.intersectObject(airdrop.crate,true)[0];return !obstruction||obstruction.distance>=hit.distance-.03;}
    return hasWatcherSight({x:hit.point.x,y:hit.point.y,z:hit.point.z},{x:camera.position.x,y:camera.position.y,z:camera.position.z},colliders.filter(wall=>!parts.includes(wall)));
  }
  function removeParts(){for(const part of parts){const index=colliders.indexOf(part);if(index>=0)colliders.splice(index,1);}parts.length=0;}
  function fallenColliders(){removeParts();model.root.updateWorldMatrix(true,true);const add=(p,r)=>parts.push({x:p.x,z:p.z,radius:r,bottom:Math.max(baseHeight,p.y-r),top:p.y+r,walkable:p.y+r<baseHeight+.16});for(let y=.2;y<=3.2;y+=.4)add(new THREE.Vector3(0,y,0).applyMatrix4(model.root.matrixWorld),.14);add(new THREE.Vector3(0,.57,.35).applyMatrix4(model.root.matrixWorld),.36);for(const leg of model.legs)for(const beam of [leg.upper.mesh,leg.lower.mesh])for(const y of[-.5,0,.5])add(new THREE.Vector3(0,y,0).applyMatrix4(beam.matrixWorld),.075);colliders.push(...parts);}
  function restOnFloor(){model.root.position.y=baseHeight;model.root.updateWorldMatrix(true,true);bounds.setFromObject(model.root);model.root.position.y+=baseHeight-bounds.min.y+.005;}
  function installColliders(){
    const x=model.root.position.x,z=model.root.position.z;
    const yaw=model.root.rotation.y;
    parts.push({x,z,radius:.13,bottom:baseHeight,top:baseHeight+3.2},{x:x+Math.sin(yaw)*.35,z:z+Math.cos(yaw)*.35,radius:.39,bottom:baseHeight+.06,top:baseHeight+1.08});
    for(let leg=0;leg<3;leg++)for(const r of [.40,.80,1.25]){
      const angle=yaw+leg/3*Math.PI*2+Math.PI/3,y=r<=.64?.85-r/.64*.42:.43-(r-.64)/.66*.395;
      parts.push({x:x+Math.sin(angle)*r,z:z+Math.cos(angle)*r,radius:.075,bottom:baseHeight+Math.max(0,y-.05),top:baseHeight+y+.05,walkable:y<.15});
    }
    for(const part of parts)colliders.push(part);
  }
  return {model,get state(){return state;},get carrying(){return state==="carried";},get assembly(){return assembly;},get anchored(){return anchored;},get stress(){return stress;},
    get transportable(){return ['dropped','placing','assembling','deployed','toppling','fallen','folding'].includes(state);},
    get platformFeet(){return state==='dropped'?dropFloor:baseHeight;},
    translateWithPlatform(dz){if(!this.transportable||!Number.isFinite(dz))return;model.root.position.z+=dz;for(const part of parts){if(part.z!==undefined)part.z+=dz;else{part.minZ+=dz;part.maxZ+=dz;}}},
    get telemetry(){
      const origin=model.root.position,head=origin.y+3.2;
      const blocked=state!=="deployed"||colliders.some(wall=>!parts.includes(wall)&&(
        wall.top>head&&footprintContact(origin,wall,.25).depth>0||
        wall.bottom<head&&wall.top>origin.y+1.2&&footprintContact(origin,wall,2.5).depth>0
      ));
      return {antennaId:"ANTENA_01",connected:!blocked};
    },
    get clearing(){return null;},
    interact(){
      if(state==="carried")return true;
      if(state==="deployed"&&aimed(3.1)){anchored=!anchored;if(anchored)stress=Math.min(stress,.15);return true;}
      if(airdrop.tryOpen(camera))return true;
      if((state==="packed"&&airdrop.opened||state==="dropped")&&aimed()){
        state="carried";anchored=false;stress=0;looseMotion.reset();model.root.visible=false;onCarry(true);return true;
      }
      return false;
    },
    drop(){
      if(state!=="carried")return false;
      let target=null;
      for(const distance of [1.35,1.1,.9]){
        const p=facing(distance),floor=findSupport(p,camera.position.y-.25,colliders);
        const cratePosition=airdrop.root.position,overCrate=airdrop.landed&&Math.abs(p.x-cratePosition.x)<1.28&&Math.abs(p.z-cratePosition.z)<1.28;
        const blocked=colliders.some(wall=>wall.top>floor+.04&&wall.bottom<floor+.55&&footprintContact(p,wall,.58).depth>0);
        if(!overCrate&&!blocked){target={...p,floor};break;}
      }
      if(!target)return false;
      model.root.position.set(target.x,Math.max(target.floor+.35,camera.position.y-.6),target.z);model.root.rotation.set(0,target.yaw,0);
      dropFloor=target.floor;deploymentYaw=target.yaw;anchored=false;stress=0;verticalSpeed=0;state="dropped";model.root.visible=true;onCarry(false);return true;
    },
    deploy({feet=0,grounded=true}={}){
      if(state==="deployed"||state==="fallen"){
        if(!aimed(3.1))return false;removeParts();anchored=false;stress=0;looseMotion.reset();
        upright.setFromEuler(new THREE.Euler(0,deploymentYaw,0));tipStart.copy(model.root.quaternion);foldTilt=tipStart.angleTo(upright)>.001;
        state="folding";phase=0;return true;
      }
      if(state!=="carried"&&!(state==="dropped"&&aimed()))return false;
      if(!grounded)return false;
      const target=facing(2.2),floor=findSupport(target,feet+.21,colliders);
      if(Math.abs(floor-feet)>.21||!clear(target,1.5,floor))return false;
      baseHeight=floor;deploymentYaw=target.yaw;anchored=false;stress=0;looseMotion.reset();
      model.root.position.set(target.x,Math.max(baseHeight+.35,camera.position.y-.65),target.z);model.root.rotation.set(0,target.yaw,0);placingHeight=model.root.position.y;
      state="placing";phase=0;verticalSpeed=0;model.root.visible=true;onCarry(false);return true;
    },
    update(dt,wind={speedKmh:0,directionDegrees:null}){
      elapsed+=dt;
      const external=colliders.filter(w=>!parts.includes(w));
      if(state==="dropped"||state==="fallen"){
        const old=model.root.position.clone(),body={x:old.x,y:state==="fallen"?baseHeight:old.y,z:old.z};
        const exposure=windExposure(body,wind,external,{height:.3}),delta=looseMotion.step(dt,wind,{exposure});
        moveWindObject(body,delta.dx,delta.dz,external,{radius:state==="fallen"?.7:.58,height:state==="fallen"?1.4:.45});
        model.root.position.x=body.x;model.root.position.z=body.z;
        if(state==="dropped")dropFloor=findSupport(body,Math.max(old.y,body.y)+.001,external);
        else{const floor=findSupport(body,Math.max(baseHeight,body.y)+.001,external);if(floor>baseHeight)baseHeight=floor;if(baseHeight>floor+.001){baseHeight=Math.max(floor,baseHeight+verticalSpeed*dt-4.9*dt*dt);verticalSpeed-=9.8*dt;}else verticalSpeed=0;model.root.position.y=baseHeight+fallenLift;for(const part of parts){part.x+=body.x-old.x;part.z+=body.z-old.z;part.bottom+=model.root.position.y-old.y;part.top+=model.root.position.y-old.y;}}
      }
      if(state==="deployed"){
        const exposure=windExposure(model.root.position,wind,external,{height:2.5});
        const load=wind.level===2?Math.pow(wind.speedKmh/45,2)*(wind.forceMultiplier??0)*(wind.stressMultiplier??1)*exposure:0;
        stress=anchored?Math.max(0,stress-dt*.2):Math.max(0,stress+dt*(load*.035-(load<.15?.012:0)));
        upright.setFromEuler(new THREE.Euler(0,deploymentYaw,0));const v=wind.worldVector??{x:0,z:1},axis=new THREE.Vector3(v.z,0,-v.x).normalize();if(axis.lengthSq()<.1)axis.set(1,0,0);
        model.root.quaternion.copy(upright).premultiply(new THREE.Quaternion().setFromAxisAngle(axis,Math.min(.035,stress*.03)));
        if(stress>=1){removeParts();tipStart.copy(model.root.quaternion);tipTarget.setFromAxisAngle(axis,Math.PI/2).multiply(upright);state="toppling";phase=0;}
      }
      if(state==="packed"){
        model.root.visible=airdrop.landed;airdrop.root.getWorldPosition(position);model.root.position.set(position.x,position.y+.40,position.z);model.root.rotation.set(0,0,0);
      }else if(state==="dropped"){
        const previous=model.root.position.y;model.root.position.y=Math.max(dropFloor,previous+verticalSpeed*dt-4.9*dt*dt);verticalSpeed-=9.8*dt;if(model.root.position.y===dropFloor)verticalSpeed=0;
      }else if(state==="placing"){
        phase+=dt;model.root.position.y=THREE.MathUtils.lerp(placingHeight,baseHeight,smooth(phase/.65));if(phase>=.65){model.root.position.y=baseHeight;state="assembling";phase=0;}
      }else if(state==="assembling"){
        phase+=dt;assembly=Math.min(1,phase/3.8);if(assembly===1){state="deployed";installColliders();}
      }else if(state==="toppling"){
        phase+=dt;model.root.quaternion.slerpQuaternions(tipStart,tipTarget,smooth(phase/.9));if(phase>=.9){state="fallen";verticalSpeed=0;}
      }else if(state==="folding"){
        phase+=dt;assembly=Math.max(0,1-phase/3.8);if(foldTilt)model.root.quaternion.slerpQuaternions(tipStart,upright,smooth(phase/3.8));
        if(assembly===0){state="dropped";model.root.quaternion.copy(upright);model.root.position.y=baseHeight;dropFloor=baseHeight;verticalSpeed=0;foldTilt=false;}
      }
      model.update(assembly,elapsed,wind,anchored);
      if(state==="toppling"||state==="fallen"&&phase>=.9){restOnFloor();fallenLift=model.root.position.y-baseHeight;fallenColliders();if(state==="fallen")phase=0;}
      else if(state==="folding"&&foldTilt)restOnFloor();
    },
  };
}
