/* palette.js - the colours, the families built from them, and how distance and light change them. */

const PAL = {
  cream: '#DFD2C2', straw: '#CAB277', clay: '#946C52', wood: '#74503D', brick: '#472C23', soot: '#1A0D0B',   // base, about 80%
  red: '#823730', plum: '#734358', moss: '#505B3F', brass: '#C3AD5D', rose: '#BE847F',                       // accents, about 20%
  sky: '#93ABB9', slate: '#5D6670',                                                                     // weather only: a clear sky, a rainy one
};

const Palette = (() => {
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const P = Object.fromEntries(Object.entries(PAL).map(([k, v]) => [k, rgb(v)]));
  const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const m = (a, b, t) => mixc(P[a] || a, P[b] || b, t);
  const step = v => Math.max(0, Math.min(255, Math.round(v / 10) * 10));       // few distinct colours, so tinted marks can be reused
  const hex = c => '#' + c.map(v => step(v).toString(16).padStart(2, '0')).join('');

  // One dominant family each. Lists are picked from at random, so repeats are weights.
  const FAMILIES = {
    amber: {
      sky: [m('straw', 'cream', .55), P.cream], haze: m('straw', 'cream', .45), glow: m('cream', 'straw', .25),
      dark: [P.wood, P.brick, m('wood', 'moss', .5)], mid: [P.clay, P.clay, m('clay', 'straw', .4), m('moss', 'straw', .25)], light: [P.straw, P.straw, m('straw', 'cream', .4), P.brass],
      trunk: [P.wood, P.brick], earth: [P.clay, m('clay', 'straw', .5), P.wood], blooms: [P.red, P.cream, P.brass],
    },
    night: {
      sky: [m('clay', 'brick', .55), m('wood', 'clay', .3)], haze: m('clay', 'brick', .62), glow: m('straw', 'clay', .12),
      dark: [P.soot, P.soot, m('soot', 'brick', .5)], mid: [P.brick, m('brick', 'moss', .55), m('brick', 'wood', .5)], light: [P.moss, m('moss', 'straw', .35), P.wood, P.clay],
      trunk: [P.soot, m('soot', 'brick', .4)], earth: [P.brick, m('brick', 'soot', .5), m('brick', 'moss', .4)], blooms: [P.brass, P.rose, P.cream],
    },
    blush: {
      sky: [P.cream, m('cream', 'rose', .3)], haze: m('cream', 'rose', .34), glow: m('cream', 'rose', .08),
      dark: [P.wood, m('wood', 'plum', .35), m('wood', 'moss', .5)], mid: [P.clay, m('clay', 'rose', .55), P.rose, m('moss', 'clay', .3)], light: [m('rose', 'cream', .45), P.rose, P.cream],
      trunk: [P.wood, m('brick', 'plum', .3)], earth: [m('clay', 'rose', .4), P.clay, m('moss', 'clay', .45)], blooms: [P.rose, P.red, P.cream],
    },
    fern: {
      sky: [P.cream, m('cream', 'moss', .16)], haze: m('cream', 'moss', .28), glow: m('cream', 'straw', .2),
      dark: [m('moss', 'soot', .5), m('moss', 'brick', .55), P.brick], mid: [P.moss, P.moss, m('moss', 'wood', .45), m('moss', 'straw', .25)], light: [m('moss', 'straw', .55), m('moss', 'cream', .4), P.straw],
      trunk: [P.wood, P.brick], earth: [m('moss', 'clay', .5), P.wood, m('moss', 'straw', .35)], blooms: [P.plum, P.cream, P.rose],
    },
    ember: {
      sky: [m('cream', 'clay', .25), m('cream', 'straw', .4)], haze: m('cream', 'clay', .42), glow: m('cream', 'straw', .45),
      dark: [P.brick, P.brick, m('brick', 'red', .5)], mid: [P.red, m('clay', 'red', .5), P.clay, P.wood], light: [m('clay', 'straw', .5), P.clay, P.straw],
      trunk: [P.brick, P.soot], earth: [P.wood, P.clay, m('wood', 'red', .35)], blooms: [P.brass, P.cream, P.plum],
    },
    dusk: {
      sky: [m('cream', 'plum', .35), m('cream', 'rose', .45)], haze: m('cream', 'plum', .44), glow: m('cream', 'rose', .3),
      dark: [m('soot', 'plum', .35), P.brick, P.soot], mid: [m('plum', 'brick', .4), P.plum, P.wood], light: [m('plum', 'rose', .6), P.rose, P.clay],
      trunk: [P.soot, P.brick], earth: [m('plum', 'wood', .6), P.brick, P.wood], blooms: [P.rose, P.cream, P.brass],
    },
    mist: {
      sky: [P.cream, m('cream', 'straw', .15)], haze: m('cream', 'clay', .14), glow: [236, 227, 212],
      dark: [P.wood, P.brick, m('wood', 'moss', .4)], mid: [m('clay', 'cream', .25), P.clay, m('moss', 'cream', .3)], light: [m('straw', 'cream', .5), P.cream, P.straw],
      trunk: [P.wood, P.brick], earth: [m('clay', 'cream', .35), m('straw', 'clay', .5)], blooms: [P.red, P.red, P.rose],
    },
    gold: {
      sky: [m('straw', 'cream', .35), m('brass', 'cream', .5)], haze: m('straw', 'cream', .3), glow: m('cream', 'brass', .25),
      dark: [m('moss', 'brick', .6), P.brick, P.wood], mid: [m('moss', 'brass', .35), P.moss, m('wood', 'brass', .4)], light: [P.brass, P.straw, m('brass', 'cream', .35)],
      trunk: [P.brick, P.wood], earth: [m('straw', 'clay', .4), m('moss', 'straw', .4), P.clay], blooms: [P.plum, P.red, P.cream],
    },
  };

  // The weather over a place: the sky from its top (zenith) down to the horizon (low), its clouds
  // (cloud, lit; shade, their undersides), the air that far things fade into (haze), the colour
  // of the light (glow, mixed with the family's own), and a cast laid over everything (tint).
  // depth: how far the air hides the distance.
  const WEATHER = {
    clear: {
      zenith: m('sky', 'slate', .12), low: m('cream', 'sky', .3), sky: [m('sky', 'cream', .2), m('sky', 'cream', .45)],
      cloud: [P.cream, m('cream', 'sky', .1)], shade: [m('sky', 'cream', .35), m('sky', 'slate', .1)],
      haze: m('cream', 'sky', .4), glow: m('cream', 'straw', .22), depth: [.55, .7],
    },
    overcast: {
      zenith: m('cream', 'slate', .42), low: m('cream', 'slate', .14), sky: [m('cream', 'slate', .2), m('cream', 'slate', .32)],
      cloud: [m('cream', 'slate', .12), m('cream', 'slate', .2)], shade: [m('cream', 'slate', .38), m('slate', 'cream', .45)],
      haze: m('cream', 'slate', .24), glow: m('cream', 'slate', .06), tint: [P.slate, .1], depth: [.74, .86],
    },
    fog: {
      zenith: m('cream', 'slate', .16), low: P.cream, sky: [P.cream, m('cream', 'slate', .08)],
      cloud: [P.cream, [236, 229, 218]], shade: [m('cream', 'slate', .12)],
      haze: m('cream', 'slate', .05), glow: [238, 231, 220], tint: [P.cream, .16], depth: [.95, .99],
    },
    rain: {
      zenith: m('slate', 'soot', .28), low: m('slate', 'cream', .52), sky: [m('slate', 'cream', .32), m('slate', 'cream', .48)],
      cloud: [m('slate', 'cream', .45), m('slate', 'cream', .3)], shade: [m('slate', 'soot', .2), P.slate],
      haze: m('slate', 'cream', .5), glow: m('cream', 'slate', .28), tint: [P.slate, .2], depth: [.8, .9],
    },
    golden: {
      zenith: m('sky', 'straw', .5), low: m('straw', 'cream', .1), sky: [m('straw', 'cream', .3), m('brass', 'cream', .3)],
      cloud: [m('cream', 'straw', .5), m('straw', 'rose', .2)], shade: [m('clay', 'plum', .3), m('rose', 'clay', .4)],
      haze: m('straw', 'cream', .4), glow: m('cream', 'straw', .5), tint: [P.straw, .08], depth: [.62, .78],
    },
    sunset: {
      zenith: m('plum', 'slate', .35), low: m('straw', 'rose', .3), sky: [m('rose', 'cream', .3), m('plum', 'rose', .45), m('straw', 'rose', .35)],
      cloud: [m('rose', 'straw', .45), m('straw', 'cream', .3)], shade: [m('plum', 'brick', .3), m('plum', 'slate', .3)],
      haze: m('rose', 'cream', .4), glow: m('straw', 'cream', .35), tint: [P.rose, .1], depth: [.66, .8],
    },
    morning: {
      zenith: m('cream', 'sky', .45), low: m('cream', 'straw', .1), sky: [m('cream', 'sky', .2), P.cream],
      cloud: [P.cream, m('cream', 'straw', .15)], shade: [m('cream', 'sky', .3)],
      haze: m('cream', 'sky', .16), glow: m('cream', 'straw', .3), tint: [P.cream, .1], depth: [.86, .94],
    },
    storm: {
      zenith: m('slate', 'soot', .42), low: m('cream', 'straw', .3), sky: [m('slate', 'cream', .25), m('slate', 'plum', .25)],
      cloud: [m('cream', 'straw', .25), m('slate', 'cream', .55)], shade: [m('slate', 'soot', .3), m('slate', 'plum', .35), P.slate],
      haze: m('slate', 'cream', .38), glow: m('cream', 'straw', .45), tint: [P.slate, .12], depth: [.7, .82],
    },
  };

  let family = null, hazeDepth = .82;
  // allowed: the families that agree with the weather (no night colours under a clear sky).
  function choose(weather, allowed) {
    const name = random(allowed || Object.keys(FAMILIES)), f = FAMILIES[name], w = weather && WEATHER[weather];
    family = { ...f, name, bloom: f.blooms[0], bloom2: f.blooms[1], bloom3: f.blooms[2] };
    if (random() < .35) [family.bloom, family.bloom2] = [family.bloom2, family.bloom];
    hazeDepth = random(.66, .84);
    if (w) {
      family.sky = w.sky; family.zenith = w.zenith; family.low = w.low; family.cloud = w.cloud; family.shade = w.shade;
      family.haze = mixc(w.haze, f.haze, .2); family.glow = mixc(w.glow, f.glow, .3); family.tint = w.tint;
      hazeDepth = random(w.depth[0], w.depth[1]);
    }
    return family;
  }

  // A colour as it looks at depth z (0 far, 1 near) with an amount of light on it.
  function tone(role, z = 1, lit = 0, vary = 1) {
    let c = family[role];
    if (Array.isArray(c[0])) c = random(c);
    const b = 1 + random(-.1, .1) * vary;
    c = [c[0] * b + random(-3, 5) * vary, c[1] * b, c[2] * b + random(-4, 4) * vary];
    c = mixc(c, family.haze, Math.pow(1 - constrain(z, 0, 1), 2.3) * hazeDepth);
    if (family.tint) c = mixc(c, family.tint[0], family.tint[1]);
    if (z > .62 && role === 'dark') c = mixc(c, P.soot, (z - .62) * .9);      // the closest shadows are the deepest
    if (lit > 0) c = mixc(c, family.glow, Math.min(.62, Math.max(0, lit * (.62 - z * .3))));
    return hex(c);
  }

  // the plain sky behind the clouds, from the top of the picture down to the horizon
  const sky = () => [hex(family.zenith || family.sky[0]), hex(family.low || family.haze)];

  // two colours (hex) mixed
  const mix = (a, b, t) => hex(mixc(rgb(a), rgb(b), t));

  return { choose, tone, sky, mix, WEATHER: Object.keys(WEATHER) };
})();
