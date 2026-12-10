import {windSoundPropagation} from "./wind-effects.js";
import * as THREE from "./vendor/three.module.js";
import {createWatcherAI,createStamina,hasWatcherSight,WATCHER} from "./watcher-ai.js";
import {createWatcherRig} from "./watcher-rig.js";
import {createWatcherAudio} from "./watcher-audio.js";
import {createWatcherNavigator} from "./watcher-navigation.js";
import {createCharacterController} from "./character-controller.js";
import {footprintContact,moveWithCollisions,surfaceHeightAt} from "./world-motion.js";

export function createWatcher({scene,camera,gazebo,colliders,onDeath}) {
  const actors=[],audio=createWatcherAudio(),stamina=createStamina();let nextId=1,elapsed=0,deadNotified=false;
  const projected=new THREE.Vector3();
  function surface(x,z,max=Infinity){let height=0;for(const wall of colliders){const top=surfaceHeightAt(wall,{x,z});if(wall.walkable&&top<=max&&footprintContact({x,z},wall,.05).depth>=0)height=Math.max(height,top);}return height;}
  function spawn(x,z) {
    if(actors.length>=8)return false;
    const start={x,z};let height=surface(x,z);moveWithCollisions(start,0,0,colliders,height);height=surface(start.x,start.z);
    const navigation=createWatcherNavigator(gazebo,colliders);let body,moved=false;
    const ai=createWatcherAI({x:start.x,z:start.z,move:(position,dx,dz,dt,target)=>{
      const direction=navigation.direction(position,target,body.height),distance=Math.min(Math.hypot(dx,dz),direction.distance);
      body.update(dt,direction.x*distance,direction.z*distance,colliders);moved=true;
    }});
    body=createCharacterController(ai.position,height);ai.position.feet=height;
    const rig=createWatcherRig(scene);
    rig.update(0,elapsed,ai,{x:camera.position.x,z:camera.position.z},(x,z)=>surface(x,z,height+.7));
    actors.push({id:nextId++,ai,body,rig,previous:{...ai.position},moved:()=>moved,resetMoved:()=>{moved=false;}});
    return true;
  }
  function clear(){for(const actor of actors){const geometries=new Set(),materials=new Set();actor.rig.root.traverse(object=>{if(object.geometry)geometries.add(object.geometry);if(object.material)materials.add(object.material);});for(const geometry of geometries)geometry.dispose();for(const material of materials){material.bumpMap?.dispose();material.dispose();}actor.rig.root.removeFromParent();}actors.length=0;}
  function perception(actor,player,observingWorld) {
    const ai=actor.ai,feet=actor.body.height;
    const head={x:ai.position.x,y:feet+3.5*(1-ai.pose)+.75*ai.pose,z:ai.position.z};
    const visible=hasWatcherSight(head,{x:player.x,y:camera.position.y-.2,z:player.z},colliders);
    let aimed=false;
    if(observingWorld&&visible&&Math.hypot(head.x-player.x,head.z-player.z)<65) {
      camera.updateMatrixWorld(true);
      // A small screen-space area around the actual center dot, covering the
      // visible head/neck/chest rather than the grass hiding the lower legs.
      const points=[];
      for(const height of [3.65,3.1,2.45,2.1]) {
        projected.set(ai.position.x,feet+height,ai.position.z).project(camera);
        if(projected.z>-1&&projected.z<1)points.push({x:projected.x*camera.aspect,y:projected.y});
      }
      for(const point of actor.rig.gazePoints) {
        point.getWorldPosition(projected).project(camera);
        if(projected.z>-1&&projected.z<1&&Math.hypot(projected.x*camera.aspect,projected.y)<WATCHER.aimRadius)aimed=true;
      }
      for(let i=0;i<points.length;i++) {
        const a=points[i],b=points[Math.min(i+1,points.length-1)],dx=b.x-a.x,dy=b.y-a.y;
        const t=Math.max(0,Math.min(1,-(a.x*dx+a.y*dy)/(dx*dx+dy*dy||1)));
        if(Math.hypot(a.x+dx*t,a.y+dy*t)<WATCHER.aimRadius)aimed=true;
      }
    }
    return {visible,aimed};
  }
  return {stamina,unlock:audio.unlock,spawn,clear,get ai(){return actors[0]?.ai;},get rig(){return actors[0]?.rig;},
    snapshot(){return actors.map(actor=>({id:actor.id,type:"vigia",x:actor.ai.position.x,z:actor.ai.position.z,feet:actor.body.height,state:actor.ai.state}));},
    update(dt,player,{active=true,darkness=0,observingWorld=true,wind=null}={}) {
      elapsed+=dt;let nearest=Infinity,hunting=false,propagation={gain:1,cutoffHz:14000};
      for(const actor of actors) {
        const {ai,body,rig}=actor;actor.previous={...ai.position};actor.resetMoved();
        if(active){ai.update(dt,{player,...perception(actor,player,observingWorld)});if(!actor.moved())body.update(dt,0,0,colliders);}
        ai.position.feet=body.height;
        const distance=Math.hypot(player.x-ai.position.x,player.z-ai.position.z);if(distance<nearest)propagation=windSoundPropagation(ai.position,player,wind);nearest=Math.min(nearest,distance);hunting ||= ai.state==="hunting";
        if(ai.takeScream())audio.cry(distance,windSoundPropagation(ai.position,player,wind));
        rig.update(active?dt:0,elapsed,ai,player,(x,z)=>surface(x,z,body.height+.7));
        if(ai.dead&&!deadNotified){deadNotified=true;onDeath();}
      }
      audio.update(elapsed,1-stamina.value,hunting,nearest,active,propagation);
      const vignette=document.querySelector("#survival-vignette");
      if(vignette)vignette.style.opacity=String(active?Math.min(.6,(1-stamina.value)*.3+(hunting?Math.max(0,1-nearest/20)*.3:0)):0);
    },
    trail(){return actors.filter(actor=>actor.ai.pose>.35&&Math.hypot(actor.ai.position.x-actor.previous.x,actor.ai.position.z-actor.previous.z)>.0001).map(actor=>({...actor.ai.position,previousX:actor.previous.x,previousZ:actor.previous.z,radius:1.8,strength:1.5}));},
  };
}
