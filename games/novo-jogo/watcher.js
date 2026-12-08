import * as THREE from "./vendor/three.module.js";
import { createWatcherAI, createStamina, hasWatcherSight } from "./watcher-ai.js";
import { createWatcherRig } from "./watcher-rig.js";
import { createWatcherAudio } from "./watcher-audio.js";
import { moveWithCollisions } from "./world-motion.js";

export function createWatcher({scene,camera,gazebo,colliders,onDeath}) {
  const ai=createWatcherAI({x:gazebo.x+18,z:gazebo.z+18,gazebo,move:(p,dx,dz)=>moveWithCollisions(p,dx,dz,colliders,0)});
  const rig=createWatcherRig(scene),audio=createWatcherAudio(),stamina=createStamina();
  const forward=new THREE.Vector3(),direction=new THREE.Vector3();
  let flash=0,flare=0,elapsed=0,deadNotified=false,previous={...ai.position};
  const flareLight=new THREE.PointLight(0xffcf8b,0,22,2);scene.add(flareLight);
  const fill=new THREE.PointLight(0x9caeaf,3,13,2);scene.add(fill);
  const rim=new THREE.DirectionalLight(0x7f94af,.22);scene.add(rim);scene.add(rim.target);
  const flareMesh=new THREE.Mesh(new THREE.SphereGeometry(.07,8,6),new THREE.MeshBasicMaterial({color:0xffe8af}));flareMesh.visible=false;scene.add(flareMesh);
  function perception(player) {
    camera.getWorldDirection(forward);
    const head={x:ai.position.x,y:2.65*(1-ai.pose)+.68*ai.pose,z:ai.position.z};
    direction.set(head.x-player.x,head.y-camera.position.y,head.z-player.z).normalize();
    const gaze=forward.dot(direction);
    const dx=head.x-player.x,dz=head.z-player.z,len=Math.max(.001,Math.hypot(dx,dz));
    const horizontal=Math.max(.001,Math.hypot(forward.x,forward.z));
    const facing=(forward.x*dx+forward.z*dz)/len/horizontal;
    const visible=hasWatcherSight(head,{x:player.x,y:camera.position.y-.2,z:player.z},colliders);
    return {gaze,facing,visible};
  }
  return {ai,rig,stamina,unlock:audio.unlock,
    flash(player){const p=perception(player);if(ai.flash(player,p.facing,p.visible)){flash=1;flare=6;flareLight.position.set(player.x,.65+player.feet,player.z);flareMesh.position.copy(flareLight.position);return true;}return false;},
    update(dt,player,{active=true,zoom=false,darkness=0}={}) {
      elapsed+=dt;const p=perception(player);previous={...ai.position};
      if(active)ai.update(dt,{player,...p,zoom});
      if(ai.takeScream())audio.cry(Math.hypot(player.x-ai.position.x,player.z-ai.position.z));
      flash*=Math.exp(-dt*12);flare=Math.max(0,flare-dt);flareLight.intensity=flare>0?12*(flare/6):0;flareMesh.visible=flare>0;
      fill.position.set(player.x,camera.position.y+.4,player.z);fill.intensity=3+darkness;
      rim.intensity=.4+darkness*.38;rim.position.set(ai.position.x-4,4,ai.position.z-3);rim.target.position.set(ai.position.x,1,ai.position.z);
      rig.update(active?dt:0,elapsed,ai,player);
      const distance=Math.hypot(player.x-ai.position.x,player.z-ai.position.z);
      audio.update(elapsed,1-stamina.value,ai.state==="hunting",distance,active);
      if(ai.dead&&!deadNotified){deadNotified=true;onDeath();}
      const vignette=document.querySelector("#survival-vignette"),flashElement=document.querySelector("#survival-flash");
      if(vignette)vignette.style.opacity=String(active?Math.min(.6,(1-stamina.value)*.30+(ai.state==="hunting"?Math.max(0,1-distance/20)*.30:0)):0);
      if(flashElement)flashElement.style.opacity=String(flash*.75);
    },
    trail(){return ai.pose>.35&&Math.hypot(ai.position.x-previous.x,ai.position.z-previous.z)>.0001?[{...ai.position,previousX:previous.x,previousZ:previous.z,radius:1.55,strength:1.5}]:[];},
  };
}
