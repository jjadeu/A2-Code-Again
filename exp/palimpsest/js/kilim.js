/* =========================================================================
   KILIM: the woven border printed round the postcard (studio.js).

   A border is woven on a grid of knots, fifteen rows deep, as an Afghan kilim's border is:
     row 0        the selvedge, a dark edge
     rows 1-2     an outer guard stripe (teeth, a check, beads, a running wave, dashes)
     row 3        a thin line
     rows 4-10    the main band: one motif repeated along it (stepped diamonds, hooked diamonds,
                  stepped crosses, layered zigzags, a Baluch medallion with its tree, or
                  reciprocal triangles)
     row 11       a thin line
     rows 12-13   an inner guard stripe
     row 14       a broken edge, as the weave stops
   Each corner is a square of its own with a small stepped medallion where the main bands meet.

   compose(seed) chooses a border: which motif, which guards, which of five colourings, and whether
   the motif's colours swap from one repeat to the next, as they often do in a kilim. paint() weaves
   it at any size, so the card on screen and the card saved are the same border. The motifs are
   whole repeats, stretched a little to fit each side, so a side starts and ends the same way.
   Every knot is a little off in tone and place, and the dye drifts slowly along a side (abrash),
   and the paper shows through in flecks: printed from a woven thing, not drawn by a ruler.
   ========================================================================= */
const Kilim = (() => {
  // the site's own palette (style.css, :root), named for the parts they play in a kilim
  const C = { red: '#823730', terra: '#946C52', navy: '#734358', mustard: '#C3AD5D', cream: '#DFD2C2', green: '#505B3F', orange: '#BE847F', wine: '#472C23', straw: '#CAB277', black: '#1A0D0B' };
  const ROWS = 15;

  function random(seed) {                       // mulberry32: the same seed weaves the same border
    let a = seed >>> 0 || 1;
    return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  const pick = (r, list) => list[Math.floor(r() * list.length)];

  // The main band's motifs, seven rows deep. Each takes x (from the middle of a repeat), y (from the
  // middle row, -3 to 3) and k (which repeat), and gives a colour: 0 the ground, 1 to 4 the motif's.
  const MAINS = {
    // a chain of stepped diamonds, ring in ring, with half diamonds coming in from both edges between them
    diamonds: { P: 8, f(x, y, k) {
      const d = Math.abs(x) + Math.abs(y);
      if (d <= 3) return [4, 3, 2, 1][d];
      const e = Math.abs(Math.abs(x) - 4) + (3 - Math.abs(y));
      return e <= 1 ? (k % 2 ? 3 : 2) : 0;
    } },
    // diamonds drawn in outline, filled, with a cross at the heart and hooks at their points
    hooked: { P: 10, f(x, y) {
      const ax = Math.abs(x), ay = Math.abs(y), d = ax + ay;
      if (d === 3) return 1;
      if (d < 3) return (x === 0 || y === 0) && d <= 1 ? 3 : 2;
      if (ax === 4 && ay === 1) return 1;                     // hooks from the side points
      if (ax === 1 && ay === 3) return 1;                     // and from the top and bottom
      if (x === -5 && ay % 2 === 0) return 4;                 // a line of beads between
      return 0;
    } },
    // stepped crosses, their colours changing from one to the next
    crosses: { P: 6, f(x, y) {
      const ax = Math.abs(x), ay = Math.abs(y);
      if (x === -3) return ay === 0 ? 4 : 0;
      if (ax + ay <= 1) return ax + ay === 0 ? 4 : 3;
      if ((ax <= 1 && ay <= 3) || (ay <= 1 && ax <= 2)) return 1;
      if (ax === 2 && ay === 2) return 2;                     // steps in the crook of the arms
      return 0;
    } },
    // zigzags laid over one another, four deep
    zigzag: { P: 8, f(x, y) { return [1, 2, 0, 3][(((y + 3) + Math.abs(x)) % 4 + 4) % 4]; } },
    // a Baluch medallion, a long stepped hexagon with a tree in it, small diamonds between
    medallion: { P: 12, f(x, y) {
      const ax = Math.abs(x), ay = Math.abs(y), edge = ax + Math.max(0, ay - 1);
      if (x === -6) return ay <= 1 ? (ay === 0 ? 3 : 4) : 0;
      if (edge > 5 || ay > 3) return 0;
      if (edge === 5 || ay === 3) return 1;
      if (x === 0 && y >= -2) return 3;                       // the trunk
      if (ax === 1 && (y === -1 || y === 1)) return 3;        // its branches, two pairs
      if (ax === 2 && y === 1) return 4;
      if (ax === 2 && y === -1) return 4;
      return 2;
    } },
    // teeth hanging from the top meeting teeth rising from the bottom, a bead in each
    teeth: { P: 6, f(x, y, k) {
      const reach = 7 - 2 * Math.abs(x);                      // how far down this column's tooth hangs
      if (y + 3 < reach) return k % 2 ? 1 : 2;
      return x === -3 && y === 2 ? 3 : 0;
    } }
  };
  // The guard stripes, two rows deep: 0 their ground, 1 their mark, 2 a second mark
  const GUARDS = {
    teeth: (u, v) => v === 0 ? (u % 4 !== 3 ? 1 : 0) : (u % 4 === 1 ? 1 : 0),
    check: (u, v) => (u + v) % 2 ? 1 : 0,
    beads: (u, v) => u % 3 === 1 ? (Math.floor(u / 3) % 2 ? 2 : 1) : 0,
    wave: (u, v) => [[1, 1, 0, 0], [0, 1, 1, 0]][v][u % 4],
    dashes: (u, v) => v === (Math.floor(u / 4) % 2) && u % 4 < 3 ? (Math.floor(u / 8) % 2 ? 2 : 1) : 0
  };
  // Five colourings, each a ground and the four colours of its motif
  const SCHEMES = [
    { ground: C.red, motif: [C.navy, C.mustard, C.cream, C.green], line: C.cream, guard: [C.cream, C.red, C.navy] },
    { ground: C.navy, motif: [C.red, C.orange, C.cream, C.mustard], line: C.mustard, guard: [C.cream, C.navy, C.red] },
    { ground: C.cream, motif: [C.red, C.navy, C.mustard, C.green], line: C.navy, guard: [C.red, C.cream, C.mustard] },
    { ground: C.terra, motif: [C.navy, C.cream, C.mustard, C.green], line: C.cream, guard: [C.navy, C.mustard, C.cream] },
    { ground: C.green, motif: [C.mustard, C.red, C.cream, C.orange], line: C.cream, guard: [C.red, C.cream, C.mustard] }
  ];

  function compose(seed) {
    const r = random(seed), main = pick(r, Object.keys(MAINS)), outer = pick(r, Object.keys(GUARDS));
    let inner = pick(r, Object.keys(GUARDS));
    if (inner === outer && r() < .6) inner = pick(r, Object.keys(GUARDS));
    const scheme = pick(r, SCHEMES);
    return { seed, main, outer, inner, scheme, swap: r() < .55, edge: r() < .5 ? C.navy : C.wine, name: `${main} between ${outer} and ${inner}` };
  }

  // The colour of a knot at u along a side and v rows in from the edge (null: no knot)
  function knot(design, u, v, len) {
    const { scheme: s } = design;
    if (v === 0) return design.edge;
    if (v === 1 || v === 2) return [s.guard[0], s.guard[1], s.guard[2]][GUARDS[design.outer](u, v - 1)];
    if (v === 3 || v === 11) return s.line;
    if (v === 12 || v === 13) return [s.ground, s.guard[0], s.guard[2]][GUARDS[design.inner](u, v - 12)];
    if (v === 14) return u % 2 ? s.ground : null;
    const m = MAINS[design.main], k = Math.floor(u / m.P), x = u % m.P - Math.floor(m.P / 2), y = v - 7;
    let c = m.f(x, y, k);
    if (design.swap && k % 2 && c) c = c === 1 ? 2 : c === 2 ? 1 : c;
    return c ? s.motif[c - 1] : s.ground;
  }
  // A corner: the rings carry on round it, and a stepped medallion sits where the main bands meet
  function cornerKnot(design, i, j) {
    const v = Math.min(i, j), u = Math.max(i, j), s = design.scheme;
    if (v >= 4 && u <= 10) {
      const d = Math.abs(i - 7) + Math.abs(j - 7);
      return d <= 3 ? (d === 0 ? s.motif[3] : [null, s.motif[2], s.motif[1], s.motif[0]][d]) : s.ground;
    }
    if (v >= 4 && v <= 10) return s.ground;
    return knot(design, u, v, ROWS);
  }

  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  // Weave a border `band` wide round a W x H card on ctx (in the units ctx is drawn in).
  function paint(ctx, W, H, band, design) {
    const r = random(design.seed * 7 + 3), row = band / ROWS;
    ctx.save();
    const cell = (x, y, w, h, hex, drift) => {
      if (!hex) return;
      const [R, G, B] = rgb(hex), t = drift + (r() - .5) * .07;       // dye drift along the side, and each knot a little off
      const f = c => Math.max(0, Math.min(255, Math.round(c * (1 + t))));
      const jx = (r() - .5) * w * .18, jy = (r() - .5) * h * .14;
      ctx.fillStyle = `rgb(${f(R)},${f(G)},${f(B)})`;
      ctx.fillRect(x + jx, y + jy, w * 1.04, h * 1.06);
      ctx.fillStyle = `rgba(30,14,10,${.05 + r() * .06})`;            // the weft line under each pass
      ctx.fillRect(x + jx, y + jy + h * .78, w * 1.04, h * .22);
    };
    // the four sides, each drawn as a strip running along it with v counting in from the edge
    const sides = [
      [band, 0, 0, W - 2 * band], [W - band, H, Math.PI, W - 2 * band],
      [W, band, Math.PI / 2, H - 2 * band], [0, H - band, -Math.PI / 2, H - 2 * band]
    ];
    sides.forEach(([tx, ty, turn, length], side) => {
      const P = MAINS[design.main].P, repeats = Math.max(1, Math.round(length / row / P)), knots = repeats * P, w = length / knots;
      const phase = [r() * 6, r() * 6, r() * 6], drift = u => .055 * Math.sin(u / knots * 5 + phase[0]) + .03 * Math.sin(u / knots * 17 + phase[1]);
      ctx.save(); ctx.translate(tx, ty); ctx.rotate(turn);
      for (let u = 0; u < knots; u++) for (let v = 0; v < ROWS; v++) cell(u * w, v * row, w, row, knot(design, u, v, knots), drift(u));
      ctx.restore();
    });
    [[0, 0, 1, 1], [W, 0, -1, 1], [W, H, -1, -1], [0, H, 1, -1]].forEach(([cx, cy, sx, sy]) => {
      for (let i = 0; i < ROWS; i++) for (let j = 0; j < ROWS; j++) {
        const x = sx > 0 ? cx + i * row : cx - (i + 1) * row, y = sy > 0 ? cy + j * row : cy - (j + 1) * row;
        cell(x, y, row, row, cornerKnot(design, i, j), 0);
      }
    });
    // printed on card: the paper shows through the ink in flecks
    ctx.fillStyle = 'rgba(242,234,220,.5)';
    const flecks = Math.round((W + H) * 2 * band / (row * row) * .35);
    for (let n = 0; n < flecks; n++) {
      const along = r() * 2 * (W + H), deep = r() * band, s = row * (.15 + r() * .35);
      let x, y;
      if (along < W) { x = along; y = deep; } else if (along < 2 * W) { x = along - W; y = H - deep; }
      else if (along < 2 * W + H) { x = deep; y = along - 2 * W; } else { x = W - deep; y = along - 2 * W - H; }
      ctx.fillRect(x, y, s * 1.6, s);
    }
    ctx.restore();
  }
  return { compose, paint, ROWS };
})();
