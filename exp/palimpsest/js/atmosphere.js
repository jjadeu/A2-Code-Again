/* atmosphere.js - sky, distant hills, ground, haze, light, and the softening that makes distance. */

const Atmosphere = (() => {
  const { mark, wash, C } = Brush, { tone } = Palette;

  // The sky the weather brings: first the plain sky, deeper at the top, brushed in with broad
  // strokes of its own colour; then its clouds; then the light.
  function* sky(s, gg) {
    const { W, H, light } = s, c = gg.drawingContext, [top, low] = Palette.sky(), deep = Math.max(80, s.horizon + 60);
    const fill = c.createLinearGradient(0, 0, 0, deep);
    fill.addColorStop(0, top); fill.addColorStop(1, low);
    c.fillStyle = fill; c.fillRect(-60, -60, W + 120, H + 120);
    const at = y => Palette.mix(top, low, constrain(y / deep, 0, 1));
    for (let i = 0; i < 200; i++) {
      const x = random(-60, W + 60), y = random(-60, s.horizon + 120), l = s.lit(x, y), around = Math.atan2(y - light.y, x - light.x) + HALF_PI;
      const col = random() < l * .8 ? tone('glow', 1, l) : Palette.mix(at(y), tone('sky', 1, 0, .4), .3), angle = random() < .4 ? around : random(-.2, .2);
      mark(gg, random() < .55 ? 'cloud' : 'bristle', col, x, y, random(240, 540), random(90, 240), angle, random(.12, .34));
      if (i % 25 === 0) yield;
    }
    yield* CLOUDS[s.weather](s, gg);
    const sun = { hidden: .45, break: .7 }[s.sun] || 1;
    for (let i = 0; i < 26; i++) {
      const r = light.r * random(.5, 1.7);
      mark(gg, 'cloud', tone('glow', 1, 1, .3), light.x + randomGaussian() * r * .3, light.y + randomGaussian() * r * .2, r * 2, r * 1.5, random(TWO_PI), .42 * light.power * sun);
    }
    if (s.sun === 'low' || s.sun === 'setting') {   // the sun itself, low and soft, a little haze over it
      const r = Math.min(W, H) * random(.035, .06);
      for (let i = 0; i < 7; i++) mark(gg, 'dab', tone('glow', 1, 1, .2), light.x + randomGaussian() * r * .08, light.y + randomGaussian() * r * .08, r * 2.1, r * 2, random(TWO_PI), .55);
      for (let i = 0; i < 4; i++) mark(gg, 'cloud', tone('cloud', 1, .8, .2), light.x + random(-r, r) * 2, light.y + random(-.2, .5) * r, r * random(4, 7), r * random(.4, .8), random(-.06, .06), .3);
    }
  }

  // The clouds of each weather, painted with the same brush: puffs on a clear day, flat layers when
  // it is grey, long streaks lit from below at golden hour and sunset, towering masses before a storm.
  function puff(s, gg, x, y, R, shade = .3, lit = .45) {
    for (let i = 0; i < 6; i++) mark(gg, 'cloud', tone('shade', 1, 0, .3), x + random(-R, R) * .9, y + R * random(.15, .45), R * random(1.2, 1.9), R * random(.4, .7), random(-.1, .1), shade);
    const toward = Math.sign(s.light.x - x) || 1;
    for (let i = 0; i < 16; i++) {
      const a = random(-PI, 0), d = R * Math.sqrt(random()), px = x + Math.cos(a) * d * 1.15, py = y + Math.sin(a) * d * .7;
      mark(gg, 'cloud', tone(random() < .25 && (px - x) * toward > 0 ? 'glow' : 'cloud', 1, s.lit(px, py) * .6, .3), px, py, R * random(.55, .95), R * random(.45, .8), random(TWO_PI), lit * random(.7, 1.1));
    }
  }
  const CLOUDS = {
    *clear(s, gg) {
      for (let i = 0, n = floor(random(2, 7)); i < n; i++) {
        const y = random(.08, .78) * s.horizon, R = s.W * random(.045, .1) * (1.15 - y / Math.max(1, s.horizon) * .6);
        puff(s, gg, random(-.05, 1.05) * s.W, y, R, .2, .4);
        yield;
      }
    },
    *morning(s, gg) {
      for (let i = 0; i < 26; i++) mark(gg, 'cloud', tone(random() < .6 ? 'cloud' : 'shade', 1, 0, .3), random(-100, s.W + 100), random(.2, .95) * s.horizon, random(300, 700), random(40, 90), random(-.04, .04), random(.12, .28));
      yield;
    },
    *overcast(s, gg) { yield* layers(s, gg, 130, .3); },
    *fog(s, gg) { yield* layers(s, gg, 60, .16); },
    *rain(s, gg) {
      yield* layers(s, gg, 150, .4);
      for (let i = 0; i < 18; i++) {                 // curtains of rain hanging from the clouds
        const x = random(-60, s.W + 60), y = random(.35, .8) * s.horizon;
        mark(gg, 'bristle', tone('shade', 1, 0, .3), x, y, random(.4, .9) * s.horizon, random(40, 110), HALF_PI - .25 - s.wind, random(.1, .2));
      }
    },
    *golden(s, gg) { yield* streaks(s, gg, .3); },
    *sunset(s, gg) { yield* streaks(s, gg, .45); },
    *storm(s, gg) {
      for (let i = 0, n = floor(random(3, 6)); i < n; i++) {
        const R = s.W * random(.1, .2), x = random(-.1, 1.1) * s.W, y = random(.15, .7) * s.horizon;
        for (let j = 0; j < 10; j++) mark(gg, 'cloud', tone('shade', 1, 0, .4), x + randomGaussian() * R * .6, y + randomGaussian() * R * .4, R * random(1, 1.8), R * random(.6, 1.1), random(TWO_PI), random(.3, .55));
        puff(s, gg, x + random(-R, R) * .4, y - R * .35, R * .7, .45, .35);
        yield;
      }
    },
  };
  function* layers(s, gg, n, alpha) {
    for (let i = 0; i < n; i++) {
      const y = random(-60, s.horizon + 40), role = random() < .5 + y / Math.max(1, s.horizon) * .3 ? 'cloud' : 'shade';
      mark(gg, random() < .6 ? 'cloud' : 'bristle', tone(role, 1, 0, .3), random(-100, s.W + 100), y, random(420, 900), random(50, 140), random(-.05, .05), random(.4, 1) * alpha);
      if (i % 30 === 0) yield;
    }
  }
  function* streaks(s, gg, alpha) {
    for (let i = 0, n = floor(random(16, 34)); i < n; i++) {
      const x = random(-100, s.W + 100), y = random(.25, .9) * s.horizon, w = random(260, 720), l = s.lit(x, y);
      mark(gg, 'cloud', tone('shade', 1, 0, .3), x, y - 8, w, random(40, 80), random(-.03, .03), alpha);
      mark(gg, 'cloud', tone(l > .2 ? 'glow' : 'cloud', 1, l, .3), x + random(-30, 30), y + random(6, 16), w * random(.5, .9), random(26, 50), random(-.03, .03), alpha * 1.1);
      if (i % 6 === 0) yield;
    }
  }

  // Mountains far off: ranges one before another, the nearer ones darker and lower, with sharp
  // ridges, the slopes that face the light lit, and snow on the highest.
  function* mountains(s, gg) {
    const { W, H, horizon, A } = s, n = floor(random(2, 4)), tall = Math.min(horizon * .92, A.peaks * H * random(.36, .56)), snow = random() < .7;
    const toLight = Math.sign(s.light.x - W / 2) || 1;
    for (let k = 0; k < n; k++) {   // the ranges sit near enough (z) that the air does not swallow them
      const f = k / Math.max(1, n - 1), z = .22 + k * .1, amp = tall * (1 - f * .55), base = horizon - 6 * (n - k), off = random(1000), pts = [];
      const peak = random(.15, .85), spread = random(.25, .55);
      if (!k) s.summit = [peak * W, base - amp * .85];   // the highest range: where its peak stands, for narrative.js
      for (let x = -80; x <= W + 80; x += 24) {
        const u = x / W, r = 1 - Math.abs(noise(u * 3.2 + off, k * 3) * 2 - 1), r2 = 1 - Math.abs(noise(u * 9 + off, k * 3 + 1) * 2 - 1);
        pts.push([x, base - amp * (.35 + .65 * Math.exp(-(((u - peak) / spread) ** 2))) * (r * .78 + r2 * .22)]);
      }
      wash(gg, [...pts, [W + 80, horizon + 90], [-80, horizon + 90]], tone(k === n - 1 ? 'dark' : 'earth', z, 0, .3), 10, 14, .2, .2);
      yield;
      for (let i = 1; i < pts.length - 1; i++) {
        const [x, y] = pts[i], slope = (pts[i + 1][1] - pts[i - 1][1]) / 48, lit = -slope * toLight > .05, drop = Math.max(20, base - y);
        for (let j = 0; j < 3; j++) {
          const yy = y + drop * random(.05, .8), gully = random() < .5;
          mark(gg, 'bristle', tone(lit ? 'light' : 'dark', z + .03, lit ? s.lit(x, yy) + .25 : 0), x + random(-14, 14), yy, random(40, 120), random(8, 22),
            gully ? HALF_PI + random(-.5, .5) : Math.atan(slope) + random(-.15, .15), random(.12, .3));
        }
        if (snow && k < n - 1 && base - y > amp * .62) {
          const d = (base - y - amp * .62) * random(.4, 1);
          mark(gg, 'bristle', tone('cloud', z, lit ? 1 : .1, .2), x + random(-10, 10), y + d * .5, d + 20, random(8, 18), HALF_PI + random(-.6, .6), lit ? .75 : .45);
        }
        if (i % 12 === 0) yield;
      }
      veil(s, gg, z + .02, .3);
      yield;
    }
  }

  // Rain: thin slanting streaks over everything, fewer and fainter far off.
  function rain(s, gg, amount) {
    const c = gg.drawingContext, a = HALF_PI - .2 - s.wind * 1.5, n = Math.round(700 * amount * s.W / 1600), dx = Math.cos(a), dy = Math.sin(a);
    c.save(); c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const x = random(-120, s.W + 40), y = random(-60, s.H), L = random(16, 54) * (.4 + amount);
      c.strokeStyle = C(tone(random() < .65 ? 'cloud' : 'shade', 1, 0, .3), random(50, 120) * amount + 20); c.lineWidth = random(.6, 1.5);
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + dx * L, y + dy * L); c.stroke();
    }
    c.restore();
  }

  function* hills(s, gg) {
    const n = floor(random(1, s.A.peaks ? 2.5 : 4));
    for (let k = 0; k < n; k++) {
      const top = s.horizon - (n - k) * random(38, 85), amp = random(40, 130), off = random(1000), z = .03 + k * .05, pts = [];
      for (let x = -80; x <= s.W + 80; x += 60) pts.push([x, top - (noise(x * .0022 + off, k) - .4) * amp * 2]);
      wash(gg, [...pts, [s.W + 80, s.horizon + 90], [-80, s.horizon + 90]], tone('earth', z, 0, .4), 9, 14, .35, .25);
      yield;
      for (let i = 0; i < 50; i++) {
        const p = random(pts), role = random(['earth', 'light']);
        mark(gg, 'bristle', tone(role, z + .05, s.lit(p[0], p[1])), p[0] + random(-40, 40), p[1] + random(20, 90), random(80, 220), random(30, 70), random(-.5, .5), .22);
      }
      veil(s, gg, z, .5);
      yield;
    }
  }

  // Ground at one depth: long strokes along the land, lighter where the light falls.
  function ground(s, gg, z) {
    const k = s.scale(z), n = Math.round(46 * Math.max(1, s.W / 1600));
    for (let i = 0; i < n; i++) {
      const x = random(-60, s.W + 60), y = s.ground(z, x) + random(-12, 46) * (k + .25), l = s.lit(x, y) * 1.1;
      const role = random() < .1 ? 'dark' : random() < .3 + l * .5 ? 'light' : random() < .5 ? 'mid' : 'earth';
      mark(gg, random() < .4 ? 'bristle' : 'dab', tone(role, z, l, .7), x, y, random(90, 230) * (.45 + k * .7), random(30, 84) * (.35 + k), s.slope(z, x) + random(-.22, .22), random(.3, .65));
    }
  }

  // A translucent breath of air lying on the ground at depth z.
  function veil(s, gg, z, amount = 1) {
    const n = Math.round(18 * s.W / 1600) + 6;
    for (let i = 0; i < n; i++) {
      const x = random(-100, s.W + 100), y = s.ground(z, x) - random(-30, 130) * (.5 + s.scale(z)), l = s.lit(x, y);
      mark(gg, 'cloud', tone(random() < l ? 'glow' : 'haze', 1, l, .3), x, y, random(300, 620), random(90, 210), random(-.08, .08), random(.12, .34) * amount * s.mist);
    }
  }

  // Light coming through the leaves: long, very thin washes, never a hard beam.
  function shafts(s, gg) {
    const n = floor(random(5, 11)), far = Math.hypot(s.W, s.H) * .75;
    for (let i = 0; i < n; i++) {
      const a = s.light.angle + random(-.34, .34), d = far * random(.3, .6), w = random(40, 130);
      const x = s.light.x + Math.cos(a) * d, y = s.light.y + Math.sin(a) * d;
      for (let j = 0; j < 3; j++) mark(gg, 'cloud', tone('glow', 1, 1, .2), x + random(-12, 12), y + random(-12, 12), d * random(1.7, 2.3), w, a + random(-.02, .02), random(.07, .15) * s.light.power);
    }
  }

  // Spots of sun on the forest floor.
  function dapple(s, gg, z) {
    const k = s.scale(z);
    for (let i = 0; i < 70 * s.light.power; i++) {
      const x = s.light.x + randomGaussian() * s.W * .2, y = s.ground(z, x) + random(-20, 30);
      mark(gg, 'dab', tone('glow', 1, .6), x, y, random(16, 70) * (.4 + k), random(5, 15) * (.4 + k), random(-.1, .1), random(.2, .5));
    }
  }

  // Paint already on the page loses its edges before anything nearer is painted over it.
  function soften(gg, amount, factor = 4) {
    const src = gg.elt, w = Math.max(1, Math.round(src.width / factor / gg.unit)), h = Math.max(1, Math.round(src.height / factor / gg.unit));
    const small = document.createElement('canvas'); small.width = w; small.height = h;
    const c = small.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(src, 0, 0, w, h);
    const g = gg.drawingContext;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = amount; g.imageSmoothingQuality = 'high';
    g.drawImage(small, 0, 0, src.width, src.height); g.restore();
  }

  // The eye is led in by darker, closer edges.
  function corners(s, gg) {
    for (let i = 0; i < 34; i++) {
      const side = random() < .5 ? 0 : s.W, x = side + randomGaussian() * 110, y = random() < .55 ? s.H + random(-40, 70) : random(-60, s.H);
      mark(gg, 'cloud', tone('dark', 1, 0), x, y, random(260, 480), random(200, 420), random(TWO_PI), random(.08, .2) * s.gloom);
    }
  }

  return { sky, mountains, rain, hills, ground, veil, shafts, dapple, soften, corners };
})();
