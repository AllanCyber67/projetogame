import * as THREE from "./vendor/three.module.js";
import {createAntennaModel} from "./antenna-model.js";
import {footprintContact} from "./world-motion.js";
import {findSupport} from "./character-controller.js";
import {hasWatcherSight} from "./watcher-ai.js";
const smooth=t=>THREE.MathUtils.smoothstep(t,0,1);
export function createAntennaSystem({scene,camera,airdrop,colliders=[],onCarry=()=>{}}){
  const model=createAntennaModel();scene.add(model.root);model.root.visible=false;
  let state="packed",elapsed=0,phase=0,assembly=0,verticalSpeed=0,dropFloor=0,placingHeight=0;
  const raycaster=new THREE.Raycaster(),position=new THREE.Vector3(),parts=[];
  function facing(distance){const yaw=camera.rotation.y;return {x:camera.position.x-Math.sin(yaw)*distance,z:camera.position.z-Math.cos(yaw)*distance,yaw};}
  function clear(point,radius){return !colliders.some(wall=>wall.top>.04&&wall.bottom<3.4&&footprintContact(point,wall,radius).depth>0);}
  function aimed(){
    if(!model.root.visible)return false;camera.updateMatrixWorld(true);model.root.updateWorldMatrix(true,true);raycaster.setFromCamera(new THREE.Vector2(),camera);
    const hit=raycaster.intersectObject(model.root,true)[0];if(!hit||hit.distance>2.7)return false;
    if(state==="packed"){const obstruction=raycaster.intersectObject(airdrop.crate,true)[0];return !obstruction||obstruction.distance>=hit.distance-.03;}
    return hasWatcherSight({x:hit.point.x,y:hit.point.y,z:hit.point.z},{x:camera.position.x,y:camera.position.y,z:camera.position.z},colliders);
  }
  function installColliders(){
    const x=model.root.position.x,z=model.root.position.z;
    const yaw=model.root.rotation.y;
    parts.push({x,z,radius:.13,bottom:0,top:3.2},{x:x+Math.sin(yaw)*.35,z:z+Math.cos(yaw)*.35,radius:.39,bottom:.06,top:1.08});
    for(let leg=0;leg<3;leg++)for(const r of [.40,.80,1.25]){
      const angle=yaw+leg/3*Math.PI*2+Math.PI/3,y=r<=.64?.85-r/.64*.42:.43-(r-.64)/.66*.395;
      parts.push({x:x+Math.sin(angle)*r,z:z+Math.cos(angle)*r,radius:.075,bottom:Math.max(0,y-.05),top:y+.05,walkable:y<.15});
    }
    for(const part of parts)colliders.push(part);
  }
  return {model,get state(){return state;},get carrying(){return state==="carried";},get assembly(){return assembly;},
    get clearing(){return ["dropped","placing","assembling","deployed"].includes(state)?{x:model.root.position.x,z:model.root.position.z,radius:state==="dropped"?.70:1.5}:null;},
    interact(){
      if(state==="carried")return true;
      if(airdrop.tryOpen(camera))return true;
      if((state==="packed"&&airdrop.opened||state==="dropped")&&aimed()){
        state="carried";model.root.visible=false;onCarry(true);return true;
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
      dropFloor=target.floor;verticalSpeed=0;state="dropped";model.root.visible=true;onCarry(false);return true;
    },
    deploy({feet=0,grounded=true}={}){
      if(state!=="carried"&&!(state==="dropped"&&aimed()))return false;
      if(!grounded||Math.abs(feet)>.05)return false;
      const target=facing(2.2);if(!clear(target,1.5))return false;
      model.root.position.set(target.x,Math.max(.35,camera.position.y-.65),target.z);model.root.rotation.set(0,target.yaw,0);placingHeight=model.root.position.y;
      state="placing";phase=0;verticalSpeed=0;model.root.visible=true;onCarry(false);return true;
    },
    update(dt){
      elapsed+=dt;
      if(state==="packed"){
        model.root.visible=airdrop.landed;airdrop.root.getWorldPosition(position);model.root.position.set(position.x,position.y+.40,position.z);model.root.rotation.set(0,0,0);
      }else if(state==="dropped"){
        const previous=model.root.position.y;model.root.position.y=Math.max(dropFloor,previous+verticalSpeed*dt-4.9*dt*dt);verticalSpeed-=9.8*dt;if(model.root.position.y===dropFloor)verticalSpeed=0;
      }else if(state==="placing"){
        phase+=dt;model.root.position.y=placingHeight*(1-smooth(phase/.65));if(phase>=.65){model.root.position.y=0;state="assembling";phase=0;}
      }else if(state==="assembling"){
        phase+=dt;assembly=Math.min(1,phase/3.8);if(assembly===1){state="deployed";installColliders();}
      }
      model.update(assembly,elapsed);
    },
  };
}
