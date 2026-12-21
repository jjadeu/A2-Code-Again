/* =========================================================================
   PALIMPSEST: what each painted place says  (Afghanistan)

   A palimpsest is a page written over again, the older writing still showing through.
   The painting works the same way: far layers of trees are painted first, softened and
   blurred, and newer strokes are laid over them. This file reads a finished place from
   the choices the generator actually made (forestGenerator.js: its land, view, weather,
   light and mist, and everything it planted) and finds its part of one larger story:
   the women of Afghanistan, their struggle carried on from one generation to the next,
   many small acts adding up, and the courage to keep speaking.

     read(scene, things)  the place in plain terms: how wooded, how much in flower,
                          mountains, the weather, where the light comes in
     tell(traits)         the theme and the words for it, beside the picture
     notes(traits)        two or three short notes, each on one thing in this picture,
                          with the point (in the picture's own pixels) it is about

   The words are in WORDS below, so they can be changed without touching the logic.
   A place keeps the same story whenever it is painted, since its choices come from its seed.
   ========================================================================= */
const Palimpsest = (() => {
  // The weather, gathered into six kinds of light.
  const SKY = { clear: 'bright', golden: 'low', sunset: 'low', rain: 'wet', storm: 'storm', fog: 'veiled', morning: 'veiled', overcast: 'grey' };

  const WORDS = {
    // The main reading of the place: what it shows most. title, then the opening of the story.
    themes: {
      forest: ['Collective strength',
        'Every tree here is painted over the ones behind it, and none of them stands alone. This is how a movement grows: one act of courage laid on another, until there are too many voices to silence.'],
      clearing: ['An opening, made by many',
        'The trees close in on every side, and still a space stays open at the centre. It did not open by itself. It is kept open by those who refuse to stop.'],
      bare: ['Enduring a bare season',
        'Few trees stand on this land, and much of it lies empty. The emptiness is real, but it is not the end of the story: the ones still standing hold the ground for what has not yet grown.'],
      flowers: ['Small acts, gathered',
        'No single flower changes a field. Thousands of small ones, each easy to overlook, turn the whole land another colour, as quiet refusals and secret lessons, gathered, change what a society can ignore.'],
      mountains: ['What stands in the way',
        'The mountains are what still stands in the way, and they will not move soon. But they cannot erase the path already walked below them. Every generation inherits both the obstacle and the courage of those who came before.'],
      canopy: ['The whole, seen from above',
        'From above, no single tree can be told apart; there is only the forest, and the paths worn through it by many feet. Seen from close by, every one of those steps looked small.'],
      grass: ['Seeing through',
        'The place is seen through blades of grass, as the world is seen through the mesh of a chadari. What stands before the eyes narrows the view. It does not take away what lies beyond it.'],
      close: ['One voice, up close',
        'Up close, one flower fills the picture and the field behind it blurs. This is a single voice at its full size: small against the land, and still the thing that holds the eye.'],
    },
    // The weather's turn of the story: for a full place, and for a bare one.
    skies: {
      bright: ['under a clear sky',
        'In clear light the growth is plain to see. It was laid down layer by layer, long before anyone noticed.',
        'A clear sky hides nothing: not how little there is, and not that it is still here.'],
      low: ['in a low light',
        'The low sun reaches in only at an angle. Light like this does not arrive all at once; it comes through openings that others kept from closing.',
        'The last light lies long across the ground. It does not promise what comes next, but it shows the way that is still open.'],
      wet: ['in the rain',
        'The rain falls on all of it. Hard seasons do not stop what is growing; they are what it grows through.',
        'Rain darkens the open ground. The present is hard, and it does not decide what will grow here after it.'],
      storm: ['under storm clouds',
        'Storm clouds hang over all of it, and the light still breaks through in places. Hard seasons do not stop what is growing; they are what it grows through.',
        'Storm clouds hang low over the open land. The present is hard, and it does not decide what will grow here after it.'],
      veiled: ['where no one is looking',
        'Mist hides the older layers, but they are still painted underneath. Much resistance is like this: present, unseen, holding up what can be seen.',
        'Mist takes the far side of the land from view. Not being seen is not the same as not being there.'],
      grey: ['on an ordinary day',
        'On a grey day nothing shines, and the work goes on anyway, unremarked, as most of it always has.',
        'A grey, ordinary day: no light to point the way, only the choice to keep standing in it.'],
    },
    // Notes on single things in the picture. Each is about what it points at, not the whole story.
    notes: {
      layers: 'Trees painted over trees. Each layer rests on the one before it, as each generation\'s struggle rests on the last.',
      faded: 'The oldest layers are blurred on purpose: the past sinks out of sight and becomes the ground for what comes next.',
      fog: 'Behind the mist the far trees are still there, like voices the world does not hear.',
      strokes: 'The newest strokes, nearest to you. Each is one small act; the picture is made of nothing else.',
      flowers: 'Each bloom is a single touch of the brush, easy to miss alone. Together they change the colour of the field.',
      mountains: 'The mountains: what is still in the way. The path below them has already been walked.',
      light: 'Light comes in where the leaves are thinnest: an opening kept by those who did not stop.',
      sun: 'A low, uncertain light. It shows a way; it does not promise one.',
      rain: 'The rain is painted last, over everything. The hardship is real, and it falls on all of it.',
      empty: 'Empty ground. Not nothing: room for something to grow.',
      screen: 'Blades right at the eye, like the mesh of a chadari: the view narrowed, not taken away.',
      trail: 'A path worn by many feet, seen whole only from above.',
      crowns: 'Crown over crown, each painted on the last: no tree can be told apart, and none of them is missing.',
      close: 'One bloom, given its full size.',
    },
  };

  // ---------- reading the place ----------
  function read(s, things = []) {
    const { W, H } = s, at = (x, y) => [Math.max(W * .04, Math.min(W * .96, x)), Math.max(H * .05, Math.min(H * .95, y))];
    const trees = things.filter(t => t.type === 'tree'), flowers = things.filter(t => t.type === 'flower');
    const far = trees.filter(t => t.z < .26), mid = trees.filter(t => t.z >= .26 && t.z < .66), near = trees.filter(t => t.z >= .66);
    const tops = things.filter(t => t.type === 'crown'), crowns = tops.length, canopy = things.filter(t => t.type === 'canopy').length;
    const topOf = t => at(t.x, s.ground(t.z, t.x));
    const crownOf = t => { const k = s.scale(t.z); return at(t.x, s.ground(t.z, t.x) - k * 1180 * .55 * (s.tall || 1)); };
    const headOf = f => { const k = s.scale(f.z); return at(f.x, s.ground(f.z, f.x) - k * 118 * (f.tall || 1)); };
    // the middle of the thickest group of a list of things, by where they stand across the picture
    const cluster = (list, where) => {
      if (!list.length) return null;
      const bins = Array.from({ length: 8 }, () => []);
      list.forEach(t => bins[Math.max(0, Math.min(7, Math.floor(t.x / W * 8)))].push(t));
      const best = bins.reduce((a, b) => (b.length > a.length ? b : a));
      const pts = best.map(where);
      return at(pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length);
    };
    const sky = SKY[s.weather] || 'grey';
    const L = s.light, sunIn = s.sun !== 'hidden' && L.x > W * .03 && L.x < W * .97 && L.y > H * .03 && L.y < H * .92 && L.power > .6;
    const wood = trees.length + crowns * .5 + canopy * .3;
    const t = {
      W, H, land: s.land, view: s.view, weather: s.weather, sky, mist: s.mist, rain: !!s.rain, sunIn,
      trees: trees.length, far: far.length, mid: mid.length, near: near.length, wood, crowns, canopy,
      flowers: flowers.length, carpet: !!s.A.carpet, mountains: !!(s.A.peaks && s.horizon > 60),   // as forestGenerator decides to paint them
      screen: !!s.A.screen, close: !!s.A.close, trail: !!s.trail,
      // a gap among the trees: the clearing itself, or a deep forest opened by a low sun
      clearing: s.land === 'open clearing' || (s.land === 'deep forest' && sky === 'low'),
      // where each thing to be pointed at is in the picture
      spots: {
        layers: cluster(mid.length > 2 ? mid : far, crownOf),
        crowns: cluster(tops.filter(t => t.z > .3 && t.z < .8), topOf),
        faded: far.length ? cluster(far, t => at(t.x, s.ground(t.z, t.x) - s.scale(t.z) * 300))
          : tops.length ? cluster(tops.filter(t => t.z < .3), topOf) : at(W * .5, s.horizon - H * .04),
        strokes: near.length ? crownOf(near[0]) : at(W * .12, H * .9),
        flowers: cluster(flowers.filter(f => f.z > .4), headOf) || cluster(flowers, headOf),
        mountains: s.summit ? at(s.summit[0], s.summit[1]) : null,
        light: at(L.x, L.y),
        rain: at(W * .7, H * .3),
        empty: at(trees.length ? W * (trees.reduce((a, t) => a + t.x, 0) / trees.length / W < .5 ? .72 : .28) : W * .55, (s.horizon + H) / 2),
        screen: at(W * .08, H * .78),
        trail: s.trail ? at(s.trail(.45), s.ground(.45, s.trail(.45))) : null,
        close: at(W * .5, H * .45),
      },
    };
    t.primary = primary(t);
    return t;
  }

  // What the place shows most. The land comes first where it settles the matter; otherwise
  // how wooded it is and how much is in flower.
  function primary(t) {
    if (t.land === 'treetops') return 'canopy';
    if (t.screen) return 'grass';
    if (t.close) return 'close';
    if (t.mountains && t.trees < 25 && t.flowers < 300) return 'mountains';   // unless the field before them is all in flower
    if (t.wood >= 45) return t.clearing && t.sunIn ? 'clearing' : 'forest';
    if (t.flowers >= 220 || (t.carpet && t.flowers >= 80)) return 'flowers';
    if (t.wood >= 25) return t.clearing ? 'clearing' : 'forest';
    return 'bare';
  }

  // ---------- the story beside the picture ----------
  function tell(t) {
    const [title, opening] = WORDS.themes[t.primary], sky = WORDS.skies[t.sky];
    const bare = t.primary === 'bare' || t.primary === 'mountains';
    return { key: t.primary + '/' + t.sky, theme: title, mood: sky[0], text: opening + ' ' + sky[bare ? 2 : 1] };
  }

  // ---------- notes on the picture ----------
  // Only for what is there: up to three, the one that belongs to the main reading first.
  function notes(t, most = 3) {
    const N = WORDS.notes, S = t.spots, out = [], add = (key, text = N[key], spot = S[key]) => {
      if (spot && out.length < most && !out.some(n => n.key === key)) out.push({ key, text, at: spot });
    };
    const veiled = t.sky === 'veiled' || t.mist > 1.5;
    ({
      forest: () => add('layers'),
      clearing: () => t.sunIn ? add('light') : add('layers'),
      bare: () => add('empty'),
      flowers: () => add('flowers'),
      mountains: () => add('mountains'),
      canopy: () => { if (t.trail) add('trail'); add('crowns'); },
      grass: () => add('screen'),
      close: () => add('close'),
    })[t.primary]();
    // then what else this picture holds: the weather over it, its oldest layers, its newest strokes
    if (t.rain) add('rain');
    if (t.far > 4 || (t.crowns && veiled)) veiled ? add('faded', N.fog) : add('faded');
    if (t.primary !== 'canopy') add('strokes');
    if (t.mountains) add('mountains');
    if (t.sunIn && t.sky === 'low') add('sun', N.sun, S.light);
    if (t.flowers > 100 && t.primary !== 'canopy') add('flowers');
    if (t.mid > 4) add('layers');
    if (t.crowns) add('crowns');
    return out;
  }

  return { read, tell, notes, WORDS };
})();
