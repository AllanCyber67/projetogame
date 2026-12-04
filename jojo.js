"use strict";

const spriteScale = 0.52;

function strideLength(runBlend) {
  return 36 + 20 * runBlend;
}

function soleHeight(angle) {
  return Math.max(-8 * Math.sin(angle), 18 * Math.sin(angle)) + 12 * Math.cos(angle);
}

function gaitPose(phase, pace, runProgress) {
  const strength = Math.min(1, Math.max(0, pace));
  const run = Math.min(1, Math.max(0, runProgress));
  const stance = 0.64 - 0.26 * run;
  const reach = strideLength(run) * stance * strength / (2 * spriteScale);
  const lift = strength * (17 + run * 37);
  const heelAngle = -0.16 * strength * (1 - 0.6 * run);
  const toeAngle = 0.32 * strength;
  const wave = phase * Math.PI * 4;
  const hipRise = strength * (
    (1 - run) * 1.6 * Math.cos(wave) +
    run * (3.5 * Math.sin(wave - 0.2) - 1)
  );

  function foot(cycle, offset) {
    const p = ((cycle % 1) + 1) % 1;
    if (p < stance) {
      const support = p / stance;
      const heel = Math.max(0, 1 - support / 0.22);
      const toe = Math.max(0, (support - 0.76) / 0.24);
      const angle = heelAngle * heel * heel * (3 - 2 * heel) + toeAngle * toe * toe * (3 - 2 * toe);
      return {
        x: offset + reach * (1 - 2 * support),
        y: -soleHeight(angle),
        angle,
        planted: true,
      };
    }

    const swing = (p - stance) / (1 - stance);
    const squared = swing * swing;
    const cubed = squared * swing;
    // Matching endpoint velocities prevents a jerk at lift-off and touchdown.
    const tangent = -2 * reach * (1 - stance) / stance;
    const x = (2 * cubed - 3 * squared + 1) * -reach +
      (cubed - 2 * squared + swing) * tangent +
      (-2 * cubed + 3 * squared) * reach +
      (cubed - squared) * tangent;
    const arch = Math.sin(swing * Math.PI) ** 2;
    const ease = squared * (3 - 2 * swing);
    const angle = toeAngle * (1 - ease) + heelAngle * ease - arch * (0.25 + 0.7 * run);
    const ankleHeight = soleHeight(toeAngle) * (1 - ease) + soleHeight(heelAngle) * ease;
    return {
      x: offset + x,
      y: -ankleHeight - arch * lift,
      angle,
      planted: false,
    };
  }

  return {
    near: foot(phase, 3),
    far: foot(phase + 0.5, -5),
    hipY: -111 + strength * 3 + hipRise + run * 6,
    strength,
    run,
  };
}

function makeJojoSprites() {
  const image = new Image();
  const portrait = document.createElement("canvas");
  portrait.width = 256;
  portrait.height = 114;
  const ready = new Promise((resolve, reject) => {
    image.onload = () => {
      const art = portrait.getContext("2d");
      art.drawImage(image, 0, 0, 256, 114, 0, 0, 256, 114);
      const pixels = art.getImageData(0, 0, 256, 114);
      for (let p = 0; p < pixels.data.length; p += 4) {
        const gray = pixels.data[p];
        const shade = gray > 155 ? 180 : gray > 100 ? 135 : gray;
        pixels.data[p] = shade;
        pixels.data[p + 1] = shade;
        pixels.data[p + 2] = shade;
      }
      art.putImageData(pixels, 0, 0);
      resolve();
    };
    image.onerror = () => reject(new Error("Não foi possível carregar a personagem."));
  });
  image.src = "assets/jojo-rig.png";
  function shoe(context, foot, far) {
    context.save();
    context.beginPath();
    context.rect(-100, -4, 200, 8);
    context.clip();
    if (far) context.filter = "brightness(0.7)";
    context.translate(foot.x, foot.y);
    context.rotate(foot.angle);
    context.drawImage(image, 416, 144, 30, 20, -10, -7, 30, 20);
    context.restore();
  }

  function mantle(context, phase, pose) {
    const cycle = phase * Math.PI * 2;
    const ripple = Math.sin(cycle - 0.8) * pose.strength;
    const bend = pose.strength * (1.8 + pose.run * 9.5) *
      (0.5 + 0.5 * Math.sin(cycle * 2 - 0.4));
    const trail = -38 - pose.run * 16 + ripple * 1.5;
    const lean = pose.run * 0.08;
    const bob = pose.strength * Math.sin(cycle * 2) * 1.2;

    function path(commands) {
      context.beginPath();
      for (const [command, ...points] of commands) {
        const mapped = [];
        for (let i = 0; i < points.length; i += 2) {
          const x = points[i], y = points[i + 1];
          mapped.push(x - lean * y, y + bob * Math.max(0, -y / 187));
        }
        if (command === "M") context.moveTo(...mapped);
        if (command === "L") context.lineTo(...mapped);
        if (command === "C") context.bezierCurveTo(...mapped);
        if (command === "Q") context.quadraticCurveTo(...mapped);
      }
      context.closePath();
    }
    function fold(color, commands) {
      context.fillStyle = color;
      path(commands);
      context.fill();
    }

    const outline = [
      ["M",-10,-188],
      ["C",-2,-193,8,-191,16,-181],
      ["C",23,-174,24,-152,23,-128],
      ["C",21,-106,24+bend,-85,25+bend,-65],
      ["C",27+bend,-44,28,-18,29,-4],
      ["Q",29,-1,23,0],
      ["C",10,1,-10,-1,-23,0],
      ["C",-31,1,trail+3,1,trail-4,0],
      ["Q",trail-5,-2,trail,-4],
      ["C",-29-pose.run*9,-28,-30-pose.run*4,-60,-30,-88],
      ["C",-31,-114,-29-pose.run*3,-140,-25,-163],
      ["C",-23,-177,-18,-183,-10,-188],
    ];
    const cloth = context.createLinearGradient(-35, 0, 35, 0);
    cloth.addColorStop(0, "#181818");
    cloth.addColorStop(0.3, "#2b2b2b");
    cloth.addColorStop(0.65, "#222222");
    cloth.addColorStop(1, "#181818");
    context.fillStyle = cloth;
    path(outline);
    context.fill();
    context.strokeStyle = "#101010";
    context.lineWidth = 1.3;
    context.stroke();
    context.save();
    path(outline);
    context.clip();

    // Broad ribbons follow the weight of the fabric and taper into the hem.
    fold("#323232", [
      ["M",-17,-173],["C",-23,-153,-21,-125,-24,-101],
      ["C",-25,-78,-27-pose.run*3,-41,trail+8,-3],
      ["Q",trail+13,0,trail+15,-1],
      ["C",-20-pose.run*5,-38,-18,-77,-18,-108],
      ["C",-18,-139,-14,-156,-12,-173],
      ["Q",-14,-175,-17,-173],
    ]);
    fold("#171717", [
      ["M",-11,-176],["C",-10,-147,-15,-123,-13,-99],
      ["C",-12,-72,-16+ripple,-28,-11,0],
      ["L",-4,0],["C",-10,-35,-5,-71,-6,-106],
      ["C",-7,-136,-5,-156,-5,-176],
    ]);
    fold("#303030", [
      ["M",1,-178],["C",3,-149,-1,-126,-2,-99],
      ["C",-3,-64,ripple,-31,3,-1],
      ["Q",6,1,8,-1],
      ["C",4,-31,4,-62,5,-95],
      ["C",6,-125,9,-153,6,-178],
    ]);
    fold("#161616", [
      ["M",12,-169],["C",11,-137,9,-113,12,-90],
      ["C",15,-65,15,-27,18,-1],
      ["L",24,-1],["C",20,-36,21,-59,18,-87],
      ["C",14,-114,17,-143,16,-167],
    ]);
    // The front fold follows a soft arc instead of a sharp knee-shaped corner.
    fold("#2e2e2e", [
      ["M",19,-113],
      ["C",18,-94,24+bend,-81,24+bend,-63],
      ["C",25+bend,-42,24,-20,25,-3],
      ["L",21,-2],
      ["C",19,-25,21+bend*.5,-42,19+bend*.5,-62],
      ["C",18+bend*.5,-83,15,-94,16,-112],
    ]);
    fold("#383838", [
      ["M",trail+3,-3],["C",-30,-3,-19,-4,-11,-3],
      ["C",-17,0,-28,0,trail+1,0],
    ]);
    context.restore();

    // The collar wraps over the lower neck, with a continuous shoulder line.
    fold("#161616", [
      ["M",-15,-180],["Q",-14,-188,-5,-191],
      ["Q",4,-195,12,-188],["Q",16,-183,18,-177],
      ["Q",10,-174,4,-178],["Q",-5,-184,-15,-180],
    ]);
    fold("#3a3a3a", [
      ["M",-11,-184],["Q",-5,-190,1,-190],
      ["Q",8,-188,11,-183],["Q",5,-182,0,-185],
      ["Q",-5,-187,-11,-184],
    ]);
    fold("#232323", [
      ["M",8,-187],["Q",11,-189,13,-185],
      ["L",15,-180],["Q",11,-179,7,-182],
    ]);
  }

  function face(context, phase, pose) {
    const lean = pose.run * 0.08;
    const bob = pose.strength * Math.sin(phase * Math.PI * 4) * 1.2;
    context.save();
    context.translate(lean * 185, bob);
    context.fillStyle = "#878787";
    context.beginPath();
    context.moveTo(1, -199);
    context.lineTo(12, -197);
    context.lineTo(12, -185);
    context.lineTo(5, -181);
    context.lineTo(-2, -187);
    context.closePath();
    context.fill();
    context.drawImage(portrait, -128, -300);
    context.restore();
  }

  return {
    ready,
    draw(context, x, y, phase, pace, runProgress, facing) {
      if (!image.complete || !image.naturalWidth) return;
      const pose = gaitPose(phase, pace, runProgress);
      context.save();
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";
      context.translate(x, y);
      context.scale(facing * spriteScale, spriteScale);
      shoe(context, pose.far, true);
      shoe(context, pose.near, false);
      face(context, phase, pose);
      mantle(context, phase, pose);
      context.restore();
    },
  };
}
