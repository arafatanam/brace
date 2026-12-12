/* Letter field. Adapted to plain JS from LetterGlitch by React Bits (https://reactbits.dev).
   Added for Brace: shapes() lights the letters up as a picture, quiet() blurs them away around text. */
function createField(canvas, still) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false });
  if (!gl) return null;
  const CHARS = Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ{}{}{}[]()<>/=+-;:.*&#0123456789');
  const FONT = "ui-monospace,'SF Mono',Menlo,Consolas,'Liberation Mono',monospace";
  const SIZE = 13, DENSITY = 0.9, BASE = 0.15, GLITCH = 0.033, RADIUS = 150, BOOT = 1.4, COLORS = 3;
  const VS = `#version 300 es
  void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}`;
  const FS = `#version 300 es
  precision highp float;precision highp int;
  uniform sampler2D uAtlas,uState,uShape,uText;
  uniform ivec2 uCell,uGrid;uniform int uColumns;
  uniform vec2 uRes,uOrigin,uPointer;
  uniform float uBlur,uRadius,uPresence,uTime,uFlow;
  out vec4 o;
  const vec3 SNOW=vec3(.949,.949,.957),WINE=vec3(.639,.22,.298),DEEP=vec3(.427,.122,.173);
  float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p),w=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),w.x),mix(hash(i+vec2(0,1)),hash(i+1.),w.x),w.y);}
  float inkAt(ivec2 q){
    ivec2 cell=q/uCell;
    if(any(lessThan(q,ivec2(0)))||any(greaterThanEqual(cell,uGrid)))return 0.;
    int g=int(texelFetch(uState,cell,0).r*255.+.5);
    return texelFetch(uAtlas,ivec2(g%uColumns,g/uColumns)*uCell+(q-cell*uCell),0).a;}
  void main(){
    ivec2 q=ivec2(floor(vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)-uOrigin)),cell=q/uCell;
    o=vec4(0.);
    if(any(lessThan(q,ivec2(0)))||any(greaterThanEqual(cell,uGrid)))return;
    vec4 s=texelFetch(uState,cell,0);
    vec2 shape=texelFetch(uShape,cell,0).rg;
    float seed=hash(vec2(cell)+17.),lit=smoothstep(.12+seed*.3,.3+seed*.3,max(shape.r,shape.g));
    float near=texture(uText,vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uRes).a;
    float ink=inkAt(q),blur=smoothstep(.02,.4,near)*(1.-lit)*uBlur;
    if(blur>.5){                     // two rings of taps: letters go out of focus towards the text
      for(int i=0;i<12;i++){float t=float(i)*2.39996;ink+=inkAt(q+ivec2(round(vec2(cos(t),sin(t))*blur*(i%2==0?1.:.5))));}
      ink/=13.;
    }
    if(ink<=0.&&lit<=0.)return;
    vec2 c=vec2(cell*uCell)+vec2(uCell)*.5+uOrigin;
    float clear=1.-smoothstep(.1,.7,near);
    float rest=s.g*${BASE}*(.8+.2*sin(uTime*(.5+1.2*seed)+seed*40.));
    vec2 p=c/uFlow;
    float n=.65*noise(p+uTime*vec2(.05,.03))+.35*noise(p*2.03-uTime*vec2(.04,-.06));
    rest*=mix(.5,1.35,smoothstep(.25,.8,n));
    float d=length(c-uPointer)/uRadius,f=clamp(1.-d*d,0.,1.);
    rest=mix(rest,max(rest,.5*step(.004,s.g)),f*f*uPresence);
    float heat=s.b;int k=int(s.a*255.+.5);
    vec3 tint=k==0?SNOW:k==1?WINE*1.25:DEEP*1.5;
    float a=(rest*(1.-heat)+heat)*clear;
    vec3 col=(SNOW*rest*(1.-heat)+tint*heat)*clear;
    vec3 own=shape.g>shape.r?SNOW:WINE*1.25;
    col=mix(col,mix(own,SNOW,heat*.5),lit);a=mix(a,1.,lit);
    float body=max(ink,lit*.2);      // a faint block behind lit letters so shapes read as solid
    o=vec4(col,a)*body;
  }`;
  const prog = gl.createProgram();
  for (const [t, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const sh = gl.createShader(t);
    gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(sh)); return null; }
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindVertexArray(gl.createVertexArray());
  const u = n => gl.getUniformLocation(prog, n);
  const U = Object.fromEntries(['uAtlas', 'uState', 'uShape', 'uCell', 'uGrid', 'uColumns', 'uRes', 'uOrigin', 'uPointer', 'uText', 'uBlur', 'uRadius', 'uPresence', 'uTime', 'uFlow'].map(n => [n, u(n)]));
  const tex = (unit, filter = gl.NEAREST) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  };
  tex(0); tex(1); tex(2); tex(3, gl.LINEAR);
  gl.uniform1i(U.uAtlas, 0); gl.uniform1i(U.uState, 1); gl.uniform1i(U.uShape, 2); gl.uniform1i(U.uText, 3);

  const atlas = document.createElement('canvas'), ac = atlas.getContext('2d');
  const mask = document.createElement('canvas'), mc = mask.getContext('2d', { willReadFrequently: true });
  const text = document.createElement('canvas'), tc = text.getContext('2d', { willReadFrequently: true });
  const glyphs = [...new Set(CHARS)], pool = CHARS.map(c => glyphs.indexOf(c));
  const rnd = n => (Math.random() * n) | 0, glyph = () => pool[rnd(pool.length)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  let ratio = 1, cw = 1, ch = 1, cols = 0, rows = 0, ox = 0, oy = 0, columns = 1, count = 0;
  let data, luck, level, born, heat, peak, hold, fade, wait, delay, slot, active, activeCount = 0;
  let clock = 0, time = 0, booting = false, restCarry = 0, glitchCarry = 0, cursorCarry = 0, maskKey = '', textKey = '';
  const walkers = [];
  const ptr = { x: 0, y: 0, sx: 0, sy: 0, inside: false, presence: 0, stir: 0 };

  const restOf = (i, k) => (luck[i] < DENSITY ? Math.round(level[i] * 255 * k) : 0);
  const cellAt = (x, y) => {
    const c = Math.floor((x - ox) / cw), r = Math.floor((y - oy) / ch);
    return c < 0 || r < 0 || c >= cols || r >= rows ? -1 : r * cols + c;
  };
  const ignite = (i, strength, holdTime, fadeTime, color, after = 0) => {
    if (slot[i] < 0) {
      slot[i] = activeCount; active[activeCount++] = i;
      heat[i] = 0; hold[i] = holdTime; peak[i] = strength; fade[i] = fadeTime; wait[i] = 0; delay[i] = after;
      data[i * 4 + 3] = color;
      return;
    }
    if (heat[i] < 0.15) data[i * 4 + 3] = color;
    peak[i] = hold[i] > 0 ? Math.max(peak[i], strength) : strength;
    hold[i] = Math.max(hold[i], holdTime); fade[i] = Math.max(fade[i], fadeTime); delay[i] = Math.min(delay[i], after);
  };
  const release = k => {
    const i = active[k], moved = active[--activeCount];
    active[k] = moved; slot[moved] = k; slot[i] = -1; heat[i] = 0; data[i * 4 + 2] = 0;
  };

  function resize() {
    ratio = Math.min(devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(canvas.clientWidth * ratio)), h = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width === w && canvas.height === h && count) return;
    canvas.width = w; canvas.height = h;
    const size = SIZE * ratio, font = `600 ${size}px ${FONT}`;
    ac.font = font;
    cw = Math.ceil(Math.max(...glyphs.map(c => ac.measureText(c).width)) + size * 0.28);
    ch = Math.ceil(size * 1.22);
    columns = 16;
    atlas.width = columns * cw; atlas.height = Math.ceil(glyphs.length / columns) * ch;
    ac.font = font; ac.textAlign = 'center'; ac.fillStyle = '#fff';
    const m = ac.measureText('M'), base = ch / 2 + m.actualBoundingBoxAscent / 2;
    glyphs.forEach((c, i) => ac.fillText(c, (i % columns) * cw + cw / 2, Math.floor(i / columns) * ch + base));
    gl.activeTexture(gl.TEXTURE0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
    cols = Math.ceil(w / cw) + 1; rows = Math.ceil(h / ch) + 1; count = cols * rows;
    ox = Math.floor((w - cols * cw) / 2); oy = Math.floor((h - rows * ch) / 2);
    const F = () => new Float32Array(count);
    data = new Uint8Array(count * 4);
    [luck, level, heat, peak, hold, fade, wait, delay] = Array.from({ length: 8 }, F);
    slot = new Int32Array(count).fill(-1); active = new Int32Array(count); activeCount = 0; walkers.length = 0;
    if (!booting) born = F().fill(-1);
    for (let i = 0; i < count; i++) {
      luck[i] = Math.random(); level[i] = 0.55 + 0.45 * Math.random();
      data[i * 4] = glyph(); data[i * 4 + 1] = restOf(i, 1);
    }
    if (booting) boot();
    mask.width = cols; mask.height = rows; maskKey = '';
    text.width = Math.ceil(canvas.clientWidth / 4); text.height = Math.ceil(canvas.clientHeight / 4); textKey = '';
    gl.activeTexture(gl.TEXTURE1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    shapes('none', () => {});
  }

  // letters appear from the middle outwards
  function boot() {
    booting = true; clock = 0; born = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const dx = ((i % cols) + 0.5) / cols - 0.5, dy = (Math.floor(i / cols) + 0.5) / rows - 0.5;
      born[i] = BOOT * (0.6 * Math.min(1, Math.hypot(dx, dy * 0.8) * 1.6) + 0.4 * Math.random());
      data[i * 4 + 1] = 0;
    }
  }
  // paint(ctx) draws in CSS px over the whole window: red lights letters wine, green lights them snow
  function shapes(key, paint) {
    if (key === maskKey) return;
    maskKey = key;
    mc.setTransform(1, 0, 0, 1, 0, 0);
    mc.globalAlpha = 1; mc.fillStyle = '#000'; mc.fillRect(0, 0, cols, rows);
    mc.setTransform(ratio / cw, 0, 0, ratio / ch, -ox / cw, -oy / ch);
    paint(mc);
    gl.activeTexture(gl.TEXTURE2);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask);
  }
  // paint(ctx) draws the text itself in CSS px, at quarter size; its soft shadow is the halo the letters fade into
  function quiet(key, paint) {
    if (key === textKey) return;
    textKey = key;
    tc.setTransform(1, 0, 0, 1, 0, 0);
    tc.clearRect(0, 0, text.width, text.height);
    tc.setTransform(text.width / canvas.clientWidth, 0, 0, text.height / canvas.clientHeight, 0, 0);
    tc.fillStyle = tc.strokeStyle = tc.shadowColor = '#fff'; tc.shadowBlur = 9; tc.lineJoin = 'round';
    paint(tc);
    gl.activeTexture(gl.TEXTURE3);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, text);
  }

  function step(dt) {
    if (booting) {
      let pending = false;
      for (let i = 0; i < count; i++) {
        if (born[i] < 0) continue;
        const age = clock - born[i];
        if (age < 0) { pending = true; continue; }
        if (age < dt && Math.random() < 0.4) ignite(i, 0.4 + 0.5 * Math.random(), 0.02, 0.35 + Math.random() * 0.35, rnd(COLORS));
        const k = Math.min(1, age / 0.35);
        data[i * 4 + 1] = restOf(i, k * k * (3 - 2 * k));
        if (k >= 1) born[i] = -1; else pending = true;
      }
      booting = pending;
    }
    restCarry += count * 0.2 * dt;
    for (; restCarry >= 1; restCarry--) { const i = rnd(count); if (slot[i] < 0) data[i * 4] = glyph(); }
    glitchCarry += count * GLITCH * dt;
    for (; glitchCarry >= 1; glitchCarry--) {
      const i = rnd(count), color = rnd(COLORS), strength = 0.4 + 0.5 * Math.random(), h = 0.04 + Math.random() * 0.26, f = 0.45 + Math.random() * 0.6;
      const run = Math.random() < 0.24 ? Math.min(cols - (i % cols), 2 + rnd(7)) : 1;
      for (let k = 0; k < run; k++) ignite(i + k, strength, h, f, color, k * 0.028);
    }
    // the cursor stirs the letters around it
    ptr.presence += ((ptr.inside ? 1 : 0) - ptr.presence) * (1 - Math.exp(-dt / 0.25));
    const px = ptr.sx, py = ptr.sy, follow = 1 - Math.exp(-dt / 0.07);
    ptr.sx += (ptr.x - ptr.sx) * follow; ptr.sy += (ptr.y - ptr.sy) * follow;
    ptr.stir += (clamp(Math.hypot(ptr.sx - px, ptr.sy - py) / ratio / dt / 1400, 0, 1) - ptr.stir) * (1 - Math.exp(-dt / 0.12));
    if (ptr.presence > 0.02) {
      const R = RADIUS * ratio;
      cursorCarry += (Math.PI * R * R) / (cw * ch) * ptr.presence * (0.15 + 4 * ptr.stir) * dt;
      for (; cursorCarry >= 1; cursorCarry--) {
        const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random());
        if (Math.random() > (1 - d * d) ** 2) continue;
        const i = cellAt(ptr.sx + Math.cos(a) * d * R, ptr.sy + Math.sin(a) * d * R);
        if (i >= 0) ignite(i, (0.3 + 0.7 * Math.random()) * (0.45 + 0.55 * ptr.stir), 0.02 + Math.random() * 0.08, 0.35 + Math.random() * 0.4, rnd(COLORS));
      }
    }
    // tears left by clicks
    for (let k = walkers.length - 1; k >= 0; k--) {
      const w = walkers[k];
      if ((w.after -= dt) > 0) continue;
      for (w.carry += w.speed * dt; w.carry >= cw && w.life > 0; w.carry -= cw) {
        w.life -= cw; w.x += w.dir * cw;
        const i = cellAt(w.x, w.y);
        if (i < 0) { w.life = 0; break; }
        ignite(i, 0.5 + 0.5 * w.life / w.span, 0.03 + Math.random() * 0.05, 0.5 + 0.5 * w.life / w.span, w.color);
      }
      if (w.life <= 0) walkers.splice(k, 1);
    }
    const attack = 1 - Math.exp(-dt / 0.05);
    for (let k = 0; k < activeCount;) {
      const i = active[k];
      if (delay[i] > 0) { delay[i] -= dt; k++; continue; }
      let h = heat[i];
      if (hold[i] > 0) { hold[i] -= dt; h += (peak[i] - h) * attack; } else h *= Math.exp((-dt * 4) / Math.max(fade[i], 0.05));
      if (h < 0.012 && hold[i] <= 0) { release(k); continue; }
      heat[i] = h;
      if ((wait[i] -= dt) <= 0) { data[i * 4] = glyph(); wait[i] = (0.045 + 0.45 * (1 - h) * (1 - h)) * (0.6 + 0.8 * Math.random()); }
      data[i * 4 + 2] = Math.round(h * 255);
      k++;
    }
  }
  function draw(dt) {
    if (!still) { clock += dt; time += dt; step(dt); }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.activeTexture(gl.TEXTURE1);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, cols, rows, gl.RGBA, gl.UNSIGNED_BYTE, data);
    gl.uniform2i(U.uCell, cw, ch); gl.uniform2i(U.uGrid, cols, rows); gl.uniform1i(U.uColumns, columns);
    gl.uniform2f(U.uRes, canvas.width, canvas.height); gl.uniform2f(U.uOrigin, ox, oy);
    gl.uniform2f(U.uPointer, ptr.sx, ptr.sy); gl.uniform1f(U.uRadius, RADIUS * ratio); gl.uniform1f(U.uPresence, ptr.presence);
    gl.uniform1f(U.uTime, time); gl.uniform1f(U.uBlur, 5 * ratio); gl.uniform1f(U.uFlow, Math.max(canvas.width, canvas.height) * 0.32);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  if (!still) {
    const locate = e => {
      ptr.x = e.clientX * ratio; ptr.y = e.clientY * ratio;
      if (ptr.presence < 0.02) { ptr.sx = ptr.x; ptr.sy = ptr.y; }
      ptr.inside = true;
    };
    addEventListener('pointermove', locate, { passive: true });
    addEventListener('pointerdown', e => {
      locate(e);
      if (booting || e.target.closest('a')) return;
      for (let dr = -2; dr <= 2; dr++) {
        const near = 1 - Math.abs(dr) / 3;
        if (dr && Math.random() > 0.3 + 0.6 * near) continue;
        const color = rnd(COLORS);
        for (const dir of [-1, 1]) {
          const life = canvas.width * (0.12 + 0.5 * near * (0.4 + 0.6 * Math.random()));
          walkers.push({ x: ptr.x, y: ptr.y + dr * ch, dir, life, span: life, speed: (2200 + Math.random() * 1200) * ratio, after: Math.abs(dr) * 0.035, carry: 0, color });
        }
      }
    }, { passive: true });
    const out = e => { if (e.type === 'pointerleave' || e.pointerType !== 'mouse') ptr.inside = false; };
    addEventListener('pointerup', out, { passive: true });
    addEventListener('pointercancel', out, { passive: true });
    document.documentElement.addEventListener('pointerleave', out);
  }
  resize();
  return { resize, boot, shapes, quiet, draw };
}
