import { footprintContact, moveWithCollisions, surfaceHeightAt, surfaceBottomAt } from "./world-motion.js";

export const BODY = Object.freeze({ radius: .32, height: 1.65, step: .201, gravity: 15.5, jumpSpeed: 5.5 });
const EPSILON=1e-6;

export function findSupport(position, feet, colliders) {
  let top=0;
  for(const wall of colliders) {
    // The whole foot disk supports the body. Using just its center caused the
    // player to fall while still intersecting the side of the circular deck.
    const surface=surfaceHeightAt(wall,position);
    if(surface<=feet+EPSILON && surface>top && footprintContact(position,wall).depth>=-EPSILON)top=surface;
  }
  return top;
}

export function createCharacterController(position, initialHeight=0) {
  let height=initialHeight,verticalSpeed=0,grounded=true;
  let groundHeight=initialHeight,stepOffset=0,landingOffset=0,landingSpeed=0;
  let jumpBuffer=0,coyote=.08;
  function land(speed) {
    grounded=true;verticalSpeed=0;coyote=.08;
    landingSpeed-=Math.min(1.8,speed*.25);
  }
  return {
    request(){jumpBuffer=.10;},
    climbTo(feet){height=groundHeight=feet;grounded=false;verticalSpeed=0;jumpBuffer=coyote=0;stepOffset=landingOffset=landingSpeed=0;},
    leaveClimb(jump=false){grounded=false;verticalSpeed=jump?BODY.jumpSpeed:0;jumpBuffer=coyote=0;},
    cancel(){jumpBuffer=0;coyote=grounded?.08:0;},
    get height(){return height;},
    get grounded(){return grounded;},
    get groundHeight(){return groundHeight;},
    get verticalSpeed(){return verticalSpeed;},
    get cameraOffset(){return stepOffset+landingOffset;},
    update(seconds,dx=0,dz=0,colliders=[]) {
      if(seconds<=0)return;
      const count=Math.max(1,Math.ceil(seconds/(1/120)),Math.ceil(Math.hypot(dx,dz)/.08));
      const dt=seconds/count;
      for(let i=0;i<count;i++) {
        let support=findSupport(position,height,colliders);
        if(grounded && height-support>BODY.step)grounded=false;
        coyote=grounded?.08:Math.max(0,coyote-dt);
        if(jumpBuffer>0 && (grounded||coyote>0)) {
          grounded=false;verticalSpeed=BODY.jumpSpeed;jumpBuffer=0;coyote=0;
        }
        jumpBuffer=Math.max(0,jumpBuffer-dt);
        const beforeStep=height;
        height=moveWithCollisions(position,dx/count,dz/count,colliders,height,grounded?BODY.step:0);
        if(height>beforeStep)stepOffset-=height-beforeStep;
        support=findSupport(position,height,colliders);
        if(grounded) {
          if(height-support<=BODY.step+EPSILON) {
            stepOffset+=height-support;
            height=support;verticalSpeed=0;
          } else grounded=false;
        }
        if(!grounded) {
          const previous=height;
          let next=height+verticalSpeed*dt-.5*BODY.gravity*dt*dt;
          verticalSpeed-=BODY.gravity*dt;
          if(next>previous) {
            for(const wall of colliders) {
              if(footprintContact(position,wall).depth<=EPSILON)continue;
              const ceiling=surfaceBottomAt(wall,position)-BODY.height;
              if(previous<=ceiling+EPSILON && next>=ceiling) {
                next=Math.min(next,ceiling);verticalSpeed=Math.min(0,verticalSpeed);
              }
            }
          } else {
            // Sweep down through every top surface: landing cannot tunnel
            // through a thin tread, even during a long render frame.
            let floor=0;
            for(const wall of colliders) {
              const surface=surfaceHeightAt(wall,position);
              if(surface<=previous+EPSILON && surface>=next-EPSILON && footprintContact(position,wall).depth>=-EPSILON)floor=Math.max(floor,surface);
            }
            if(next<=floor) {next=floor;land(Math.abs(verticalSpeed));}
          }
          height=next;
        }
        groundHeight=findSupport(position,height,colliders);
        // Camera-only stair smoothing never alters physical feet or feeds a
        // change of ground height into a fall/landing as a teleporting offset.
        stepOffset*=Math.exp(-18*dt);
        landingSpeed+=(-95*landingOffset-17*landingSpeed)*dt;
        landingOffset+=landingSpeed*dt;
      }
    },
  };
}
