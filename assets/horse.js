/* ============================================================================================================
   The code horse: a real-time 3D horse, drawn in characters.

   What is kept from the original Three.js + AsciiEffect setup
   - a Three.js scene, a narrow 4.5° perspective camera (almost orthographic, so the horse keeps its proportions),
     surface normals as the source of the shading, and the clipping-plane reveal (the horse "grows" in from the ground);
   - AsciiEffect's way of turning the picture into text: render the scene small, read the pixels back, turn each
     cell's tone into a character from a density ramp (here ' .:-=+*1#%@0$', light to dense);
   - a coarser ASCII resolution on phones.
   What is different
   - no random STL and no turning on the spot: the horse is built here as smooth skinned surfaces on a skeleton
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
const RAMP = ' .:-=+*1#%@0$';                         /* light to dense; a space is an empty cell */
const SS = 2;                                         /* samples per cell on each axis */
const M = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- the horse: continuous skinned surfaces on a skeleton of joints ----------
   Units: about one body length (point of shoulder to point of buttock); the horse faces +x, +y is up and the
   ground is y = 0. A joint's rotation.z swings what hangs from it: positive brings a hoof forward.
   Every part (torso, neck and head, each leg, the tail, the mane) is one smooth tube lofted through anatomical
   cross-sections and skinned to the joints, so the body bends as one surface instead of a chain of blobs.

   The material writes what the character pass needs instead of a colour:
   R how squarely the surface faces the viewer (1 = full on, 0 = the silhouette edge),
   G how much it faces a key light from above and behind the horse, B the depth of the surface (near side +z). */
const mat = new THREE.ShaderMaterial({
  clipping: true, side: THREE.DoubleSide,
  vertexShader: `
    #include <common>
    #include <skinning_pars_vertex>
    #include <clipping_planes_pars_vertex>
    varying vec3 vN; varying float vZ;
    void main(){
      #include <beginnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <defaultnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      #include <project_vertex>
      #include <clipping_planes_vertex>
      vN = transformedNormal;
      vZ = (modelMatrix * vec4(transformed, 1.0)).z;
    }`,
  fragmentShader: `
    #include <clipping_planes_pars_fragment>
    varying vec3 vN; varying float vZ;
    void main(){
      #include <clipping_planes_fragment>
      vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
      float face = clamp(n.z, 0.0, 1.0);
      float key = clamp(dot(n, normalize(vec3(-0.3, 0.75, 0.6))), 0.0, 1.0);
      gl_FragColor = vec4(face, key, clamp(vZ * 0.8 + 0.5, 0.0, 1.0), 1.0);
    }`
});
const geos = [];
const BONES = [];
const joint = (p, x, y, z = 0) => { const j = new THREE.Bone(); j.position.set(x, y, z); p.add(j); BONES.push(j); return j; };
const mark = (p, x, y) => { const o = new THREE.Object3D(); o.position.set(x, y, 0); p.add(o); return o; };

const scene = new THREE.Scene();
const root = new THREE.Group(); scene.add(root);
const body = joint(root, 0, .74);
const groundMarks = [mark(body, -.06, -.2), mark(body, .3, -.16), mark(body, -.36, -.16), mark(body, -.5, -.12)];

/* neck and head, tail */
const neck = joint(body, .36, .1);
const head = joint(neck, .55, 0);
const tail = [joint(body, -.55, .12)];
for (const l of [.14, .17, .17]) tail.push(joint(tail[tail.length - 1], 0, -l));

/* legs: front = elbow, knee, fetlock, hoof; hind = hip, stifle, hock, fetlock, hoof */
const feetOf = j => [mark(j, 0, -.06), mark(j, .035, -.06)];
function frontLeg(z){
  const elbow = joint(body, .3, -.17, z), knee = joint(elbow, 0, -.25), fet = joint(knee, 0, -.18), hoof = joint(fet, 0, -.085);
  return {js:[elbow, knee, fet], hoof, z, feet:feetOf(hoof), folds:[mark(knee, 0, -.04), mark(fet, 0, -.04)]};
}
function hindLeg(z){
  const hip = joint(body, -.3, .01, z), stifle = joint(hip, 0, -.28), hock = joint(stifle, 0, -.24),
        fet = joint(hock, 0, -.17), hoof = joint(fet, 0, -.085);
  return {js:[hip, stifle, hock, fet], hoof, z, feet:feetOf(hoof), folds:[mark(stifle, 0, -.05), mark(hock, -.03, -.02), mark(fet, 0, -.04)]};
}
/* the horse's right side faces the camera (+z): far = left legs, near = right legs */
const FL = frontLeg(-.12), FR = frontLeg(.12), HL = hindLeg(-.13), HR = hindLeg(.13);

/* cross-sections: [x, y, up, down, half-width, bones] in the frame joint's space, in the pose where every joint
   is at zero (legs and tail hanging straight, neck and head straight ahead). up/down are the radii on either side
   of the path (top/bottom for the torso, neck and head; front/back for the legs and the tail). */
const W = (...p) => p;                                     /* [[bone, weight], ...] */
const TORSO = [
  [-.575, .05, .02, .02, .02, body],
  [-.55, .05, .11, .12, .11, body],                        /* point of buttock */
  [-.48, .06, .18, .2, .18, body],
  [-.37, .07, .2, .22, .21, body],                         /* hindquarters, the croup on top */
  [-.23, .05, .185, .2, .2, body],                        /* loin and flank */
  [-.07, .02, .185, .2, .21, body],                        /* barrel, the back dips a little */
  [.09, .03, .195, .215, .21, body],
  [.23, .06, .21, .22, .2, body],                          /* withers */
  [.34, .06, .19, .22, .17, body],                         /* shoulder */
  [.43, .03, .15, .18, .14, body],                         /* breast */
  [.49, .01, .09, .11, .09, body],
  [.52, 0, .02, .02, .02, body]
];
const NECK_HEAD = [
  [-.16, -.03, .17, .2, .16, body],                        /* rooted deep in the shoulders */
  [-.04, -.01, .16, .17, .14, W([body, .5], [neck, .5])],
  [.1, .01, .14, .13, .11, neck],                          /* the crest on top, the throat below */
  [.25, .02, .12, .1, .085, neck],
  [.4, .02, .105, .085, .072, neck],
  [.5, .02, .1, .09, .07, W([neck, .6], [head, .4])],      /* throatlatch */
  [.57, .02, .1, .11, .08, W([neck, .15], [head, .85])],   /* poll and jowl */
  [.64, .0, .09, .115, .085, head],                        /* the cheek, deepest under the eye */
  [.73, .01, .075, .08, .068, head],
  [.82, .02, .062, .058, .058, head],                      /* the bridge of the nose */
  [.9, .015, .06, .062, .058, head],                       /* muzzle */
  [.95, 0, .045, .05, .046, head],
  [.975, -.005, .015, .015, .015, head]
];
const MANE = [
  [.02, .13, .005, .005, .005, neck], [.08, .14, .04, .03, .022, neck], [.25, .125, .045, .03, .022, neck],
  [.42, .11, .04, .03, .02, neck], [.53, .1, .035, .03, .018, W([neck, .5], [head, .5])], [.58, .1, .005, .005, .005, head]
];
const TAIL = [
  [0, .03, .02, .02, .02, tail[0]],
  [0, .01, .05, .05, .045, tail[0]],                       /* the dock */
  [0, -.07, .045, .045, .04, tail[0]],
  [0, -.14, .045, .045, .03, W([tail[0], .5], [tail[1], .5])],
  [0, -.23, .05, .05, .026, tail[1]],                       /* the hair fans out, flat side to side */
  [0, -.31, .055, .055, .024, W([tail[1], .5], [tail[2], .5])],
  [0, -.4, .055, .055, .022, tail[2]],
  [0, -.48, .045, .045, .018, W([tail[2], .5], [tail[3], .5])],
  [0, -.57, .028, .028, .013, tail[3]],
  [0, -.635, .01, .01, .008, tail[3]]
];
const FRONT = (L) => { const [E, K, F] = L.js, H = L.hoof; return [
  [0, .15, .06, .06, .05, body],
  [0, .12, .09, .09, .065, body],                             /* arm and point of elbow, inside the chest */
  [0, .03, .085, .095, .065, W([body, .5], [E, .5])],
  [0, -.04, .072, .062, .058, E],                          /* forearm: muscle at the top */
  [0, -.13, .052, .044, .044, E],
  [0, -.21, .038, .035, .035, E],
  [0, -.25, .042, .04, .038, W([E, .5], [K, .5])],         /* knee */
  [0, -.3, .03, .03, .028, K],                             /* cannon, slim */
  [0, -.4, .028, .031, .027, K],
  [0, -.43, .036, .042, .033, W([K, .5], [F, .5])],        /* fetlock */
  [0, -.47, .027, .028, .025, F],                          /* pastern */
  [0, -.505, .031, .031, .03, W([F, .5], [H, .5])],        /* coronet */
  [0, -.54, .042, .036, .04, H],                           /* hoof */
  [0, -.575, .047, .04, .044, H],
  [0, -.58, .02, .02, .02, H]
]; };
const HIND = (L) => { const [T, S, Hk, F] = L.js, H = L.hoof; return [
  [0, .14, .06, .06, .05, body],
  [0, .1, .12, .12, .08, body],
  [0, -.02, .13, .13, .085, W([body, .5], [T, .5])],
  [0, -.12, .12, .11, .08, T],                              /* thigh */
  [0, -.22, .095, .08, .068, W([T, .6], [S, .4])],           /* stifle */
  [0, -.3, .062, .08, .062, S],                            /* gaskin: the muscle at the back */
  [0, -.4, .042, .062, .045, S],
  [0, -.49, .034, .056, .035, W([S, .5], [Hk, .5])],       /* hock and its point */
  [0, -.55, .03, .034, .03, Hk],
  [0, -.66, .028, .031, .027, Hk],
  [0, -.69, .036, .042, .033, W([Hk, .5], [F, .5])],
  [0, -.73, .027, .028, .025, F],
  [0, -.765, .031, .031, .03, W([F, .5], [H, .5])],
  [0, -.8, .042, .036, .04, H],
  [0, -.835, .047, .04, .044, H],
  [0, -.84, .02, .02, .02, H]
]; };
const LOFTS = [[body, TORSO, 0], [neck, NECK_HEAD, 0], [neck, MANE, 0], [tail[0], TAIL, 0],
  ...[FL, FR].map(L => [L.js[0], FRONT(L), 0]), ...[HL, HR].map(L => [L.js[0], HIND(L), 0])];

/* build every tube in the zero pose, then bind it to the skeleton */
root.updateMatrixWorld(true);
const skeleton = new THREE.Skeleton(BONES);
{
  const N = 20, P = new THREE.Vector3(), T = new THREE.Vector3();
  for (const [frame, rings] of LOFTS){
    const pts = rings.map(r => frame.localToWorld(new THREE.Vector3(r[0], r[1], 0)));
    const pos = [], si = [], sw = [], idx = [];
    const skin = b => {
      const ws = b instanceof THREE.Bone ? [[b, 1]] : b;
      for (let k = 0; k < 4; k++){ si.push(ws[k] ? BONES.indexOf(ws[k][0]) : 0); sw.push(ws[k] ? ws[k][1] : 0); }
    };
    const R = rings.length;
    pos.push(...pts[0].toArray()); skin(rings[0][5]);
    rings.forEach((r, k) => {
      T.subVectors(pts[Math.min(R - 1, k + 1)], pts[Math.max(0, k - 1)]).normalize();
      for (let i = 0; i < N; i++){
        const a = i / N * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
        P.copy(pts[k]); P.x += -T.y * (s >= 0 ? r[2] : r[3]) * s; P.y += T.x * (s >= 0 ? r[2] : r[3]) * s; P.z += r[4] * c;
        pos.push(P.x, P.y, P.z); skin(r[5]);
      }
    });
    pos.push(...pts[R - 1].toArray()); skin(rings[R - 1][5]);
    const v = (k, i) => 1 + k * N + (i % N), E = 1 + R * N;
    for (let i = 0; i < N; i++){
      idx.push(0, v(0, i + 1), v(0, i));
      for (let k = 0; k < R - 1; k++) idx.push(v(k, i), v(k + 1, i), v(k, i + 1), v(k, i + 1), v(k + 1, i), v(k + 1, i + 1));
      idx.push(E, v(R - 1, i), v(R - 1, i + 1));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    g.setIndex(idx); g.computeVertexNormals(); geos.push(g);
    const m = new THREE.SkinnedMesh(g, mat); m.frustumCulled = false;
    root.add(m); m.updateMatrixWorld(true); m.bind(skeleton, m.matrixWorld);
  }
  /* ears: small cones on the poll, pricked forward a little */
  const g = new THREE.ConeGeometry(.026, .1, 10); g.translate(0, .05, 0); geos.push(g);
  for (const z of [-.035, .035]){ const e = new THREE.Mesh(g, mat); e.position.set(.03, .09, z); e.rotation.z = .35; head.add(e); }
}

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
let rt = null, buf = null, rnd = null, cC = null, cZ = null, cD = null;

const L = {S:0, ox:0, gy:0, bx:0, by:0, cols:0, rows:0, cw:7, ch:10, dpr:1};
function layout(){
  const vw = innerWidth, H = G.rows * G.u, mob = vw <= 820;
  L.dpr = Math.min(2, devicePixelRatio || 1);
  /* one cell is one character: the phone's ASCII is coarser, like the original's 0.25 against 0.2 */
  L.cw = mob ? 5 : 6; L.ch = mob ? 7 : 9;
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
    cC = new Float32Array(L.cols * L.rows); cZ = new Float32Array(L.cols * L.rows); cD = new Float32Array(L.cols * L.rows);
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
const GAP = .09;                     /* a nearer surface this much in front of a neighbour cuts a gap behind it */
function draw(){
  renderer.setRenderTarget(rt);
  renderer.clear();
  renderer.render(scene, camera);
  renderer.readRenderTargetPixels(rt, 0, 0, rt.width, rt.height, buf);
  renderer.setRenderTarget(null);
  g.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
  g.clearRect(0, 0, innerWidth, innerHeight);
  g.font = `${L.ch - 1}px "PP Neue Montreal", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const n = RAMP.length, Wp = rt.width, Hp = rt.height, C = L.cols, lv = new Map(), off = ((tick | 0) * 131) % 997;

  /* 1. each cell: how much of it the horse covers, its depth, and its tone.
     Tone follows the form: surfaces turned to the viewer (the core of each mass) are dense, surfaces turning
     away towards the outline thin out, and the tops lit from above (croup, back, crest, the top of the
     forearm) open up, which models the muscles. The far legs are drawn a step lighter than the near ones. */
  for (let j = 0; j < L.rows; j++) for (let i = 0; i < C; i++){
    let cnt = 0, sf = 0, sk = 0, sz = 0;
    for (let b = 0; b < SS; b++){
      const row = Hp - 1 - (j * SS + b);                    /* the read-back rows run bottom to top */
      for (let a = 0; a < SS; a++){
        const o = (row * Wp + i * SS + a) * 4;
        if (buf[o + 3] === 0) continue;
        cnt++; sf += buf[o]; sk += buf[o + 1]; sz += buf[o + 2];
      }
    }
    const k = j * C + i;
    cC[k] = cnt / (SS * SS);
    if (!cnt) continue;
    const z = cZ[k] = (sz / cnt / 255 - .5) / .8;
    const face = sf / cnt / 255, key = sk / cnt / 255;
    let d = .14 + .86 * Math.pow(face, 1.1) * (1 - .5 * key * key);
    if (z < 0) d *= .55;
    cD[k] = d;
  }
  /* 2. set the characters; a cell right behind a nearer edge stays empty, so overlapping legs, the tail against
     the quarters and a leg against the belly keep a clean line between them */
  for (let j = 0; j < L.rows; j++) for (let i = 0; i < C; i++){
    const k = j * C + i, cov = cC[k];
    if (cov < .25) continue;
    const z = cZ[k];
    let cut = false;
    for (let dj = -1; dj <= 1 && !cut; dj++) for (let di = -1; di <= 1; di++){
      const jj = j + dj, ii = i + di;
      if (jj < 0 || ii < 0 || jj >= L.rows || ii >= C) continue;
      const nk = jj * C + ii;
      if (cC[nk] >= .25 && cZ[nk] - z > GAP){ cut = true; break; }
    }
    if (cut) continue;
    const r = rnd[k + off] - .5;                             /* a faint grain, drifting with the stride */
    const ci = Math.max(1, Math.min(n - 1, 1 + Math.floor(cD[k] * (n - 1) + r * .9)));
    const op = Math.round(cov * (.26 + .5 * ci / (n - 1)) * 40) / 40;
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
