/* forestGenerator.js - decides what kind of place this is, plants it, and paints it from far to near.

   A place is put together from a few choices made one after another, each one narrowing the next,
   so they always agree with one another:
     LAND     what the place is: a wood, a mountain valley, a field of flowers, grassland, the treetops
              seen from above, the view from inside tall grass, flowers up close
     VIEW     where the painter stands: at eye level, wide under a big sky, lying on the ground,
              looking up, from above, weighted to one side, almost empty (only those that suit the land)
     WEATHER  clear, grey, fog, rain, golden hour, sunset, a misty morning, storm clouds (those that
              suit the land); it sets the sky, the light, the air, the colours (palette.js) and the mood
     FAMILY   the colours of the growing things, among those that agree with the weather

   Depth z runs from 0 (horizon) to 1 (at the viewer's feet). It sets scale, colour, detail,
   softness and order. The picture is painted into four planes, so the viewer can look slightly
   around the nearer ones. Each step yields, so the page can show the painting as it grows. */

const Forest = (() => {
  const FORMATS = { wide: [1600, 1000], tall: [1000, 1500] };
  const PLANES = [.3, .58, .84, 9];                // upper depth of each plane
  const hump = (v, c, w) => Math.exp(-(((v - c) / w) ** 2));
  const { mark, inkLine, C } = Brush, { tone } = Palette;

  // ---------- LAND ----------
  // Each layout says how likely trees and flowers are at a spot (u: 0 left .. 1 right, z: depth),
  // how many of each thing it wants, and how much light and gloom it holds. Besides the woods:
  //   peaks: mountains behind (their height)   carpet: far flowers as colour   crowns: trees seen from above
  //   screen: tall grass right at the eye      close: flowers up close          grass / thicket: how much of each
  const LAYOUTS = {
    'dense woodland': () => ({
      horizon: [.36, .46], far: 70, mid: 30, near: [3, 5], tree: () => 1, flower: () => 1,
      drifts: 11, bushes: 30, ferns: 10, over: 2, roof: 30, poles: 1, gloom: 1.1, mist: [.6, 1], light: .55,
    }),
    'open clearing': () => {
      const c = random(.36, .64);
      return {
        horizon: [.42, .52], far: 62, mid: 24, near: [2, 4], focus: c, tree: (u, z) => 1 - 1.05 * hump(u, c, .2 + z * .12), flower: u => .35 + hump(u, c, .3),
        drifts: 18, bushes: 24, ferns: 8, over: 2, roof: 17, poles: .6, gloom: .8, mist: [.7, 1.1], light: 1.1,
      };
    },
    'flower meadow': () => ({
      horizon: [.34, .44], far: 74, mid: 9, near: [0, 2], tree: (u, z) => z < .4 ? 1 : .15 + 1.2 * Math.abs(u - .5), flower: () => 1,
      drifts: 38, bushes: 14, ferns: 3, over: 1, roof: 5, poles: .3, gloom: .45, mist: [.6, 1.1], light: .9,
    }),
    'deep forest': () => {
      const c = random(.4, .6);
      return {
        horizon: [.44, .56], far: 54, mid: 26, near: [4, 6], focus: c, tree: (u, z) => z < .25 ? .9 : 1.2 - 1.25 * hump(u, c, .13 + z * .22), flower: () => .5,
        drifts: 9, bushes: 26, ferns: 14, over: 3, roof: 32, poles: 1, gloom: 1.6, mist: [.9, 1.3], light: 1.35,
      };
    },
    'botanical layers': () => ({
      horizon: [.3, .4], far: 48, mid: 18, near: [1, 3], tree: () => 1, flower: () => 1,
      drifts: 24, bushes: 40, ferns: 17, over: 4, roof: 24, poles: .5, gloom: .8, mist: [.5, .9], light: .7,
    }),
    'one-sided forest': () => {
      const right = random() < .5;
      return {
        horizon: [.4, .52], far: 44, mid: 22, near: [2, 4], side: right ? 1 : 0, focus: right ? random(.16, .32) : random(.68, .84),
        tree: u => Math.pow(right ? u : 1 - u, 1.7) * 1.3, flower: u => .3 + (right ? 1 - u : u) * .8,
        drifts: 18, bushes: 24, ferns: 8, over: 2, roof: 20, poles: .6, gloom: .8, mist: [.7, 1.2], light: 1.1,
      };
    },
    'mountain valley': () => ({
      horizon: [.5, .6], far: 7, mid: 3, near: [0, 1], tree: () => .22, flower: () => .7,
      drifts: 9, bushes: 7, ferns: 0, over: 0, roof: 0, poles: 0, gloom: .5, mist: [.6, 1], light: 1.1, peaks: 1, grass: 1.2, thicket: .12,
    }),
    'flower field': () => ({
      horizon: [.44, .54], far: 5, mid: 1, near: [0, 0], tree: (u, z) => z < .22 ? .5 : .04, flower: () => 1,
      drifts: 28, bushes: 3, ferns: 0, over: 0, roof: 0, poles: 0, gloom: .3, mist: [.5, .9], light: 1.1, carpet: 1, grass: .9, thicket: .15, peaks: random() < .3 ? .45 : 0,
    }),
    'open grassland': () => {
      const c = random(.15, .85), d = random(.2, .8);
      return {
        horizon: [.48, .6], far: 6, mid: 4, near: [0, 1], focus: c, tree: (u, z) => .05 + 1.3 * hump(u, z < .3 ? d : c, .07), flower: () => .4,
        drifts: 5, bushes: 6, ferns: 0, over: 0, roof: 0, poles: 0, gloom: .4, mist: [.6, 1], light: 1, grass: 1.9, thicket: .1, peaks: random() < .45 ? .5 : 0,
      };
    },
    'treetops': () => ({
      horizon: [-.14, .1], far: 0, mid: 0, near: [0, 0], tree: () => 1, flower: () => .3,
      drifts: 4, bushes: 6, ferns: 0, over: 2, roof: 0, poles: 0, gloom: .9, mist: [.5, .9], light: 1.1, crowns: 1, trail: random() < .7, grass: .25, thicket: .2,
    }),
    'tall grass': () => ({
      horizon: [.5, .62], far: 10, mid: 4, near: [0, 0], tree: (u, z) => z < .3 ? .7 : .2, flower: () => .8,
      drifts: 10, bushes: 8, ferns: 0, over: 0, roof: 2, poles: 0, gloom: .6, mist: [.6, 1], light: 1.1, screen: 1, grass: 1.2, thicket: .3, peaks: random() < .35 ? .45 : 0,
    }),
    'flowers up close': () => ({
      horizon: [.46, .58], far: 12, mid: 4, near: [0, 0], tree: (u, z) => z < .35 ? .8 : .1, flower: () => 1,
      drifts: 14, bushes: 8, ferns: 2, over: 0, roof: 0, poles: 0, gloom: .5, mist: [.6, 1], light: 1, close: 1, carpet: .6, grass: 1, thicket: .3,
    }),
  };
  const WOODS = ['dense woodland', 'open clearing', 'flower meadow', 'deep forest', 'botanical layers', 'one-sided forest'];
  // A wood a quarter of the time; every other land as often as one another.
  const LANDS = ['woods', 'woods', 'mountain valley', 'flower field', 'open grassland', 'treetops', 'tall grass', 'flowers up close'];

  // ---------- VIEW ----------
  // horizon: its height (0 top .. 1 bottom); persp: how steeply things grow toward the viewer
  // (base and span: their size at the horizon and how much they gain); counts: how full the place is.
  const VIEWS = {
    'at eye level': {},
    'seen wide': { horizon: [.6, .74], counts: .75, near: 0, persp: 1.6 },
    'from the ground': { horizon: [.66, .78], persp: 2.2, span: 1.4, grass: 1.7, touch: 5, near: .5 },
    'looking up': { horizon: [.8, .9], tall: 1.35, roof: 1.7, over: 2, persp: 1.8 },
    'from above': { horizon: [.14, .26], persp: 1.15, base: .1, span: .75, near: 0, over: 0 },
    'to one side': { side: true },
    'almost empty': { counts: .35, mist: 1.3, near: 0, drifts: .4 },
    'from high in a tree': { persp: 1.05, base: .2, span: .55 },
    'from inside the grass': {},
    'up close': {},
  };
  const SEEN = {
    'dense woodland': ['at eye level', 'looking up', 'from the ground', 'to one side'],
    'open clearing': ['at eye level', 'seen wide', 'looking up'],
    'flower meadow': ['at eye level', 'seen wide', 'from the ground', 'to one side'],
    'deep forest': ['at eye level', 'looking up', 'from the ground'],
    'botanical layers': ['at eye level', 'from the ground'],
    'one-sided forest': ['at eye level', 'seen wide'],
    'mountain valley': ['seen wide', 'at eye level', 'from above', 'almost empty'],
    'flower field': ['seen wide', 'from the ground', 'from above', 'almost empty'],
    'open grassland': ['seen wide', 'almost empty', 'at eye level', 'to one side', 'from above'],
    'treetops': ['from high in a tree'],
    'tall grass': ['from inside the grass'],
    'flowers up close': ['up close'],
  };

  // ---------- WEATHER ----------
  // Lists are picked from at random, so repeats are weights.
  const SKIES = {
    woods: ['fog', 'fog', 'morning', 'morning', 'golden', 'overcast', 'rain', 'clear', 'storm', 'sunset'],
    'mountain valley': ['clear', 'clear', 'storm', 'golden', 'sunset', 'fog', 'overcast', 'morning'],
    'flower field': ['clear', 'clear', 'clear', 'golden', 'sunset', 'morning', 'overcast'],
    'open grassland': ['clear', 'storm', 'storm', 'golden', 'sunset', 'overcast', 'rain', 'morning'],
    'treetops': ['golden', 'morning', 'morning', 'fog', 'clear', 'overcast'],
    'tall grass': ['clear', 'clear', 'golden', 'sunset', 'morning', 'storm'],
    'flowers up close': ['clear', 'clear', 'golden', 'morning', 'overcast', 'sunset', 'rain'],
  };
  // families: the colours that agree with the weather. light, mist, gloom: how much of each.
  // sun: high, low (near the horizon, to one side), setting, hidden (light spread through cloud), break (through a gap)
  const AIR = {
    clear: { families: ['fern', 'gold', 'amber', 'blush', 'mist'], light: 1.1, mist: .55, gloom: .85, sun: 'high' },
    overcast: { families: ['mist', 'fern', 'blush', 'amber'], light: .35, mist: 1, gloom: .75, sun: 'hidden' },
    fog: { families: ['mist', 'fern', 'blush', 'dusk'], light: .45, mist: 2.3, gloom: .7, sun: 'hidden' },
    rain: { families: ['fern', 'mist', 'night', 'dusk'], light: .3, mist: 1.4, gloom: 1.25, sun: 'hidden', rain: 1 },
    golden: { families: ['amber', 'gold', 'ember'], light: 1.35, mist: .9, gloom: 1, sun: 'low' },
    sunset: { families: ['dusk', 'ember', 'blush', 'amber'], light: 1.2, mist: .9, gloom: 1.1, sun: 'setting' },
    morning: { families: ['mist', 'fern', 'blush', 'gold'], light: .8, mist: 1.7, gloom: .7, sun: 'low' },
    storm: { families: ['night', 'fern', 'gold', 'ember', 'dusk'], light: 1.5, mist: .8, gloom: 1.45, sun: 'break' },
  };
  // How each is said in the caption: "a field of flowers, seen wide, under a clear sky".
  const SAID = {
    land: {
      'dense woodland': 'a dense wood', 'open clearing': 'a clearing in the woods', 'flower meadow': 'a meadow at the edge of a wood',
      'deep forest': 'a deep forest', 'botanical layers': 'a tangle of green', 'one-sided forest': 'the edge of a forest',
      'mountain valley': 'a mountain valley', 'flower field': 'a field of flowers', 'open grassland': 'open grassland',
      'treetops': 'the treetops', 'tall grass': 'tall grass', 'flowers up close': 'flowers up close',
    },
    view: {
      'seen wide': 'seen wide', 'from the ground': 'from the ground', 'looking up': 'looking up', 'from above': 'from above',
      'almost empty': 'almost empty', 'from high in a tree': 'from high in a tree', 'from inside the grass': 'seen from inside it',
    },
    weather: {
      clear: 'under a clear sky', overcast: 'on a grey day', fog: 'in fog', rain: 'in the rain', golden: 'at golden hour',
      sunset: 'at sunset', morning: 'on a misty morning', storm: 'under storm clouds',
    },
  };

  function layout(name) {
    const A = { grass: 1, thicket: 1, peaks: 0, carpet: 0, ...LAYOUTS[name]() };
    A.name = name;
    if (WOODS.includes(name) && random() < .35) {  // some woods are between two kinds
      const other = random(WOODS.filter(n => n !== name)), B = LAYOUTS[other](), { tree, flower } = A;
      A.tree = (u, z) => tree(u, z) * .65 + B.tree(u, z) * .35;
      A.flower = (u, z) => (flower(u, z) + B.flower(u, z)) / 2;
      for (const k of ['far', 'mid', 'drifts', 'bushes', 'ferns', 'roof', 'poles', 'gloom', 'light']) A[k] = lerp(A[k], B[k], .35);
    }
    return A;
  }

  // The view changes how the land is laid out, not what it is.
  function look(A, V) {
    if (V.horizon) A.horizon = V.horizon;
    const n = V.counts || 1;
    for (const k of ['far', 'mid', 'bushes', 'roof']) A[k] *= n;
    A.drifts *= n * (V.drifts || 1);
    if (V.near !== undefined) A.near = A.near.map(v => v * V.near);
    if (V.roof) A.roof *= V.roof;
    if (V.over !== undefined) A.over = V.over ? A.over + V.over : 0;
    if (V.grass) A.grass *= V.grass;
    A.touch = V.touch || 0;
    if (V.side && A.side === undefined) {          // the weight of the place on one side, open on the other
      const right = random() < .5, tree = A.tree;
      A.tree = (u, z) => tree(u, z) * Math.pow(right ? u : 1 - u, 1.2) * 1.6;
      A.side = right ? 1 : 0; A.focus = right ? random(.15, .35) : random(.65, .85);
    }
    return A;
  }

  function compose() {
    const pick = random(LANDS), land = pick === 'woods' ? random(WOODS) : pick;
    const view = random(SEEN[land]), V = VIEWS[view], A = look(layout(land), V);
    const weather = random(SKIES[pick === 'woods' ? 'woods' : land]);
    return { land, view, weather, A, V, name: [SAID.land[land], SAID.view[view], SAID.weather[weather]].filter(Boolean).join(', ') };
  }

  function scene(format) {
    const [W, H] = FORMATS[format], P = compose(), { A, V } = P, air = AIR[P.weather];
    const family = Palette.choose(P.weather, air.families).name;
    const horizon = H * random(A.horizon[0], A.horizon[1]), rough = random(24, 74) * (A.crowns ? .4 : 1), fall = random(-.05, .05), off = random(999);
    let lx = W * (A.focus !== undefined ? A.focus + random(-.06, .06) : random(.15, .85)), ly = horizon - H * random(.02, .26);
    if (air.sun === 'low' || air.sun === 'setting') {   // the sun low, off to one side
      lx = W * (random() < .5 ? random(.1, .32) : random(.68, .9));
      ly = horizon - H * (air.sun === 'setting' ? random(-.01, .06) : random(.04, .12));
    }
    if (air.sun === 'high') ly = Math.min(ly, horizon - H * random(.2, .4));
    if (A.crowns) ly = H * random(.15, .55);          // seen from above, the light falls in pools on the leaves
    const r = Math.min(W, H) * random(.2, .4) * (air.sun === 'hidden' ? 1.9 : air.sun === 'break' ? .8 : 1);
    const power = A.light * air.light * random(.75, 1.2), persp = V.persp || 1.5, base = V.base ?? .085, span = V.span ?? 1.12;
    const s = {
      W, H, A, horizon, family, name: P.name, land: P.land, view: P.view, weather: P.weather, rain: air.rain || 0, sun: air.sun,
      mist: random(A.mist[0], A.mist[1]) * air.mist * (V.mist || 1) * (family === 'mist' ? 1.15 : 1), gloom: A.gloom * air.gloom * (family === 'night' ? 1.2 : 1),
      wind: randomGaussian() * .12 + (P.weather === 'storm' || P.weather === 'rain' ? .12 : 0), leafy: random(.75, 1.25), tall: V.tall || 1,
      light: { x: lx, y: ly, r, power, angle: HALF_PI + (W / 2 - lx) / W * random(.5, 1.3) },
      habits: [...shuffle(Object.keys(Trees.HABITS)).slice(0, floor(random(1, 4))), ...(random() < A.poles ? ['pole', 'pole'] : [])], kinds: shuffle(Flowers.KINDS).slice(0, floor(random(2, 5))),
      scale: z => base + span * Math.pow(Math.max(0, z), persp),
      ground: (z, x) => horizon + (H * 1.03 - horizon) * Math.pow(Math.max(0, z), persp) + (noise(x * .0021 + off, z * 2.4) - .5) * rough * (.5 + z * 1.8) + (x - W / 2) * fall * (.3 + z),
      lit: (x, y) => power * Math.exp(-((x - lx) ** 2 + ((y - ly) * .85) ** 2) / (2 * (r * 1.15) ** 2)),
    };
    s.slope = (z, x) => Math.atan2(s.ground(z, x + 20) - s.ground(z, x - 20), 40);
    if (A.trail) {                                   // a path winding away between the trees
      const c = random(.3, .7), a = random(TWO_PI), b = random(TWO_PI), turns = random(3, 6);
      s.trail = z => W * (c + .2 * Math.sin(z * turns + a) + .06 * Math.sin(z * 13 + b));
    }
    return s;
  }

  // Everything that grows, and every breath of air between, sorted by depth.
  function plant(s) {
    const { W, A } = s, things = [], wide = Math.sqrt(W / 1600), add = (type, z, o) => things.push({ type, z, ...o });
    const place = (likely, z0, z1, bias = 1) => {  // keep trying until the layout accepts the spot
      for (let i = 0; i < 24; i++) { const u = random(-.05, 1.05), z = lerp(z0, z1, Math.pow(random(), bias)); if (random() < likely(u, z)) return [u * W, z]; }
      return null;
    };
    for (let i = 0; i < A.far * wide; i++) { const p = place(A.tree, .02, .25); if (p) add('tree', p[1], { x: p[0], size: random(1.1, 2.3) }); }
    for (let i = 0; i < A.roof * wide; i++) {        // leaves overhead, thinning out where the light comes in
      const p = place((u, z) => A.tree(u, z), .1, .6), y = random(-.06, .62) * s.horizon;
      if (p && random() > s.lit(p[0], y) * .9) add('canopy', p[1], { x: p[0], y: y * (1.1 - p[1]) });
    }
    for (let i = 0; i < A.roof * .22 * wide; i++) { const p = place(A.tree, .66, .9); if (p) add('canopy', p[1], { x: p[0], y: random(-60, 50) }); }
    const taken = [];
    for (let i = 0; i < A.mid * wide; i++) {
      const p = place(A.tree, .26, .62, 1.3);
      if (!p || taken.some(q => Math.abs(q[0] - p[0]) < 34 && Math.abs(q[1] - p[1]) < .08)) continue;
      taken.push(p); add('tree', p[1], { x: p[0] });
    }
    const near = Math.round(random(A.near[0], A.near[1]) * (W < 1200 ? .75 : 1));
    for (let i = 0, side = random() < .5; i < near; i++, side = !side) {   // close trees stand at the sides, never in front of the light
      const right = A.side !== undefined ? (random() < .85 ? A.side : 1 - A.side) : side, u = random(-.03, .25);
      add('tree', random(.68, .93), { x: (right ? 1 - u : u) * W, lean: (right ? 1 : -1) * random(-.03, .1) });
    }
    if (A.crowns) {                                  // the wood seen from above: crowns in groves, with glades between
      const off = random(99);
      for (let i = 0; i < 170 * wide; i++) {
        const z = random(-.02, 1), x = random(-.06, 1.06) * W, k = s.scale(z);
        if (noise(x * .0024 + off, z * 3.1) < .36) continue;
        if (s.trail && Math.abs(x - s.trail(z)) < 50 + 150 * k) continue;
        add('crown', z, { x, r: random(110, 210), full: random(.8, 1.2) });
      }
      if (s.trail) for (let k = 0; k <= 46; k++) add('trail', k / 46 - .01);
    }
    for (let i = 0; i < A.bushes * wide; i++) { const p = place((u, z) => .35 + A.tree(u, z) * .65, .1, .95); if (p) add('bush', p[1], { x: p[0], r: random(65, 170), role: random() < .14 ? random(['bloom', 'bloom2']) : null }); }
    for (let i = 0; i < (A.bushes + A.far) * .75 * wide * A.thicket; i++) {   // a far thicket, so the forest closes behind itself
      const p = place((u, z) => .25 + A.tree(u, z) * .75, .05, .42, 1.2);
      if (p) add('bush', p[1], { x: p[0], r: random(110, 250), role: null });
    }
    for (let i = 0; i < A.ferns * wide; i++) { const p = place(() => 1, .45, 1); add('fern', p[1], { x: p[0], size: random(.7, 1.25) }); }
    const tallGrass = A.grass > 1.4 ? 1.5 : 1;
    for (let i = 0; i < 420 * wide * A.grass; i++) add('grass', Math.pow(random(), .9) * .98 + .04, { x: random(-30, W + 30), n: floor(random(4, 10)), tall: random(.6, 1.3) * (noise(i * .1, 5) + .55) * tallGrass });
    if (A.carpet) for (let k = 1; k <= 12; k++) add('carpet', k / 26 + .01, { amount: A.carpet });   // far off, the flowers are only colour
    for (let i = 0; i < A.drifts; i++) {
      const p = place(A.flower, .16, .97, .8);
      if (p) things.push(...Flowers.drift(s, p[0], p[1], floor(random(9, 34) * (1.35 - p[1] * .62) * wide), random(70, 230)));
    }
    for (let i = 0; i < (A.crowns ? 0 : 3 + A.touch); i++) {   // a few close enough to touch
      const x = W * (random() < .5 ? random(-.02, .34) : random(.66, 1.02));
      things.push(...Flowers.drift(s, x, random(.9, 1), floor(random(4, 11)), random(70, 150)));
    }
    for (let k = 0; k <= 17; k++) { add('ground', k / 17 - .004); add('litter', k / 17 + .012); }
    for (const [z, amount] of [[.07, .9], [.14, .8], [.22, .7], [.33, .5], [.46, .3], [.6, .15]]) add('veil', z, { amount });
    if (A.roof > 6) {                                // light through leaves: only where there are leaves overhead
      for (const z of [.31, .56]) add('shafts', z);
      for (const z of [.4, .52]) add('dapple', z);
    }
    for (const [z, amount] of [[.05, .9], [.1, .75], [.16, .6], [.23, .5], [.295, .4], [.44, .3], [.575, .2]]) add('soften', z, { amount });
    if (s.rain) add('rain', .575, { amount: .45 });
    return things.sort((a, b) => a.z - b.z);
  }

  // A path seen from above: worn earth, lit where the sun reaches it.
  function trail(s, gg, z) {
    const k = s.scale(z), x = s.trail(z), y = s.ground(z, x), x2 = s.trail(z + .02), y2 = s.ground(z + .02, x2), a = Math.atan2(y2 - y, x2 - x), l = s.lit(x, y);
    for (let i = 0; i < 7; i++) mark(gg, random() < .5 ? 'bristle' : 'dab', tone(random(['light', 'earth', 'light', 'mid']), z, l + .25), x + randomGaussian() * 16 * k, y + randomGaussian() * 8 * k, random(70, 150) * (.4 + k), random(26, 54) * (.4 + k), a + random(-.25, .25), random(.4, .8));
  }

  const PAINTERS = {
    tree: (s, gg, t) => Trees.paint(s, gg, t),
    canopy: (s, gg, t) => Trees.canopy(s, gg, t),
    crown: (s, gg, t) => Trees.crown(s, gg, t),
    trail: (s, gg, t) => trail(s, gg, Math.max(0, t.z)),
    flower: (s, gg, t) => Flowers.paint(s, gg, t),
    carpet: (s, gg, t) => Flowers.carpet(s, gg, t.z, t.amount),
    grass: (s, gg, t) => Vegetation.grass(s, gg, t),
    bush: (s, gg, t) => Vegetation.bush(s, gg, t),
    fern: (s, gg, t) => Vegetation.fern(s, gg, t),
    litter: (s, gg, t) => Vegetation.litter(s, gg, Math.min(1, t.z)),
    ground: (s, gg, t) => Atmosphere.ground(s, gg, Math.max(0, t.z)),
    veil: (s, gg, t) => Atmosphere.veil(s, gg, t.z, t.amount),
    shafts: (s, gg) => Atmosphere.shafts(s, gg),
    dapple: (s, gg, t) => Atmosphere.dapple(s, gg, t.z),
    soften: (s, gg, t) => Atmosphere.soften(gg, t.amount, t.z < .3 ? 3.5 : 2.5),
    rain: (s, gg, t) => Atmosphere.rain(s, gg, t.amount),
  };

  // unit: pixels per unit of the picture. The same seed gives the same place at any unit.
  function* paint(seed, format, unit) {
    Brush.prepare(seed, unit > 1.8 ? 2 : 1);
    const s = scene(format);
    const planes = PLANES.map(() => {
      const g = createGraphics(Math.round(s.W * unit), Math.round(s.H * unit));
      g.pixelDensity(1); g.scale(unit); g.unit = unit;
      return g;
    });
    const job = { scene: s, planes, progress: 0, done: false };
    yield job;
    const things = plant(s);
    job.things = things;                           // what was planted, for the reading of the place (narrative.js)
    yield* Atmosphere.sky(s, planes[0]);
    if (s.A.peaks && s.horizon > 60) yield* Atmosphere.mountains(s, planes[0]);
    if (s.horizon > 30) yield* Atmosphere.hills(s, planes[0]);
    Atmosphere.soften(planes[0], .7);
    for (let i = 0; i < things.length; i++) {
      const t = things[i], steps = PAINTERS[t.type](s, planes[PLANES.findIndex(v => t.z < v)], t);
      if (steps) yield* steps;
      job.progress = i / things.length;
      yield;
    }
    yield* foreground(s, planes);
    for (const g of planes) yield* Brush.printLook(g, .6, '#EFE6D8', unit, .45);
    job.progress = 1; job.done = true;
  }

  // What is closest to the viewer: boughs and vines reaching in over the shoulder, grass at the feet,
  // or, for some places, what the whole picture is seen through.
  function* foreground(s, planes) {
    const { W, H, A } = s, small = Math.min(W, H), gg = planes[3];
    if (A.close) yield* closeUp(s, planes);
    Atmosphere.corners(s, gg);
    yield;
    let right = A.side !== undefined ? !!A.side : random() < .5;
    for (let i = 0; i < A.over; i++, right = !right) {
      const top = random() < .6, x = top ? (right ? W * random(.72, 1) : W * random(0, .28)) : (right ? W + 20 : -20), y = top ? -20 : H * random(.02, .3), dip = random(.1, .75);
      yield* Trees.overhang(s, gg, { x, y, a: right ? PI - dip : dip, dir: right ? -1 : 1, len: small * random(.3, .58), w: random(7, 14), leaf: random(34, 60), flower: random() < .4 });
    }
    if (WOODS.includes(s.land) && random() < .55) {
      const n = floor(random(2, 7)), left = random() < .5;
      for (let i = 0; i < n; i++) {
        const x = random(W * .28);
        Vegetation.vine(s, gg, { x: left ? x : W - x, y: -10, len: H * random(.14, .42), leaf: random(20, 38), flower: random() < .3 });
        yield;
      }
    }
    if (A.crowns) {                                  // the crowns of the nearest trees, right below the viewer
      for (let i = 0, n = floor(random(2, 5)); i < n; i++) {
        const side = i % 2, x = side ? W * random(.82, 1.08) : W * random(-.08, .18);
        yield* Trees.crown(s, gg, { x, y: H * random(.62, 1.08), z: 1, r: random(260, 340), full: 1.2 });
      }
    } else for (let i = 0; i < 18; i++) {
      Vegetation.grass(s, gg, { x: random() < .5 ? random(-20, W * .36) : random(W * .64, W + 20), z: 1.04, n: 7, tall: random(.8, 1.7) });
      yield;
    }
    if (A.screen) yield* screen(s, gg);
    if (s.rain) Atmosphere.rain(s, gg, 1);
  }

  // Flowers close enough to fill the picture; the place behind them falls out of focus.
  function* closeUp(s, planes) {
    const { W, H } = s, gg = planes[3];
    for (let i = 0; i < 3; i++) Atmosphere.soften(planes[i], .85, 6);
    Atmosphere.soften(gg, .9, 5);
    yield;
    const kind = random(['daisy', 'poppy', 'wild']), n = floor(random(2, 5)), left = random() < .5, role = random() < .6 ? 'bloom' : 'bloom2';
    for (let i = 0; i < n; i++) {
      const f = n === 1 ? .5 : i / (n - 1), x = W * (left ? lerp(.14, .64, f) : lerp(.86, .36, f)) + random(-50, 50);
      const y = H * random(.26, .6) + f * H * .14, r = small(s) * random(.17, .27) * (1 - f * .45), l = s.lit(x, y);   // the first one large, the others smaller behind
      const bend = (random() < .5 ? 1 : -1) * W * random(.025, .06), from = x + random(-1, 1) * W * .08, path = [];   // always bent, never a rod
      for (let j = 0; j <= 10; j++) { const t = j / 10; path.push([lerp(from, x, t) + Math.sin(t * PI) * bend, lerp(H + 30, y + r * .3, t), 1.15 - t * .45]); }
      inkLine(gg, path, Math.min(r * .06, (H - y) * .016), tone('mid', 1, l * .4), 240, .6);
      for (let j = 2; j < 8; j += 2) {
        const p = path[j], side = j % 4 ? 1 : -1, w = r * random(.8, 1.4);   // leaves held up along the stem, not dark blots
        mark(gg, 'leaf', tone(random(['mid', 'mid', 'light']), 1, l * .5 + .1), p[0], p[1], w, w * random(.3, .45), -HALF_PI + side * random(.45, .8), random(.75, .9));
      }
      Flowers.head(gg, kind, i === n - 1 && random() < .4 ? 'bloom2' : role, x, y, r, 1, l * .6, random(-.3, .3));
      yield;
    }
    for (let i = 0; i < floor(random(2, 5)); i++) {   // a few buds still closed
      const x = W * random(.05, .95), y = H * random(.3, .75), r = small(s) * random(.02, .035);
      stem(gg, x + random(-60, 60), s.H + 20, x, y, tone('mid', 1));
      mark(gg, 'petal', tone(role, 1, .2), x, y, r * 2.2, r * 1.2, -HALF_PI + random(-.3, .3), .95);
    }
  }
  const small = s => Math.min(s.W, s.H);
  // Rule for every stem drawn here: never a straight rod. It bends along its length (one gentle
  // curve and a little sway), thins toward the flower, and is never thicker than a stalk of that
  // height would be.
  function stem(gg, x0, y0, x1, y1, col, width) {
    const len = Math.hypot(x1 - x0, y1 - y0), w = Math.min(width ?? len * .009, len * .012, 9), bend = (random() < .5 ? 1 : -1) * len * random(.05, .12), pts = [];
    for (let j = 0; j <= 12; j++) {
      const t = j / 12, sway = Math.sin(t * PI) * bend + Math.sin(t * PI * 2.6 + random(.3)) * len * .012;
      pts.push([lerp(x0, x1, t) + sway, lerp(y0, y1, t), 1.1 - t * .55]);
    }
    inkLine(gg, pts, Math.max(1.2, w), col, 235, .5);
  }

  // Looking out from inside tall grass: blades and stems right at the eye, the place seen through a gap.
  function* screen(s, gg) {
    const { W, H } = s, c = random(.32, .68), gap = random(.16, .28);
    const thick = u => Math.abs(u - c) > gap ? 1 : Math.pow(Math.abs(u - c) / gap, 3);   // how much grass stands there
    for (let pass = 0; pass < 2; pass++) {
      if (pass) { Atmosphere.soften(gg, .85, 5); yield; }   // the nearest blades are out of focus, the next ones sharp
      for (let i = 0; i < 90; i++) {
        const u = random(-.05, 1.05), t = thick(u);
        if (random() > t) continue;
        const x = u * W, len = H * random(.35, 1.05) * (.45 + .55 * t), role = pass ? random(['dark', 'mid', 'dark', 'light']) : 'dark';
        mark(gg, 'blade', tone(role, 1, s.lit(x, H * .6) * .5), x, H + random(10, 40), len, len * random(.3, .6) * (random() < .5 ? 1 : -1), -HALF_PI + s.wind + randomGaussian() * .14, pass ? random(.75, 1) : random(.5, .8));
        if (i % 12 === 0) yield;
      }
    }
    for (let i = 0, n = floor(random(2, 6)); i < n; i++) {   // a few tall flowers among them
      const u = random() < .5 ? random(0, c - gap) : random(c + gap, 1), x = u * W, y = H * random(.12, .5), r = small(s) * random(.025, .05);
      stem(gg, x + random(-60, 60), H + 20, x, y, tone('mid', 1));
      Flowers.head(gg, random(s.kinds.filter(k => !['spire', 'umbel', 'bell'].includes(k)).concat('wild')), random() < .6 ? 'bloom' : 'bloom2', x, y, r, 1, s.lit(x, y) * .5, random(-.3, .3));
      yield;
    }
  }

  return { paint, FORMATS, LAYOUTS };
})();
