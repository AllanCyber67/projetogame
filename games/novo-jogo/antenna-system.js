import {createLooseItem,sampleSurface,placeLooseModel} from './loose-item.js';
import {createWindMotion,windExposure} from "./wind-effects.js";
import * as THREE from "./vendor/three.module.js";
import {createAntennaModel} from "./antenna-model.js";
import {footprintContact,surfaceHeightAt,surfaceBottomAt} from "./world-motion.js";
import {findSupport} from "./character-controller.js";
import {hasWatcherSight} from "./watcher-ai.js";
export const ANTENNA_CARRY_SPEED=2.05;
const smooth=t=>THREE.MathUtils.smoothstep(t,0,1);
export function createAntennaSystem({scene,camera,airdrop,colliders=[],onCarry=()=>{}}){
  const model=createAntennaModel();scene.add(model.root);model.root.visible=false;
  let state="packed",elapsed=0,phase=0,assembly=0,verticalSpeed=0,dropFloor=0,placingHeight=0,baseHeight=0,anchored=false,stress=0,deploymentYaw=0,fallenLift=0,foldTilt=false;
  const loosePosition=new THREE.Vector3(),looseBody=createLooseItem(loosePosition,{radius:.5,height:.4,bounce:.1,mass:8.2}),supportTilt=new THREE.Quaternion();let support=null,platformSpeed=0;
  const looseMotion=createWindMotion({factor:.25,maxSpeed:3}),tipStart=new THREE.Quaternion(),tipTarget=new THREE.Quaternion(),upright=new THREE.Quaternion(),bounds=new THREE.Box3();
  model.update(0);model.root.updateMatrixWorld(true);const caseBounds=new THREE.Box3().setFromObject(model.root);
  const raycaster=new THREE.Raycaster(),position=new THREE.Vector3(),parts=[];
  function facing(distance){const yaw=camera.rotation.y;return {x:camera.position.x-Math.sin(yaw)*distance,z:camera.position.z-Math.cos(yaw)*distance,yaw};}
  function aimed(maxDistance=2.7){
    if(!model.root.visible)return false;camera.updateMatrixWorld(true);model.root.updateWorldMatrix(true,true);raycaster.setFromCamera(new THREE.Vector2(),camera);
    const hit=raycaster.intersectObject(model.root,true)[0];if(!hit||hit.distance>maxDistance)return false;
    if(state==="packed"){const obstruction=raycaster.intersectObject(airdrop.crate,true)[0];return !obstruction||obstruction.distance>=hit.distance-.03;}
    return hasWatcherSight({x:hit.point.x,y:hit.point.y,z:hit.point.z},{x:camera.position.x,y:camera.position.y,z:camera.position.z},colliders.filter(wall=>!parts.includes(wall)));
  }
  function removeParts(){for(const part of parts){const index=colliders.indexOf(part);if(index>=0)colliders.splice(index,1);}parts.length=0;}
  function fallenColliders(){removeParts();model.root.updateWorldMatrix(true,true);const add=(p,r)=>parts.push({x:p.x,z:p.z,radius:r,bottom:p.y-r,top:p.y+r,walkable:p.y+r<baseHeight+.16});for(let y=.2;y<=3.2;y+=.4)add(new THREE.Vector3(0,y,0).applyMatrix4(model.root.matrixWorld),.14);add(new THREE.Vector3(0,.57,.35).applyMatrix4(model.root.matrixWorld),.36);for(const leg of model.legs)for(const beam of [leg.upper.mesh,leg.lower.mesh])for(const y of[-.5,0,.5])add(new THREE.Vector3(0,y,0).applyMatrix4(beam.matrixWorld),.075);colliders.push(...parts);}
  function restOnFloor(){model.root.position.y=baseHeight;model.root.updateWorldMatrix(true,true);bounds.setFromObject(model.root);model.root.position.y+=baseHeight-bounds.min.y+.005;}
  function installColliders(){fallenColliders();}
  return {model,get state(){return state;},get carrying(){return state==="carried";},get assembly(){return assembly;},get anchored(){return anchored;},get stress(){return stress;},
    get transportable(){return ['dropped','placing','assembling','deployed','toppling','fallen','folding'].includes(state);},
    get platformFeet(){return state==='dropped'?loosePosition.y:baseHeight;},get ownColliders(){return parts;},get selectable(){return model.root.visible&&state!=='carried'&&(state!=='packed'||airdrop.opened);},get grounded(){return looseBody.grounded;},
    translateWithPlatform(dz,speed=0){if(!this.transportable||!Number.isFinite(dz))return;model.root.position.z+=dz;looseBody.translate(dz,speed);platformSpeed=speed;for(const part of parts){if(part.z!==undefined)part.z+=dz;else{part.minZ+=dz;part.maxZ+=dz;}}},
    get telemetry(){
      const origin=model.root.position,head=origin.y+3.2;
      const blocked=state!=="deployed"||colliders.some(wall=>!parts.includes(wall)&&(
        surfaceHeightAt(wall,origin)>head&&footprintContact(origin,wall,.25).depth>0||
        surfaceBottomAt(wall,origin)<head&&surfaceHeightAt(wall,origin)>origin.y+1.2&&footprintContact(origin,wall,2.5).depth>0
      ));
      return {antennaId:"ANTENA_01",connected:!blocked};
    },
    get clearing(){return null;},
    interact(){
      if(state==="carried")return true;
      if(state==="deployed"&&aimed(3.1)){anchored=!anchored;if(anchored)stress=Math.min(stress,.15);return true;}
      if(airdrop.tryOpen(camera))return true;
      if((state==="packed"&&airdrop.opened||state==="dropped")&&aimed()){
        state="carried";assembly=0;removeParts();anchored=false;stress=0;looseMotion.reset();model.root.visible=false;onCarry(true);return true;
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
      loosePosition.copy(model.root.position);looseBody.release(0,model.root.quaternion);support=null;dropFloor=target.floor;deploymentYaw=target.yaw;anchored=false;stress=0;verticalSpeed=0;state="dropped";model.root.visible=true;onCarry(false);return true;
    },
    throw(inherited=0,context={}){if(state!=="carried")return false;removeParts();const direction=camera.getWorldDirection(new THREE.Vector3()),origin=camera.position.clone().addScaledVector(direction,.75);looseBody.launch(origin,direction,5.6,inherited,{...context,yaw:camera.rotation.y});model.root.position.copy(origin);model.root.rotation.set(0,camera.rotation.y,0);deploymentYaw=camera.rotation.y;assembly=0;support=null;state="dropped";model.root.visible=true;onCarry(false);return true;},
    deploy({feet=0,grounded=true}={}){
      if(state==="deployed"||state==="fallen"){
        if(!aimed(3.1))return false;removeParts();anchored=false;stress=0;looseMotion.reset();
        upright.setFromEuler(new THREE.Euler(0,deploymentYaw,0)).premultiply(supportTilt);tipStart.copy(model.root.quaternion);foldTilt=tipStart.angleTo(upright)>.001;
        state="folding";phase=0;return true;
      }
      if(state!=="carried"&&!(state==="dropped"&&aimed()))return false;
      if(!grounded)return false;
      const target=state==='dropped'?{x:model.root.position.x,z:model.root.position.z,yaw:camera.rotation.y}:facing(2.2),surface=sampleSurface(target,camera.position.y+.25,colliders.filter(w=>!parts.includes(w))),floor=surface.height;
      support=surface.wall;supportTilt.setFromUnitVectors(new THREE.Vector3(0,1,0),surface.normal);
      baseHeight=floor;deploymentYaw=target.yaw;anchored=false;stress=0;looseMotion.reset();
      model.root.position.set(target.x,Math.max(baseHeight+.35,camera.position.y-.65),target.z);model.root.quaternion.setFromEuler(new THREE.Euler(0,target.yaw,0)).premultiply(supportTilt);placingHeight=model.root.position.y;
      state="placing";phase=0;verticalSpeed=0;model.root.visible=true;onCarry(false);return true;
    },
    update(dt,wind={speedKmh:0,directionDegrees:null},platform={speed:0,acceleration:0}){
      elapsed+=dt;
      const external=colliders.filter(w=>!parts.includes(w));
      if(['placing','assembling','deployed','folding'].includes(state)&&support){
        const surface=sampleSurface(model.root.position,baseHeight+1,external),valid=external.includes(support)&&footprintContact(model.root.position,support,.04).depth>=0&&Math.abs(surface.height-baseHeight)<.7;
        if(!valid){removeParts();loosePosition.set(model.root.position.x,baseHeight,model.root.position.z);looseBody.release(platformSpeed);support=null;state=assembly>.5?'fallen':'dropped';fallenLift=0;model.root.rotateX(1.4);}
        else{baseHeight=surface.height;support=surface.wall;supportTilt.setFromUnitVectors(new THREE.Vector3(0,1,0),surface.normal);if(state!=='placing')model.root.position.y=baseHeight;}
      }
      if(state==="dropped"||state==="fallen"){
        const exposure=windExposure(model.root.position,wind,external,{height:.3}),drift=looseMotion.step(dt,wind,{exposure});looseBody.velocity.x+=drift.dx*3;looseBody.velocity.z+=drift.dz*3;
        looseBody.update(dt,external);baseHeight=dropFloor=loosePosition.y;model.root.position.copy(loosePosition);if(state==='fallen'){restOnFloor();fallenLift=model.root.position.y-baseHeight;fallenColliders();}
        else{placeLooseModel(model.root,looseBody,caseBounds);supportTilt.setFromUnitVectors(new THREE.Vector3(0,1,0),looseBody.surface.normal);}
      }
      if(state==="deployed"){
        const exposure=windExposure(model.root.position,wind,external,{height:2.5});
        const load=wind.level===2?Math.pow(wind.speedKmh/45,2)*(wind.forceMultiplier??0)*(wind.stressMultiplier??1)*exposure:0;
        stress=anchored?Math.max(0,stress-dt*.2):Math.max(0,stress+dt*(load*.035+(supportTilt.angleTo(new THREE.Quaternion())*.035)*(1+Math.pow((platform.speed??0)/6,2))+Math.abs(platform.acceleration??0)*.035-(load<.15?.012:0)));
        upright.setFromEuler(new THREE.Euler(0,deploymentYaw,0)).premultiply(supportTilt);const v=wind.worldVector??{x:0,z:1},axis=new THREE.Vector3(v.z,0,-v.x).normalize();if(axis.lengthSq()<.1)axis.set(1,0,0);
        model.root.quaternion.copy(upright).premultiply(new THREE.Quaternion().setFromAxisAngle(axis,Math.min(.035,stress*.03)));
        if(stress>=1){removeParts();tipStart.copy(model.root.quaternion);tipTarget.setFromAxisAngle(axis,Math.PI/2).multiply(upright);state="toppling";phase=0;}
      }
      if(state==="packed"){
        model.root.visible=airdrop.landed;airdrop.root.getWorldPosition(position);model.root.position.set(position.x,position.y+.40,position.z);model.root.rotation.set(0,0,0);
      }else if(state==="placing"){
        phase+=dt;model.root.position.y=THREE.MathUtils.lerp(placingHeight,baseHeight,smooth(phase/.65));if(phase>=.65){model.root.position.y=baseHeight;state="assembling";phase=0;}
      }else if(state==="assembling"){
        phase+=dt;assembly=Math.min(1,phase/3.8);if(assembly===1){state="deployed";installColliders();}
      }else if(state==="toppling"){
        phase+=dt;model.root.quaternion.slerpQuaternions(tipStart,tipTarget,smooth(phase/.9));if(phase>=.9){state="fallen";verticalSpeed=0;loosePosition.set(model.root.position.x,baseHeight,model.root.position.z);looseBody.release(platformSpeed);}
      }else if(state==="folding"){
        phase+=dt;assembly=Math.max(0,1-phase/3.8);if(foldTilt)model.root.quaternion.slerpQuaternions(tipStart,upright,smooth(phase/3.8));
        if(assembly===0){state="dropped";model.root.quaternion.copy(upright);model.root.position.y=baseHeight;dropFloor=baseHeight;loosePosition.copy(model.root.position);looseBody.settle(baseHeight,upright);verticalSpeed=0;foldTilt=false;}
      }
      model.update(assembly,elapsed,wind,anchored);
      if(state==="toppling"||state==="fallen"&&phase>=.9){restOnFloor();fallenLift=model.root.position.y-baseHeight;fallenColliders();if(state==="fallen")phase=0;}
      else if(state==="folding"&&foldTilt)restOnFloor();
    },
  };
}
