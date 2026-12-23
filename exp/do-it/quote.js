/* =========================================================
   Do It — quote.js
   Everything on the page that is not the canvas:

   1. Start screen (CLICK TO START) + scroll lock during the intro.
   2. The text, written as p5.js code, is typed out with the scroll.
      The page follows the cursor, and lines erase themselves at the top.
   3. The quote: selected in blue → grows 3 steps → black highlight.
   4. "Taking the mic has a cost." → tells sketch.js to start the closing fire.
   5. Menus: HOME, INFORMATION, SOUND ON/OFF, CUSTOMIZE + colour picker,
      hover scramble on every button, tab title.

   Wrapped in one function (IIFE) so my names don't clash with p5's
   global names (loop, draw, setup …).
   ========================================================= */
(function () {

  /* ---------- Settings ---------- */
  const SETTINGS = {
    // typing
    typeStart: 0.03,      // section progress where typing starts
    typeEnd: 0.62,        // ... and where it is finished
    finalTypeEnd: 0.85,   // last line: progress where it is fully typed
    fireStart: 0.87,      // last line: progress where the closing fire starts
    glyphs: "|_+:.#=-/\\",// characters flashing in the cursor while typing

    // finished sections fade back
    archiveStart: 0.74,
    archiveEnd: 0.96,
    archived: 0.24,       // opacity of the last finished section
    archivedOld: 0.11,    // opacity of older ones

    // quote animation (ms)
    selectTime: 1400,     // blue selection, left → right
    growStep: 500,        // each of the 3 size steps
    releaseAfter: 600,    // then "mouse released" → black
    titleHold: 3600,      // scroll is paused during all of it

    maxIntro: 16,         // s: unlock scroll anyway if sketch.js failed to load
  };

  // code colouring: these words + symbols are grey
  const KEYWORDS = new Set(["let", "const", "var", "function", "class", "constructor",
    "this", "if", "else", "while", "for", "return", "new"]);
  const SYMBOLS = "(){}[];=,.:<>!+-*&|";

  // CUSTOMIZE sliders: input id → getter / setter in sketch.js
  const SLIDERS = [
    { id: "speed", get: "getBurnSpeed", set: "setBurnSpeed" },   // closing fire speed
    { id: "flow", get: "getFlow", set: "setFlow" },              // colour movement
    { id: "cramped", get: "getCramped", set: "setCramped" },     // rectangles
  ];

  // hover scramble: home → h0#3 → @>m! → `o-e → home
  const SCRAMBLE = { chars: "!@#$%^&*()_+-=<>?/|;:`~0123456789", steps: 6, stepTime: 65 };

  const SCENE = (window.SCENE = window.SCENE || {});   // shared with sketch.js + audio.js
  const panels = [];       // every text section
  const picker = { i: -1, h: 0, s: 1, v: 1, dragging: false };   // colour picker state
  let lines = [];          // typed lines, for the rolling erase
  let regroup = 1;         // > 0 = measure the lines again (layout changed)
  let lineStart = true;    // code: still in the indent at the start of a line?
  let unlocked = false;    // intro over, page can scroll
  let streamY = 0;         // how far the text is moved up
  let holdTimer = null;

  // all of the above must be declared before this runs
  /* ---------- Start ---------- */
  history.scrollRestoration = "manual";   // always start at the top
  window.scrollTo(0, 0);
  setUpPanels();
  setUpStart();
  setUpSound();
  setUpMarks();
  setUpTabTitle();
  setUpMenu();
  setUpTools();
  setUpScramble();
  window.addEventListener("resize", () => { layoutPanels(); regroup = 2; });
  if (document.fonts) document.fonts.ready.then(() => { regroup = 2; });
  requestAnimationFrame(tick);

  // every frame
  function tick() {
    if (!unlocked && isIntroDone()) unlockPage();
    panels.forEach((p) => (p.final ? updateFinal(p) : updateTyping(p)));
    followStream();
    clipBurntText();
    updateScene();
    updateScrollHint();
    updateTools();
    requestAnimationFrame(tick);
  }


  /* ---------- Intro lock ---------- */
  // burnDone lives in sketch.js. The timer is only a safety net.
  function isIntroDone() {
    if (typeof burnDone !== "undefined") return burnDone;
    return performance.now() / 1000 > SETTINGS.maxIntro;
  }

  // scroll, SCROLL, HOME and INFORMATION all come in together
  function unlockPage() {
    unlocked = true;
    document.body.classList.remove("locked");
    document.querySelector(".top-nav").classList.add("visible");
    document.getElementById("marks").classList.add("visible");
  }

  // SCROLL hint until the first section is passed
  function updateScrollHint() {
    const show = unlocked && window.scrollY < panels[1].start;
    document.querySelector(".scroll-hint").classList.toggle("visible", show);
  }

  // pause scrolling for a moment (also stops trackpad momentum)
  function holdScroll(ms) {
    const y = window.scrollY;
    const pin = () => window.scrollTo(0, y);
    document.body.classList.add("hold");
    window.addEventListener("scroll", pin);
    clearTimeout(holdTimer);
    holdTimer = setTimeout(() => {
      document.body.classList.remove("hold");
      window.removeEventListener("scroll", pin);
    }, ms);
  }


  /* ---------- Panels ---------- */
  // read the sections from the HTML and split them into characters
  function setUpPanels() {
    document.querySelectorAll(".panel").forEach((el) => {
      const p = {
        el, start: 0,
        scroll: Number(el.dataset.scroll) || 150,   // scroll length, % of screen height
        final: el.hasAttribute("data-final"),
        chars: [], cum: null, count: 0, opacity: 1, lastChange: 0,
      };
      setUpTyping(p);
      panels.push(p);
    });
    layoutPanels();
  }

  // where each panel starts (px of scroll) + how tall the page is
  function layoutPanels() {
    let y = 0;
    panels.forEach((p) => {
      p.start = y;
      y += (p.scroll / 100) * window.innerHeight;
    });
    document.getElementById("scroll-track").style.height = `${y + window.innerHeight}px`;
  }

  // 0 = not reached, 1 = scrolled past
  function panelProgress(p) {
    return clamp01((window.scrollY - p.start) / ((p.scroll / 100) * window.innerHeight));
  }

  // the last panel lights the closing fire (once lit, it stays lit)
  function updateScene() {
    if (panelProgress(panels[panels.length - 1]) >= SETTINGS.fireStart) SCENE.act2 = true;
  }

  // closing fire: cut the text with the same shape as the fire
  function clipBurntText() {
    const clip = SCENE.act2 && SCENE.clipPath ? SCENE.clipPath() : "none";
    panels.forEach((p) => { if (p.final) p.el.style.clipPath = clip; });
    document.getElementById("stream").style.clipPath = clip;
    document.getElementById("marks").style.clipPath = clip;
  }


  /* ---------- Typing ---------- */
  // every .type block → character spans, each with a "cost" in time
  function setUpTyping(p) {
    const weights = [];
    p.el.querySelectorAll(".type").forEach((block) => {
      const code = block.classList.contains("code");
      if (code) colourCode(block);
      const from = p.chars.length;
      charify(block, p.chars, code);
      addWeights(p.chars.slice(from), weights);
    });
    p.cum = runningShare(weights);
  }

  // own speed per line, pauses after punctuation, a longer pause between blocks
  function addWeights(chars, weights) {
    let speed = randomSpeed();
    chars.forEach((ch) => {
      let w = speed;
      if (/[.:;!?{}]/.test(ch.textContent)) { w += 7; speed = randomSpeed(); }
      else if (/[,“”]/.test(ch.textContent)) w += 2.5;
      weights.push(w);
    });
    if (weights.length) weights[weights.length - 1] += 12;
  }

  function randomSpeed() {
    return 0.6 + Math.random() * 0.8;
  }

  // weights → running total from 0 to 1 (the typing timeline)
  function runningShare(weights) {
    const cum = new Float32Array(weights.length);
    let total = 0;
    weights.forEach((w, i) => { total += w; cum[i] = total; });
    return cum.map((v) => v / total);
  }

  // wrap every character in a span; words stay together in .tw so they never break
  // code: keep line breaks + every space. text: many spaces → one.
  function charify(el, list, code) {
    Array.from(el.childNodes).forEach((node) => {
      if (node.nodeType === Node.ELEMENT_NODE) return charify(node, list, code);
      if (node.nodeType !== Node.TEXT_NODE) return;
      const frag = document.createDocumentFragment();
      node.textContent.split(code ? /(\n| )/ : /(\s+)/).forEach((part) => addPart(part, frag, list, code));
      el.replaceChild(frag, node);
    });
  }

  function addPart(part, frag, list, code) {
    if (!part) return;
    if (code && part === "\n") { lineStart = true; return frag.appendChild(document.createTextNode("\n")); }
    if (part.trim() === "") return frag.appendChild(makeChar(" ", list, code && lineStart));
    lineStart = false;
    const word = frag.appendChild(Object.assign(document.createElement("span"), { className: "tw" }));
    for (const c of part) word.appendChild(makeChar(c, list, false));
  }

  // indent = true: a space at the start of a code line (no highlight)
  function makeChar(c, list, indent) {
    const span = document.createElement("span");
    span.className = indent ? "ch sp" : "ch";
    span.textContent = c;
    list.push(span);
    return span;
  }

  // sections: scroll → typed characters, cursor, opacity, quote animation
  function updateTyping(p) {
    const now = performance.now(), progress = panelProgress(p);
    const count = typeTo(p, between(progress, SETTINGS.typeStart, SETTINGS.typeEnd), now);
    moveCursor(p, count, progress, now, SETTINGS.archiveStart);
    p.count = count;
    p.el.style.opacity = sectionOpacity(p, progress);
    updateTitle(p, count);
  }

  // last line: typed at the top right, the cursor stays until the fire starts
  function updateFinal(p) {
    const now = performance.now(), progress = panelProgress(p);
    const count = typeTo(p, between(progress, SETTINGS.typeStart, SETTINGS.finalTypeEnd), now);
    moveCursor(p, count, progress, now, SETTINGS.fireStart);
    p.count = count;
  }

  // show the first characters up to t (0–1 of the timeline)
  function typeTo(p, t, now) {
    const n = p.chars.length;
    const count = t <= 0 ? 0 : t >= 1 ? n : lowerBound(p.cum, t);
    if (count === p.count) return count;
    for (let i = Math.min(count, p.count); i < Math.max(count, p.count); i++) {
      p.chars[i].classList.toggle("on", i < count);
    }
    p.lastChange = now;
    return count;
  }

  // cursor on the next character: a flashing glyph while typing, a blinking block when idle
  function moveCursor(p, count, progress, now, until) {
    const n = p.chars.length;
    const target = count > 0 && progress < until ? p.chars[Math.min(count, n - 1)] : null;
    if (p.cursor && p.cursor !== target) p.cursor.classList.remove("cur", "idle", "end");
    p.cursor = target;
    if (!target) return;
    const idle = count >= n || now - p.lastChange > 350;
    target.classList.add("cur");
    target.classList.toggle("end", count >= n);
    target.classList.toggle("idle", idle);
    if (!idle) target.dataset.g = SETTINGS.glyphs[(Math.random() * SETTINGS.glyphs.length) | 0];
  }

  // finished sections fade back; older ones fade more. Rarely a 1px glitch.
  function sectionOpacity(p, progress) {
    const i = panels.indexOf(p);
    const newer = panels.some((q, j) => j > i && !q.final && panelProgress(q) > SETTINGS.archiveStart);
    const fade = smoothstep(SETTINGS.archiveStart, SETTINGS.archiveEnd, progress);
    const target = newer ? SETTINGS.archivedOld : 1 + (SETTINGS.archived - 1) * fade;
    p.opacity += (target - p.opacity) * 0.08;
    const twitch = fade < 1 && progress > 0 && Math.random() < 0.006 ? (Math.random() < 0.5 ? -1 : 1) : 0;
    p.el.style.transform = twitch ? `translateX(${twitch}px)` : "";
    return p.opacity.toFixed(3);
  }


  /* ---------- One stream of text ---------- */
  // when the newest character passes the middle, the whole text moves up with it
  function followStream() {
    let last = null;
    for (let i = panels.length - 1; i >= 0 && !last; i--) {
      const p = panels[i];
      if (!p.final && p.count > 0) last = p.chars[p.count - 1];
    }
    const docY = last ? last.getBoundingClientRect().top + streamY : 0;
    const target = Math.max(0, docY - window.innerHeight * 0.5);
    streamY += (target - streamY) * 0.15;
    if (Math.abs(target - streamY) < 0.3) streamY = target;
    document.getElementById("stream-inner").style.transform = `translateY(${-streamY.toFixed(1)}px)`;
    eraseAtTop();
  }

  // group all characters into lines by their height on the page
  function measureLines() {
    lines = [];
    let cur = null;
    panels.forEach((p) => {
      if (p.final) return;
      p.chars.forEach((ch) => {
        const top = ch.getBoundingClientRect().top + streamY;
        if (!cur || Math.abs(top - cur.top) > 2) lines.push(cur = { top, height: ch.offsetHeight, chars: [], gone: 0 });
        cur.chars.push(ch);
      });
    });
  }

  // a line at the top margin deletes itself from the end, like rolling up
  function eraseAtTop() {
    if (regroup > 0) {
      regroup--;
      lines.forEach((l) => l.chars.forEach((c) => c.classList.remove("gone")));
      measureLines();
    }
    const margin = window.innerHeight * 0.07;
    lines.forEach((l) => {
      const gone = Math.round(clamp01((margin - (l.top - streamY)) / (l.height * 1.5)) * l.chars.length);
      if (gone === l.gone) return;
      l.chars.forEach((c, i) => c.classList.toggle("gone", i >= l.chars.length - gone));
      l.gone = gone;
    });
  }


  /* ---------- The quote ---------- */
  // once typed: blue selection → grows 3 × 6px → black highlight
  function updateTitle(p, count) {
    const title = p.el.querySelector(".title");
    if (!title) return;
    if (p.titleLast === undefined) findTitleChars(p, title);
    const done = count > p.titleLast;
    if (done !== title.classList.contains("done")) titleChanged(p, title, done);
    if (done) animateTitle(p, title, performance.now() - p.titleT0);
  }

  function findTitleChars(p, title) {
    p.titleChars = Array.from(title.querySelectorAll(".ch"));
    p.titleLast = p.chars.indexOf(p.titleChars[p.titleChars.length - 1]);
  }

  // just finished → start the animation; scrolled back → reset it
  function titleChanged(p, title, done) {
    title.classList.toggle("done", done);
    p.titleT0 = performance.now();
    p.titleSel = -1;
    p.titleStep = -1;
    if (done) return holdScroll(SETTINGS.titleHold);
    title.classList.remove("g1", "g2", "g3", "released");
    p.titleChars.forEach((c) => c.classList.remove("sel"));
    regroup = 2;
  }

  // t = ms since the quote was finished
  function animateTitle(p, title, t) {
    selectTitle(p, t);
    const tg = t - SETTINGS.selectTime;
    const step = tg < 0 ? 0 : Math.min(3, 1 + Math.floor(tg / SETTINGS.growStep));
    const released = tg >= 3 * SETTINGS.growStep + SETTINGS.releaseAfter;
    const state = released ? 4 : step;
    if (state === p.titleStep) return;
    ["g1", "g2", "g3"].forEach((g, i) => title.classList.toggle(g, step === i + 1));
    title.classList.toggle("released", released);
    if (released) p.titleChars.forEach((c) => c.classList.remove("sel"));
    p.titleStep = state;
    regroup = 2;   // size changed → measure the lines again
  }

  // blue selection, one character at a time, like dragging the mouse
  function selectTitle(p, t) {
    const chars = p.titleChars;
    const sel = Math.min(chars.length, Math.floor((t / SETTINGS.selectTime) * chars.length));
    if (sel === p.titleSel) return;
    for (let i = Math.max(0, p.titleSel); i < sel; i++) chars[i].classList.add("sel");
    p.titleSel = sel;
  }


  /* ---------- Code colouring ---------- */
  // code parts (keywords, names, symbols, //, quotes) → grey spans; the words stay white
  function colourCode(block) {
    const state = { line: false, block: false, quote: null };
    walkText(block, (node) => node.replaceWith(colourText(node.textContent, state)));
  }

  function walkText(el, fn) {
    Array.from(el.childNodes).forEach((n) => (n.nodeType === Node.TEXT_NODE ? fn(n) : walkText(n, fn)));
  }

  function colourText(text, st) {
    const out = makeSynBuilder();
    for (let i = 0; i < text.length; i++) i = readCode(text, i, st, out);
    out.flush();
    return out.frag;
  }

  // read one piece of code at i, return the last index used
  function readCode(text, i, st, out) {
    const c = text[i], two = text.substr(i, 2);
    if (c === "\n") { st.line = false; out.plain(c); return i; }
    if (st.line) { out.plain(c); return i; }                       // inside // comment
    if (st.block) return readBlockComment(c, two, i, st, out);     // inside /* comment */
    if (st.quote) return readString(c, i, st, out);                // inside "string"
    if (two === "//" || two === "/*") { out.syn(two); st[two === "//" ? "line" : "block"] = true; return i + 1; }
    if (c === '"' || c === "`") { out.syn(c); st.quote = c; return i; }
    if (/[A-Za-z_]/.test(c)) return readWord(text, i, out);
    if (SYMBOLS.includes(c)) out.syn(c); else out.plain(c);
    return i;
  }

  function readBlockComment(c, two, i, st, out) {
    if (two !== "*/") { out.plain(c); return i; }
    out.syn(two);
    st.block = false;
    return i + 1;
  }

  function readString(c, i, st, out) {
    if (c !== st.quote) { out.plain(c); return i; }
    out.syn(c);
    st.quote = null;
    return i;
  }

  // a keyword or a name (pass, nominate, Woman …) → grey
  function readWord(text, i, out) {
    let w = text[i];
    while (i + 1 < text.length && /\w/.test(text[i + 1])) w += text[++i];
    if (KEYWORDS.has(w)) out.syn(w); else out.name(w);
    return i;
  }

  // collects plain text + grey spans into one fragment
  function makeSynBuilder() {
    const frag = document.createDocumentFragment();
    let plain = "", syn = "";
    const span = (t) => Object.assign(document.createElement("span"), { className: "syn", textContent: t });
    const flush = () => {
      if (plain) frag.appendChild(document.createTextNode(plain));
      if (syn) frag.appendChild(span(syn));
      plain = syn = "";
    };
    return {
      frag, flush,
      plain: (s) => { if (syn) flush(); plain += s; },
      syn: (s) => { if (plain) flush(); syn += s; },
      name: (s) => { flush(); frag.appendChild(span(s)); },
    };
  }

  // first index where the running total reaches t
  function lowerBound(arr, t) {
    let lo = 0, hi = arr.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (arr[mid] < t) lo = mid + 1; else hi = mid;
    }
    return lo;
  }


  /* ---------- Start screen ---------- */
  // blinking cursor until p5, fonts and sounds are ready, then "click to start" is typed
  function setUpStart() {
    const btn = document.getElementById("start-btn");
    let fonts = !document.fonts;
    if (document.fonts) document.fonts.ready.then(() => { fonts = true; });
    const shownAt = performance.now();
    const wait = setInterval(() => {
      if (!(SCENE.sketchReady && SCENE.soundsLoaded && fonts && performance.now() - shownAt > 800)) return;
      clearInterval(wait);
      typeOut(btn, "click to start", 90, () => {
        btn.disabled = false;
        btn.classList.add("ready", "ui-link");   // now it gets the scramble + hover sound
      });
    }, 100);
    btn.addEventListener("click", startIntro);
  }

  // type text into an element, one character every ms, then done()
  function typeOut(el, text, ms, done) {
    let i = 0;
    const t = setInterval(() => {
      el.textContent = text.slice(0, ++i);
      if (i >= text.length) { clearInterval(t); done(); }
    }, ms);
  }

  // sketch.js starts the fire, audio.js starts the sound
  function startIntro() {
    if (SCENE.started) return;
    SCENE.started = true;
    if (SCENE.playClick) SCENE.playClick();
    document.getElementById("start").classList.add("gone");
  }


  /* ---------- Small parts ---------- */
  // SOUND: ON - OFF, the current one is bold
  function setUpSound() {
    const on = document.getElementById("sound-on"), off = document.getElementById("sound-off");
    const set = (soundOn) => {
      on.classList.toggle("is-on", soundOn);
      off.classList.toggle("is-on", !soundOn);
      if (SCENE.setMuted) SCENE.setMuted(!soundOn);
    };
    on.addEventListener("click", () => set(true));
    off.addEventListener("click", () => set(false));
  }

  // tab title: "Do It" here, "Comeback." on another tab
  function setUpTabTitle() {
    const title = document.title;
    document.addEventListener("visibilitychange", () => {
      document.title = document.hidden ? "Comeback." : title;
    });
  }

  // small crosses and ticks over the screen, some flicker
  function setUpMarks() {
    const shapes = ["+", "+ +", "_|_", "-|-", "+", ":", "_ _|_ _"];
    const box = document.getElementById("marks");
    for (let i = 0; i < 18; i++) {
      const m = document.createElement("span");
      m.textContent = shapes[i % shapes.length];
      m.style.left = `${3 + Math.random() * 92}vw`;
      m.style.top = `${4 + Math.random() * 84}vh`;
      if (i % 5 === 0) { m.className = "flicker"; m.style.animationDelay = `${-Math.random() * 7}s`; }
      box.appendChild(m);
    }
  }

  // HOME + INFORMATION (Esc closes)
  function setUpMenu() {
    document.getElementById("nav-home").addEventListener("click", goHome);
    document.getElementById("nav-info").addEventListener("click", () => setInfo(!isInfoOpen()));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") setInfo(false); });
  }

  function goHome() {
    setInfo(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function isInfoOpen() {
    return document.getElementById("info").classList.contains("open");
  }

  // the page can't scroll while the info layer is open
  function setInfo(open) {
    const info = document.getElementById("info");
    info.classList.toggle("open", open);
    info.setAttribute("aria-hidden", String(!open));
    document.body.classList.toggle("info-open", open);
  }


  /* ---------- Hover scramble ---------- */
  // listens on the whole page, so it also works for SKIP (made later by sketch.js)
  function setUpScramble() {
    const isLink = (el) => el.matches && el.matches(".ui-link, .skip-btn");
    document.addEventListener("mouseenter", (e) => { if (isLink(e.target)) scramble(e.target); }, true);
  }

  function scramble(el) {
    if (el.dataset.scrambling) return;   // already running
    const word = el.dataset.word || (el.dataset.word = el.textContent);
    el.dataset.scrambling = "1";
    let step = 0;
    const timer = setInterval(() => {
      step++;
      if (step < SCRAMBLE.steps) { el.textContent = scrambleFrame(word, step); return; }
      clearInterval(timer);
      el.textContent = word;
      delete el.dataset.scrambling;
    }, SCRAMBLE.stepTime);
  }

  // random characters; in the second half the letters settle from the left
  function scrambleFrame(word, step) {
    const half = SCRAMBLE.steps / 2;
    const settled = Math.floor((word.length * Math.max(0, step - half)) / half);
    return Array.from(word, (c, i) =>
      c === " " ? " " : i < settled && Math.random() < 0.7 ? c : randomChar()).join("");
  }

  function randomChar() {
    return SCRAMBLE.chars[(Math.random() * SCRAMBLE.chars.length) | 0];
  }


  /* ---------- CUSTOMIZE ---------- */
  function setUpTools() {
    const items = document.querySelectorAll(".custom-item");
    items.forEach((el, i) => el.style.setProperty("--i", items.length - 1 - i));   // bottom line first
    document.getElementById("btn-customize").addEventListener("click", () => setCustom(!isCustomOpen()));
    document.querySelectorAll(".swatch").forEach((el) => el.addEventListener("click", () => togglePicker(el)));
    document.querySelectorAll(".hex").forEach((el) => el.addEventListener("input", () => typedHex(el)));
    setUpSliders();
    setUpPicker();
    // mouse on the menu → sketch.js leaves the fire alone
    document.addEventListener("mousemove", (e) => {
      SCENE.mouseOnUI = !!e.target.closest("#btn-customize, .shot-hint, .custom-panel.open, .picker.open");
    });
  }

  // each slider sends its value to sketch.js
  function setUpSliders() {
    SLIDERS.forEach((sl) => document.getElementById(sl.id).addEventListener("input", (e) => {
      const v = Number(e.target.value);
      showSlider(sl.id, v);
      if (SCENE[sl.set]) SCENE[sl.set](v);
    }));
  }

  // key hints + CUSTOMIZE show after the intro
  function updateTools() {
    document.getElementById("tools").classList.toggle("visible", unlocked);
    document.getElementById("custom-wrap").classList.toggle("visible", unlocked);
  }

  function isCustomOpen() {
    return document.getElementById("custom-panel").classList.contains("open");
  }

  // opening reads the current values from sketch.js
  function setCustom(open) {
    if (open && SCENE.getColors) {
      SCENE.getColors().forEach((hex, i) => showColor(i, hex));
      SLIDERS.forEach((sl) => { if (SCENE[sl.get]) showSlider(sl.id, SCENE[sl.get]()); });
    }
    document.getElementById("custom-panel").classList.toggle("open", open);
    if (!open) closePicker();
  }

  function setColor(i, hex) {
    showColor(i, hex);
    if (SCENE.setColor) SCENE.setColor(Number(i), hex.toLowerCase());
  }

  function showColor(i, hex) {
    document.querySelector(`.swatch[data-i="${i}"]`).style.background = hex;
    const field = document.querySelector(`.hex[data-i="${i}"]`);
    if (document.activeElement !== field) field.value = hex.toUpperCase();
    if (picker.i === Number(i) && !picker.dragging) showPicker(hex);
  }

  // a typed HEX is used once it has 6 digits (# optional)
  function typedHex(field) {
    const m = field.value.trim().match(/^#?([0-9a-f]{6})$/i);
    if (m) setColor(field.dataset.i, `#${m[1]}`);
  }

  // shown as %: LOW = 0%, HIGH = 100%
  function showSlider(id, v) {
    const el = document.getElementById(id);
    el.value = v;
    const pct = ((v - Number(el.min)) / (Number(el.max) - Number(el.min))) * 100;
    document.getElementById(`${id}-value`).textContent = `${Math.round(pct)}%`;
  }


  /* ---------- Glass colour picker ---------- */
  // square: saturation (→) + brightness (↑). Strip: hue.
  function setUpPicker() {
    dragOn(document.getElementById("picker-sv"), (x, y) => { picker.s = x; picker.v = 1 - y; });
    dragOn(document.getElementById("picker-hue"), (x) => { picker.h = x * 360; });
    document.addEventListener("pointerdown", (e) => {
      if (!e.target.closest(".picker, .swatch")) closePicker();   // click outside closes it
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closePicker(); });
  }

  // press + drag; onMove gets x, y from 0 to 1
  function dragOn(el, onMove) {
    const move = (e) => {
      const box = el.getBoundingClientRect();
      onMove(clamp01((e.clientX - box.left) / box.width), clamp01((e.clientY - box.top) / box.height));
      drawPicker();
      setColor(picker.i, hsvToHex(picker.h, picker.s, picker.v));
    };
    el.addEventListener("pointerdown", (e) => { picker.dragging = true; el.setPointerCapture(e.pointerId); move(e); });
    el.addEventListener("pointermove", (e) => { if (picker.dragging) move(e); });
    el.addEventListener("pointerup", () => { picker.dragging = false; });
  }

  // open next to the clicked colour, just above BURN SPEED; click again closes
  function togglePicker(swatch) {
    const i = Number(swatch.dataset.i);
    if (picker.i === i) return closePicker();
    picker.i = i;
    showPicker(SCENE.getColors ? SCENE.getColors()[i] : "#ffffff");
    const hexBox = document.querySelector(`.hex[data-i="${i}"]`).getBoundingClientRect();
    const speed = document.querySelector(".speed-head").getBoundingClientRect();
    const el = document.getElementById("picker");
    el.style.left = `${hexBox.right + 36}px`;
    el.style.top = `${Math.max(16, speed.top - 12 - el.offsetHeight)}px`;
    el.classList.add("open");
  }

  function closePicker() {
    picker.i = -1;
    document.getElementById("picker").classList.remove("open");
  }

  function showPicker(hex) {
    Object.assign(picker, hexToHsv(hex));
    drawPicker();
  }

  // move the two dots + tint the square with the hue
  function drawPicker() {
    document.getElementById("picker-sv").style.setProperty("--hue-color", `hsl(${picker.h}, 100%, 50%)`);
    const dot = document.getElementById("picker-dot");
    dot.style.left = `${picker.s * 100}%`;
    dot.style.top = `${(1 - picker.v) * 100}%`;
    document.getElementById("picker-hue-dot").style.left = `${(picker.h / 360) * 100}%`;
  }

  function hsvToHex(h, s, v) {
    const f = (n) => {
      const k = (n + h / 60) % 6;
      return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
    };
    return "#" + [f(5), f(3), f(1)].map((c) => Math.round(c * 255).toString(16).padStart(2, "0")).join("");
  }

  function hexToHsv(hex) {
    const n = parseInt(hex.slice(1), 16);
    const r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
    let h = 0;
    if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { h: (h * 60 + 360) % 360, s: max ? d / max : 0, v: max };
  }


  /* ---------- Helpers ---------- */
  function clamp01(v) {
    return Math.min(1, Math.max(0, v));
  }

  // 0 at a, 1 at b, straight line between
  function between(x, a, b) {
    return clamp01((x - a) / (b - a));
  }

  function smoothstep(a, b, x) {
    const t = between(x, a, b);
    return t * t * (3 - 2 * t);
  }

})();