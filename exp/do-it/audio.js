/* =========================================================
   Do It — audio.js
   The 3 sounds of the page:
   - FireNoise: intro fire at 100% (quick flare in, fades out when
     the black is burnt away), closing fire at 60%.
   - BackgroundNoise: loops at 20%. During the intro it rises with
     how much of the screen the fire has revealed.
   - HoverSoundEffect: mouse enters a button + CLICK TO START.
   SOUND: ON / OFF mutes everything through one master volume.

   Seamless loop: the next copy starts before the current one ends,
   so their fades cross (Web Audio, sample-accurate).
   Browsers only allow sound after a click, so it starts on the first click.
   Needs a local server (Live Server). Opened as a plain file it falls back
   to simple <audio> loops.
   ========================================================= */
(function () {

  /* ---------- Settings ---------- */
  const FOLDER = "sounds/";
  const FILES = {
    fire: "fire.wav",
    background: "background.wav",
    hover: "hover.wav",
  };
  const VOLUME = {
    introFire: 1.0,     // intro fire
    endFire: 0.6,       // closing fire
    background: 0.2,    // background noise
    hover: 1.0,         // hover on buttons
  };
  // seconds one copy overlaps the next (measured on the files, so the join sounds even)
  const OVERLAP = { fire: 2.25, background: 3.75 };
  const FADE = 1.2;         // s: fade in / out
  const FIRE_BURST = 0.35;  // s: the intro fire flares in fast

  let ctx = null;        // Web Audio (made at the first click)
  let master = null;     // master volume (SOUND: ON / OFF)
  let muted = false;
  let unlocked = false;
  let clickWaiting = false;   // clicked before the hover sound was ready
  const buffers = {};    // decoded sounds
  const raw = {};        // downloaded files, not decoded yet

  // download right away
  Object.entries(FILES).forEach(([key, file]) => {
    raw[key] = fetch(FOLDER + file).then((r) => r.arrayBuffer()).catch(() => null);
  });
  const SCENE = (window.SCENE = window.SCENE || {});
  Promise.all(Object.values(raw)).then(() => { SCENE.soundsLoaded = true; });   // start screen waits

  // for quote.js: mute switch + CLICK TO START sound
  SCENE.setMuted = (m) => {
    muted = m;
    if (master) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.05);
    if (fallback) Object.values(fallback).forEach((a) => { a.muted = m; });
  };
  SCENE.playClick = () => { if (!playHover()) clickWaiting = true; };

  // each loop: own volume + own chain of overlapping copies
  const loops = {
    introFire: { file: "fire", vol: 0 },
    endFire: { file: "fire", vol: 0 },
    background: { file: "background", vol: 0 },
  };

  /* ---------- Start on the first click / key press ---------- */
  ["pointerdown", "keydown", "touchstart"].forEach((type) =>
    window.addEventListener(type, unlock, { capture: true }));

  function unlock() {
    if (unlocked) return;
    unlocked = true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 1;
      master.connect(ctx.destination);
      Object.keys(FILES).forEach(decode);
      Object.values(loops).forEach((l) => {
        l.gain = ctx.createGain();
        l.gain.gain.value = 0;
        l.gain.connect(master);
      });
    }
  }

  function decode(key) {
    raw[key].then((data) => {
      if (!data) return useFallback();
      ctx.decodeAudioData(data, (buf) => {
        buffers[key] = buf;
        if (key === "hover" && clickWaiting) { clickWaiting = false; playHover(); }
      }, useFallback);
    });
  }

  /* ---------- Every frame: what plays, how loud ---------- */
  let last = performance.now();
  requestAnimationFrame(function tick(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (unlocked && SCENE.started) {
      const done = typeof burnDone === "undefined" || burnDone;
      const revealed = done ? 1 : SCENE.revealed || 0;      // 0 → 1 while the intro burns
      update(loops.introFire, done ? 0 : VOLUME.introFire, dt, FIRE_BURST);
      update(loops.endFire, SCENE.act2 ? VOLUME.endFire : 0, dt);
      update(loops.background, VOLUME.background * revealed, dt);
    }
    requestAnimationFrame(tick);
  });

  // move the volume to the target at a steady speed; keep copies coming while audible
  function update(loop, target, dt, fadeIn = FADE) {
    const step = dt / (target > loop.vol ? fadeIn : FADE);
    loop.vol += Math.max(-step, Math.min(step, target - loop.vol));
    if (fallback) return updateFallback(loop, target);
    if (!ctx || !buffers[loop.file]) return;
    loop.gain.gain.setTargetAtTime(loop.vol, ctx.currentTime, 0.02);
    if (target > 0 || loop.vol > 0) schedule(loop);
    else stopLoop(loop);
  }

  // keep one copy scheduled ahead, starting OVERLAP s before the last one ends
  function schedule(loop) {
    const buf = buffers[loop.file];
    if (!loop.next) loop.next = ctx.currentTime + 0.05;
    loop.sources = (loop.sources || []).filter((s) => s.endsAt > ctx.currentTime);
    if (loop.next - ctx.currentTime > 0.5) return;           // scheduled far enough
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(loop.gain);
    src.start(loop.next);
    src.endsAt = loop.next + buf.duration;
    loop.sources.push(src);
    loop.next += buf.duration - OVERLAP[loop.file];
  }

  function stopLoop(loop) {
    if (!loop.sources || !loop.sources.length) return;
    loop.sources.forEach((s) => { try { s.stop(); } catch (e) { /* already stopped */ } });
    loop.sources = [];
    loop.next = 0;
  }

  /* ---------- Hover sound ---------- */
  document.addEventListener("mouseenter", (e) => {
    if (!unlocked || !e.target.matches || !e.target.matches(".ui-link, .skip-btn")) return;
    playHover();
  }, true);

  // false = not ready yet
  function playHover() {
    if (fallback) { playFallbackHover(); return true; }
    if (!ctx || !buffers.hover) return false;
    const src = ctx.createBufferSource();
    const g = ctx.createGain();
    g.gain.value = VOLUME.hover;
    src.buffer = buffers.hover;
    src.connect(g).connect(master);
    src.start();
    return true;
  }

  /* ---------- Fallback: plain <audio> (no web server) ---------- */
  let fallback = null;
  function useFallback() {
    if (fallback) return;
    const make = (file, loop) => Object.assign(new Audio(FOLDER + FILES[file]), { loop, volume: 0 });
    fallback = { introFire: make("fire", true), endFire: make("fire", true), background: make("background", true) };
    Object.values(fallback).forEach((a) => { a.muted = muted; });
  }

  function updateFallback(loop, target) {
    const key = Object.keys(loops).find((k) => loops[k] === loop);
    const a = fallback[key];
    a.volume = Math.max(0, Math.min(1, loop.vol));
    if (target > 0 && a.paused) a.play().catch(() => {});
    if (target === 0 && loop.vol <= 0 && !a.paused) a.pause();
  }

  function playFallbackHover() {
    const s = new Audio(FOLDER + FILES.hover);
    s.volume = VOLUME.hover;
    s.muted = muted;
    s.play().catch(() => {});
  }

})();