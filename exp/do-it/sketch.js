/* =========================================================
   Do It — sketch.js
   Generative background for SDG 5: Gender Equality.

   1. Intro: a fire burns the black screen away, bottom to top,
      and reveals a flowing field of colour blocks.
   2. End: after "Taking the mic has a cost." a second fire
      burns the page back to black. The mouse pushes it down.

   Keys: S = skip intro / screenshot, R = new colours,
         P = pause, SPACE = restart the intro.
   Shares values with quote.js and audio.js through window.SCENE.
   ========================================================= */


/* ---------- 1. Settings ---------- */
const CONFIG = {
  // fire
  burnSpeed: 2.0,         // intro fire speed (px per frame)
  act2Speed: 0.7,         // closing fire speed (CUSTOMIZE: Burn speed)
  startDelay: 20,         // black frames before the fire starts
  ignitionFrames: 90,     // frames to reach full speed
  peakSharpness: 2.4,     // how steep the fire peaks can be
  surgeChance: 0.035,     // chance per frame of a sudden flare
  burnPixel: 3,           // size of one fire pixel (px)
  burnDepth: 0.30,        // height of the hot band (share of screen height)
  edgeGlowHeight: 0.07,   // height of the red scorch above the fire
  edgeGlow: 0.9,          // strength of the scorch
  edgeFlicker: 2.5,       // how much the fire edge flickers

  // colour field
  colorSpeed: 1.0,        // how fast the colours flow (CUSTOMIZE: Background flow)
  colorWarp: 1.2,         // how liquid the shapes are
  colorBlur: 0.6,         // soft blur on the blocks (px)
  fieldScale: 7,          // block height (px)
  fieldScaleX: 4,         // block width (px)
  dashMin: 1,             // shortest dash (blocks)
  dashMax: 7,             // longest dash (blocks)
  blendZone: 0.9,         // width of the dashed edge between two colours

  // rectangles on top
  cramped: 0.5,           // 0–1 (CUSTOMIZE: Background cramped), sets the two below
  rectCount: 700,         // number of rectangles at 1920×1080
  rectSpeed: 0.6,         // drift speed
  rectOutline: 0.35,      // white outline (0 = none)

  // mouse on the closing fire
  pushRadius: 180,        // px around the mouse
  pushStrength: 40,       // px per frame the fire is pushed down
};


/* ---------- 2. State ---------- */
let S;                        // fire pixel size
let bw, bh;                   // fire buffer size (fire pixels)
let fw, fh;                   // colour buffer size (blocks)
let burnBuf, burnImg;         // fire layer
let fieldBuf, fieldImg;       // colour layer
let front;                    // burnt height of each column
let edgeRow;                  // fire edge row of each column (from the top)
let innerEdge, revealAt;      // hot inner layer + where the fire turns into colour
let glowRows, depthRows;      // scorch height + hot band height (fire pixels)
let pushAmt;                  // how hard the mouse pushes each column (0–1)
let dashLen, dashOff;         // dash length + offset of each block row
let surges = [];              // running flares
let rects = null;             // floating rectangles

let burnFrames = 0;           // frames since the fire started
let tColor = 0;               // time of the colour flow
let burnDone = false;         // intro finished (read by quote.js + audio.js)
let act2 = false;             // closing fire running
let fieldStartRow = 0;        // rows above this are still black → skipped
let comp = {};                // current random composition
let mouseOnPage = false;
let screenshotPending = false;
let skipBtn;

window.SCENE = window.SCENE || {};   // shared with quote.js + audio.js

// can the browser blur the canvas?
const FILTER_OK = typeof CanvasRenderingContext2D !== 'undefined'
  && 'filter' in CanvasRenderingContext2D.prototype;


/* ---------- 3. Colours ---------- */
// the 3 base colours (changed live in CUSTOMIZE)
let BASE_COLORS = ['#4B6EFF', '#FF1F8E', '#FFA11F'];

// fire, cool edge → hot core
const FIRE_COLS = ['#A51C0B', '#C72A08', '#FF3B08', '#FF650B',
  '#FFB928', '#FFE45C', '#FFF0B8', '#FFF8DF'].map(hexToRgb);
const SCORCH = [165, 28, 11];        // burnt red above the fire
const SCORCH_HOT = [255, 59, 8];     // brighter red, close to the fire
const BLACK = [0, 0, 0];
const HL = hexToRgb('#FFB8F4');      // pale pink highlight patches

const SEG = 64;                      // colour steps between two palette colours
let COLOR_LUT, COLOR_N;              // palette lookup table + number of colours
const OUT = [0, 0, 0];               // reused colour (no new array per block)

// 3 base colours → a longer loop of colours, mirrored so it flows both ways
function paletteFromBase() {
  const [a, b, c] = BASE_COLORS.map(hexToRgb);
  const seq = [
    scaleRgb(a, 0.27),                       // dark navy
    scaleRgb(a, 0.7),                        // dark colour 1
    a,
    lightenRgb(mixRgb(a, b, 0.4), 0.3),      // soft mixes 1 → 2
    lightenRgb(mixRgb(a, b, 0.75), 0.35),
    b,
    mixRgb(b, c, 0.33),
    mixRgb(b, c, 0.66),
    c,
  ];
  return seq.concat(seq.slice(1, -1).reverse()).map(rgbToHex);
}

function mixRgb(p, q, t) { return p.map((v, i) => v + (q[i] - v) * t); }
function scaleRgb(p, k) { return p.map((v) => v * k); }
function lightenRgb(p, t) { return p.map((v) => v + (255 - v) * t); }

function rgbToHex(p) {
  return '#' + p.map((v) => Math.round(constrain(v, 0, 255)).toString(16).padStart(2, '0')).join('');
}

function hexToRgb(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// rebuild the palette, keeping the current random order
function applyPalette() {
  let order = paletteFromBase();
  const rot = comp.rot % order.length;
  order = order.slice(rot).concat(order.slice(0, rot));
  if (comp.rev) order.reverse();
  buildColorLUT(order);
}

// fill the table with smooth steps between neighbouring colours
function buildColorLUT(order) {
  const cols = order.map(hexToRgb);
  COLOR_N = cols.length;
  COLOR_LUT = new Uint8ClampedArray(COLOR_N * SEG * 3);
  for (let i = 0; i < COLOR_N; i++) {
    const a = cols[i], b = cols[(i + 1) % COLOR_N];
    for (let s = 0; s < SEG; s++) {
      const t = s / (SEG - 1), idx = (i * SEG + s) * 3;
      for (let ch = 0; ch < 3; ch++) COLOR_LUT[idx + ch] = a[ch] + (b[ch] - a[ch]) * t;
    }
  }
}


/* ---------- 4. Noise ---------- */
// my own value noise: faster than p5 noise() for thousands of blocks per frame
const PERM = new Uint8Array(512);
const VAL = new Float32Array(256);

// new random noise for every composition
function seedNoise() {
  const p = [];
  for (let i = 0; i < 256; i++) { p.push(i); VAL[i] = Math.random(); }
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) PERM[i] = p[i & 255];
}

// smooth noise value (0–1) at x, y
function vn(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const X = xi & 255, Y = yi & 255;
  const a = VAL[PERM[X + PERM[Y]]];
  const b = VAL[PERM[X + 1 + PERM[Y]]];
  const c = VAL[PERM[X + PERM[Y + 1]]];
  const d = VAL[PERM[X + 1 + PERM[Y + 1]]];
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// 0 before e0, 1 after e1, smooth in between
function smooth01(e0, e1, x) {
  let t = (x - e0) / (e1 - e0);
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return t * t * (3 - 2 * t);
}

// random but fixed number (0–1) for a pair of integers
function hash2(x, y) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}


/* ---------- 5. Setup ---------- */
function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  newComposition();
  buildBuffers();
  createSkipButton();
  resetBurn();
  shareWithPage();
  document.addEventListener('mousemove', () => { mouseOnPage = true; });
  document.documentElement.addEventListener('mouseleave', () => { mouseOnPage = false; });
  window.SCENE.sketchReady = true;   // the start screen waits for this
}

// functions quote.js needs (text clipping + CUSTOMIZE menu)
function shareWithPage() {
  const sc = window.SCENE;
  sc.blackFromY = blackFromY;
  sc.clipPath = burnClipPath;
  sc.getColors = () => BASE_COLORS.slice();
  sc.setColor = (i, hex) => { BASE_COLORS[i] = hex; applyPalette(); };
  sc.getBurnSpeed = () => CONFIG.act2Speed;
  sc.setBurnSpeed = (v) => { CONFIG.act2Speed = v; };
  sc.getFlow = () => CONFIG.colorSpeed;
  sc.setFlow = (v) => { CONFIG.colorSpeed = v; };
  sc.getCramped = () => CONFIG.cramped;
  sc.setCramped = (v) => { CONFIG.cramped = v; applyCramped(); };
}

// random look: noise, colour order, flow angle
function newComposition() {
  seedNoise();
  comp = {
    rot: floor(random(16)),                         // where the colour loop starts
    rev: random() < 0.5,                            // colour loop direction
    angle: random(-0.45, 0.45),                     // tilt of the flow
    loops: random(4, 6),                            // how many colours are on screen
    offset: random(100),
    drift: random([-1, 1]) * random(0.2, 0.45),     // colour cycling speed + direction
    s: Array.from({ length: 12 }, () => random(1000)),   // noise offsets
  };
  applyPalette();
}

// all buffers (again on resize)
function buildBuffers() {
  [burnBuf, fieldBuf].forEach((g) => g && g.remove());
  buildBurnBuffer();
  buildFieldBuffer();
  rects = null;   // remade for the new size
}

function buildBurnBuffer() {
  S = max(1, CONFIG.burnPixel);
  bw = ceil(width / S);
  bh = ceil(height / S);
  burnBuf = makeBuffer(bw, bh);
  burnImg = burnBuf.drawingContext.createImageData(bw, bh);
  glowRows = max(4, round(height * CONFIG.edgeGlowHeight / S));
  depthRows = max(10, round(height * CONFIG.burnDepth / S));
  edgeRow = new Int32Array(bw);
  innerEdge = new Float32Array(bw);
  revealAt = new Float32Array(bw);
  pushAmt = new Float32Array(bw);
}

function buildFieldBuffer() {
  fw = ceil(width / CONFIG.fieldScaleX);
  fh = ceil(height / CONFIG.fieldScale);
  fieldBuf = makeBuffer(fw, fh);
  fieldImg = fieldBuf.drawingContext.createImageData(fw, fh);
  buildDashes();
}

function makeBuffer(w, h) {
  const g = createGraphics(w, h);
  g.pixelDensity(1);
  return g;
}

// back to a fully black screen
function resetBurn() {
  burnFrames = 0;
  burnDone = false;
  surges = [];
  showSkip();
  front = new Float32Array(bw);
  const sA = random(1000);
  for (let c = 0; c < bw; c++) {
    // start just under the screen, uneven → some spots catch fire first
    front[c] = -glowRows * 2.2 + vn(c * 0.05 + sA, 3.7) * glowRows * 1.1;
  }
}


/* ---------- 6. SKIP button ---------- */
function createSkipButton() {
  skipBtn = createButton('SKIP');
  skipBtn.addClass('skip-btn');      // style in style.css
  skipBtn.mousePressed(skipBurn);
}

function hideSkip() { if (skipBtn) skipBtn.addClass('gone'); }
function showSkip() { if (skipBtn) skipBtn.removeClass('gone'); }

// jump straight to the colours
function skipBurn() {
  burnDone = true;
  fieldStartRow = 0;
  surges = [];
  hideSkip();
  redrawIfPaused();
}


/* ---------- 7. Colour field ---------- */
// cut every block row into dashes of random length
function buildDashes() {
  dashLen = new Uint8Array(fh);
  dashOff = new Uint16Array(fh);
  for (let r = 0; r < fh; r++) {
    dashLen[r] = floor(random(CONFIG.dashMin, CONFIG.dashMax + 1));
    dashOff[r] = floor(random(64));
  }
}

// random value (0–1), the same along one dash
function dashThreshold(r, c, salt) {
  return hash2(floor((c + dashOff[r]) / dashLen[r]) + salt, r);
}

// colour every block (small image, scaled up in drawField)
function renderColorField() {
  const d = fieldImg.data, p = fieldParams();
  for (let r = fieldStartRow; r < fh; r++) {
    for (let c = 0; c < fw; c++) {
      const col = blockColor(r, c, p), i = (r * fw + c) * 4;
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
  }
  fieldBuf.drawingContext.putImageData(fieldImg, 0, 0);
}

// values that stay the same for the whole frame
function fieldParams() {
  return {
    kx: CONFIG.fieldScaleX / 320, ky: CONFIG.fieldScale / 320,
    T: tColor, s: comp.s, warp: CONFIG.colorWarp,
    ca: Math.cos(comp.angle), sa: Math.sin(comp.angle),
    shift: comp.offset + tColor * comp.drift, z: CONFIG.blendZone / 2,
  };
}

// one block: flowing noise → a palette colour (or a pink highlight)
function blockColor(r, c, p) {
  const X0 = c * p.kx, Y0 = r * p.ky, T = p.T, s = p.s;
  const X = X0 * p.ca - Y0 * p.sa, Y = X0 * p.sa + Y0 * p.ca;    // tilt the flow
  // domain warp: two slow noises bend the space like liquid
  const X2 = X + (vn(X * 1.2 + T * 0.10 + s[0], Y * 0.45 - T * 0.06) - 0.5) * p.warp * 1.8;
  const Y2 = Y + (vn(X * 0.9 - T * 0.08 + s[1], Y * 0.55 + T * 0.05) - 0.5) * p.warp;
  const hl = smooth01(0.6, 0.85, vn(X2 * 1.6 + s[4], Y2 * 1.1 - T * 0.1));
  if (hl > dashThreshold(r, c, 7919)) return HL;
  // big shapes + thin vertical streaks
  const val = vn(X2 * 2.4 + s[2], Y2 * 0.5 - T * 0.12) * 0.8
            + vn(X2 * 6.0 + s[3], Y2 * 0.8 + T * 0.09) * 0.35
            + 0.12 * Math.sin(Y2 * 2.5 + X2 * 1.5 + T * 0.4);
  return paletteColor(r, c, val * comp.loops + p.shift, p.z);
}

// inside a colour: flat. On the edge: each dash picks one of the two colours
function paletteColor(r, c, pos, z) {
  const seg = Math.floor(pos);
  const ci = smooth01(0.5 - z, 0.5 + z, pos - seg) > dashThreshold(r, c, 0) ? seg + 1 : seg;
  const li = (((ci % COLOR_N) + COLOR_N) % COLOR_N) * SEG * 3;
  OUT[0] = COLOR_LUT[li]; OUT[1] = COLOR_LUT[li + 1]; OUT[2] = COLOR_LUT[li + 2];
  return OUT;
}


/* ---------- 8. Fire edge ---------- */
// one step of the fire
function updateFront() {
  const t = burnFrames / 60;
  growFront(t);
  if (act2) pushFire();
  spreadSideways();
  if (act2) capFront();
  ageSurges();
  const edge = shapeEdge(t);
  if (!act2) trackReveal(edge.maxBottom);
  skipHiddenRows(edge.minEdge);
}

// every column burns upward at its own speed
function growFront(t) {
  const ramp = smooth01(0, CONFIG.ignitionFrames, max(0, burnFrames - CONFIG.startDelay));
  const base = ((act2 ? CONFIG.act2Speed : CONFIG.burnSpeed) / S) * ramp;
  if (ramp > 0.2 && random() < CONFIG.surgeChance) addSurge();
  for (let c = 0; c < bw; c++) front[c] += base * columnSpeed(c, t);
}

// a sudden flare → a sharp peak
function addSurge() {
  const life = random(60, 200);   // frames it lasts
  surges.push({ c: random(bw), w: random(2, 9), power: random(1.5, 4.5), age: 0, life });
}

// slow noise = uneven speed, flares = extra speed
function columnSpeed(c, t) {
  const s = comp.s;
  const n = vn(c * 0.018 + s[5], t * 0.25) * 0.65 + vn(c * 0.05 + s[6], t * 0.5) * 0.35;
  let sp = 0.15 + 3.2 * Math.pow(n, 2.5);
  for (const g of surges) {
    const dx = (c - g.c) / g.w;
    if (dx > -3 && dx < 3) sp += g.power * Math.exp(-dx * dx) * Math.sin(PI * g.age / g.life);
  }
  return sp;
}

// fire spreads sideways → V-shaped valleys (steeper under the mouse)
function spreadSideways() {
  const ms = CONFIG.peakSharpness;
  for (let c = 1; c < bw; c++) front[c] = max(front[c], front[c - 1] - ms - pushAmt[c] * 80);
  for (let c = bw - 2; c >= 0; c--) front[c] = max(front[c], front[c + 1] - ms - pushAmt[c] * 80);
}

function ageSurges() {
  surges = surges.filter((g) => ++g.age < g.life);
}

// screen edge of the fire = burnt height + flicker; also the hot layer + reveal line
function shapeEdge(t) {
  const s = comp.s, scrolled = scrollRows();
  let minEdge = bh, maxBottom = -1;
  for (let c = 0; c < bw; c++) {
    const jit = (vn(c * 0.4 + s[7], t * 3.0) - 0.5) * 2 * CONFIG.edgeFlicker
              + (vn(c * 1.3 + s[8], t * 4.0) - 0.5) * CONFIG.edgeFlicker;
    edgeRow[c] = Math.round(bh - front[c] - jit + scrolled);
    innerEdge[c] = depthRows * (0.2 + 0.3 * vn(c * 0.05 + s[9], t * 0.2)) + (vn(c * 0.6 + s[10], t * 0.8) - 0.5) * 6;
    revealAt[c] = 0.6 + 0.3 * vn(c * 0.02 + s[11], t * 0.15);
    minEdge = min(minEdge, edgeRow[c]);
    maxBottom = max(maxBottom, edgeRow[c] + depthRows * (revealAt[c] + 0.3));
  }
  return { minEdge, maxBottom };
}

// how much the intro has revealed (audio.js), and is it finished?
function trackReveal(maxBottom) {
  let sum = 0;
  for (let c = 0; c < bw; c++) sum += front[c];
  window.SCENE.revealed = constrain(sum / bw / bh, 0, 1);
  if (maxBottom < 0) { burnDone = true; hideSkip(); }   // hot band has left the top
}

// rows still under black don't need colours (keep a small blur margin)
function skipHiddenRows(minEdge) {
  const margin = ceil((CONFIG.colorBlur * 3) / CONFIG.fieldScale) + 2;
  fieldStartRow = act2 ? 0 : constrain(floor((minEdge * S) / CONFIG.fieldScale) - margin, 0, fh);
}


/* ---------- 9. Fire pixels ---------- */
// the fire uses the same blocks + dashes as the background
const BLK = {};   // block of the current fire pixel (reused, no new object per pixel)

function renderBurn() {
  burnImg.data.fill(0);
  const p = { T: burnFrames / 60, s: comp.s, fx: CONFIG.fieldScaleX / S, fy: CONFIG.fieldScale / S, z: CONFIG.blendZone / 2 };
  for (let c = 0; c < bw; c++) burnColumn(c, p);
  burnBuf.drawingContext.putImageData(burnImg, 0, 0);
}

// one column: scorch above the edge, hot band below it
function burnColumn(c, p) {
  const e = edgeRow[c], d = burnImg.data;
  const r0 = max(0, e - glowRows);
  const r1 = min(bh - 1, e + ceil(depthRows * (revealAt[c] + 0.3)));
  for (let r = r0; r <= r1; r++) {
    findBlock(c, r, p);
    const col = r < e ? scorchColor(p) : bandColor(c, p);
    if (!col) continue;
    const i = (r * bw + c) * 4;
    d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
  }
}

// the edge stays exact, but the colour is picked once per block
function findBlock(c, r, p) {
  const bc = floor(c / p.fx), br = min(fh - 1, floor(r / p.fy));
  BLK.cc = min(bw - 1, floor((bc + 0.5) * p.fx));   // block centre column
  BLK.rr = floor((br + 0.5) * p.fy);                // block centre row
  BLK.dB = BLK.rr - edgeRow[c];                     // block distance to the edge
  BLK.thr = dashThreshold(br, bc, 0);
  BLK.thr2 = dashThreshold(br, bc, 3571);
}

// above the edge: burnt red dashes, thinning out upward
function scorchColor(p) {
  const t = Math.min(1, Math.max(0, -BLK.dB / glowRows));
  const n = vn(BLK.cc * 0.09 + p.s[0], BLK.rr * 0.09 + p.T * 0.9);
  const a = Math.min(1, Math.pow(1 - t, 1.8) * CONFIG.edgeGlow * (0.55 + 0.9 * n));
  if (a <= BLK.thr) return null;
  return Math.min(1, (1 - t) * (0.4 + n)) > BLK.thr2 ? SCORCH_HOT : SCORCH;
}

// below the edge: red → yellow → cream, then dissolves into colour (intro) or black (end)
function bandColor(c, p) {
  const n = vn(BLK.cc * 0.07 + p.s[1], BLK.rr * 0.07 + p.T * 0.8);         // rising heat
  const cool = vn(BLK.cc * 0.025 + p.s[2], BLK.rr * 0.03 + p.T * 0.25);    // darker patches
  const hw = Math.max(0, BLK.dB) / depthRows + (n - 0.5) * 0.3;
  if (hw > revealAt[c] && (hw - revealAt[c]) / 0.25 > BLK.thr2) return act2 ? BLACK : null;
  let k = hw * 1.15;
  if (BLK.dB > innerEdge[c]) k += 0.2;              // jagged hotter layer
  if (cool < 0.42) k -= (0.42 - cool) * 1.3;
  k = constrain(k, 0, 1);
  const pos = k * (FIRE_COLS.length - 1), seg = Math.min(FIRE_COLS.length - 2, Math.floor(pos));
  return FIRE_COLS[smooth01(0.5 - p.z, 0.5 + p.z, pos - seg) > BLK.thr ? seg + 1 : seg];
}


/* ---------- 10. Drawing the layers ---------- */
// black → colours → rectangles → black part → fire
function composite() {
  const ctx = drawingContext;
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, width, height);
  drawField(ctx);
  drawRects(ctx);
  if (act2) drawBlackBelow(ctx);
  else if (!burnDone) drawBlackAbove(ctx);
  if (act2 && !screenshotPending) drawSilence(ctx);
  if (!burnDone || act2) drawBurn(ctx);
  ctx.restore();
}

// colour blocks scaled up sharp, plus a tiny blur
function drawField(ctx) {
  const pad = CONFIG.colorBlur * 2;   // overscan so the blur doesn't darken the edges
  ctx.imageSmoothingEnabled = false;
  if (FILTER_OK && CONFIG.colorBlur > 0) ctx.filter = `blur(${CONFIG.colorBlur}px)`;
  ctx.drawImage(fieldBuf.elt, 0, 0, fw, fh, -pad, -pad, width + pad * 2, height + pad * 2);
  ctx.filter = 'none';
}

// fire pixels, sharp (no smoothing = pixel look on purpose)
function drawBurn(ctx) {
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(burnBuf.elt, 0, 0, bw * S, bh * S);
}

// intro: black above the fire (columns with the same height drawn as one rect)
function drawBlackAbove(ctx) {
  ctx.fillStyle = '#000';
  let c = 0;
  while (c < bw) {
    const e = constrain(edgeRow[c], 0, bh);
    let c2 = c + 1;
    while (c2 < bw && constrain(edgeRow[c2], 0, bh) === e) c2++;
    if (e > 0) ctx.fillRect(c * S, 0, (c2 - c) * S, e * S);
    c = c2;
  }
}

// end: black below the fire (already burnt)
function drawBlackBelow(ctx) {
  ctx.fillStyle = '#000';
  for (let c = 0; c < bw; c++) {
    const y = max(0, blackFromY(c * S));
    if (y < height) ctx.fillRect(c * S, y, S, height - y);
  }
}

// screen y where the burnt black starts at screen x
function blackFromY(x) {
  if (!act2) return Infinity;
  const c = constrain(floor(x / S), 0, bw - 1);
  return (edgeRow[c] + depthRows * (revealAt[c] + 0.25)) * S;
}

// clip-path for the text: keep only the part the closing fire hasn't reached
function burnClipPath() {
  if (!act2) return 'none';
  const pts = ['0px 0px', `${width}px 0px`];
  for (let c = bw - 1; c >= 0; c -= 4) {
    pts.push(`${c * S}px ${constrain(edgeRow[c] * S, 0, height)}px`);
  }
  pts.push(`0px ${constrain(edgeRow[0] * S, 0, height)}px`);
  return `polygon(${pts.join(', ')})`;
}

// "Silence costs more." bottom right, only visible where the page is burnt
function drawSilence(ctx) {
  ctx.save();
  clipToBlack(ctx);
  ctx.fillStyle = '#fff';
  ctx.font = `700 ${constrain(width * 0.016, 16, 36)}px "IBM Plex Mono", "Courier New", monospace`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText('Silence costs more.', width * 0.95, height * 0.86);
  ctx.restore();
}

function clipToBlack(ctx) {
  ctx.beginPath();
  for (let c = 0; c < bw; c++) {
    const top = max(0, blackFromY(c * S));
    if (top < height) ctx.rect(c * S, top, S, height - top);
  }
  ctx.clip();
}


/* ---------- 11. Closing fire ---------- */
// quote.js sets SCENE.act2 → start once, keep burning
function syncScene() {
  if (window.SCENE.act2 && !act2) startAct2();
}

// the closing fire lives on the page, not the screen:
// rows the page is scrolled up from its very end
function scrollRows() {
  if (!act2) return 0;
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  return (maxScroll - window.scrollY) / S;
}

// light the fire at the bottom, hottest in the middle
function startAct2() {
  if (!burnDone) { burnDone = true; hideSkip(); }
  act2 = true;
  burnFrames = 0;
  surges = [];
  const below = scrollRows();          // page under the screen counts as burnt
  const hot = width / 2 / S, sA = random(1000);
  for (let c = 0; c < bw; c++) {
    const near = Math.exp(-Math.pow((c - hot) / (bw * 0.05), 2));
    front[c] = below - glowRows * 2.2 + vn(c * 0.05 + sA, 3.7) * glowRows * 1.1 + near * glowRows * 3;
  }
}

// mouse on the fire or the black → push the fire down around it
function pushFire() {
  pushAmt.fill(0);
  if (!mouseOnPage || mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  if (window.SCENE.mouseOnUI) return;                   // mouse on CUSTOMIZE
  const mc = mouseX / S, r = CONFIG.pushRadius / S;
  if (mouseY / S < edgeRow[constrain(round(mc), 0, bw - 1)] - glowRows * 2) return;   // above the fire
  const c0 = max(0, floor(mc - r * 3)), c1 = min(bw - 1, ceil(mc + r * 3));
  for (let c = c0; c <= c1; c++) {
    pushAmt[c] = Math.exp(-Math.pow((c - mc) / r, 2));
    front[c] -= (CONFIG.pushStrength / S) * pushAmt[c];
  }
}

// keep the fire between the page bottom and the page top, so pushing reacts at once
function capFront() {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const lo = -glowRows * 2.2, hi = bh + depthRows * 1.3 + glowRows * 2 + maxScroll / S;
  for (let c = 0; c < bw; c++) front[c] = constrain(front[c], lo, hi);
}


/* ---------- 12. Rectangles ---------- */
// small rectangles over the blocks, coloured by the block under them, white outline
function rectTarget() {
  return round(CONFIG.rectCount * constrain((width * height) / (1920 * 1080), 0.4, 1.5));
}

// mostly tall + thin, 15% long horizontal bars
function makeRect() {
  const sc = width / 1920, across = random() < 0.15;
  return {
    x: random(width), y: random(height),
    w: (across ? random(80, 420) : random(6, 34)) * sc,
    h: (across ? random(2, 7) : random(18, 140)) * sc,
    seed: random(1000),
    vy: random(-1, 1),          // own up / down drift
  };
}

function makeRects() {
  rects = Array.from({ length: rectTarget() }, makeRect);
}

// Background cramped: 0 = none, 0.5 = 700, 1 = 1400 and twice as fast
function applyCramped() {
  CONFIG.rectCount = round(1400 * CONFIG.cramped);
  CONFIG.rectSpeed = 1.2 * CONFIG.cramped;
  if (!rects) return;
  const n = rectTarget();
  while (rects.length < n) rects.push(makeRect());
  rects.length = n;
}

function drawRects(ctx) {
  if (!rects) makeRects();
  const d = fieldImg.data;
  ctx.save();
  ctx.lineWidth = 1;
  ctx.strokeStyle = `rgba(255, 255, 255, ${CONFIG.rectOutline})`;
  for (const r of rects) {
    moveRect(r);
    const c = constrain(floor((r.x + r.w / 2) / CONFIG.fieldScaleX), 0, fw - 1);
    const row = constrain(floor((r.y + r.h / 2) / CONFIG.fieldScale), 0, fh - 1);
    const i = (row * fw + c) * 4;
    ctx.fillStyle = `rgb(${d[i]}, ${d[i + 1]}, ${d[i + 2]})`;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    if (CONFIG.rectOutline > 0) ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
  }
  ctx.restore();
}

// drift with the flow + own speed, wrap around the screen
function moveRect(r) {
  const sp = CONFIG.rectSpeed, t = tColor;
  r.x = (r.x + (vn(r.seed, t * 0.3) - 0.5) * sp + width) % width;
  r.y = (r.y + r.vy * 0.15 * sp + (vn(r.seed + 50, t * 0.3) - 0.5) * sp + height) % height;
}


/* ---------- 13. Main loop ---------- */
function draw() {
  tColor += (1 / 60) * CONFIG.colorSpeed;
  syncScene();
  if (!burnDone || act2) stepBurn();
  else fieldStartRow = 0;
  renderColorField();               // always moving, even under the black
  if (!burnDone || act2) renderBurn();
  composite();
  if (screenshotPending) saveScreenshot();
}

// one frame without "Silence costs more." (the page text is not on the canvas)
function saveScreenshot() {
  screenshotPending = false;
  saveCanvas('Do_It_AW', 'png');
}

// slow computer → a few fire steps per frame, so the burn takes the same time everywhere
function stepBurn() {
  if (!window.SCENE.started) return;    // wait for CLICK TO START
  const steps = constrain(round(deltaTime / 16.7), 1, 4);
  for (let i = 0; i < steps && (!burnDone || act2); i++) {
    burnFrames++;
    updateFront();
  }
}


/* ---------- 14. Keys + resize ---------- */
function keyPressed() {
  const typing = document.activeElement && document.activeElement.tagName === 'INPUT';
  if (typing || !window.SCENE.started) return;   // typing a HEX code, or before CLICK TO START
  const k = key.toLowerCase();
  if (k === ' ') { resetBurn(); redrawIfPaused(); return false; }   // false = page doesn't scroll
  if (k === 'r') newLook();
  if (k === 's') { if (burnDone) screenshotPending = true; else skipBurn(); }
  if (k === 'p') { if (isLooping()) noLoop(); else loop(); }
}

// R: new colours (during the intro the fire restarts too)
function newLook() {
  newComposition();
  if (!burnDone) resetBurn();
  redrawIfPaused();
}

function redrawIfPaused() {
  if (!isLooping()) redraw();
}

// keep the burn progress: stretch the old front onto the new width
function windowResized() {
  const oldFront = front, oldBw = bw, oldBh = bh;
  resizeCanvas(windowWidth, windowHeight);
  buildBuffers();
  front = new Float32Array(bw);
  for (let c = 0; c < bw; c++) {
    const x = (c / max(1, bw - 1)) * (oldBw - 1);
    const i0 = floor(x), i1 = min(oldBw - 1, i0 + 1);
    front[c] = (oldFront[i0] + (oldFront[i1] - oldFront[i0]) * (x - i0)) * (bh / oldBh);
  }
  redrawIfPaused();
}