/* =========================================================================
   A LIGHT WIND OVER THE FINISHED FOREST  (Palimpsest, Afghanistan)

   When the forest has been painted, its four planes (far to near) are not
   painted again. They are handed once to a WebGL canvas laid over the p5
   canvas, which bends them very slightly every frame: the higher up, the
   more a plane sways, so the tops of the trees move and their feet stay put;
   the grass along the bottom leans a little. The wind blows one way, from the
   left, and never stops: everything leans to the right and sways there, further
   in each gust, a little back between them. Each plane bends
   a little more or less than the next (WIND.layers).
   The wind rises over a few seconds, so the picture is still at first.

   forestWind(holder) returns start(planes, place), stop(), pause(), resume().
   place() gives, each frame, where the planes lie: the same rectangles
   studio.js draws them in, so looking around (parallax) still works.
   ========================================================================= */
const WIND = {
  sway: 9,             // css pixels to the right, at the top of a plane of strength 1, at the height of a gust
  // each plane, far to near: [strength, speed]. One wind for all, in step; the nearer a plane,
  // the more it bends.
  layers: [[.8, 1], [.92, 1], [1.05, 1], [1.18, 1]],
  rise: 5000,          // milliseconds for the wind to rise
  wait: 700            // after the last brushstroke
};

function forestWind(holder) {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let gl = null, program = null, quad = null, textures = [], canvas = null, place = null, frame = 0, began = 0, paused = false, on = false;
  const vertex = `attribute vec2 a; uniform vec2 u_size; varying vec2 v_px;
    void main(){ v_px = vec2((a.x * .5 + .5) * u_size.x, (.5 - a.y * .5) * u_size.y); gl_Position = vec4(a, 0., 1.); }`;
  const fragment = `precision highp float;
    uniform sampler2D u_tex; uniform vec2 u_origin, u_extent; uniform float u_t, u_amp, u_depth, u_speed, u_seed;
    varying vec2 v_px;
    void main(){
      vec2 uv = (v_px - u_origin) / u_extent;
      float h = clamp(1. - uv.y, 0., 1.), t = u_t * u_speed;       // h: height from the bottom of the plane
      // One wind, from the left, that never stops: everything leans over to the right and sways
      // there, a little further in each gust and a little back between them, but never upright.
      // The lean is nearly the same all the way across at any height, so the picture is bent over as a
      // whole (as a tree is) and nowhere bulges or shrinks (as under a lens).
      float p = t * .75 - uv.x * .20;
      float gust = .55 + .28 * sin(p) + .12 * sin(p * 2.3 + 1.3) + .05 * sin(t * 4.1 + u_seed);   // .1 to 1, never 0
      float dx = u_amp * u_depth * pow(h, 1.4) * gust;               // more the higher it is: the feet stay put
      vec2 s = uv - vec2(dx, 0.) / u_extent;
      bool inside = uv.x >= 0. && uv.y >= 0. && uv.x <= 1. && uv.y <= 1.;
      gl_FragColor = inside ? texture2D(u_tex, clamp(s, 0., 1.)) : vec4(0.);   // the edge stretches a little rather than leave a gap
    }`;

  function setup() {
    canvas = document.createElement('canvas');
    canvas.className = 'wind';
    canvas.setAttribute('aria-hidden', 'true');
    gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) return false;
    const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, vertex));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fragment));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { gl = null; return false; }
    quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    return true;
  }
  function start(planes, where) {
    stop();
    if (still.matches) return;
    if (!gl && !setup()) return;
    const most = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    if (planes.some(g => g.elt.width > most || g.elt.height > most)) return;   // too large here: the forest stays as it is
    place = where;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    textures = planes.map(g => {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, g.elt);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return tex;
    });
    holder.append(canvas);
    began = performance.now() + WIND.wait; on = true;
    draw(); holder.classList.add('windy');                          // the first frame is the still picture
    if (!paused) frame = requestAnimationFrame(loop);
  }
  function draw(now = performance.now()) {
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = holder.clientWidth, h = holder.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    const rise = Math.min(1, Math.max(0, (now - began) / WIND.rise)), strength = rise * rise * (3 - 2 * rise);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(program);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);   // each plane over the last
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    const a = gl.getAttribLocation(program, 'a'), u = n => gl.getUniformLocation(program, n);
    gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(u('u_size'), w, h);
    gl.uniform1f(u('u_t'), now / 1000);
    gl.uniform1f(u('u_amp'), WIND.sway * strength);
    place().forEach(([x, y, width, height], i) => {
      gl.bindTexture(gl.TEXTURE_2D, textures[i]);
      gl.uniform2f(u('u_origin'), x, y); gl.uniform2f(u('u_extent'), width, height);
      const [strength, speed] = WIND.layers[i] ?? [1, 1];
      gl.uniform1f(u('u_depth'), strength); gl.uniform1f(u('u_speed'), speed); gl.uniform1f(u('u_seed'), i * 2.37 + 1.1);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
  }
  function loop(now) { if (!on || paused) return; draw(now); frame = requestAnimationFrame(loop); }
  function stop() {
    cancelAnimationFrame(frame); on = false;
    holder.classList.remove('windy');
    canvas?.remove();
    if (gl) textures.forEach(t => gl.deleteTexture(t));
    textures = [];
  }
  return {
    start, stop,
    pause: () => { paused = true; cancelAnimationFrame(frame); },
    resume: () => { paused = false; if (on) { cancelAnimationFrame(frame); frame = requestAnimationFrame(loop); } }
  };
}
