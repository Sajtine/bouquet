const video = document.getElementById("bouquet");
const hint = document.getElementById("hint");
const INTRO_SECONDS = 4; // after the first play, repeat only the part after the intro

let flashing = false; // true while a short message is on screen

// ---------- ASCII 3D gift box ----------
const canvas = document.getElementById("box");
const ctx = canvas.getContext("2d");
let opened = false;   // the bouquet is showing
let openedAt = null;  // when the box was tapped
let finished = false; // the box is gone, only the video is left

// seconds after the tap
const EMERGE_AT = 0.8;  // the bouquet starts coming out
const RISE_FOR = 3.2;   // how long it takes to reach full size
const DROP_AT = 2.2;    // the box starts sliding away
const DONE_AT = EMERGE_AT + RISE_FOR + 0.2;

const clamp01 = v => Math.max(0, Math.min(1, v));
const smooth = v => { v = clamp01(v); return v * v * (3 - 2 * v); };

const PAPER = [226, 150, 164], RIBBON = [196, 22, 62], GOLD = [255, 204, 112], INSIDE = [255, 214, 150], BOW = [236, 40, 86];
const WORDS = new Map([[PAPER, "foryou\u2661"], [RIBBON, "ribbon"], [GOLD, "=+*+"], [INSIDE, ".:*+'"], [BOW, "love"]]);

// points are [x, y, z, nx, ny, nz, color, letterIndex]
const body = [], lid = [];
const STEP = 0.035;
function add(list, x, y, z, nx, ny, nz, color) {
  list.push([x, y, z, nx, ny, nz, color, Math.round((x + z) / 0.07) + Math.round(y / 0.11) * 3 + 600]);
}
function block(list, half, y0, y1, hasTop) {
  for (let a = -half; a <= half + 1e-6; a += STEP) {
    for (let y = y0; y <= y1 + 1e-6; y += STEP) {
      const edge = Math.abs(a) > half - 0.05 || y > y1 - 0.05 || y < y0 + 0.05;
      const color = Math.abs(a) < 0.17 ? RIBBON : edge ? GOLD : PAPER;
      add(list, a, y, half, 0, 0, 1, color);
      add(list, a, y, -half, 0, 0, -1, color);
      add(list, half, y, a, 1, 0, 0, color);
      add(list, -half, y, a, -1, 0, 0, color);
    }
    for (let z = -half; z <= half + 1e-6; z += STEP) {
      const cross = Math.abs(a) < 0.17 || Math.abs(z) < 0.17;
      if (hasTop) add(list, a, y1, z, 0, 1, 0, cross ? RIBBON : PAPER);
      else add(list, a, y1 - 0.06, z, 0, 1, 0, INSIDE); // glowing inside, seen once the lid lifts
    }
  }
}
block(body, 1.0, -1.0, 0.45, false);
block(lid, 1.09, 0.45, 0.8, true);
// bow: two upright loops facing the viewer, two tails and a knot
const turnX = Math.cos(0.62), turnZ = Math.sin(0.62);
for (let t = 0; t <= Math.PI * 2; t += 0.025) {
  for (let band = 0.66; band <= 1.001; band += 0.045) {
    for (const side of [-1, 1]) {
      const along = 0.48 - 0.48 * Math.cos(t) * band, up = 0.3 * Math.sin(t) * band;
      const u = side * (along + 0.04), y = 0.95 + up + along * 0.32;
      add(lid, u * turnX, y, u * turnZ, -0.3 * turnZ, 0.55 + 0.45 * Math.sin(t), 0.75, BOW);
    }
  }
}
for (let t = 0; t <= 1; t += 0.02) {
  for (let w = -0.11; w <= 0.11; w += 0.03) {
    for (const side of [-1, 1]) add(lid, side * (0.1 + 0.6 * t) + w, 0.83, 0.15 + 0.85 * t, 0, 1, 0.2, RIBBON);
  }
}
for (let a = 0; a < Math.PI * 2; a += 0.15) {
  for (let b = 0.1; b < Math.PI; b += 0.15) {
    const nx = Math.sin(b) * Math.cos(a), ny = Math.cos(b), nz = Math.sin(b) * Math.sin(a);
    add(lid, 0.19 * nx, 0.97 + 0.17 * ny, 0.19 * nz, nx, ny, nz, BOW);
  }
}

let W = 0, H = 0, cell = 8, cols = 0, rows = 0, depth, owner;
function resize() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = W * ratio; canvas.height = H * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  cell = Math.max(4, Math.min(W, H * 0.62) / 80);
  cols = Math.ceil(W / cell); rows = Math.ceil(H / cell);
  depth = new Float32Array(cols * rows);
  owner = new Array(cols * rows);
}
window.addEventListener("resize", resize);
resize();

function draw(now) {
  if (finished && now - openedAt > (DONE_AT + 1) * 1000) return;
  requestAnimationFrame(draw);
  const time = now / 1000;
  let t = openedAt === null ? 0 : (now - openedAt) / 1000;
  if (t >= EMERGE_AT && !opened) { opened = true; video.currentTime = 0; start(); }
  // on a slow connection, wait at the open box until the video has a picture
  if (opened && !finished && video.readyState < 2) {
    openedAt = now - EMERGE_AT * 1000;
    t = EMERGE_AT;
    hint.textContent = "Loading...";
  }
  const shake = openedAt !== null && t < 0.5 ? 0.09 * Math.sin(t * 55) * Math.sin(Math.PI * t / 0.5) : 0;
  const lift = smooth((t - 0.45) / 1.2);
  const rise = smooth((t - EMERGE_AT) / RISE_FOR);
  const drop = smooth((t - DROP_AT) / 1.8);
  const lidAlpha = 1 - smooth((t - 1.0) / 0.8);
  const sway = openedAt === null ? 1 : 1 - smooth(t / 0.5); // turn to face front
  const yaw = 0.62 + 0.3 * Math.sin(time * 0.7) * sway + shake;
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(0.5), sp = Math.sin(0.5);
  const size = Math.min(W * 0.27, H * 0.17);
  const floatY = openedAt === null ? Math.sin(time * 1.8) * size * 0.05 : 0;

  depth.fill(-1e9);
  owner.fill(null);
  function project(point, isLid) {
    let [x, y, z, nx, ny, nz] = point;
    if (isLid && lift > 0) { // the lid flips back and flies up
      const a = -1.3 * lift, c = Math.cos(a), s = Math.sin(a);
      [y, z] = [(y - 0.6) * c - z * s + 0.6, (y - 0.6) * s + z * c];
      [ny, nz] = [ny * c - nz * s, ny * s + nz * c];
      y += 1.9 * lift; z -= 0.8 * lift;
    }
    const rx = x * cy + z * sy, rz = z * cy - x * sy;
    const nrx = nx * cy + nz * sy, nrz = nz * cy - nx * sy;
    const ry = y * cp - rz * sp, dz = y * sp + rz * cp;
    const nry = ny * cp - nrz * sp, ndz = ny * sp + nrz * cp;
    const zoom = 6 / (6 - dz);
    const i = Math.floor((W / 2 + rx * size * zoom) / cell);
    const j = Math.floor((H * 0.52 + floatY + drop * H * 0.7 - ry * size * zoom) / cell);
    if (i < 0 || j < 0 || i >= cols || j >= rows) return;
    const k = j * cols + i;
    if (dz <= depth[k]) return;
    depth[k] = dz;
    const light = 0.42 + 0.68 * Math.abs(-0.45 * nrx + 0.6 * nry + 0.65 * ndz);
    // the glow inside dims as the flowers come out of it
    const inside = (0.5 + lift) * (1 - 0.85 * smooth((t - EMERGE_AT + 0.1) / 0.6));
    owner[k] = [point[6], point[6] === INSIDE ? inside : light, point[7], isLid];
  }
  for (const point of body) project(point, false);
  for (const point of lid) project(point, true);

  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W / 2, H * 0.5, 0, W / 2, H * 0.5, size * (2.2 + 2 * lift));
  const warmth = 1 - smooth((t - 2.5) / 1.4);
  glow.addColorStop(0, `rgba(190, 60, 90, ${(0.22 + 0.4 * lift) * warmth})`);
  glow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  ctx.font = `bold ${cell * 1.45}px Consolas, Menlo, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  paintCells(false, 1 - smooth((t - 3.0) / 0.9)); // box
  paintCells(true, lidAlpha);                     // lid and bow
  if (opened && video.readyState >= 2) paintBouquet(rise, drop, t, size, cy, sy, cp, sp);
  // sparkles burst out of the open box
  if (t > 0.6) {
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffe6c0";
    for (let n = 0; n < 60; n++) {
      const age = t - 0.6 - (n % 7) * 0.06;
      if (age <= 0 || age > 1.6) continue;
      const angle = -Math.PI / 2 + Math.sin(n * 12.9) * 1.2, speed = size * (1 + Math.abs(Math.sin(n * 78.2)) * 1.6);
      ctx.globalAlpha = 1 - age / 1.6;
      ctx.fillText("*+\u2661."[n % 4], W / 2 + Math.cos(angle) * speed * age, H * 0.48 + Math.sin(angle) * speed * age + size * 0.5 * age * age);
    }
    ctx.globalAlpha = 1;
  }

  if (!finished && t >= DONE_AT) { // the bouquet is now exactly where the video element is
    finished = true;
    canvas.classList.add("gone");
    hint.textContent = video.paused ? "Tap to open \u2661" : "";
  }
}

function paintCells(wantLid, alpha) {
  if (alpha <= 0) return;
  ctx.globalAlpha = alpha;
  for (let k = 0; k < owner.length; k++) {
    if (!owner[k] || owner[k][3] !== wantLid) continue;
    const [color, light, letter] = owner[k];
    const x = (k % cols + 0.5) * cell, y = (Math.floor(k / cols) + 0.5) * cell;
    const rgb = color.map(v => Math.min(255, Math.round(v * light)));
    ctx.fillStyle = `rgba(${rgb}, 0.42)`; // soft block behind each letter keeps the shape solid
    ctx.fillRect(x - cell / 2, y - cell / 2, cell + 0.5, cell + 0.5);
    ctx.fillStyle = `rgb(${rgb})`;
    const word = WORDS.get(color);
    ctx.fillText(word[letter % word.length], x, y);
  }
  ctx.globalAlpha = 1;
}

// Draws the video growing out of the box. Everything below the box's front rim is cut off,
// so the stems really look like they are inside it.
function paintBouquet(rise, drop, t, size, cy, sy, cp, sp) {
  const rim = [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([x, z]) => {
    const rx = x * cy + z * sy, rz = z * cy - x * sy;
    const ry = 0.45 * cp - rz * sp, dz = 0.45 * sp + rz * cp;
    const zoom = 6 / (6 - dz);
    return [W / 2 + rx * size * zoom, H * 0.52 + drop * H * 0.7 - ry * size * zoom];
  });
  const left = rim.reduce((a, b) => (b[0] < a[0] ? b : a));
  const right = rim.reduce((a, b) => (b[0] > a[0] ? b : a));
  const front = rim.reduce((a, b) => (b[1] > a[1] ? b : a));

  // where the video element shows it at the end
  const vw = video.videoWidth, vh = video.videoHeight;
  const full = Math.min(W / vw, H / vh);
  const endBottom = (H - vh * full) / 2 + vh * full * 0.92; // where the stems end
  const startBottom = H * 0.52 + size * 0.75;               // deep inside the box
  const scale = full * (0.22 + 0.78 * rise);
  const bottom = startBottom + (endBottom - startBottom) * rise;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(W, 0);
  ctx.lineTo(W, right[1]);
  ctx.lineTo(...right);
  ctx.lineTo(...front);
  ctx.lineTo(...left);
  ctx.lineTo(0, left[1]);
  ctx.closePath();
  ctx.clip();
  ctx.globalCompositeOperation = "lighten"; // the black around the flowers stays see-through
  ctx.globalAlpha = smooth((t - EMERGE_AT) / 0.5);
  ctx.drawImage(video, W / 2 - (vw * scale) / 2, bottom - vh * scale * 0.92, vw * scale, vh * scale);
  ctx.restore();
}
requestAnimationFrame(draw);

function openBox() {
  if (openedAt !== null) return;
  openedAt = performance.now();
  hint.textContent = "";
  // start and stop once inside the tap, so every phone lets the video play afterwards
  video.play().then(() => { if (!opened) video.pause(); }).catch(() => {});
}

function start() {
  video.play().then(() => { if (!flashing) hint.textContent = ""; }).catch(() => {
    // some phones (for example in battery saver) wait for a tap
    if (video.paused) hint.textContent = "Tap to open \u2661";
  });
}
video.addEventListener("playing", () => { if (opened && !flashing) hint.textContent = ""; });
video.addEventListener("waiting", () => { if (opened && !flashing) hint.textContent = "Loading..."; });
video.addEventListener("error", () => hint.textContent = "Could not load bouquet.mp4");
video.addEventListener("ended", () => { video.currentTime = INTRO_SECONDS; start(); });

// tap: pause or play, double-tap: replay from the beginning
let lastTap = -1000, flashTimer;
function flash(message) {
  clearTimeout(flashTimer);
  flashing = true;
  hint.textContent = message;
  flashTimer = setTimeout(() => { flashing = false; hint.textContent = ""; }, 1200);
}
function toggle() {
  clearTimeout(flashTimer);
  flashing = false;
  if (video.paused) { start(); }
  else { video.pause(); hint.textContent = "Paused (tap to resume)"; }
}
function replay() {
  video.currentTime = 0;
  start();
  flash("Replaying...");
}
document.addEventListener("pointerup", () => {
  if (openedAt === null) { openBox(); return; }
  if (!finished) return; // let the bouquet come out first
  const now = performance.now();
  if (now - lastTap < 300) { replay(); lastTap = -1000; }
  else { toggle(); lastTap = now; }
});
document.addEventListener("keydown", e => {
  if (!finished) {
    if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); openBox(); }
    return;
  }
  if (e.code === "Space") { e.preventDefault(); toggle(); }
  else if (e.key === "r" || e.key === "R") { replay(); }
});
