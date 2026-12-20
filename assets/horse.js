/* ============================================================================================================
   The code horse: a real-time 3D horse, drawn in characters.

   What is kept from the original Three.js + AsciiEffect setup
   - a Three.js scene, a narrow 4.5° perspective camera (almost orthographic, so the horse keeps its proportions),
     MeshNormalMaterial as the only shading, and the clipping-plane reveal (the horse "grows" in from the ground);
   - AsciiEffect's way of turning the picture into text: render the scene small, read the pixels back, take each
     sample's brightness (0.3 R + 0.59 G + 0.11 B) and pick a character from the same ramp ' .:-=+*1#%@0$!*';
   - a coarser ASCII resolution on phones.
   What is different
   - no random STL and no turning on the spot: the horse is built here from solids on a skeleton of joints
     (front: elbow, knee, fetlock; hind: hip, stifle, hock, fetlock; neck, head, a four-link tail) and it is the
     joints that move. The camera never moves and the horse always faces right, side on;
   - the characters are drawn onto one canvas in the site's own typeface instead of AsciiEffect's table of text
     (which rebuilds the DOM every frame and needs a monospaced Courier), so the page keeps its fonts and the
     cost per frame stays small;
   - four states: resting (lying down), standing up once after the first load, galloping at a pace set by how
     fast the Surf Index is being scrolled, and slowing back to a stand when the scroll stops.
   The page talks to this module through HZ (in index.html): layout, mount, wake, feed.
   ============================================================================================================ */
import * as THREE from './vendor/three.module.js';

const HZ = window.HZ, ENV = HZ.env;
const G = new Proxy({}, {get: (_, k) => ENV.G[k]});          /* the page grid (units, centre), always current */

const DEG = Math.PI / 180;
const RAMP = ' .:-=+*1#%@0$!*';                       /* the original effect's characters, lightest first */
const SS = 2;                                         /* samples per cell on each axis */
const M = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- the horse: shared geometry and one material, solids hung on joints ----------
   Units: about one body length (point of shoulder to point of buttock); the horse faces +x, +y is up and the
   ground is y = 0. A joint's rotation.z swings what hangs from it: positive brings a hoof forward. */
const mat = new THREE.MeshNormalMaterial();
const SPHERE = new THREE.SphereGeometry(1, 24, 16);
const geos = [SPHERE];
const joint = (p, x, y, z = 0) => { const j = new THREE.Group(); j.position.set(x, y, z); p.add(j); return j; };
const mark = (p, x, y) => { const o = new THREE.Object3D(); o.position.set(x, y, 0); p.add(o); return o; };
function ell(p, x, y, rx, ry, rz, rot = 0){
  const m = new THREE.Mesh(SPHERE, mat); m.position.set(x, y, 0); m.scale.set(rx, ry, rz); m.rotation.z = rot; p.add(m); return m;
}
/* a tapered segment hanging from its joint along local -y; zs flattens it side to side */
function seg(p, len, r1, r2, zs = 1){
  const g = new THREE.CylinderGeometry(r1, r2, len, 16, 1); g.translate(0, -len / 2, 0); geos.push(g);
  const m = new THREE.Mesh(g, mat); m.scale.z = zs; p.add(m); return m;
}

const scene = new THREE.Scene();
const root = new THREE.Group(); scene.add(root);
const body = joint(root, 0, .74);
/* torso: barrel, chest and shoulder, hindquarters, withers, croup, the front of the chest */
ell(body, 0, -.01, .44, .22, .2);
ell(body, .3, 0, .24, .25, .19);
ell(body, -.32, .02, .26, .24, .21);
ell(body, .2, .15, .2, .1, .11, -.2);
ell(body, -.3, .14, .22, .11, .17, .08);
ell(body, .33, -.11, .12, .15, .17);
ell(body, .44, .02, .1, .16, .15, .4);
const groundMarks = [mark(body, 0, -.23), mark(body, .3, -.24), mark(body, -.36, -.23), mark(body, -.5, -.16)];

/* neck and head */
const neck = joint(body, .36, .1);
ell(neck, .06, -.02, .17, .2, .13);
ell(neck, .27, 0, .2, .13, .095);
ell(neck, .47, 0, .12, .1, .075);
for (let i = 0; i < 6; i++) ell(neck, .04 + i * .09, .17 - i * .016, .075, .035, .03, -.1);   /* mane */
const head = joint(neck, .55, 0);
ell(head, .06, 0, .1, .09, .08);
ell(head, .1, -.045, .12, .095, .085);
const face = joint(head, .1, .01); face.rotation.z = Math.PI / 2; seg(face, .32, .075, .05, .8);
ell(head, .43, -.01, .07, .06, .055);
{
  const g = new THREE.ConeGeometry(.028, .1, 10); g.translate(0, .05, 0); geos.push(g);
  for (const z of [-.04, .04]){ const e = new THREE.Mesh(g, mat); e.position.set(.01, .08, z); e.rotation.z = .5; head.add(e); }
}

/* tail: a dock and three links of hair */
const tail = [joint(body, -.54, .13)];
ell(tail[0], 0, -.03, .05, .07, .045); seg(tail[0], .14, .045, .04, .7);
[[.14, .045, .07], [.17, .07, .065], [.17, .065, .02]].forEach(([l, r1, r2], i) => {
  const j = joint(tail[i], 0, i ? -[.14, .17, .17][i - 1] : -.14); seg(j, l, r1, r2, .45); tail.push(j);
});

/* legs */
function hoof(fet, len){
  const j = joint(fet, 0, -len);
  const g = new THREE.CylinderGeometry(.034, .048, .06, 16, 1); g.translate(0, -.03, 0); geos.push(g);
  j.add(new THREE.Mesh(g, mat));
  return {j, marks:[mark(j, 0, -.06), mark(j, .035, -.06)]};
}
function frontLeg(z){
  const elbow = joint(body, .3, -.17, z);
  ell(elbow, 0, -.05, .075, .11, .065); seg(elbow, .25, .06, .04, .85);
  const knee = joint(elbow, 0, -.25); ell(knee, 0, 0, .045, .045, .04); seg(knee, .18, .033, .03, .8);
  const fet = joint(knee, 0, -.18); ell(fet, 0, -.005, .038, .04, .035); seg(fet, .085, .03, .028, .85);
  const h = hoof(fet, .085);
  return {js:[elbow, knee, fet], hoof:h.j, feet:h.marks, folds:[mark(knee, 0, -.04), mark(fet, 0, -.04)]};
}
function hindLeg(z){
  const hip = joint(body, -.3, .01, z);
  ell(hip, .02, -.12, .13, .18, .1); seg(hip, .28, .09, .06, .9);
  const stifle = joint(hip, 0, -.28); ell(stifle, -.01, -.07, .075, .11, .06); seg(stifle, .24, .06, .035, .8);
  const hock = joint(stifle, 0, -.24); ell(hock, -.02, .01, .05, .05, .04); seg(hock, .17, .034, .03, .8);
  const fet = joint(hock, 0, -.17); ell(fet, 0, -.005, .038, .04, .035); seg(fet, .085, .03, .028, .85);
  const h = hoof(fet, .085);
  return {js:[hip, stifle, hock, fet], hoof:h.j, feet:h.marks, folds:[mark(stifle, 0, -.05), mark(hock, -.03, -.02), mark(fet, 0, -.04)]};
}
/* the horse's right side faces the camera (+z): far = left legs, near = right legs */
const FL = frontLeg(-.12), FR = frontLeg(.12), HL = hindLeg(-.13), HR = hindLeg(.13);

/* ---------- poses ----------
   q = [pitch, neck, head, tail,  FL a k f,  FR a k f,  HL t g h f,  HR t g h f]  in degrees.
   pitch: nose up is positive. neck: above the horizontal; head: its direction, both in the body's frame.
   tail: lifted back from hanging. Front legs: forearm from vertical (a), knee (k, folds back), fetlock (f).
   Hind legs: thigh (t), stifle (g, folds back), hock (h, folds forward), fetlock (f). */
const STAND = [0, 50, -58, 30,   2, 0, 32,   -2, 0, 34,   33, -65, 30, 32,   30, -62, 30, 34];
const LIE   = [2, 28, -40, 8,   -75, -160, -30,   -72, -158, -28,   45, -125, 160, -15,   42, -122, 158, -12];
/* getting up, in the order a horse does it: the head comes up, one foreleg then the other reaches out in front,
   the forehand rises onto straight forelegs (sitting), the hind legs push the hindquarters up, and it settles */
const NOD   = [2, 55, -50, 10,  -75, -160, -30,   -72, -158, -28,   45, -125, 160, -15,   42, -122, 158, -12];
const REACH = [5, 60, -55, 10,  -75, -160, -30,    55, -5, 15,      45, -125, 160, -15,   42, -122, 158, -12];
const BOTH  = [9, 58, -60, 10,   45, -5, 15,       50, -5, 15,      45, -125, 160, -15,   42, -122, 158, -12];
const SIT   = [26, 32, -82, 6,  -18, 0, 30,      -22, 0, 30,       52, -128, 155, -10,   48, -126, 152, -10];
const PUSH  = [7, 46, -64, 14,   -5, 0, 32,       -7, 0, 32,       40, -88, 62, 20,      36, -84, 60, 22];
const WAKE = [[0, LIE], [.16, NOD], [.32, REACH], [.46, BOTH], [.66, SIT], [.84, PUSH], [1, STAND]];
const WAKE_MS = 4200;

const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const ease = t => t * t * (3 - 2 * t);
function wakePose(t){
  for (let i = 1; i < WAKE.length; i++) if (t <= WAKE[i][0]){
    const [t0, a] = WAKE[i - 1], [t1, b] = WAKE[i];
    return lerp(a, b, ease((t - t0) / (t1 - t0)));
  }
  return STAND.slice();
}

/* ---------- the gallop ----------
   A transverse (four-beat) gallop on the right lead, as in Muybridge's sequences: left hind, right hind,
   left fore, right fore strike in turn, then a moment of suspension with all four legs gathered under the body.
   Each leg follows its own curve through one stride (0 = hoof strike), offset by its place in the footfall order.
   Front: reach and strike, the fetlock sinks under the weight, push off behind, the knee folds the hoof up
   towards the elbow, the forearm swings forward and the leg unfolds into the next reach.
   Hind: strike well under the belly, sweep back, push off fully extended behind, fold at stifle and hock and
   swing forward tucked, then reach. */
const FRONT_KEYS = [
  [0, 22, 0, 10], [.10, 8, 0, 35], [.18, -8, 0, 45], [.28, -28, -2, 30], [.36, -32, -40, -10],
  [.46, -10, -105, -50], [.58, 25, -120, -40], [.70, 55, -70, -10], [.82, 50, -15, 10], [.92, 35, 0, 10]
];
const HIND_KEYS = [
  [0, 60, -60, 30, 10], [.12, 48, -62, 40, 35], [.22, 30, -55, 38, 45], [.32, -5, -40, 15, 30],
  [.40, -8, -60, 35, -10], [.52, 10, -100, 85, -45], [.66, 45, -110, 100, -40], [.80, 65, -85, 75, -10], [.92, 65, -65, 45, 5]
];
const STANCE = {f:.32, h:.36};
const OFF = {HL:0, HR:.10, FL:.34, FR:.44};
const fr = x => x - Math.floor(x);
/* a closed Catmull-Rom curve through the keys, so the stride loops with no corner */
function cyc(keys, p){
  const n = keys.length;
  let i = n - 1;
  for (let k = 1; k < n; k++) if (keys[k][0] > p){ i = k - 1; break; }
  const j = (i + 1) % n, p0 = keys[i][0], p1 = j ? keys[j][0] : 1;
  const u = (p - p0) / (p1 - p0), A = keys[(i - 1 + n) % n], B = keys[i], C = keys[j], D = keys[(i + 2) % n];
  const out = [];
  for (let c = 1; c < B.length; c++){
    const a = A[c], b = B[c], cc = C[c], d = D[c];
    out.push(.5 * (2 * b + (-a + cc) * u + (2 * a - 5 * b + 4 * cc - d) * u * u + (-a + 3 * b - 3 * cc + d) * u * u * u));
  }
  return out;
}
const TAU = Math.PI * 2;
function gallop(c){
  const cs = k => Math.cos(TAU * (c - k));
  return [
    5 * cs(.15),                        /* the forehand rises while the hind legs carry it, dips as the fore legs land */
    36 + 7 * cs(.6),                    /* the neck counters the pitch, so the head travels level */
    -42 + 5 * cs(.65),
    55 + 8 * Math.sin(TAU * (c - .3)),
    ...cyc(FRONT_KEYS, fr(c - OFF.FL)), ...cyc(FRONT_KEYS, fr(c - OFF.FR)),
    ...cyc(HIND_KEYS, fr(c - OFF.HL)), ...cyc(HIND_KEYS, fr(c - OFF.HR))
  ];
}

/* ---------- posing ---------- */
function apply(q, t, run, breathe){
  body.rotation.z = q[0] * DEG;
  neck.rotation.z = q[1] * DEG;
  head.rotation.z = (q[2] - q[1]) * DEG;
  /* tail: the dock lifts, the hair droops after it and ripples a little when running */
  tail[0].rotation.z = -q[3] * DEG;
  for (let i = 1; i < tail.length; i++)
    tail[i].rotation.z = (19 - run * 14) * DEG + run * .16 * Math.sin(t * 9 - i * 1.1) + .03 * Math.sin(t * .9 - i);
  const front = (L, o) => {
    L.js[0].rotation.z = q[o] * DEG; L.js[1].rotation.z = q[o + 1] * DEG; L.js[2].rotation.z = q[o + 2] * DEG;
    L.hoof.rotation.z = -q[o + 2] * .45 * DEG;
  };
  const hind = (L, o) => {
    for (let k = 0; k < 4; k++) L.js[k].rotation.z = q[o + k] * DEG;
    L.hoof.rotation.z = -q[o + 3] * .45 * DEG;
  };
  front(FL, 4); front(FR, 7); hind(HL, 10); hind(HR, 14);
  body.scale.y = 1 + breathe;
}
const V = new THREE.Vector3();
const lowest = list => { let m = Infinity; for (const o of list) m = Math.min(m, o.getWorldPosition(V).y); return m; };
const ALL = [...groundMarks, ...[FL, FR, HL, HR].flatMap(L => [...L.feet, ...L.folds])];

/* ---------- rendering: the scene drawn small, read back and set in characters ---------- */
const cv = document.createElement('canvas'); cv.id = 'horse'; cv.setAttribute('aria-hidden', 'true');
const g = cv.getContext('2d');
const renderer = new THREE.WebGLRenderer({antialias:false, alpha:true, powerPreference:"low-power"});
renderer.localClippingEnabled = true;
renderer.setClearColor(0x000000, 0);
const camera = new THREE.PerspectiveCamera(4.5, 1, 1, 1000);
const reveal = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);          /* keeps what is below the plane's height */
let rt = null, buf = null, rnd = null;

const L = {S:0, ox:0, gy:0, bx:0, by:0, cols:0, rows:0, cw:7, ch:10, dpr:1};
function layout(){
  const vw = innerWidth, H = G.rows * G.u, mob = vw <= 820;
  L.dpr = Math.min(2, devicePixelRatio || 1);
  /* one cell is one character: the phone's ASCII is coarser, like the original's 0.25 against 0.2 */
  L.cw = mob ? 5 : 7; L.ch = mob ? 7 : 10;
  L.S = Math.min(vw * .9 / 2.6, H * .62 / 1.75);
  L.gy = H - G.u * 4; L.ox = G.cx;
  /* the box the horse can ever reach, from the streaming tail to the reaching nose, from the ground to the
     ears of the rising horse: it never crops and the horse never changes size or place */
  L.bx = Math.floor((L.ox - 1.3 * L.S) / L.cw) * L.cw;
  L.by = Math.floor((L.gy - 1.8 * L.S) / L.ch) * L.ch;
  L.cols = Math.ceil(2.65 * L.S / L.cw);
  L.rows = Math.ceil((L.gy + .06 * L.S - L.by) / L.ch);
  const w = L.cols * SS, h = L.rows * SS;
  if (!rt || rt.width !== w || rt.height !== h){
    if (rt) rt.dispose();
    rt = new THREE.WebGLRenderTarget(w, h, {depthBuffer:true});
    buf = new Uint8Array(w * h * 4);
    rnd = Float32Array.from({length:L.cols * L.rows + 997}, () => Math.random());
  }
  /* the camera looks straight at the side of the horse and frames exactly that box, one unit = S pixels */
  const W = L.cols * L.cw, Hh = L.rows * L.ch;
  camera.aspect = W / Hh;
  const half = Hh / 2 / L.S, D = half / Math.tan(camera.fov / 2 * DEG);
  camera.position.set((L.bx + W / 2 - L.ox) / L.S, (L.gy - (L.by + Hh / 2)) / L.S, D);
  camera.near = D - 3; camera.far = D + 3;
  camera.updateProjectionMatrix();
  cv.width = Math.round(vw * L.dpr); cv.height = Math.round(innerHeight * L.dpr);
  dirty = true;
}

let tick = 0;
function draw(){
  renderer.setRenderTarget(rt);
  renderer.clear();
  renderer.render(scene, camera);
  renderer.readRenderTargetPixels(rt, 0, 0, rt.width, rt.height, buf);
  renderer.setRenderTarget(null);
  g.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
  g.clearRect(0, 0, innerWidth, innerHeight);
  g.font = `${L.ch - 1}px "PP Neue Montreal", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const n = RAMP.length, W = rt.width, Hp = rt.height, lv = new Map(), off = ((tick | 0) * 131) % 997;
  for (let j = 0; j < L.rows; j++) for (let i = 0; i < L.cols; i++){
    let cnt = 0, sum = 0;
    for (let b = 0; b < SS; b++){
      const row = Hp - 1 - (j * SS + b);                    /* the read-back rows run bottom to top */
      for (let a = 0; a < SS; a++){
        const o = (row * W + i * SS + a) * 4;
        if (buf[o + 3] === 0) continue;
        cnt++; sum += (.3 * buf[o] + .59 * buf[o + 1] + .11 * buf[o + 2]) / 255;
      }
    }
    if (!cnt) continue;
    const cov = cnt / (SS * SS);
    if (cov < .25) continue;
    /* AsciiEffect's mapping (bright = light character), plus a faint grain that drifts with the stride */
    const r = rnd[j * L.cols + i + off] - .5;
    /* MeshNormalMaterial only spans about 0.2 (facing down) to 0.8 (facing up) in brightness: stretch that span
       over the whole ramp, so the back reads as lightly as the belly reads densely, and nothing inside goes blank */
    const b = Math.min(1, Math.max(0, (sum / cnt - .2) / .62));
    const ci = Math.max(1, Math.min(n - 1, 1 + Math.floor((1 - b) * (n - 1) + r * 1.6)));
    const op = Math.round(cov * (.2 + .42 * ci / (n - 1)) * 40) / 40;
    let a = lv.get(op); if (!a) lv.set(op, a = []);
    a.push(RAMP[ci], L.bx + i * L.cw + L.cw / 2, L.by + j * L.ch + L.ch / 2);
  }
  for (const [op, a] of lv){
    g.fillStyle = `rgba(17,17,17,${op})`;
    for (let k = 0; k < a.length; k += 3) g.fillText(a[k], a[k + 1], a[k + 2]);
  }
}

/* ---------- the loop: one requestAnimationFrame, only while the horse is on a page that shows it ---------- */
const REVEAL_MS = 1000;
let mode = M ? 'stand' : 'hidden', t0 = 0, wantWake = false, here = 's-map';
let run = 0, vs = 0, acc = 0, phase = 0, raf = 0, last = 0, dirty = true, idle = 0, lift = 0, gOff = 0;
function frame(now){
  raf = 0;
  if (here === 's-work' || document.hidden) return;
  const dt = Math.max(.004, Math.min(.05, last ? (now - last) / 1000 : .016)), t = now / 1000; last = now;

  /* scroll speed: px per second the Surf Index travelled, smoothed, so a single wheel notch cannot jerk it */
  vs += (acc / dt - vs) * .1; acc = 0;
  const target = Math.min(1, vs / 320);
  run += (target - run) * (target > run ? .06 : .018);
  if (run < .002) run = 0;
  /* stride rate rises with speed between a slow lope and a full gallop; while it fades out the stride keeps
     turning, so the horse never stops mid-air, it comes back to its stand through the motion */
  if (run > 0) phase = fr(phase + dt * (.85 + 1.55 * Math.min(1, vs / 1800)));
  tick += dt * (6 + 30 * run);

  let q;
  if (mode === 'hidden') q = LIE.slice();
  else if (mode === 'reveal'){
    const k = (now - t0) / REVEAL_MS;
    q = LIE.slice();
    reveal.constant = -.05 + 1.75 * ease(Math.min(1, k));
    if (k >= 1){ mat.clippingPlanes = []; mat.needsUpdate = true; mode = 'sleep'; if (wantWake) startWake(now); }
  } else if (mode === 'sleep') q = LIE.slice();
  else if (mode === 'wake'){
    const k = (now - t0) / WAKE_MS;
    if (k >= 1){ mode = 'stand'; q = STAND.slice(); } else q = wakePose(k);
  } else q = STAND.slice();
  if (!q) q = STAND.slice();

  /* alive at rest: breathing, a slow drift of the head and the tail */
  let breathe = 0;
  if (!M){
    const b = mode === 'sleep' || mode === 'reveal' ? .5 : 1;
    breathe = .012 * Math.sin(t * (mode === 'sleep' ? 1.1 : 1.6));
    q[1] += 2 * b * Math.sin(t * .7); q[2] += 2.5 * b * Math.sin(t * .55 + 1); q[3] += 4 * b * Math.sin(t * .8);
  }
  const w = ease(run);
  if (w > 0) q = lerp(q, gallop(phase), w);
  apply(q, t, w, breathe);

  /* grounding: at rest the lowest point (a hoof, a folded knee, the belly) rests on the ground; galloping, only
     the hooves in their stance carry the horse, and in the suspension it floats on the last height plus a lift */
  root.position.y = 0; root.updateMatrixWorld(true);
  const rest = -lowest(ALL);
  let gal = rest;
  if (w > 0){
    const st = [];
    if (fr(phase - OFF.FL) < STANCE.f) st.push(...FL.feet);
    if (fr(phase - OFF.FR) < STANCE.f) st.push(...FR.feet);
    if (fr(phase - OFF.HL) < STANCE.h) st.push(...HL.feet);
    if (fr(phase - OFF.HR) < STANCE.h) st.push(...HR.feet);
    if (st.length){ gOff += (-lowest(st) - gOff) * .35; lift += (0 - lift) * .3; }
    else lift += (.05 - lift) * .2;
    gal = gOff + lift;
  } else gOff = rest;
  root.position.y = rest + (gal - rest) * w;

  const busy = w > 0 || mode === 'reveal' || mode === 'wake';
  idle = busy ? 0 : idle + 1;
  if (dirty || busy || idle % 3 === 0){ draw(); dirty = false; }
  if (!M || dirty) raf = requestAnimationFrame(frame);
}
function startWake(now){ mode = 'wake'; t0 = now; wantWake = false; go(); }
const go = () => { if (!raf) raf = requestAnimationFrame(frame); };

const impl = {
  layout(){ layout(); go(); },
  mount(id){
    here = id;
    if (id === 's-work') return;
    const el = document.getElementById(id); if (el) el.prepend(cv);
    dirty = true; go();
  },
  wake(){
    if (M) return;
    if (mode === 'sleep') startWake(performance.now());
    else if (mode === 'hidden' || mode === 'reveal') wantWake = true;
  },
  feed(dx){ if (M) return; acc += Math.abs(dx); if (dx) go(); }
};

/* start: lying down, revealed from the ground up (the original's clipping-plane grow), then hand over to the page */
layout();
if (!M){
  mat.clippingPlanes = [reveal]; reveal.constant = -1;
  setTimeout(() => { mode = 'reveal'; t0 = performance.now(); go(); }, 300);
}
HZ.impl = impl;
impl.mount(HZ.want.mount || ENV.stage);
if (HZ.want.wake) impl.wake();
go();
/* free the GPU memory when the page is really left (not when it is only parked in the back-forward cache) */
addEventListener('pagehide', e => { if (e.persisted) return; rt && rt.dispose(); geos.forEach(x => x.dispose()); mat.dispose(); renderer.dispose(); });
