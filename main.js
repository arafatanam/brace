(async () => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], root = document.documentElement;
  const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), P = (t, a, b) => cl((t - a) / (b - a)), mix = (a, b, u) => a + (b - a) * u;
  const io = x => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2), out = x => 1 - (1 - x) ** 4;
  const still = !root.classList.contains('motion');
  const hero = $('.hero'), services = $('.services'), pin = $('.pin'), contact = $('.contact'), mail = $('.mail'), logo = $('.logo'), footer = $('footer');
  const heroText = $('.hero .inner'), contactText = $('.contact .inner');
  const items = $$('.services article').map(a => ({ a, name: a.querySelector('h2,h3'), text: a.querySelector('p'), w: 0 }));
  const [holdL, holdR] = $$('.hold .brace');
  const LAST = items.length - 1;

  await Promise.race([document.fonts.load('600 40px Sora'), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
  const field = createField($('#field'), still), tabs = createTabs($('.tabs'), still);

  /* ---- pictures the letters light up as, drawn in a 520 x 340 box around (0, 0) ---- */
  const WINE = '#f00', SNOW = '#0f0';
  const fill = (c, col, x, y, w, h, r = 0) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const line = (c, col, w, d) => { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(new Path2D(d)); };
  const star = (c, col, x, y, r) => { c.fillStyle = col; c.fill(new Path2D(`M${x} ${y - r}Q${x + r * .16} ${y - r * .16} ${x + r} ${y}Q${x + r * .16} ${y + r * .16} ${x} ${y + r}Q${x - r * .16} ${y + r * .16} ${x - r} ${y}Q${x - r * .16} ${y - r * .16} ${x} ${y - r}Z`)); };
  const pictures = [
    c => { line(c, WINE, 24, 'M-110 -85L-215 0L-110 85M110 -85L215 0L110 85'); line(c, SNOW, 24, 'M38 -120L-38 120'); }, // code
    c => { // ERP: one system, every department linked to it
      line(c, WINE, 18, 'M0 -70V30M-195 90V30H195V90M0 30V90');
      fill(c, SNOW, -85, -165, 170, 100, 14);
      for (const x of [-250, -55, 140]) fill(c, WINE, x, 80, 110, 85, 12);
    },
    c => { // web: a browser window
      line(c, WINE, 15, 'M-230 -160H230V160H-230Z');
      fill(c, WINE, -230, -160, 460, 58);
      fill(c, SNOW, -185, -60, 170, 34); fill(c, SNOW, -185, -8, 110, 22);
      fill(c, WINE, -185, 62, 100, 48, 10); fill(c, WINE, 30, -60, 160, 170, 8);
    },
    c => { // mobile
      line(c, WINE, 17, 'M-65 -165H65Q90 -165 90 -140V140Q90 165 65 165H-65Q-90 165 -90 140V-140Q-90 -165 -65 -165Z');
      fill(c, SNOW, -55, -110, 110, 62, 8); fill(c, WINE, -55, -28, 110, 26); fill(c, WINE, -55, 20, 110, 26); fill(c, WINE, -30, 110, 60, 16);
    },
    c => { // SaaS: growth
      [70, 120, 165, 225, 300].forEach((h, i) => fill(c, i === 4 ? SNOW : WINE, -235 + i * 98, 160 - h, 72, h, 8));
    },
    c => { star(c, WINE, -40, 10, 165); star(c, SNOW, 145, -95, 68); star(c, WINE, 160, 100, 48); },
    c => { // e-commerce: a shopping bag
      line(c, SNOW, 17, 'M-58 -60V-95A58 58 0 0 1 58 -95V-60');
      c.fillStyle = WINE; c.fill(new Path2D('M-125 -75H125L148 165H-148Z'));
      c.fillStyle = '#000'; c.fillRect(-72, -42, 28, 26); c.fillRect(44, -42, 28, 26);
    },
  ];

  /* ---- layout ---- */
  let W = innerWidth, H = innerHeight;
  const measure = () => {
    W = innerWidth; H = pin.clientHeight || innerHeight;
    items.forEach(i => (i.w = i.name.offsetWidth));
    if (field) field.resize();
  };
  measure();

  /* ---- services: scrolling down carries the names sideways through the braces ---- */
  let pos = 0;
  function carousel(dt) {
    const r = services.getBoundingClientRect();
    if (r.bottom < 0 || r.top > H) { if (field) field.shapes('none', () => {}); return null; }
    const raw = cl(-r.top / (r.height - H)) * LAST, i0 = Math.floor(raw);
    const goal = i0 + io(P(raw - i0, 0.18, 0.82));      // each service rests a moment before the next
    pos += (goal - pos) * (1 - Math.exp(-dt / 0.09));
    if (Math.abs(goal - pos) < 0.0005) pos = goal;
    const i = Math.min(LAST - 1, Math.floor(pos)), f = pos - i;
    const fs = parseFloat(getComputedStyle(holdL.parentNode).fontSize), half = mix(items[i].w, items[i + 1].w, f) / 2 + fs * 0.1;
    const travel = (items[i].w + items[i + 1].w) / 2 + fs * 0.9, gap = fs * 0.14, bw = fs * 0.2585;
    items.forEach((it, k) => {
      const on = k === i || k === i + 1, dx = k === i ? -f * travel : (1 - f) * travel;
      it.a.style.visibility = on ? 'visible' : '';
      if (!on) return;
      it.name.style.transform = `translate(calc(-50% + ${dx}px),-50%)`;
      it.name.style.clipPath = `inset(-20% ${Math.max(-fs * .1, dx + it.w / 2 - half)}px -20% ${Math.max(-fs * .1, -half - dx + it.w / 2)}px)`;
      if (it.text) {
        const near = cl(1 - Math.abs(pos - k) * 2.6);
        it.text.style.opacity = near;
        it.text.style.transform = `translateX(${(k - pos) * 120}px)`;
      }
    });
    const y = fs * (0.043 - 0.48);
    holdL.style.transform = `translate(${-half - gap - bw}px,${y}px)`;
    holdR.style.transform = `translate(${half + gap}px,${y}px)`;
    const top = pin.getBoundingClientRect().top, wide = 2 * (half + gap + bw);
    if (field) {
      const s = Math.min(H * 0.4 / 340, W * 0.82 / 520), cy = top + H * 0.3;
      field.shapes(`${pos.toFixed(4)}|${top | 0}|${W}|${H}`, c => {
        for (const k of [i, i + 1]) {
          c.save(); c.translate(W / 2 + (k - pos) * W * 0.85, cy); c.scale(s, s); pictures[k](c); c.restore();
        }
      });
    }
    return new DOMRect(W / 2 - wide / 2, top + H * 0.62 - fs * 0.5, wide, fs * 1.4 + 50);
  }

  /* ---- which tab is active ---- */
  let heading = null, headingUntil = 0;
  const sections = [hero, services, contact], links = $$('.tabs a');
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', () => {
    heading = sections.findIndex(s => '#' + s.id === a.hash); headingUntil = performance.now() + 1500; // the bead goes straight there
  }));
  const activeTab = () => {
    if (heading !== null && performance.now() < headingUntil) return heading;
    heading = null;
    return contact.getBoundingClientRect().top < H / 2 ? 2 : services.getBoundingClientRect().top < H / 2 ? 1 : 0;
  };

  let held = 1;
  function update(now, dt) {
    const names = still ? services.getBoundingClientRect() : carousel(dt);
    const c = contact.getBoundingClientRect();
    if (!still) {                                        // the braces close around the address as it arrives
      const want = 1 - out(cl(1 - c.top / H));
      held += (want - held) * (1 - Math.exp(-dt / 0.12));
      mail.style.setProperty('--gap', `${(held * W * 0.3).toFixed(1)}px`);
    }
    if (field) {
      const inset = (e, d) => { const q = e.getBoundingClientRect(); return new DOMRect(q.left + d, q.top + d, q.width - 2 * d, q.height - 2 * d); };
      field.quiet([inset(heroText, 40), names || new DOMRect(-9999, -9999, 0, 0), inset(contactText, 40), inset(logo, 12), inset(footer, 6)]);
      field.draw(dt);
    }
    tabs.go(activeTab());
    tabs.frame(now);
  }

  addEventListener('resize', () => { measure(); if (still) update(performance.now() / 1000, 0); });
  if (still) {                                           // reduced motion: draw only when something changes
    const once = () => update(performance.now() / 1000, 0);
    addEventListener('scroll', once, { passive: true });
    return once();
  }

  /* ---- startup: "{ brace }" types itself, then its braces fly out to hold the headline ---- */
  const G = $$('#mark path'), box = G.map(p => p.getBBox()), caret = $('#caret');
  const [openB, closeB] = $$('h1 .brace'), words = $$('h1 .w'), soft = $$('.hero p, .hero .btn, .logo'), shell = $$('main, .logo, .tabs');
  const LX = 6.1, LW = 25.8, RX = 347, KEYS = [0.8, 0.93, 1.04, 1.18, 1.3], OPEN = 1.9, END = 3.1;
  let t0 = null, booted = false;
  const endOf = i => (i ? box[i - 1].x + box[i - 1].width + 3 : LX + LW + 9);
  function startup(t) {
    if (scrollY) scrollTo({ top: 0, behavior: 'instant' });
    const k = Math.min(480, W * 0.74) / 366.7, fly = io(P(t, OPEN, OPEN + 0.85));
    $('#mark g').setAttribute('transform', `translate(${W / 2} ${innerHeight / 2}) scale(${k}) translate(-189.45 -70.3)`);
    const typed = KEYS.filter(x => t >= x).length;
    let caretX = endOf(0);
    for (let i = 1; i < 6; i++) caretX += (endOf(i) - endOf(i - 1)) * out(P(t, KEYS[i - 1], KEYS[i - 1] + 0.09));
    const full = out(P(t, 1.3, 1.42)), right = caretX + mix(9, RX - endOf(5), full);
    const shift = 189.45 - (t < 0.45 ? endOf(0) : (LX + right + LW) / 2);
    G.forEach((g, i) => { g.setAttribute('transform', `translate(${shift} 0)`); g.style.opacity = typed > i ? 1 - P(t, OPEN, OPEN + 0.22) : 0; });
    caret.setAttribute('x', shift + caretX);
    caret.style.opacity = t < 1.45 ? (t > 0.22 && t < 0.34 ? 0 : 1) : 1 - P(t, 1.5, 1.6);
    [[openB, LX + shift, t >= 0.45 ? 1 : 0], [closeB, right + shift + (1 - out(P(t, 0.56, 0.74))) * 14, out(P(t, 0.56, 0.74))]].forEach(([el, x, op]) => {
      el.style.transform = '';
      const r = el.getBoundingClientRect(), u = 1 - fly;
      const tx = W / 2 + (x + LW / 2 - 189.45) * k - (r.left + r.width / 2), ty = innerHeight / 2 - (r.top + r.height / 2);
      el.style.transform = `translate(${tx * u}px,${ty * u}px) scale(${mix(1, 95.8 * k / r.height, u)})`;
      el.style.opacity = op;
    });
    words.forEach((w, i) => {
      const u = out(P(t, OPEN + 0.62 + i * 0.04, OPEN + 1.1 + i * 0.04));
      w.style.opacity = u; w.style.transform = `translateY(${(1 - u) * 0.35}em)`;
    });
    soft.forEach(e => (e.style.opacity = P(t, OPEN + 0.9, OPEN + 1.2)));
    if (t > OPEN + 0.1 && !booted) { booted = true; if (field) field.boot(); }
    if (t < END) return;
    root.classList.remove('intro', 'run');
    shell.forEach(e => (e.inert = false));
    [openB, closeB, ...words, ...soft].forEach(e => e.removeAttribute('style'));
    $('#mark').remove();
    t0 = null;
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }
  let running = root.classList.contains('intro');
  if (running) {
    history.scrollRestoration = 'manual';
    shell.forEach(e => (e.inert = true));
    root.classList.add('run');
  }
  let last = 0;
  requestAnimationFrame(function frame(ms) {
    const now = ms / 1000, dt = last ? cl(now - last, 0.0005, 0.05) : 1 / 60;
    last = now;
    if (running) {
      t0 ??= now;
      startup(now - t0);
      running = root.classList.contains('intro');
    }
    if (!running || booted) update(now, dt);
    requestAnimationFrame(frame);
  });
})();
