const MIRROR_GAP = 90;
const LIGHT_SPEED = 120;
const MIRROR_WIDTH = 36;

const speedInput = document.getElementById("speed");
const speedOut = document.getElementById("speedOut");
const platformTicksEl = document.getElementById("platformTicks");
const trainTicksEl = document.getElementById("trainTicks");
const ratioEl = document.getElementById("ratio");
const platformCanvas = document.getElementById("platformCanvas");
const trainCanvas = document.getElementById("trainCanvas");

let speed = 0.6;
let platformPhase = 0;
let trainPhase = 0;
let trainX = 0;
let platformTicks = 0;
let trainTicks = 0;
let trail = [];

const css = getComputedStyle(document.documentElement);
const LIGHT = css.getPropertyValue("--light").trim();
const TRAIL = css.getPropertyValue("--trail").trim();
const MIRROR = css.getPropertyValue("--mirror").trim();

function setupCanvas(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const rect = { width: canvas.offsetWidth, height: canvas.offsetHeight };
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w: rect.width, h: rect.height };
}
let platform = setupCanvas(platformCanvas);
let train = setupCanvas(trainCanvas);
window.addEventListener("resize", () => {
  platform = setupCanvas(platformCanvas);
  train = setupCanvas(trainCanvas);
  trail = [];
});

function lightHeight(phase) {
  return phase < 0.5 ? phase * 2 * MIRROR_GAP : (1 - phase) * 2 * MIRROR_GAP;
}

function drawClock(ctx, x, bottomY, phase) {
  const topY = bottomY - MIRROR_GAP;
  ctx.strokeStyle = MIRROR;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - MIRROR_WIDTH / 2, topY);    ctx.lineTo(x + MIRROR_WIDTH / 2, topY);
  ctx.moveTo(x - MIRROR_WIDTH / 2, bottomY); ctx.lineTo(x + MIRROR_WIDTH / 2, bottomY);
  ctx.stroke();

  const y = bottomY - 1.5 - lightHeight(phase) * (MIRROR_GAP - 3) / MIRROR_GAP; // light reaches the mirror surface
  ctx.fillStyle = LIGHT;
  ctx.beginPath();
  ctx.save(); ctx.rect(x - 20, topY + 1.5, 40, MIRROR_GAP - 3); ctx.clip(); ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); // clip: light never draws past the mirrors
  ctx.fill();
  ctx.restore(); return y;
}

function drawPlatform() {
  const { ctx, w, h } = platform;
  ctx.clearRect(0, 0, w, h);
  const bottomY = h / 2 + MIRROR_GAP / 2;
  const x = w / 2;

  ctx.strokeStyle = TRAIL;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, bottomY);
  ctx.lineTo(x, bottomY - MIRROR_GAP);
  ctx.stroke();

  drawClock(ctx, x, bottomY, platformPhase);
}

function drawTrain() {
  const { ctx, w, h } = train;
  ctx.clearRect(0, 0, w, h);
  const bottomY = h / 2 + MIRROR_GAP / 2 - 8;

  if (trail.length > 1) {
    ctx.strokeStyle = TRAIL;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(trail[0].x, trail[0].y);
    for (const p of trail) ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }

  const y = drawClock(ctx, trainX, bottomY, trainPhase);

  ctx.fillStyle = "#e8432e";
  roundRect(ctx, trainX - 24, bottomY + 7, 48, 16, 4);
  ctx.fillStyle = "#1b1c1e";
  ctx.font = "bold 11px Courier New, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("train", trainX, bottomY + 15);

  trail.push({ x: trainX, y });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.fill();
}

let lastTime = null;
function frame(time) {
  if (lastTime === null) lastTime = time;
  const dt = Math.min((time - lastTime) / 1000, 0.05);
  lastTime = time;

  const tickTime = (2 * MIRROR_GAP) / LIGHT_SPEED;
  const slowDown = Math.sqrt(1 - speed * speed);

  platformPhase += dt / tickTime;
  if (platformPhase >= 1) { platformPhase -= 1; platformTicks++; }

  trainPhase += (dt / tickTime) * slowDown;
  if (trainPhase >= 1) { trainPhase -= 1; trainTicks++; }

  trainX += speed * LIGHT_SPEED * dt;
  if (trainX > train.w + MIRROR_WIDTH) {
    trainX = -MIRROR_WIDTH;
    trail = [];
  }

  drawPlatform();
  drawTrain();
  platformTicksEl.textContent = platformTicks;
  trainTicksEl.textContent = trainTicks;

  requestAnimationFrame(frame);
}

function updateSpeed() {
  speed = speedInput.value / 100;
  speedOut.textContent = speedInput.value + "% of light";
  ratioEl.textContent = Math.round(Math.sqrt(1 - speed * speed) * 100) + "%";
  trail = [];
}
speedInput.addEventListener("input", updateSpeed);

document.getElementById("reset").addEventListener("click", () => {
  platformTicks = 0;
  trainTicks = 0;
  platformPhase = 0;
  trainPhase = 0;
  trail = [];
});

updateSpeed();
trainX = 20;
requestAnimationFrame(frame);
