import * as THREE from "./vendor/three.module.js";

export function createTerminalInteraction(camera, gazebo, onChange=()=>{}) {
  let phase="idle",time=0,relative=false;
  const startPosition=new THREE.Vector3(),startRotation=new THREE.Quaternion();
  const exitPosition=new THREE.Vector3(),exitRotation=new THREE.Quaternion();
  const center=new THREE.Vector3(),normal=new THREE.Vector3(),target=new THREE.Vector3();
  const orientation=new THREE.Quaternion(),raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
  const plane=new THREE.Plane(),hit=new THREE.Vector3();
  const display=gazebo?.display;
  function desktopPoint(){return {x:(gazebo.cursor.position.x+.58)/1.16*1024,y:(.36-gazebo.cursor.position.y)/.72*640};}
  function clampCursor(x,y) {
    // Last screen pixel remains addressable; everything beyond the hotspot is
    // clipped by the cursor material, exactly like a desktop screen boundary.
    const halfPixel=.72/640/2;
    const bounds=gazebo.apps?.cursorBounds;
    const bottom=bounds ? .36-bounds.maxY/640*.72 : -.36+halfPixel;
    gazebo.cursor.position.set(THREE.MathUtils.clamp(x,-.58+halfPixel,.58-halfPixel),
      THREE.MathUtils.clamp(y,bottom,.36-halfPixel),0);
    if(phase==="focused"){const p=desktopPoint();gazebo.apps?.move(p.x,p.y);}
  }
  function setPhase(value){phase=value;time=0;gazebo?.apps?.setViewed?.(value==="focused");onChange(value!=="idle");}
  function focusPose() {
    display.updateWorldMatrix(true,false);
    display.getWorldPosition(center);display.getWorldQuaternion(orientation);
    normal.set(0,0,1).applyQuaternion(orientation);
    const tangent=Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
    const distance=Math.max(.72/(2*tangent*.90),1.16/(2*tangent*camera.aspect*.92));
    target.copy(center).addScaledVector(normal,distance);
  }
  return {
    get locked(){return phase!=="idle";},
    get phase(){return phase;},
    tryEnter() {
      if(!display||phase!=="idle")return false;
      camera.updateMatrixWorld(true);display.updateWorldMatrix(true,false);
      raycaster.setFromCamera(new THREE.Vector2(0,0),camera);
      const hits=raycaster.intersectObject(display,false);
      if(!hits.length||hits[0].distance>2.6)return false;
      startPosition.copy(camera.position);startRotation.copy(camera.quaternion);
      gazebo.terminal.userData.focused=true;
      relative=false;clampCursor(0,0);pointer.set(0,0);setPhase("entering");return true;
    },
    exit() {
      if(phase==="idle"||phase==="leaving")return;
      // Capture the displayed view, not the physical body position restored
      // after rendering. This also makes cancelling the approach continuous.
      exitPosition.copy(target);exitRotation.copy(orientation);
      if(phase==="entering") {
        const t=THREE.MathUtils.smoothstep(Math.min(1,time/.55),0,1);
        exitPosition.lerpVectors(startPosition,target,t);
        exitRotation.slerpQuaternions(startRotation,orientation,t);
      }
      gazebo.apps?.cancel();gazebo.cursor.visible=false;setPhase("leaving");
    },
    moveCursor(clientX,clientY,width,height) {
      relative=false;pointer.set(clientX/width*2-1,1-clientY/height*2);
      if(phase==="focused") {
        const extent=target.distanceTo(center)*Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
        clampCursor(pointer.x*extent*camera.aspect,pointer.y*extent);
      }
    },
    contextMenu(){if(phase==="focused"){const p=desktopPoint();return gazebo.apps?.context?.(p.x,p.y);}return false;},
    pointerDown(){if(phase==="focused"){const p=desktopPoint();gazebo.apps?.down(p.x,p.y);}},
    pointerUp(){if(phase==="focused")gazebo.apps?.up();},
    cancelDrag(){gazebo?.apps?.cancel();},
    moveRelative(dx,dy,viewportHeight) {
      relative=true;
      const units=2*target.distanceTo(center)*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))/viewportHeight;
      clampCursor(gazebo.cursor.position.x+dx*units,gazebo.cursor.position.y-dy*units);
    },
    apply(seconds) {
      if(phase==="idle")return;
      time+=seconds;
      if(phase==="leaving") {
        const t=THREE.MathUtils.smoothstep(Math.min(1,time/.4),0,1);
        camera.position.lerpVectors(exitPosition,startPosition,t);
        camera.quaternion.slerpQuaternions(exitRotation,startRotation,t);
        if(t===1){gazebo.terminal.userData.focused=false;setPhase("idle");}
      } else {
        focusPose();
        const t=phase==="focused"?1:THREE.MathUtils.smoothstep(Math.min(1,time/.55),0,1);
        camera.position.lerpVectors(startPosition,target,t);
        camera.quaternion.slerpQuaternions(startRotation,orientation,t);
        if(t===1&&phase!=="focused")setPhase("focused");
        camera.updateMatrixWorld(true);
        raycaster.setFromCamera(pointer,camera);
        plane.setFromNormalAndCoplanarPoint(normal,center);
        if(!relative && raycaster.ray.intersectPlane(plane,hit)) {
          display.worldToLocal(hit);
          clampCursor(hit.x,hit.y);
        }
        gazebo.cursor.visible=phase==="focused";
      }
      camera.updateMatrixWorld(true);
    },
  };
}
