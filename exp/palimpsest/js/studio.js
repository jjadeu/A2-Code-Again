/* =========================================================================
   PALIMPSEST  (Afghanistan)

   A small painting studio, opened from the "Palimpsest" sheet on the desk.
   The forest is the Generative Forest (https://jjadeu.github.io/A2-Spec/). Its seven
   generator files sit beside this one (forestGenerator.js and atmosphere.js also note
   what they planted and where the highest peak stands, for narrative.js):
     brush.js  palette.js  atmosphere.js  treeGenerator.js  flowerGenerator.js
     vegetationGenerator.js  forestGenerator.js
   Each finished place is read by narrative.js, which gives it its part of the story:
   a theme and its words beside the picture, and a few notes pointing into it.
   They were written for p5.js in global mode. Here they run inside the studio's own
   p5 instance: kit() reads them and hands them that instance's random(), noise(),
   createGraphics() and so on, so the site's other sketches are left alone.
   What follows kit() is the original main.js (painting schedule, looking around,
   seed, saving), fitted into the studio instead of the whole window.

   paintStudio(sheet) returns open() and remove(). The look is in style.css.
   ========================================================================= */
const STUDIO = {
  files: ['brush', 'palette', 'atmosphere', 'treeGenerator', 'flowerGenerator', 'vegetationGenerator', 'forestGenerator'],
  exportUnit: 2.5,       // the saved picture is painted again at 2.5 x 1600 = 4000 pixels wide
  frameBudget: 26,       // milliseconds of painting per frame, as in the original
  version: 9             // raise it when a generator file changes, so no browser keeps the old one
};

// The p5.js functions the forest calls, taken from the studio's instance.
const STUDIO_NAMES = ['random', 'randomGaussian', 'randomSeed', 'noise', 'noiseSeed', 'createGraphics', 'constrain',
  'floor', 'lerp', 'map', 'shuffle', 'color', 'red', 'green', 'blue'];
let studioSource = null;
function studioKit(p) {
  studioSource ??= Promise.all(STUDIO.files.map(name =>
    fetch('js/' + name + '.js?v=' + STUDIO.version).then(r => { if (!r.ok) throw new Error(name); return r.text(); })
  )).then(texts => texts.join('\n;\n'));
  return studioSource.then(source => new Function('p',
    'const {PI, HALF_PI, TWO_PI} = p;\n' +
    STUDIO_NAMES.map(n => `const ${n} = p.${n}.bind(p);`).join('\n') + '\n' +
    source + '\nreturn {Forest, Brush};')(p));
}

/* The stamps on the back of the postcard: six of them, each a place or a thing that belongs to
   Afghanistan, drawn here in the site's colours. A new postcard takes one at random (never the one
   just used). Each shares the perforated edge, the slightly uneven printing, the country's name
   in English and in Dari/Pashto, and a value in afghani.
     tulips   red tulips before snowy mountains: the red flower (gul-e surkh) of the spring new year in the north
     jam      the Minaret of Jam, standing alone in its river valley in Ghor
     amir     the lakes of Band-e Amir, deep blue behind their pale natural dams, below ochre cliffs
     anar     pomegranates of Kandahar on the branch, one broken open
     doves    the blue domes of the shrine at Mazar-i-Sharif and its white doves
     kites    kites over the houses on Kabul's hillsides */
const STAMPS = (() => {
  const tulip = (x, y, s, turn) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">
      <path d="M0 0 C-1 10 -.6 20 0 30" stroke="#505B3F" stroke-width="1.5" fill="none"/>
      <path d="M0 22 C-7 16 -10 8 -9 2 C-5 8 -2 14 0 22Z" fill="#505B3F"/>
      <path d="M0 26 C6 21 9 13 9 8 C5 13 2 18 0 26Z" fill="#5F6A48"/>
      <path d="M-5 0 C-5.6 -7 -3 -11 -2.2 -11 L0 -7 L2.2 -11 C3 -11 5.6 -7 5 0 C4 4 -4 4 -5 0Z" fill="#823730"/>
      <path d="M-2.4 -1 C-3 -6 -1.8 -9 -1.2 -9.6 L0 -6.6 C-.8 -4 -1.4 -2 -2.4 -1Z" fill="#BE847F" opacity=".7"/></g>`;
  const panel = '<rect x="9" y="9" width="82" height="106" fill="url(#af-stamp-sky)"/>';
  const dove = (x, y, s, t = 0) => `<path transform="translate(${x} ${y}) rotate(${t}) scale(${s})" d="M-6 -1 C-3 -4 -1 -3 0 0 C1 -3 3 -4 6 -1 C3 -1.6 1.4 0 0 1.4 C-1.4 0 -3 -1.6 -6 -1Z" fill="#F3ECDF"/>`;
  const kite = (x, y, s, t, c, c2) => `<g transform="translate(${x} ${y}) rotate(${t}) scale(${s})">
      <path d="M0 -7 L5.5 0 L0 9 L-5.5 0Z" fill="${c}"/><path d="M0 -7 L5.5 0 L0 0Z" fill="${c2}"/><path d="M0 -7 V9 M-5.5 0 H5.5" stroke="#472C23" stroke-width=".35"/>
      <path d="M0 9 C2 14 -2 17 1 22" stroke="#472C23" stroke-width=".4" fill="none"/></g>`;
  return [
    { name: 'tulips', value: 'Af 10', label: 'red tulips before snowy mountains', art: `${panel}
        <circle cx="70" cy="37" r="7.5" fill="#E9D9A8"/>
        <path d="M9 74 L19 58 L25 63 L38 41 L47 54 L56 46 L68 61 L78 50 L91 64 V92 H9Z" fill="#734358" opacity=".78"/>
        <path d="M34.6 47 L38 41 L42 47.2 L39.6 46 L38 48.6 L36.6 46.4Z M53.4 48.6 L56 46 L59.6 50.6 L57.4 49.8 L56 51.6Z M75.6 52.6 L78 50 L81 54 L79 53.4 L77.8 55Z" fill="#F3ECDF"/>
        <path d="M9 80 C22 70 34 76 48 72 C62 68 76 76 91 71 V100 H9Z" fill="#9A9A6C"/>
        <path d="M9 91 C30 86 60 90 91 86 V100 H9Z" fill="#B4A976"/>
        ${tulip(27, 77, 1.25, -9)}${tulip(48, 71, 1.45, 3)}${tulip(70, 79, 1.2, 11)}`, sky: ['#D9C38E', '#EFE3C9'] },
    { name: 'jam', value: 'Af 5', label: 'the Minaret of Jam in its valley', art: `${panel}
        <path d="M9 52 L20 40 L30 50 L36 72 L36 100 H9Z" fill="#946C52"/><path d="M91 46 L80 38 L69 52 L64 74 L64 100 H91Z" fill="#74503D"/>
        <path d="M9 64 L18 56 L27 66 L31 100 H9Z" fill="#74503D" opacity=".7"/><path d="M91 62 L83 58 L74 70 L70 100 H91Z" fill="#946C52" opacity=".7"/>
        <path d="M28 100 C38 92 46 96 52 90 C58 96 64 92 72 100Z" fill="#93ABB9"/><path d="M36 97 C44 94 50 96 56 93" stroke="#F3ECDF" stroke-width=".6" fill="none" opacity=".8"/>
        <path d="M44 92 L56 92 L54.6 60 L45.4 60Z" fill="#B7845E"/><path d="M45.8 60 L54.2 60 L53.2 44 L46.8 44Z" fill="#B7845E"/>
        <path d="M47.4 44 L52.6 44 L52.2 33 L47.8 33Z" fill="#B7845E"/><path d="M47 33 H53 L52 30.5 H48Z" fill="#946C52"/>
        <path d="M44 92 L46 92 L45.6 60 L45.4 60Z M47 44 L48.6 44 L48.4 33 L47.8 33Z" fill="#74503D" opacity=".5"/>
        <path d="M44.4 82 H55.6 M44.8 72 H55.2 M45.1 66 H54.9 M45 60 H55 M46.4 52 H53.6 M46.8 44 H53.2 M47.6 38 H52.4" stroke="#E6CFA0" stroke-width=".9"/>
        <path d="M44.6 77 H55.4 M45.2 63 H54.8 M46.6 48 H53.4" stroke="#734358" stroke-width=".6" stroke-dasharray="1 .8"/>
        <path d="M44 92 H56" stroke="#472C23" stroke-width=".8"/>`, sky: ['#CFC2A6', '#EFE6D3'] },
    { name: 'amir', value: 'Af 20', label: 'the blue lakes of Band-e Amir below ochre cliffs', art: `${panel}
        <path d="M9 34 L24 30 L40 33 L58 28 L76 32 L91 29 V66 H9Z" fill="#CAB277"/>
        <path d="M9 42 L30 38 L52 41 L74 37 L91 40 V66 H9Z" fill="#B7956A"/>
        <path d="M9 50 L26 47 L50 50 L70 46 L91 49 V66 H9Z" fill="#946C52"/>
        <path d="M14 36 H32 M50 34 H70 M20 44 H40 M60 43 H84 M12 54 H28 M54 53 H72" stroke="#E6CFA0" stroke-width=".7" opacity=".8"/>
        <path d="M9 62 C30 58 60 60 91 58 V100 H9Z" fill="#3F6E8C"/>
        <path d="M9 64 C30 61 60 62 91 60" stroke="#EFE6D8" stroke-width="2.2" fill="none"/>
        <path d="M9 80 C28 76 64 79 91 76" stroke="#EFE6D8" stroke-width="1.8" fill="none"/>
        <path d="M9 82 C28 78 64 81 91 78 V100 H9Z" fill="#4F86A0"/>
        <path d="M18 70 H34 M48 72 H70 M24 90 H44 M58 92 H80" stroke="#93ABB9" stroke-width=".8" opacity=".9"/>`, sky: ['#AFC2CB', '#EDE7DA'] },
    { name: 'anar', value: 'Af 2', label: 'pomegranates on the branch, one broken open', art: `${panel}
        <g transform="translate(0 8)">
        <path d="M6 30 C30 34 52 28 94 40" stroke="#74503D" stroke-width="2.4" fill="none"/>
        <path d="M24 32 C22 22 30 18 34 20 C32 26 28 30 24 32Z M44 31 C46 21 54 20 57 24 C52 28 48 30 44 31Z M64 34 C66 26 74 26 76 30 C72 33 68 34 64 34Z M70 37 C66 44 70 50 74 50 C74 44 72 40 70 37Z" fill="#505B3F"/>
        <path d="M34 31 C30 40 36 46 40 44 C40 38 37 34 34 31Z" fill="#5F6A48"/>
        <path d="M38 33 V42" stroke="#74503D" stroke-width="1"/>
        <circle cx="38" cy="58" r="16" fill="#823730"/><path d="M33.5 43.6 L35 39.6 L37 42.6 L38 39 L39.4 42.6 L41.4 39.8 L42.6 43.8Z" fill="#6B2A26"/>
        <path d="M27 50 C29 46 33 44 36 44" stroke="#BE847F" stroke-width="1.6" fill="none" opacity=".75"/>
        <path d="M62 44 V50" stroke="#74503D" stroke-width="1"/>
        <path d="M48 66 C48 56 56 50 63 50 C71 50 77 57 77 66 C77 76 70 82 62 82 C54 82 48 76 48 66Z" fill="#823730"/>
        <path d="M52 66 C52 59 57 54 62.5 54 C68 54 73 59 73 66 C73 73 68 78 62.5 78 C57 78 52 73 52 66Z" fill="#EFE3C9"/>
        <g fill="#B23C3A">${[[56, 60], [60, 58], [64, 58], [68, 61], [55, 65], [59, 63], [63, 63], [67, 65], [70, 67], [56, 70], [60, 68], [64, 68], [68, 71], [58, 74], [62, 73], [66, 75]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.7" ry="2.1"/>`).join('')}</g>
        <path d="M62 54 V78 M52.6 66 H72.4" stroke="#E6D3A6" stroke-width=".8"/>
        </g>
        <path d="M9 92 C30 88 60 94 91 90 V100 H9Z" fill="#CAB277" opacity=".7"/>`, sky: ['#E6D3A6', '#F3ECDF'] },
    { name: 'doves', value: 'Af 25', label: 'the blue domes of Mazar-i-Sharif and white doves', art: `${panel}
        ${dove(26, 36, 1, -12)}${dove(64, 31, .8, 8)}${dove(78, 40, .7, -6)}${dove(40, 29, .6, 10)}
        <path d="M18 98 V58 H22 V98Z M78 98 V58 H82 V98Z" fill="#4F86A0"/><path d="M17.4 58 H22.6 L20 52Z M77.4 58 H82.6 L80 52Z" fill="#3F6E8C"/>
        <path d="M18 64 H22 M18 72 H22 M78 64 H82 M78 72 H82" stroke="#E6CFA0" stroke-width=".8"/>
        <path d="M26 98 V70 H74 V98Z" fill="#E9DFC9"/><path d="M26 70 H74" stroke="#4F86A0" stroke-width="2.4"/>
        <path d="M33 70 C33 58 40 52 50 50 C60 52 67 58 67 70Z" fill="#4F86A0"/>
        <path d="M38 70 C38 61 43 56 50 54.6" stroke="#93ABB9" stroke-width="1.4" fill="none"/>
        <path d="M50 50 V44" stroke="#C3AD5D" stroke-width="1"/><circle cx="50" cy="43" r="1.2" fill="#C3AD5D"/>
        <path d="M44 98 V84 C44 79 56 79 56 84 V98Z" fill="#3F6E8C"/><path d="M30 98 V86 C30 83 37 83 37 86 V98Z M63 98 V86 C63 83 70 83 70 86 V98Z" fill="#4F86A0"/>
        <path d="M26 76 H74" stroke="#6FA3A8" stroke-width="1" stroke-dasharray="2 1.2"/>
        ${dove(40, 93, .55)}${dove(60, 95, .5, 6)}`, sky: ['#C8D2D2', '#F0EADF'] },
    { name: 'kites', value: 'Af 50', label: 'kites over the houses on Kabul\'s hillsides', art: `${panel}
        <path d="M36 92 C40 70 30 56 24 40 M58 90 C60 70 66 58 70 34 M50 92 C50 72 48 62 48 54" stroke="#472C23" stroke-width=".35" fill="none" opacity=".7"/>
        ${kite(24, 34, 1.15, -14, '#823730', '#BE847F')}${kite(70, 28, 1, 10, '#734358', '#BE847F')}${kite(48, 48, .8, -4, '#C3AD5D', '#E6D3A6')}
        <path d="M9 78 C24 68 40 72 54 66 C68 62 80 68 91 64 V100 H9Z" fill="#B7956A"/>
        <g>${[[12, 82, 7, 6, '#DFD2C2'], [20, 78, 6, 7, '#CAB277'], [27, 80, 7, 5, '#EFE3C9'], [35, 76, 6, 6, '#BE847F'], [42, 74, 7, 6, '#DFD2C2'], [50, 71, 6, 6, '#CAB277'], [57, 70, 7, 5, '#EFE3C9'], [65, 68, 6, 6, '#DFD2C2'], [73, 70, 7, 6, '#BE847F'], [81, 68, 7, 6, '#CAB277'],
            [14, 89, 7, 6, '#CAB277'], [22, 87, 6, 6, '#EFE3C9'], [30, 86, 7, 6, '#DFD2C2'], [38, 84, 6, 6, '#CAB277'], [46, 82, 7, 6, '#BE847F'], [54, 80, 6, 6, '#DFD2C2'], [62, 78, 7, 6, '#CAB277'], [70, 78, 6, 6, '#EFE3C9'], [78, 77, 7, 6, '#DFD2C2'], [86, 76, 6, 6, '#BE847F']]
            .map(([x, y, w, h, c]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/><rect x="${x + 2}" y="${y + 2}" width="1.6" height="1.8" fill="#472C23" opacity=".7"/>`).join('')}</g>
        <path d="M9 94 C30 90 60 94 91 90 V100 H9Z" fill="#946C52"/>`, sky: ['#B9C6C4', '#EFE6D6'] },
  ];
})();
// Drawn as if in coloured pencil rather than printed from vectors: every shape wavers a little
// (wobble), is outlined in a soft brown pencil line, is filled with a waxy, streaked colour that lets
// the paper show through (tooth), and is shaded with light diagonal hatching. The lettering wavers
// only a little, so it stays easy to read.
function afghanStamp(i = 0) {
  const st = STAMPS[i], holes = [];
  for (let k = 0; k <= 12; k++) holes.push([k * 100 / 12, 0], [k * 100 / 12, 124]);
  for (let k = 1; k < 15; k++) holes.push([0, k * 124 / 15], [100, k * 124 / 15]);
  return `<svg class="af-stamp" viewBox="0 0 100 124" role="img" aria-label="A postage stamp of Afghanistan: ${st.label}">
    <defs>
      <style>
        .af-stamp .art :is(path, circle, ellipse, rect):not([stroke]):not([fill^="url"]) {stroke:#472C23; stroke-opacity:.55; stroke-width:.55; stroke-linejoin:round; stroke-linecap:round}
      </style>
      <mask id="af-stamp-edge"><rect width="100" height="124" fill="#fff"/>${holes.map(([x, y]) => `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="3.1"/>`).join('')}</mask>
      <pattern id="af-stamp-hatch" width="2.2" height="2.2" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
        <path d="M0 .6 H2.2" stroke="#472C23" stroke-width=".32"/>
      </pattern>
      <filter id="af-stamp-print" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency=".11" numOctaves="2" seed="4" result="wobble"/>
        <feDisplacementMap in="SourceGraphic" in2="wobble" scale="1.5" xChannelSelector="R" yChannelSelector="G" result="drawn"/>
        <feTurbulence type="fractalNoise" baseFrequency="1.1 .55" numOctaves="2" seed="9" result="grain"/>
        <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.8 0 0 0 1.9" result="tooth"/>
        <feComposite in="drawn" in2="tooth" operator="in"/>
      </filter>
      <filter id="af-stamp-type" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency=".3" numOctaves="1" seed="2" result="w"/>
        <feDisplacementMap in="SourceGraphic" in2="w" scale=".9" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
      ${`<linearGradient id="af-stamp-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${st.sky[0]}"/><stop offset="1" stop-color="${st.sky[1]}"/></linearGradient>`}
    </defs>
    <g mask="url(#af-stamp-edge)">
      <rect width="100" height="124" fill="#F3ECDF"/>
      <g filter="url(#af-stamp-print)">
        <g class="art">${st.art}</g>
        <rect x="9" y="9" width="82" height="90" fill="url(#af-stamp-hatch)" opacity=".16"/>
        <rect x="9" y="99" width="82" height="16" fill="#F3ECDF"/>
        <rect x="9" y="9" width="82" height="106" fill="none" stroke="#734358" stroke-width=".9"/>
      </g>
      <g filter="url(#af-stamp-type)">
        <text x="50" y="110.6" text-anchor="middle" font-family="'Darker Grotesque', sans-serif" font-weight="800" font-size="9.2" letter-spacing=".9" fill="#734358">AFGHANISTAN</text>
        <text x="13" y="21" font-family="'Darker Grotesque', sans-serif" font-weight="800" font-size="10" fill="#472C23">${st.value}</text>
        <text x="87.5" y="20.5" text-anchor="end" font-family="Tahoma, 'Segoe UI', sans-serif" font-size="7.2" fill="#472C23">افغانستان</text>
      </g>
    </g>
  </svg>`;
}

// The postmark struck on the back when the piece is taken: a double ring with the place and the day,
// and wavy cancel lines, in red ink that has caught the paper unevenly. Each strike is a little different.
function postmarkSvg(strike = 1) {
  const day = new Date(), months = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const date = `${day.getDate()} ${months[day.getMonth()]} ${String(day.getFullYear()).slice(2)}`;
  const wave = y => `M150,${y} q11,-10 22,0 t22,0 t22,0 t22,0 t22,0 t22,0`;
  const tilt = (strike * 47) % 60 - 30;
  return `<svg class="pm" viewBox="0 0 300 180" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <filter id="pm-ink-${strike}" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="${strike * 13}" result="grain"/>
        <feColorMatrix in="grain" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.6 1.75" result="spots"/>
        <feComposite in="SourceGraphic" in2="spots" operator="in" result="inked"/>
        <feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="1" seed="${strike * 5}" result="wob"/>
        <feDisplacementMap in="inked" in2="wob" scale="2.4" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
      <linearGradient id="pm-press-${strike}" gradientTransform="rotate(${tilt} .5 .5)"><stop offset="0" stop-color="#fff" stop-opacity=".62"/><stop offset=".55" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity=".82"/></linearGradient>
      <mask id="pm-mask-${strike}"><rect width="300" height="180" fill="url(#pm-press-${strike})"/></mask>
      <path id="pm-top-${strike}" d="M38,90a52,52 0 0 1 104,0"/><path id="pm-bottom-${strike}" d="M26,90a64,64 0 0 0 128,0"/>
    </defs>
    <g mask="url(#pm-mask-${strike})"><g filter="url(#pm-ink-${strike})" fill="none" stroke="#823730" style="font-family:'Darker Grotesque', sans-serif">
      <circle cx="90" cy="90" r="78" stroke-width="4"/><circle cx="90" cy="90" r="70" stroke-width="1.6"/>
      ${[42, 66, 90, 114, 138].map(y => `<path d="${wave(y)}" stroke-width="3.4" stroke-linecap="round"/>`).join('')}
      <text fill="#823730" stroke="none" font-size="17" font-weight="800" letter-spacing="3" text-anchor="middle"><textPath href="#pm-top-${strike}" startOffset="50%">KABUL</textPath></text>
      <text fill="#823730" stroke="none" font-size="15" font-weight="800" letter-spacing="2.4" text-anchor="middle"><textPath href="#pm-bottom-${strike}" startOffset="50%">AFGHANISTAN</textPath></text>
      <text x="90" y="86" fill="#823730" stroke="none" font-size="22" font-weight="800" text-anchor="middle">${date}</text>
      <text x="90" y="108" fill="#823730" stroke="none" font-size="12" font-weight="800" letter-spacing="3.5" text-anchor="middle">TAKEN</text>
    </g></g>
  </svg>`;
}
// The rubber stamp that strikes it, seen from above and a little to the side: a turned wooden knob on
// a wooden block, the red rubber just showing under it.
const STAMPER = `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <radialGradient id="knob" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#C08A5A"/><stop offset=".55" stop-color="#8A5A36"/><stop offset="1" stop-color="#5A3620"/></radialGradient>
    <linearGradient id="block" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#A9764A"/><stop offset="1" stop-color="#6E4528"/></linearGradient>
  </defs>
  <rect x="22" y="40" width="156" height="128" rx="10" fill="#6B2620"/>
  <rect x="18" y="30" width="164" height="128" rx="12" fill="url(#block)"/>
  <rect x="18" y="30" width="164" height="128" rx="12" fill="none" stroke="#4A2C18" stroke-width="2" opacity=".5"/>
  <path d="M30 44 H170" stroke="#E7C49B" stroke-width="2" opacity=".35"/>
  <ellipse cx="100" cy="104" rx="34" ry="14" fill="#4A2C18" opacity=".45"/>
  <path d="M76 98 C78 70 122 70 124 98 Z" fill="#7A4C2C"/>
  <circle cx="100" cy="62" r="40" fill="url(#knob)"/>
  <ellipse cx="88" cy="48" rx="14" ry="8" fill="#F1D3AE" opacity=".35"/>
</svg>`;

// The fonts the card is printed in, for the saved picture: an SVG drawn as an image cannot reach the
// page's fonts, so the stamp's lettering carries its own copy.
let stampFont = null;
function stampFontFace() {
  stampFont ??= fetch('fonts/DarkerGrotesque.ttf').then(r => r.blob()).then(b => new Promise(done => {
    const read = new FileReader(); read.onload = () => done(`@font-face{font-family:'Darker Grotesque';src:url(${read.result}) format('truetype');font-weight:300 900}`); read.readAsDataURL(b);
  })).catch(() => '');
  return stampFont;
}
function svgImage(svg, w, h, css = '') {
  let text = svg.replace(/<svg([^>]*)>/, (m, a) => `<svg${a.includes('xmlns=') ? a : a + ' xmlns="http://www.w3.org/2000/svg"'} width="${w}" height="${h}">${css ? `<style>${css}</style>` : ''}`);
  return new Promise((done, fail) => {
    const img = new Image();
    img.onload = () => done(img); img.onerror = fail;
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(text);
  });
}

// Beside the back of the card, where it is written on: what the card is for.
const SPREAD_WORD = 'Every brushstroke here carries a story, as every voice carries something worth saying. ' +
  'Take a piece of this landscape and write on it to someone you care about: what you believe, what you have seen, ' +
  'what should not go unsaid. In Afghanistan, women keep speaking where it costs them far more. ' +
  'Even the smallest voice deserves to be heard. Never lose the courage to speak.';

function paintStudio(sheet) {
  const dialog = document.createElement('dialog');
  dialog.className = 'viewer studio paint-studio';
  dialog.setAttribute('aria-label', 'Palimpsest');
  // The painting is the front of a postcard, inside a woven border (kilim.js). Turned over, its back is
  // a postcard's back: a note, who it is to and from, a stamp, and a line printed on it. Both sides are
  // always there; turning the card only shows one or the other, so nothing written or painted is lost.
  dialog.innerHTML = `
    <div class="stage">
      <div class="postcard">
        <div class="card">
          <div class="face front" role="button" tabindex="0" aria-label="Turn the postcard over"><canvas class="pc-border" aria-hidden="true"></canvas><div class="canvas"></div></div>
          <div class="face back" inert>
            <canvas class="pc-border" aria-hidden="true"></canvas>
            <p class="pc-head" aria-hidden="true">Post card</p>
            <textarea class="pc-message" aria-label="Your note" maxlength="600" placeholder="Write a few lines from this place, for someone you would like to send a little of it to…"></textarea>
            <p class="pc-place" aria-hidden="true"></p>
            <div class="pc-address">
              <div class="pc-stamp">${afghanStamp()}</div>
              <label class="pc-line pc-to"><span>To</span><input type="text" autocomplete="off" spellcheck="false" maxlength="60" placeholder="someone far away"></label>
              <label class="pc-line pc-from"><span>From</span><input type="text" autocomplete="off" spellcheck="false" maxlength="60" placeholder="your name"></label>
              <p class="pc-cta">Taking the mic has a cost.<br>Silence costs more.</p>
            </div>
          </div>
        </div>
      </div>
      <div class="pc-notes" aria-hidden="true"><svg class="pc-leads"></svg></div>
      <ol class="pc-key" aria-label="Notes on this painting"></ol>
    </div>
    <div class="caption">
      <h2>Palimpsest</h2>
      <p class="which" aria-live="polite"></p>
      <div class="pc-story" aria-live="polite" hidden>
        <p class="pc-theme"></p>
        <p class="pc-tale"></p>
        <button class="pc-turn" type="button" data-stroke>Turn it over and spread your word</button>
      </div>
      <div class="pc-word" hidden>
        <p class="pc-theme">Spread your word</p>
        <p class="pc-tale">${SPREAD_WORD}</p>
      </div>
      <div class="tools">
        <button class="new" data-stroke>Take new one</button>
        <button class="take" data-stroke>Take the piece</button>
      </div>
      <button class="close" data-stroke>Back</button>
    </div>`;
  const find = s => dialog.querySelector(s);
  const holder = find('.canvas'), status = find('.which'), take = find('.take'), make = find('.new');
  const postcard = find('.postcard'), front = find('.front'), back = find('.back'), printed = find('.pc-place');
  const stage = find('.stage'), notesLayer = find('.pc-notes'), leads = find('.pc-leads'), key = find('.pc-key');
  const story = find('.pc-story'), word = find('.pc-word');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let flipped = false, stampNow = -1, design = null, strikes = 0, reading = null;

  // ---------- the woven border ----------
  const bandFor = w => Math.round(Math.max(18, Math.min(44, w * .042)));
  function weave() {
    if (!design || typeof Kilim === 'undefined') return;
    const w = front.offsetWidth, band = bandFor(w), dpr = Math.min(2, devicePixelRatio || 1);
    postcard.style.setProperty('--band', band + 'px');
    dialog.querySelectorAll('.pc-border').forEach(c => {
      const face = c.parentElement, W = face.offsetWidth, H = face.offsetHeight;
      if (!W || !H) return;
      c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
      const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
      Kilim.paint(x, W, H, band, design);
    });
    const mark = back.querySelector('.pc-postmark');     // a postmark already struck stays on its stamp as the card resizes
    if (mark && !stamping) { const at = strikePlace(); Object.assign(mark.style, { left: at.left + 'px', top: at.top + 'px', width: at.width + 'px' }); }
  }
  let woven = 0;
  new ResizeObserver(() => { cancelAnimationFrame(woven); woven = requestAnimationFrame(weave); }).observe(front);

  // Every new postcard gets a stamp of its own, never the last one again, and a border of its own.
  function restamp() {
    let i;
    do i = Math.floor(Math.random() * STAMPS.length); while (i === stampNow && STAMPS.length > 1);
    stampNow = i; find('.pc-stamp').innerHTML = afghanStamp(i);
    if (typeof Kilim !== 'undefined') design = Kilim.compose(1 + Math.floor(Math.random() * 1e9));
    back.querySelectorAll('.pc-postmark').forEach(m => m.remove());       // a new card has not been struck
    weave();
  }

  // Turn the card over (or back). The card lifts a little as it turns.
  function flip(over = !flipped) {
    if (over === flipped || stamping) return;
    flipped = over;
    postcard.classList.toggle('flipped', over);
    back.inert = !over; front.inert = over;
    // the painting's story and its notes belong to the front; the back has the card's own message
    word.hidden = !over; story.hidden = over || !reading;
    dialog.classList.toggle('writing', over);
    if (!still.matches) postcard.animate([{ transform: 'none' }, { transform: 'translateY(-1.2%) scale(1.035)', offset: .45 }, { transform: 'none' }], { duration: 900, easing: 'ease-in-out' });
    if (over) placeNotes(); else setTimeout(placeNotes, still.matches ? 0 : 900);   // back on the front: once the card has turned
  }

  // ---------- the story of this place, and notes pointing into it (narrative.js) ----------
  // tell(): as soon as the generator has decided the place and planted it. annotate(): once it is painted.
  function tell(scene, things) {
    if (typeof Palimpsest === 'undefined') return;
    reading = Palimpsest.read(scene, things);
    const said = Palimpsest.tell(reading);
    story.querySelector('.pc-theme').innerHTML = `${said.theme}<i>${said.mood}</i>`;
    story.querySelector('.pc-tale').textContent = said.text;
    story.dataset.story = said.key;
    story.hidden = flipped;
  }
  let notes = [];
  function annotate(scene, things) {
    if (typeof Palimpsest === 'undefined') return;
    reading = Palimpsest.read(scene, things);              // read again: the peaks are known only once painted
    notes = Palimpsest.notes(reading);
    placeNotes(true);
  }
  function forget() { reading = null; notes = []; story.hidden = true; placeNotes(); }
  // Where a point of the picture (in its own pixels) is on the stage, as the card lies, before its slight turn.
  function onStage([x, y]) {
    const f = sketch?.studio?.frame(), h = holder.getBoundingClientRect(), s = stage.getBoundingClientRect();
    return f ? [h.left - s.left + f.ox + x * f.k, h.top - s.top + f.oy + y * f.k] : null;
  }
  // Each note in the margin nearest to what it is about, a thin line from it to that place. Where there
  // is no margin (a phone), a small number on the picture, and the notes listed under the card.
  function placeNotes(fresh = false) {
    notesLayer.querySelectorAll('.pc-note, .pc-mark').forEach(n => n.remove());
    leads.replaceChildren(); key.replaceChildren();
    notesLayer.classList.toggle('fresh', fresh === true && !still.matches);
    if (!notes.length || flipped || !dialog.open || sketch?.studio?.painting()) return;
    const S = stage.getBoundingClientRect(), C = front.getBoundingClientRect();
    const card = { l: C.left - S.left, t: C.top - S.top, r: C.right - S.left, b: C.bottom - S.top };
    const room = { left: card.l, right: S.width - card.r, top: card.t, bottom: S.height - card.b };
    const targets = notes.map(n => onStage(n.at));
    if (targets.some(t => !t)) return;
    leads.setAttribute('viewBox', `0 0 ${S.width} ${S.height}`);
    const wide = room.top >= 48 && room.bottom >= 48 && S.width >= 620;
    if (!wide) {                                         // numbers on the picture, the notes under the card
      notes.forEach((n, i) => {
        const m = document.createElement('span');
        m.className = 'pc-mark'; m.textContent = i + 1;
        Object.assign(m.style, { left: targets[i][0] + 'px', top: targets[i][1] + 'px' });
        notesLayer.append(m);
        const li = document.createElement('li'); li.textContent = n.text; key.append(li);
      });
      return;
    }
    const gap = Math.max(10, S.width * .012), width = Math.min(250, Math.max(150, S.width * .2));
    const sides = { top: [], bottom: [], left: [], right: [] };
    notes.forEach((n, i) => {
      const [x, y] = targets[i];
      const near = [['top', y - card.t], ['bottom', card.b - y], ['left', (x - card.l) * 1.6], ['right', (card.r - x) * 1.6]]
        .filter(([side]) => side === 'top' || side === 'bottom' ? room[side] >= 48 : room[side] >= 120)
        .sort((a, b) => a[1] + sides[a[0]].length * S.width * .3 - (b[1] + sides[b[0]].length * S.width * .3));   // spread over the sides
      sides[near[0][0]].push(i);
    });
    const boxes = [];
    for (const [side, list] of Object.entries(sides)) {
      const across = side === 'top' || side === 'bottom';
      list.sort((a, b) => targets[a][across ? 0 : 1] - targets[b][across ? 0 : 1]);
      let reach = -Infinity;                               // where the last note on this side ends
      for (const i of list) {
        const el = document.createElement('p');
        el.className = 'pc-note ' + side; el.textContent = notes[i].text;
        const w = across ? width : Math.min(width, room[side] - gap * 1.5);
        el.style.width = w + 'px';
        notesLayer.append(el);
        const h = el.offsetHeight, [tx, ty] = targets[i];
        let x, y;
        if (across) {
          x = Math.max(reach + gap * 2, Math.min(S.width - w, Math.max(0, tx - w / 2)));
          y = side === 'top' ? Math.max(0, card.t - gap - h) : card.b + gap;
          reach = x + w;
        } else {
          y = Math.max(reach + gap, Math.min(S.height - h, Math.max(0, ty - h / 2)));
          x = side === 'left' ? card.l - gap - w : card.r + gap;
          reach = y + h;
        }
        Object.assign(el.style, { left: x + 'px', top: y + 'px' });
        boxes.push({ i, side, x, y, w, h });
      }
    }
    // the leads: from the edge of each note to its place in the picture, ending in a small arrowhead
    const ns = 'http://www.w3.org/2000/svg';
    for (const { i, side, x, y, w, h } of boxes) {
      const [tx, ty] = targets[i];
      const from = side === 'top' ? [Math.max(x + 10, Math.min(x + w - 10, tx)), y + h + 3]
        : side === 'bottom' ? [Math.max(x + 10, Math.min(x + w - 10, tx)), y - 3]
        : side === 'left' ? [x + w + 3, Math.max(y + 8, Math.min(y + h - 8, ty))] : [x - 3, Math.max(y + 8, Math.min(y + h - 8, ty))];
      const dx = tx - from[0], dy = ty - from[1], len = Math.hypot(dx, dy) || 1, bend = Math.min(26, len * .12) * (i % 2 ? 1 : -1);
      const cx = (from[0] + tx) / 2 - dy / len * bend, cy = (from[1] + ty) / 2 + dx / len * bend;
      const end = Math.atan2(ty - cy, tx - cx), a = 7;
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', `M${from[0].toFixed(1)} ${from[1].toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}` +
        ` M${(tx - a * Math.cos(end - .45)).toFixed(1)} ${(ty - a * Math.sin(end - .45)).toFixed(1)} L${tx.toFixed(1)} ${ty.toFixed(1)} L${(tx - a * Math.cos(end + .45)).toFixed(1)} ${(ty - a * Math.sin(end + .45)).toFixed(1)}`);
      path.style.setProperty('--len', Math.ceil(len * 1.2 + 20));
      leads.append(path);
    }
  }
  let placing = 0;
  new ResizeObserver(() => { cancelAnimationFrame(placing); placing = requestAnimationFrame(() => placeNotes()); }).observe(stage);
  find('.pc-turn').onclick = () => flip(true);

  front.onclick = () => flip(true);
  front.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(true); } };
  back.onclick = e => { if (!e.target.closest('input, textarea, label')) flip(false); };   // the paper turns it back, not the places to write
  document.body.append(dialog);
  let sketch = null, kit = null, busy = false, stamping = false;
  const wind = typeof forestWind === 'function' ? forestWind(holder) : null;   // the breeze over a finished forest: wind.js
  const wait = ms => new Promise(done => setTimeout(done, ms));

  function fade(el, from, to, duration, pseudoElement) {
    if (still.matches) return Promise.resolve();
    const run = el.animate([{ opacity: from }, { opacity: to }], { duration, easing: 'ease-in-out', fill: 'forwards', pseudoElement });
    return Promise.race([run.finished.catch(() => {}), new Promise(done => setTimeout(done, duration + 80))]);
  }
  const both = (from, to, duration) => Promise.all([fade(dialog, from, to, duration), fade(dialog, from, to, duration, '::backdrop')]);

  // ---------- the original main.js, in instance mode ----------
  function run(p) {
    let forest = null, painting = null, seedNow = 0, lookX = 0, lookY = 0, aimX = 0, aimY = 0;
    const formatNow = () => p.width >= p.height * .95 ? 'wide' : 'tall';
    const size = () => [holder.clientWidth || 10, holder.clientHeight || 10];
    const freshSeed = () => 1 + Math.floor(Math.random() * 999998);

    p.setup = () => {
      p.pixelDensity(Math.min(2, window.devicePixelRatio || 1));
      p.createCanvas(...size()).elt.setAttribute('role', 'img');
      p.noLoop();
      studioKit(p).then(k => { kit = k; (restamp(), begin(freshSeed())); })
        .catch(() => { status.textContent = 'The forest could not be loaded.'; });
      holder.addEventListener('pointermove', e => {
        if (still.matches || e.pointerType === 'touch') return;
        const r = holder.getBoundingClientRect();
        aimX = (e.clientX - r.left) / r.width * 2 - 1; aimY = (e.clientY - r.top) / r.height * 2 - 1; p.loop();
      });
      holder.addEventListener('pointerleave', () => { aimX = aimY = 0; p.loop(); });
      new ResizeObserver(resized).observe(holder);
    };

    function begin(seed) {
      if (!kit) return;
      const { Forest } = kit;
      seedNow = seed; status.textContent = 'Place no. ' + seed; printed.textContent = '';
      const format = formatNow(), [w, h] = Forest.FORMATS[format], need = Math.max(p.width / w, p.height / h) * p.pixelDensity();
      if (forest) forest.planes.forEach(g => g.remove());
      if (painting?.result && painting.result !== forest) painting.result.planes.forEach(g => g.remove());
      wind?.stop(); forget();                                  // a new place: its story is not known yet
      forest = null; painting = { steps: Forest.paint(seed, format, p.constrain(need, .8, 1.5)) };
      p.clear(); p.loop();
    }
    // Advance a painting for a few milliseconds. Returns true when it is finished.
    function work(job, budget) {
      const t = performance.now();
      let r;
      do { r = job.steps.next(); if (r.value) job.result = r.value; } while (!r.done && performance.now() - t < budget);
      return r.done;
    }
    p.draw = () => {
      if (typeof paperSounds !== 'undefined') paperSounds.hold('water-brush', !!painting && dialog.open);   // the brush, while the forest is painted in the studio
      if (painting) {
        const done = work(painting, STUDIO.frameBudget);
        if (painting.result) forest = painting.result;
        if (forest && !painting.named) {          // the place is decided before a stroke is painted: say what it is
          painting.named = true;
          status.textContent = `Place no. ${seedNow}: ${forest.scene.name}`;
          printed.textContent = `No. ${seedNow}  ·  ${forest.scene.name}`;
        }
        if (forest?.things && !painting.told) { painting.told = true; tell(forest.scene, forest.things); }   // planted: its story is known
        if (done) {
          painting = null;
          annotate(forest.scene, forest.things);                  // painted: the notes can point into it
          if (!dialog.open) pin();                                // finished after the studio was closed
          wind?.start(forest.planes, place);                     // painted: now the wind may rise
          p.drawingContext.canvas.setAttribute('aria-label', `A painted place: ${forest.scene.name}, in ${forest.scene.family} colours. Place no. ${seedNow}.`);
        }
      }
      lookX += (aimX - lookX) * .06; lookY += (aimY - lookY) * .06;
      if (forest) show();
      if (!painting && Math.abs(aimX - lookX) + Math.abs(aimY - lookY) < .002) p.noLoop();   // nothing moves: rest
    };
    // Where each plane lies on the canvas, [x, y, width, height], as show() draws them.
    function place() {
      const { W, H } = forest.scene, k = Math.max(p.width / W, p.height / H) * 1.035;
      return forest.planes.map((g, i) => { const d = [1, 4, 9, 17][i] * k * .8; return [(p.width - W * k) / 2 - lookX * d, (p.height - H * k) / 2 - lookY * d * .5, W * k, H * k]; });
    }
    function show() {
      const { W, H } = forest.scene, k = Math.max(p.width / W, p.height / H) * 1.035, c = p.drawingContext;
      p.clear();
      forest.planes.forEach((g, i) => {
        const d = [1, 4, 9, 17][i] * k * .8;
        c.drawImage(g.elt, (p.width - W * k) / 2 - lookX * d, (p.height - H * k) / 2 - lookY * d * .5, W * k, H * k);
      });
    }
    let settle;
    function resized() {
      const [w, h] = size();
      if (Math.abs(w - p.width) < 1 && Math.abs(h - p.height) < 1) return;
      p.resizeCanvas(w, h); p.loop(); clearTimeout(settle);
      settle = setTimeout(() => { if (kit && forest && kit.Forest.FORMATS[formatNow()][0] !== forest.scene.W) begin(seedNow); }, 350);
    }
    // The forest as it stands, flattened and seen straight on, small enough for the sheet on the desk.
    function snapshot(most = 1000) {
      if (!forest) return null;
      const [first] = forest.planes, w = Math.min(most, first.elt.width), c = document.createElement('canvas');
      c.width = w; c.height = Math.round(w * first.elt.height / first.elt.width);
      const x = c.getContext('2d');
      forest.planes.forEach(g => x.drawImage(g.elt, 0, 0, c.width, c.height));
      return c;
    }
    p.studio = {
      // where the picture lies in the canvas, as show() draws it with the eye at rest: its scale and offset
      frame: () => {
        if (!forest) return null;
        const { W, H } = forest.scene, k = Math.max(p.width / W, p.height / H) * 1.035;
        return { k, ox: (p.width - W * k) / 2, oy: (p.height - H * k) / 2 };
      },
      fresh: () => (restamp(), begin(freshSeed())),
      snapshot,
      seed: () => seedNow,
      painting: () => !!painting,
      rest: () => { aimX = aimY = 0; lookX = lookY = 0; if (!painting) p.noLoop(); }   // an unfinished forest goes on being painted
    };
  }
  // ------------------------------------------------------------

  // ---------- Take the piece: the back is struck with a postmark, then saved ----------
  // Where the postmark falls: its ring over the left edge of the stamp, its cancel lines across it.
  function strikePlace() {
    const s = find('.pc-stamp'), w = s.offsetWidth * 1.02 * 300 / 156;   // a ring as wide as the stamp; the card is 300 by 180, the ring 156 across at (90, 90)
    return { left: s.offsetLeft - w * .3, top: s.offsetTop + s.offsetHeight * .62 - w * .3, width: w };
  }
  async function strike() {
    back.querySelectorAll('.pc-postmark').forEach(m => m.remove());
    const at = strikePlace(), turn = -8 - Math.random() * 10;
    const mark = document.createElement('div');
    mark.className = 'pc-postmark'; mark.innerHTML = postmarkSvg(++strikes);
    Object.assign(mark.style, { left: at.left + 'px', top: at.top + 'px', width: at.width + 'px', rotate: turn + 'deg' });
    back.append(mark);
    if (still.matches) return;
    const tool = document.createElement('div'), size = at.width * 156 / 300 * 1.24;
    const cx = at.left + at.width * .3, cy = at.top + at.width * .3;          // the middle of the ring (90, 90 of 300 by 180)
    tool.className = 'pc-stamper'; tool.innerHTML = STAMPER;
    Object.assign(tool.style, { left: cx - size / 2 + 'px', top: cy - size * .47 + 'px', width: size + 'px' });
    back.append(tool);
    const T = 1250, ease = 'cubic-bezier(.5,0,.75,0)';
    // down fast with a turn, a squash on impact, a hold while the ink takes, then lifted away
    const fall = tool.animate([
      { transform: `translate(18%,-150%) scale(1.45) rotate(${turn - 16}deg)`, opacity: 0, easing: ease },
      { transform: `translate(8%,-70%) scale(1.25) rotate(${turn - 9}deg)`, opacity: 1, offset: .22, easing: 'cubic-bezier(.55,0,1,.45)' },
      { transform: `translate(0,0) scale(1) rotate(${turn - 4}deg)`, opacity: 1, offset: .42 },
      { transform: `translate(0,1%) scale(1.04,.9) rotate(${turn - 4}deg)`, opacity: 1, offset: .48 },
      { transform: `translate(0,0) scale(.98) rotate(${turn - 4}deg)`, opacity: 1, offset: .6, easing: 'cubic-bezier(.2,.6,.3,1)' },
      { transform: `translate(-10%,-140%) scale(1.4) rotate(${turn + 4}deg)`, opacity: 0 }
    ], { duration: T, fill: 'forwards' });
    const ink = mark.animate([
      { opacity: 0, transform: 'scale(1.06)', filter: 'blur(1.2px)' },
      { opacity: 0, transform: 'scale(1.06)', filter: 'blur(1.2px)', offset: .45 },
      { opacity: .95, transform: 'scale(1.01)', filter: 'blur(.5px)', offset: .5 },
      { opacity: .9, transform: 'scale(1)', filter: 'blur(0)', offset: .7 },
      { opacity: .9, transform: 'scale(1)', filter: 'blur(0)' }
    ], { duration: T, fill: 'forwards' });
    const card = find('.card'), bump = postcard.animate([{ translate: '0 0' }, { translate: '0 0', offset: .42 }, { translate: '0 .35%', offset: .48 }, { translate: '0 0', offset: .62 }, { translate: '0 0' }], { duration: T });
    await Promise.all([fall.finished, ink.finished, bump.finished].map(a => a.catch(() => {})));
    tool.remove();
    ink.commitStyles?.(); ink.cancel();
  }

  // The postcard as it is taken away: both its faces in one picture, the front (the painting) and the
  // back (the note, the stamp, the postmark), side by side when the card stands upright (a phone),
  // one above the other otherwise, on a little of the desk around them.
  async function picture() {
    const [face, rear] = await Promise.all([frontPicture(), backPicture()]);
    const across = rear.height > rear.width, gap = Math.round(rear.width * (across ? .06 : .04)), pad = gap;
    const c = document.createElement('canvas');
    c.width = across ? face.width + rear.width + gap + pad * 2 : Math.max(face.width, rear.width) + pad * 2;
    c.height = across ? Math.max(face.height, rear.height) + pad * 2 : face.height + rear.height + gap + pad * 2;
    const x = c.getContext('2d');
    x.fillStyle = '#E4DACB'; x.fillRect(0, 0, c.width, c.height);
    const lay = (img, l, t) => {
      x.save(); x.shadowColor = 'rgba(26,13,11,.28)'; x.shadowBlur = gap * .35; x.shadowOffsetY = gap * .12;
      x.drawImage(img, l, t); x.restore();
    };
    lay(face, pad, pad);
    if (across) lay(rear, pad + face.width + gap, pad); else lay(rear, pad, pad + face.height + gap);
    return new Promise(done => c.toBlob(done, 'image/png'));
  }
  // The paper of a face: its colour, the grain and the woven border, at S pixels to the card's pixel.
  async function paper(x, W, H) {
    x.fillStyle = '#F2EADC'; x.fillRect(0, 0, W, H);
    const grain = getComputedStyle(document.documentElement).getPropertyValue('--grain').trim().match(/url\("?(.*?)"?\)$/s)?.[1];
    if (grain) {
      const g = await new Promise(done => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = grain.replace(/\\"/g, '"'); });
      if (g) { x.fillStyle = x.createPattern(g, 'repeat'); x.fillRect(0, 0, W, H); }
    }
    if (design && typeof Kilim !== 'undefined') Kilim.paint(x, W, H, bandFor(front.offsetWidth), design);
  }
  // The front of the card, drawn again: the paper and border, and the painting filling its window,
  // as the card shows it, at 2400 pixels across.
  async function frontPicture() {
    const W = front.offsetWidth, H = front.offsetHeight, S = 2400 / W;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(W * S); canvas.height = Math.round(H * S);
    const x = canvas.getContext('2d');
    x.scale(S, S);
    await paper(x, W, H);
    const shot = sketch?.studio?.snapshot(3000);
    if (shot) {
      let l = 0, t = 0, e = holder; while (e && e !== front) { l += e.offsetLeft; t += e.offsetTop; e = e.offsetParent; }
      const w = holder.offsetWidth, h = holder.offsetHeight, k = Math.max(w / shot.width, h / shot.height);
      x.save(); x.beginPath(); x.rect(l, t, w, h); x.clip();
      x.fillStyle = '#E8DCC8'; x.fillRect(l, t, w, h);
      x.drawImage(shot, l + (w - shot.width * k) / 2, t + (h - shot.height * k) / 2, shot.width * k, shot.height * k);
      x.restore();
    }
    return canvas;
  }
  // The back of the card, drawn again into a picture: the paper, its border, the writing, the stamp and
  // the postmark, where they lie on the card, at 2400 pixels across. Nothing but the card is in it.
  async function backPicture() {
    await document.fonts.ready;
    const W = back.offsetWidth, H = back.offsetHeight, S = 2400 / W;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(W * S); canvas.height = Math.round(H * S);
    const x = canvas.getContext('2d');
    x.scale(S, S);
    await paper(x, W, H);
    // where an element lies on the card, as laid out (not as the turned, tilted card is seen)
    const box = el => { let l = 0, t = 0, e = el; while (e && e !== back) { l += e.offsetLeft; t += e.offsetTop; e = e.offsetParent; } return { l, t, w: el.offsetWidth, h: el.offsetHeight }; };
    const px = v => parseFloat(v) || 0;
    // lines of text set as CSS sets them: the same font, spacing, case and half-leading
    function lines(el, text, { wrap = true, maxLines = Infinity } = {}) {
      const st = getComputedStyle(el), b = box(el);
      const size = px(st.fontSize), lh = st.lineHeight === 'normal' ? size * 1.2 : px(st.lineHeight);
      x.save();
      x.font = `${st.fontStyle} ${st.fontWeight} ${size}px ${st.fontFamily}`;
      x.letterSpacing = st.letterSpacing === 'normal' ? '0px' : st.letterSpacing;
      x.fillStyle = st.color; x.globalAlpha *= px(st.opacity) || 1;
      if (st.textTransform === 'uppercase') text = text.toUpperCase();
      const left = b.l + px(st.paddingLeft), width = b.w - px(st.paddingLeft) - px(st.paddingRight);
      const out = [];
      text.split('\n').forEach(par => {
        if (!wrap) return out.push(par);
        let line = '';
        par.split(/(\s+)/).forEach(word => {
          const next = line + word;
          if (line && x.measureText(next.trimEnd()).width > width) { out.push(line.trimEnd()); line = word.trimStart(); } else line = next;
        });
        out.push(line.trimEnd());
      });
      const m = x.measureText('Hg'), asc = m.fontBoundingBoxAscent ?? size * .8, desc = m.fontBoundingBoxDescent ?? size * .2;
      const align = st.textAlign === 'end' || st.textAlign === 'right' ? 'right' : st.textAlign === 'center' ? 'center' : 'left';
      x.textAlign = align; x.textBaseline = 'alphabetic';
      const ax = align === 'right' ? left + width : align === 'center' ? left + width / 2 : left;
      out.slice(0, maxLines).forEach((ln, i) => x.fillText(ln, ax, b.t + px(st.paddingTop) + i * lh + (lh - asc - desc) / 2 + asc));
      x.restore();
    }
    lines(find('.pc-head'), 'Post card');
    const note = find('.pc-message'), noteStyle = getComputedStyle(note);
    lines(note, note.value, { maxLines: Math.floor((note.clientHeight - px(noteStyle.paddingTop)) / (px(noteStyle.lineHeight) || 30)) });
    // the place, printed up the divider (or along it, on a phone)
    const place = printed, ps = getComputedStyle(place), pb = box(place);
    x.save(); x.strokeStyle = 'rgba(71,44,35,.55)'; x.lineWidth = 1;
    if (ps.writingMode.startsWith('vertical')) {
      x.beginPath(); x.moveTo(pb.l + .5, pb.t); x.lineTo(pb.l + .5, pb.t + pb.h); x.stroke();
      x.font = `${ps.fontStyle} ${ps.fontWeight} ${ps.fontSize} ${ps.fontFamily}`; x.letterSpacing = ps.letterSpacing;
      x.fillStyle = ps.color; x.globalAlpha = px(ps.opacity) || 1; x.textAlign = 'right'; x.textBaseline = 'middle';
      x.translate(pb.l + px(ps.paddingLeft) + (pb.w - px(ps.paddingLeft)) / 2, pb.t); x.rotate(-Math.PI / 2);
      x.fillText(place.textContent, 0, 0);
      x.restore();
    } else {
      x.beginPath(); x.moveTo(pb.l, pb.t + .5); x.lineTo(pb.l + pb.w, pb.t + .5); x.stroke(); x.restore();
      lines(place, place.textContent);
    }
    // To and From, each on its line
    dialog.querySelectorAll('.pc-line').forEach(label => {
      const b = box(label);
      x.save(); x.strokeStyle = 'rgba(71,44,35,.5)'; x.lineWidth = 1; x.beginPath(); x.moveTo(b.l, b.t + b.h - .5); x.lineTo(b.l + b.w, b.t + b.h - .5); x.stroke(); x.restore();
      const span = label.querySelector('span'), input = label.querySelector('input');
      lines(span, span.textContent, { wrap: false });
      if (input.value) lines(input, input.value, { wrap: false });
    });
    lines(find('.pc-cta'), 'Taking the mic has a cost.\nSilence costs more.', { wrap: false });
    // the stamp, turned as it is stuck on, with its shadow, then the postmark over it
    const css = await stampFontFace();
    const draw = async (el, svg, shadow) => {
      const b = box(el), st = getComputedStyle(el), turn = px(st.rotate) * Math.PI / 180;
      const h = svg.offsetHeight || b.h, img = await svgImage(svg.outerHTML, Math.round(b.w * S), Math.round(h * S), css);
      x.save();
      x.translate(b.l + b.w / 2, b.t + h / 2); x.rotate(turn);
      if (shadow) { x.shadowColor = 'rgba(26,13,11,.35)'; x.shadowBlur = S; x.shadowOffsetY = S; }
      x.globalAlpha = px(st.opacity) || 1;
      if (!shadow) x.globalCompositeOperation = 'multiply';
      x.drawImage(img, -b.w / 2, -h / 2, b.w, h);
      x.restore();
    };
    const stamp = find('.pc-stamp');
    await draw(stamp, stamp.querySelector('svg'), true);
    const mark = back.querySelector('.pc-postmark');
    if (mark) await draw(mark, mark.querySelector('svg'), false);
    return canvas;
  }

  async function takePiece() {
    if (busy || stamping || !sketch?.studio) return;
    setBusy(true);
    const label = 'Take the piece', say = t => { take.textContent = t; };
    try {
      if (!flipped) { flip(true); await wait(still.matches ? 0 : 950); }   // the back is what is struck and saved
      stamping = true; postcard.classList.add('stamping');
      say('Stamping…');
      await strike();
      say('Saving…');
      const blob = await picture();
      if (!blob) throw new Error('no picture');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'Palimpsest.png';
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 20000);
      say('Taken');
    } catch (e) { console.error(e); say('Could not save'); }
    stamping = false; postcard.classList.remove('stamping');
    setBusy(false);
    setTimeout(() => { if (!busy) say(label); }, 2200);
  }

  function setBusy(on) { busy = on; make.disabled = take.disabled = on; }
  // Out of the studio, the sheet on the desk is the postcard as it was left: the forest just painted, inside
  // its woven border, as on the card in the studio. Pressed, it opens the studio again on that same forest.
  const grain = new Image();
  grain.src = (getComputedStyle(document.documentElement).getPropertyValue('--grain').trim().match(/url\("?(.*?)"?\)$/s)?.[1] || '').replace(/\\"/g, '"');
  function pin() {
    const shot = sketch?.studio?.snapshot();
    if (!shot) return;
    // the card at the sheet's own shape, 1200 pixels across, the border as wide as on the studio's card
    const W = 1200, H = Math.round(W * (sheet.offsetHeight / sheet.offsetWidth || 1 / 1.6)), band = Math.round(W * .042), edge = band + Math.round(W * .015);
    const c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = W; c.height = H;
    x.fillStyle = '#F2EADC'; x.fillRect(0, 0, W, H);
    if (grain.complete && grain.naturalWidth) { x.fillStyle = x.createPattern(grain, 'repeat'); x.fillRect(0, 0, W, H); }
    if (design && typeof Kilim !== 'undefined') Kilim.paint(x, W, H, band, design);
    const w = W - edge * 2, h = H - edge * 2, k = Math.max(w / shot.width, h / shot.height);   // the painting fills its window, as on the card
    x.save(); x.beginPath(); x.rect(edge, edge, w, h); x.clip();
    x.drawImage(shot, edge + (w - shot.width * k) / 2, edge + (h - shot.height * k) / 2, shot.width * k, shot.height * k);
    x.restore();
    let img = sheet.querySelector('img.painted');
    if (!img) {
      img = new Image();
      img.className = 'painted'; img.alt = ''; img.draggable = false;
      sheet.prepend(img);
      sheet.classList.add('has-painting');
    }
    img.src = c.toDataURL('image/jpeg', .9);
  }
  async function fresh() {
    if (busy || !sketch?.studio) return;
    setBusy(true);
    if (flipped) { flip(false); await wait(still.matches ? 0 : 650); }   // show the front, then paint the new place on it
    await fade(holder, 1, 0, 220);          // the old place fades, the new one is painted in
    sketch.studio.fresh();
    holder.getAnimations().forEach(a => a.cancel());
    setBusy(false);
  }
  async function open() {
    dialog.showModal();
    wind?.resume();
    sketch?.loop();                          // back on the forest left here
    if (!sketch) loadP5().then(P5 => { sketch = new P5(run, holder); })
      .catch(() => { status.textContent = 'The forest could not be loaded.'; });
    requestAnimationFrame(weave);
    await both(0, 1, 280);
    placeNotes();                            // the notes of a place painted before, where they belong
  }
  async function close() {
    if (stamping) return;
    await both(1, 0, 220);
    dialog.close();
    wind?.pause();
    dialog.getAnimations({ subtree: true }).forEach(a => a.cancel());
    sketch?.studio?.rest();
    pin();
    sheet.focus({ preventScroll: true });
    sheet.dispatchEvent(new Event('closed'));   // the portfolio page: the studio has been put away
  }
  make.onclick = fresh;
  take.onclick = takePiece;
  find('.close').onclick = close;
  dialog.oncancel = e => { e.preventDefault(); close(); };
  dialog.onclick = e => { if (e.target === dialog) close(); };
  dialog.onkeydown = e => {
    if (e.target.matches('input, textarea')) return;                       // writing on the card
    if (e.target.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return;
    if (e.key === 'n' || e.key === 'N') fresh();
    if (e.key === 's' || e.key === 'S') takePiece();
  };
  return { open, remove: () => { wind?.stop(); sketch?.remove(); dialog.remove(); } };
}
