"use strict";

const canvas = document.querySelector("#game");
const screen = canvas.getContext("2d");
const width = canvas.width;
const height = canvas.height;
const hallWidth = 480;
const hallHeight = 360;
const lensX = 207;
const floorY = 268;
const pixelsPerMeter = 28;
const corridorMeters = 60;
const startingMeters = 2;
const corridorStart = -startingMeters * pixelsPerMeter;
const corridorEnd = (corridorMeters - startingMeters) * pixelsPerMeter;
const meterDisplay = document.querySelector("#meters");
const corridorDetails = Array.from({ length: Math.ceil(corridorMeters / 4) }, (_, index) => ({
  x: index * 4 * pixelsPerMeter + 28 + Math.random() * 36,
  peel: 65 + Math.random() * 85,
  length: 12 + Math.random() * 20,
}));
const overscan = 220;
const scene = document.createElement("canvas");
scene.width = hallWidth + 2 * overscan;
scene.height = hallHeight + 2 * overscan;
const ctx = scene.getContext("2d", { willReadFrequently: true });

const wallpaper = document.createElement("canvas");
wallpaper.width = 64;
wallpaper.height = 64;
const paper = wallpaper.getContext("2d");
paper.fillStyle = "#241c38";
paper.fillRect(0, 0, 64, 64);

const motif = [
  "......x......",
  ".....xxx.....",
  "..x...x...x..",
  "..xx..x..xx..",
  "...xx.x.xx...",
  "....xxxxx....",
  ".....xxx.....",
  "......x......",
  ".....x.x.....",
  "....x...x....",
];

for (let x = 0; x < 64; x += 8) {
  paper.fillStyle = x % 16 === 0 ? "#302444" : "#28203c";
  paper.fillRect(x, 0, 1, 64);
}
for (const [startX, startY] of [[9, 6], [41, 38]]) {
  for (const [y, row] of motif.entries()) {
    for (const [x, pixel] of [...row].entries()) {
      if (pixel === "x") {
        paper.fillStyle = x === 6 ? "#62466d" : "#463353";
        paper.fillRect(startX + x, startY + y, 1, 1);
        paper.fillStyle = "#17152a";
        paper.fillRect(startX + x, startY + 23 - y, 1, 1);
      }
    }
  }
}
const paperPattern = ctx.createPattern(wallpaper, "repeat");

function rect(color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function polygon(color, points) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
}

function ledge(y, bands) {
  for (const [thickness, color] of bands) {
    rect(color, -overscan, y, scene.width, thickness);
    y += thickness;
  }
}

function wrap(value, period) {
  return ((value % period) + period) % period;
}

function drawHall(travel) {
  rect("#121327", -overscan, -overscan, scene.width, scene.height);
  rect("#17172d", -overscan, 14, scene.width, 26);
  ctx.save();
  ctx.translate(-wrap(travel, 64), 42);
  rect(paperPattern, -overscan, 0, scene.width + 64, floorY - 42);
  ctx.restore();

  ledge(34, [[3, "#0e1020"], [2, "#41334d"], [3, "#272239"], [1, "#51405e"], [4, "#1b182d"]]);
  ledge(floorY - 14, [[2, "#443353"], [2, "#695575"], [5, "#30263d"], [2, "#47364f"], [3, "#171424"]]);
  rect("#11182e", -overscan, floorY, scene.width, hallHeight + overscan - floorY);

  for (let row = 0; row < 14; row++) {
    const top = floorY + row * 6 + row * row;
    const bottom = floorY + (row + 1) * 6 + (row + 1) ** 2 - 1;
    const tile = 22 + row * 5;
    const offset = wrap(travel * (1 + row * 0.085), tile * 2);
    for (let col = -16; col < 28; col++) {
      const x = col * tile + (row % 2) * tile * 0.5 - offset;
      const shade = (col + row) % 2 === 0 ? "#202d4a" : "#171f37";
      polygon(shade, [[x, top], [x + tile - 1, top], [x + tile + 1, bottom], [x - 2, bottom]]);
    }
  }

  for (const detail of corridorDetails) {
    const strip = lensX + detail.x + corridorStart - travel;
    if (strip < -overscan - 40 || strip > hallWidth + overscan) continue;
    rect("#302341", strip, 47, 1, floorY - 61);
    rect("#382b49", strip + 29, detail.peel, 2, detail.length);
    rect("#342743", strip + 31, detail.peel + detail.length - 6, 2, 16);
    polygon("#18172c", [[strip + 55, floorY - 50], [strip + 61, floorY - 47],
      [strip + 63, floorY - 28], [strip + 55, floorY - 20]]);
    rect("#493550", strip + 44, floorY - 20, 3, 3);
    rect("#251f37", strip + 33, floorY - 3, 8, 1);
  }

  drawEndWall(lensX + corridorStart - travel - 28, -1);
  drawEndWall(lensX + corridorEnd - travel + 28, 1);

  const glow = ctx.createRadialGradient(lensX, 137, 12, lensX, 137, 245);
  glow.addColorStop(0, "#7867cf36");
  glow.addColorStop(0.42, "#3f53a520");
  glow.addColorStop(1, "#06071435");
  rect(glow, -overscan, -overscan, scene.width, scene.height);
}

function drawEndWall(corner, direction) {
  if (corner < -overscan - 100 || corner > hallWidth + overscan + 100) return;
  const extent = direction < 0 ? corner + overscan : hallWidth + overscan - corner;
  if (extent <= 0) return;
  // Project the same wallpaper into the perpendicular wall, widening toward the viewer.
  for (let depth = 0; depth <= extent; depth++) {
    const x = corner + direction * depth;
    const perspective = Math.min(1, depth / 150);
    const top = 42 - perspective * 74;
    const bottom = floorY + perspective * 92;
    rect("#161528", x, -overscan, 1, bottom + overscan);
    const textureX = Math.floor(depth * 0.7) % wallpaper.width;
    const textureScale = (bottom - top) / (floorY - 42);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, top, 1, bottom - top);
    ctx.clip();
    for (let y = 0; y < floorY - 42; y += wallpaper.height) {
      ctx.drawImage(wallpaper, textureX, 0, 1, wallpaper.height,
        x, top + y * textureScale, 1, wallpaper.height * textureScale);
    }
    ctx.restore();
    rect("#080a1733", x, top, 1, bottom - top);
    rect("#4b3a5a", x, bottom - 11, 1, 2);
    rect("#2d243d", x, bottom - 9, 1, 5);
    rect("#101021", x, bottom - 4, 1, 4);
    rect("#40334f", x, top - 6, 1, 2);
    rect("#1a172d", x, top - 4, 1, 4);
  }
  rect("#101022", corner - 1, 36, 2, floorY - 36);
  rect("#574266", corner + direction * 2, 43, 1, floorY - 54);
}

function motionBlocked(direction) {
  return direction < 0 && travel <= corridorStart || direction > 0 && travel >= corridorEnd;
}

const jojo = makeJojoSprites();
const characterLayer = document.createElement("canvas");
characterLayer.width = 384;
characterLayer.height = 512;
const characterContext = characterLayer.getContext("2d", { willReadFrequently: true });
const characterCenterX = 192;
const characterGroundY = 488;
const characterSamples = new Int32Array(width * height).fill(-1);
const frameImage = screen.createImageData(width, height);
const sourcePixels = new Uint32Array(width * height);
const light = new Float32Array(width * height);
const visionRadius = width / 2 - 2;
const sampleScale = 270 / width;
const lensY = floorY - 59;
const dither = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];
const lightSteps = 10;
const palette = [
  [0, 0, 0], [6, 4, 13], [11, 7, 23], [17, 11, 34],
  [24, 16, 45], [34, 23, 58], [45, 31, 73], [56, 39, 89],
  [69, 49, 108], [84, 62, 128], [93, 81, 150], [102, 104, 174],
  [119, 135, 204], [148, 171, 233], [189, 205, 255],
];
const bluePalette = [
  [0, 0, 0], [4, 6, 15], [7, 11, 26], [11, 17, 38],
  [16, 24, 49], [23, 34, 64], [31, 45, 80], [39, 56, 96],
  [49, 68, 113], [62, 82, 132], [81, 97, 151], [102, 115, 180],
  [119, 135, 204], [148, 171, 233], [189, 205, 255],
];
const paletteCeiling = 180;
const demon = createDemonEncounter({
  enabled: false,
  triggerPosition: corridorStart + 15 * pixelsPerMeter,
  playerMaxSpeed: 125,
  sightReach: visionRadius * sampleScale * 1.58,
  groundY: floorY + 18,
});

for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const index = y * width + x;
    const dx = x + 0.5 - width / 2;
    const dy = y + 0.5 - height / 2;
    const radius = Math.hypot(dx, dy) / visionRadius;
    if (radius >= 1) continue;

    // Sample more of the hallway near the edge while keeping the lens center fixed.
    const bend = 1 + 0.58 * radius * radius;
    const sideBend = 0.78 * (dx / visionRadius) ** 2;
    const sx = Math.round(lensX + dx * bend * sampleScale) + overscan;
    const sy = Math.round(lensY + dy * (bend + sideBend) * sampleScale) + overscan;
    sourcePixels[index] = (sy * scene.width + sx) * 4;
    const characterX = Math.round(characterCenterX + (dx * bend * sampleScale) * 2);
    const characterY = Math.round(characterGroundY + (lensY + dy * (bend + sideBend) * sampleScale - floorY - 18) * 2);
    if (characterX >= 0 && characterX < characterLayer.width &&
        characterY >= 0 && characterY < characterLayer.height) {
      characterSamples[index] = (characterY * characterLayer.width + characterX) * 4;
    }
    const fade = Math.min(1, (1 - radius) / 0.5);
    const smoothFade = fade * fade * (3 - 2 * fade);
    const threshold = (dither[y % 4][x % 4] + 0.5) / 16;
    light[index] = Math.floor(smoothFade * lightSteps + threshold) / lightSteps;
  }
}

function render() {
  ctx.setTransform(1, 0, 0, 1, overscan, overscan);
  drawHall(travel);
  demon.draw(ctx, travel, lensX);
  const feet = floorY + 18;
  rect("#101021", lensX - 18, feet, 38, 2);
  rect("#101021", lensX - 12, feet + 2, 27, 2);
  const pace = Math.abs(speed);
  const runProgress = Math.max(0, (pace - walkSpeed) / (maxSpeed - walkSpeed));
  characterContext.setTransform(1, 0, 0, 1, 0, 0);
  characterContext.clearRect(0, 0, characterLayer.width, characterLayer.height);
  characterContext.setTransform(2, 0, 0, 2, characterCenterX, characterGroundY);
  jojo.draw(characterContext, 0, 0, stepPhase, pace / walkSpeed, runProgress, facing);
  const character = characterContext.getImageData(0, 0, characterLayer.width, characterLayer.height).data;
  const source = ctx.getImageData(0, 0, scene.width, scene.height).data;
  const output = frameImage.data;
  for (let i = 0; i < sourcePixels.length; i++) {
    const src = sourcePixels[i];
    const dest = i * 4;
    const exposure = light[i];
    const luma = (source[src] * 0.25 + source[src + 1] * 0.45 + source[src + 2] * 0.3) * exposure;
    const shade = Math.min(palette.length - 1, Math.round(luma / paletteCeiling * (palette.length - 1)));
    if (source[src] === source[src + 1] && source[src] === source[src + 2]) {
      const gray = Math.round(luma / 8) * 8;
      output[dest] = gray;
      output[dest + 1] = gray;
      output[dest + 2] = gray;
    } else {
      const ramp = source[src + 1] > source[src] ? bluePalette : palette;
      const [red, green, blue] = ramp[shade];
      output[dest] = red;
      output[dest + 1] = green;
      output[dest + 2] = blue;
    }
    const characterPixel = characterSamples[i];
    if (characterPixel >= 0 && character[characterPixel + 3] > 0) {
      const opacity = character[characterPixel + 3] / 255;
      const gray = Math.round(character[characterPixel] * exposure);
      output[dest] = Math.round(output[dest] * (1 - opacity) + gray * opacity);
      output[dest + 1] = Math.round(output[dest + 1] * (1 - opacity) + gray * opacity);
      output[dest + 2] = Math.round(output[dest + 2] * (1 - opacity) + gray * opacity);
    }
    output[dest + 3] = 255;
  }
  screen.putImageData(frameImage, 0, 0);
  const meters = (travel - corridorStart) / pixelsPerMeter;
  const label = meters.toFixed(1).replace(".", ",") + " / " + corridorMeters + " m";
  if (meterDisplay.value !== label) meterDisplay.value = label;
}

const walkSpeed = 42;
const maxSpeed = 125;
const acceleration = 520;
const braking = 250;
const deadZone = 9;
let speed = 0;
let targetSpeed = 0;
let facing = 1;
let travel = 0;
let stepPhase = 0;
let previousFrame = null;
let pendingFrame = null;
let drag = null;

function advance(seconds) {
  const difference = targetSpeed - speed;
  const rate = drag === null ? braking : acceleration;
  const rampTime = Math.min(seconds, Math.abs(difference) / rate);
  const nextSpeed = rampTime < seconds ? targetSpeed : speed + Math.sign(difference) * rate * rampTime;
  const distance = (speed + nextSpeed) * 0.5 * rampTime + nextSpeed * (seconds - rampTime);
  const previousTravel = travel;
  travel = Math.max(corridorStart, Math.min(corridorEnd, travel + distance));
  const moved = travel - previousTravel;
  speed = motionBlocked(Math.sign(nextSpeed)) ? 0 : nextSpeed;
  const pace = Math.abs(speed);
  if (pace > 0) facing = Math.sign(speed);
  const runProgress = Math.max(0, (pace - walkSpeed) / (maxSpeed - walkSpeed));
  const strideScale = Math.max(0.04, Math.min(1, pace / walkSpeed));
  stepPhase = (stepPhase + Math.abs(moved) / (strideLength(runProgress) * strideScale)) % 1;
}

function scheduleFrame() {
  if (pendingFrame === null && !document.hidden && (demon.active || speed !== 0 || targetSpeed !== 0 && !motionBlocked(Math.sign(targetSpeed)))) {
    pendingFrame = requestAnimationFrame(tick);
  }
}

function tick(now) {
  pendingFrame = null;
  const seconds = previousFrame === null ? 0 : Math.min(0.05, (now - previousFrame) / 1000);
  advance(seconds);
  demon.update(seconds, travel);
  previousFrame = now;
  render();
  scheduleFrame();
  if (pendingFrame === null) previousFrame = null;
}

function brake() {
  targetSpeed = 0;
  if (drag !== null) {
    speed = 0;
    render();
  }
  scheduleFrame();
}

canvas.addEventListener("pointerdown", (event) => {
  if (event.button !== 0 || drag !== null) return;
  drag = { id: event.pointerId, origin: event.clientX };
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener("pointermove", (event) => {
  if (drag === null || event.pointerId !== drag.id) return;
  const displacement = drag.origin - event.clientX;
  if (Math.abs(displacement) <= deadZone) {
    brake();
    return;
  }

  const direction = Math.sign(displacement);
  const range = Math.min(160, Math.max(64, canvas.clientWidth * 0.28));
  const amount = Math.min(1, (Math.abs(displacement) - deadZone) / (range - deadZone));
  targetSpeed = direction * maxSpeed * amount;
  if (motionBlocked(direction)) {
    speed = 0;
    facing = direction;
    render();
    return;
  }
  if (direction !== facing) {
    speed = targetSpeed;
    facing = direction;
    render();
  }
  scheduleFrame();
});

function releasePointer(event) {
  if (drag === null || event.pointerId !== drag.id) return;
  drag = null;
  brake();
}

canvas.addEventListener("pointerup", releasePointer);
canvas.addEventListener("pointercancel", releasePointer);
canvas.addEventListener("lostpointercapture", releasePointer);
canvas.addEventListener("contextmenu", (event) => event.preventDefault());

function resetDrag() {
  drag = null;
  brake();
}

window.addEventListener("blur", resetDrag);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    resetDrag();
    if (pendingFrame !== null) cancelAnimationFrame(pendingFrame);
    pendingFrame = null;
    previousFrame = null;
    speed = 0;
    render();
  } else {
    scheduleFrame();
  }
});

render();
jojo.ready.then(render);
demon.ready.then(() => {
  demon.update(0, travel);
  render();
  scheduleFrame();
});
