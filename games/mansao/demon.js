"use strict";

const demonLimbs = [
  { kind: "arm", side: -1, offset: 0, origin: [-48, -111], contact: [-80, -66], lengths: [78, 87], bend: -1 },
  { kind: "arm", side: 1, offset: 0.5, origin: [-27, -103], contact: [68, -106], lengths: [82, 94], bend: 1 },
  { kind: "leg", side: -1, offset: 0.5, origin: [4, -40], contact: [-62, 0], lengths: [86, 100], bend: -1 },
  { kind: "leg", side: 1, offset: 0, origin: [18, -33], contact: [75, 0], lengths: [82, 106], bend: -1 },
];

function demonJoint(root, tip, firstLength, secondLength, bend) {
  const dx = tip.x - root.x, dy = tip.y - root.y;
  const length = Math.max(0.1, Math.hypot(dx, dy));
  const reach = Math.min(length, firstLength + secondLength - 0.1);
  const along = (firstLength ** 2 - secondLength ** 2 + reach ** 2) / (2 * reach);
  const height = Math.sqrt(Math.max(0, firstLength ** 2 - along ** 2));
  return {
    x: root.x + dx / length * along - dy / length * height * bend,
    y: root.y + dy / length * along + dx / length * height * bend,
  };
}

function createDemonEncounter({ triggerPosition, playerMaxSpeed, sightReach, groundY, enabled = true }) {
  let state = "dormant";
  let position = 0;
  let age = 0;
  let phase = 0;
  let opacity = 0;
  const leftExtent = 162;
  const torsoOffset = -38;
  const safeDistance = 180;
  const retreatSpeed = playerMaxSpeed * 1.65 + 12;
  const contacts = demonLimbs.map(() => ({ cycle: -1, x: 0, y: 0 }));
  let pose = null;

  function updatePose() {
    const compression = Math.sin(phase * Math.PI * 4 - 0.3) * 3;
    const shoulderTilt = Math.sin(age * 2.3) * 2;
    const joints = demonLimbs.map((limb, index) => {
      const cycle = phase + limb.offset;
      const step = Math.floor(cycle);
      const progress = cycle - step;
      const grip = contacts[index];
      if (grip.cycle !== step) {
        grip.cycle = step;
        grip.x = position + limb.contact[0];
        grip.y = groundY + limb.contact[1];
      }
      const planted = progress < 0.64;
      let tip;
      if (planted) {
        tip = { x: grip.x, y: grip.y };
      } else {
        const t = (progress - 0.64) / 0.36;
        const smooth = t * t * (3 - 2 * t);
        const nextX = position + limb.contact[0];
        tip = {
          x: grip.x + (nextX - grip.x) * smooth,
          y: grip.y - Math.sin(Math.PI * t) ** 2 * (limb.kind === "arm" ? 24 : 16),
        };
      }
      const root = {
        x: position + torsoOffset + limb.origin[0],
        y: groundY + limb.origin[1] + compression + (limb.kind === "arm" ? shoulderTilt : 0),
      };
      return {
        ...limb, root, tip, planted,
        joint: demonJoint(root, tip, ...limb.lengths, limb.bend),
      };
    });
    pose = { compression, shoulderTilt, joints };
  }

  function path(context, points, fill) {
    context.fillStyle = fill;
    context.beginPath();
    points.forEach(([x,y]) => context.lineTo(x,y));
    context.closePath();
    context.fill();
  }

  function bone(context, from, to, width, endWidth) {
    const dx = to.x - from.x, dy = to.y - from.y;
    const length = Math.max(0.01, Math.hypot(dx,dy));
    const nx = -dy / length, ny = dx / length;
    path(context, [
      [from.x+nx*width,from.y+ny*width], [to.x+nx*endWidth,to.y+ny*endWidth],
      [to.x-nx*endWidth,to.y-ny*endWidth], [from.x-nx*width,from.y-ny*width],
    ], "#241c30");
    context.strokeStyle = "#81728d";
    context.lineWidth = 1.1;
    context.beginPath();
    context.moveTo(from.x+nx*width*.65,from.y+ny*width*.65);
    context.lineTo(to.x+nx*endWidth*.6,to.y+ny*endWidth*.6);
    context.stroke();
    context.fillStyle = "#494052";
    context.beginPath();
    context.ellipse(from.x,from.y,width*.85,width*.7,0,0,Math.PI*2);
    context.fill();
  }

  function fingers(context, limb) {
    const spread = limb.kind === "arm" ? 1 : 0.55;
    const direction = limb.side;
    for (let finger = 0; finger < 4; finger++) {
      const start = { x: limb.tip.x + finger * 1.1, y: limb.tip.y };
      const joint = { x: start.x + direction * (8 + finger*2), y: start.y - (7-finger*3)*spread };
      const end = { x: joint.x + direction * (8 + finger), y: limb.tip.y + (finger-1.5)*spread*3 };
      bone(context,start,joint,1.5,0.9);
      bone(context,joint,end,0.9,0.25);
    }
  }

  function limb(context, model, far) {
    context.save();
    if (far) context.globalAlpha *= 0.7;
    if (model.planted && model.kind === "arm") {
      context.fillStyle = "#08071299";
      context.beginPath();
      context.ellipse(model.tip.x,model.tip.y+1,12,4,0,0,Math.PI*2);
      context.fill();
    }
    bone(context,model.root,model.joint,model.kind === "arm" ? 5 : 7,3.5);
    bone(context,model.joint,model.tip,3.3,1.8);
    fingers(context,model);
    context.restore();
  }

  function torso(context) {
    context.save();
    context.translate(position+torsoOffset,groundY+pose.compression);
    const skin = context.createLinearGradient(-55,-135,20,-40);
    skin.addColorStop(0,"#73647d");
    skin.addColorStop(.25,"#302539");
    skin.addColorStop(1,"#15101d");
    context.fillStyle = skin;
    context.beginPath();
    context.moveTo(26,-26);
    context.bezierCurveTo(-5,-19,-20,-44,-30,-69);
    context.bezierCurveTo(-48,-86,-65,-103,-58,-118);
    context.bezierCurveTo(-51,-136,-22,-117,-13,-100);
    context.bezierCurveTo(-2,-80,1,-52,26,-26);
    context.fill();
    context.strokeStyle="#15121b";
    context.lineWidth=6;
    context.beginPath();
    context.moveTo(20,-33);
    context.bezierCurveTo(-24,-42,-13,-112,-52,-123);
    context.stroke();
    for(let rib=0;rib<10;rib++){
      const t=rib/9;
      const x=-49+Math.sin(t*1.4)*37;
      const y=-120+t*72;
      context.strokeStyle=rib%2 ? "#96829f" : "#594862";
      context.lineWidth=1.6;
      context.beginPath();
      context.moveTo(x-5,y-3);
      context.quadraticCurveTo(x+10,y-1,x+12,y+9);
      context.stroke();
    }
    // Bent neck and the needle-shaped head move independently of the ribcage.
    const nod = Math.sin(age*1.9)*0.055 + Math.sin(phase*Math.PI*2)*0.025;
    bone(context,{x:-48,y:-119},{x:-84,y:-133},8,7);
    context.translate(-87,-134+pose.shoulderTilt);
    context.rotate(-0.18+nod);
    path(context,[[-15,-7],[-11,-28],[30,-101],[7,-30],[13,-11],[9,8],[-3,15],[-16,6]],"#08080e");
    path(context,[[-11,-12],[-8,-29],[25,-91],[4,-28],[7,-15]],"#28232d");
    path(context,[[-9,-15],[-7,-31],[20,-79],[0,-28],[0,-14]],"#49414c");
    context.fillStyle="#8b838c";
    context.beginPath();
    context.ellipse(-1,0,12,14,.1,0,Math.PI*2);
    context.fill();
    path(context,[[-13,-9],[-7,-13],[-9,1],[-4,11],[-10,9],[-15,2]],"#4b434f");
    context.fillStyle="#05050b";
    context.beginPath();
    context.ellipse(-5,-2,3.5,4,-.2,0,Math.PI*2);
    context.ellipse(5,-1,3,3.5,.15,0,Math.PI*2);
    context.fill();
    context.fillStyle="#17111c";
    context.fillRect(-3,7,6,1);
    context.restore();
  }

  return {
    ready: Promise.resolve(),
    get state() { return state; },
    get position() { return position; },
    get pose() { return pose; },
    get curseActive() { return state !== "dormant"; },
    get active() { return state !== "dormant" && state !== "gone"; },

    update(seconds, playerPosition) {
      if (!enabled || state === "gone") return;
      if (state === "dormant") {
        if (playerPosition < triggerPosition) return;
        position = playerPosition + 225;
        state = "revealing";
      }
      age += seconds;
      opacity = Math.min(1, age / 0.65);
      if (state === "revealing" && opacity >= 1) state = "watching";
      if (state !== "retreating" && position-playerPosition <= safeDistance+4) {
        state = "retreating";
      }
      const movement = (state === "retreating" ? retreatSpeed : -6) * seconds;
      position += movement;
      if (state === "retreating") position = Math.max(position,playerPosition+safeDistance);
      phase += (0.28 + Math.abs(movement)/(Math.max(seconds,0.001)*105)) * seconds;
      updatePose();
      if (position-playerPosition-leftExtent > sightReach && age>0.65) state="gone";
    },

    draw(context, playerPosition, playerScreenX) {
      if (state==="dormant" || state==="gone" || pose===null) return;
      context.save();
      context.globalAlpha=opacity;
      context.translate(playerScreenX-playerPosition,0);
      limb(context,pose.joints[1],true);
      limb(context,pose.joints[2],true);
      torso(context);
      limb(context,pose.joints[3],false);
      limb(context,pose.joints[0],false);
      context.restore();
    },
  };
}
