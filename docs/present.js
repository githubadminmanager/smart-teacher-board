// Present mode. A black screen, cracks that break away, and then a blue mouse
// that moves around the site while a voice explains it (Hebrew). Esc stops it.
// Nothing here is sent anywhere: the voice lines are files on this website.
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const button = $('present');
  if (!button) return;

  const BLACK_MS = Number(new URLSearchParams(window.location.search).get('black')) || 10000;
  const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const out = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const seeded = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();

  const SUBTITLES = [
    'שלום לכולם! זה עוזר הלוח. אני אראה לכם בקצרה מה הוא עושה, ולמה הוא נוצר.',
    'הרעיון נולד מבעיות קטנות בשיעור. מהשורה האחורית לא רואים. מוחקים את הלוח לפני שכולם הספיקו להעתיק. ומי שחולה בבית, מפספס הכול. וכל זה מפוזר בהמון מקומות.',
    'איך זה עובד? מצלמה מסתכלת רק על הלוח. הבינה המלאכותית קוראת מה כתוב, והתלמידים רואים את זה על המסך שלהם.',
    'הנה מסכים אמיתיים מהאפליקציה, עם שיעור לדוגמה. הלוח על המסך, ספרי הכיתה בלחיצה אחת, מחברת, ותיקיות סיכומים לפי מקצוע.',
    'אפשר לקבל את הלוח כמחברת, להקריא אותו, להדפיס סיכומים, ולהתאמן למבחן. ותלמיד שלא הבין לוחץ על כפתור, והמורה רואים רק מספר, בלי שמות.',
    'ומי שחולה בבית? המורה שולחים לו קובץ אחד עם הסיכום ושיעורי הבית. יש גם אפשרות להצטרף מהבית, בניסוי, ורק אחרי שהמורה מאשרים.',
    'וזה סרטון קצר על איך זה מרגיש לפספס את הלוח.',
    'חשוב לדעת: הבינה המלאכותית יכולה לטעות, ולכן המורה יכולים לתקן. משתמשים בזה רק באישור המורה ובית הספר, והמצלמה מכוונת ללוח בלבד, אף פעם לא לאנשים.',
    'כדי להתחיל, מגדירים כיתה, מצלמה וחשבון, ומשתפים עם קוד. התלמידים מצטרפים כאן באתר.',
    'תודה רבה! אפשר ללחוץ על ההדגמה ולנסות לבד, בלי מצלמה ובלי התחברות.'
  ];

  // What the mouse does while each line is spoken: where it goes (at a fraction of
  // the line), what is lit, and whether it clicks.
  const all = (sel) => [...document.querySelectorAll(sel)];
  const one = (sel, i = 0) => () => all(sel)[i];
  const card = (key) => () => document.querySelector('[data-t="' + key + '"]')?.closest('article, .card');
  const STEPS = [
    { top: true, moves: [{ at: 0.02, to: one('#tiles') }, { at: 0.42, to: one('.tagline') }, { at: 0.72, to: one('.hero-actions .btn-blue'), spot: true }] },
    { moves: [{ at: 0.0, to: one('#why h2') }, { at: 0.2, to: one('#why article', 0), spot: true }, { at: 0.36, to: one('#why article', 1), spot: true }, { at: 0.52, to: one('#why article', 2), spot: true }, { at: 0.76, to: one('#why article', 5), spot: true }] },
    { moves: [{ at: 0.05, to: one('.chapter.side .card', 0), spot: true }, { at: 0.45, to: one('.chapter.side .card', 2), spot: true }, { at: 0.78, to: one('.chapter.side .card', 3), spot: true }] },
    { moves: [{ at: 0.0, to: one('#screens h2') }, { at: 0.18, to: one('#screens .shot', 0), spot: true }, { at: 0.5, to: one('#screens .shot', 1), spot: true }, { at: 0.76, to: one('#screens .shot', 2), spot: true }] },
    { moves: [{ at: 0.0, to: card('f1Title'), spot: true }, { at: 0.25, to: card('o3Title'), spot: true }, { at: 0.45, to: card('m2Title'), spot: true }, { at: 0.62, to: card('x2Title'), spot: true }, { at: 0.8, to: card('x1Title'), spot: true }] },
    { moves: [{ at: 0.0, to: card('m1Title'), spot: true }, { at: 0.5, to: one('#faq details', 3), spot: true, click: true, open: true }] },
    { moves: [{ at: 0.05, to: one('#video video'), spot: true }] },
    { moves: [{ at: 0.05, to: one('#faq details', 1), spot: true, click: true, open: true }, { at: 0.5, to: one('#faq details', 2), spot: true, click: true, open: true }] },
    { moves: [{ at: 0.05, to: one('#address'), spot: true }, { at: 0.55, to: one('.setup-card .btn'), spot: true }] },
    { top: true, moves: [{ at: 0.1, to: one('.hero-actions .btn-blue'), spot: true }] }
  ];

  let running = false, stop = null, layers = null, ac = null, audioMaster = null;
  const cursor = { x: 0, y: 0, tx: 0, ty: 0, drift: 0, trail: [] };

  /* ---------- small sounds, made here (no sound files) ---------- */
  function noise(at, length, loud, low, high) {
    const b = ac.createBuffer(1, Math.ceil(ac.sampleRate * length), ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    n.buffer = b; f.type = 'bandpass'; f.frequency.value = (low + high) / 2; f.Q.value = 0.8;
    g.gain.setValueAtTime(loud, at); g.gain.exponentialRampToValueAtTime(0.0001, at + length);
    n.connect(f); f.connect(g); g.connect(audioMaster); n.start(at);
  }
  function tone(freq, at, length, loud, slide) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(freq, at);
    if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, at + length);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(loud, at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, at + length);
    o.connect(g); g.connect(audioMaster); o.start(at); o.stop(at + length + 0.05);
  }
  const sfx = {
    thump() { if (ac) { tone(110, ac.currentTime, 0.5, 0.6, 0.35); noise(ac.currentTime, 0.12, 0.3, 300, 1200); } },
    crackTick() { if (ac) noise(ac.currentTime, 0.05 + Math.random() * 0.05, 0.35, 2500, 6500); },
    tinkle() { if (ac) { const t = ac.currentTime; tone(2200 + Math.random() * 3800, t, 0.18 + Math.random() * 0.2, 0.05); if (Math.random() < 0.5) noise(t, 0.06, 0.05, 4000, 9000); } },
    whoosh() { if (ac) noise(ac.currentTime, 0.7, 0.18, 300, 3000); },
    click() { if (ac) { tone(620, ac.currentTime, 0.09, 0.1, 0.6); noise(ac.currentTime, 0.03, 0.12, 2000, 5000); } }
  };

  /* ---------- waiting that Esc can cut short ---------- */
  const sleep = (ms) => new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, Math.max(0, ms));
    stop.add(() => { clearTimeout(timer); reject(new Error('stopped')); });
  });
  let aborted = false;
  // every animation step asks, so Esc works at once, also during the cracks
  const frame = () => new Promise((resolve, reject) => requestAnimationFrame(() => (aborted ? reject(new Error('stopped')) : resolve())));

  /* ---------- the pieces on top of the site ---------- */
  function build() {
    const make = (tag, id, parent = document.body) => { const el = document.createElement(tag); el.id = id; parent.append(el); return el; };
    const glass = make('canvas', 'pz-glass');
    const trail = make('canvas', 'pz-trail');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const c of [glass, trail]) { c.width = Math.round(window.innerWidth * dpr); c.height = Math.round(window.innerHeight * dpr); }
    const shield = make('div', 'pz-shield');
    shield.hidden = true;
    const spot = make('div', 'pz-spot');
    const mouse = make('div', 'pz-cursor');
    mouse.innerHTML = '<svg viewBox="0 0 28 32" aria-hidden="true"><path d="M3 2 L3 24 L9 18.5 L13.2 28.5 L17.6 26.6 L13.4 16.8 L21.5 16.8 Z" fill="#1f4fbf" stroke="#ffffff" stroke-width="2.4" stroke-linejoin="round"/></svg>';
    const sub = make('div', 'pz-sub');
    sub.setAttribute('dir', 'rtl');
    sub.setAttribute('role', 'status');
    const hint = make('div', 'pz-hint');
    hint.textContent = 'Esc – עצירה';
    return { glass, trail, shield, spot, mouse, sub, hint, dpr };
  }

  /* ---------- the cracks and the pieces that fall ---------- */
  function shards(W, H) {
    const cell = clamp(Math.round(Math.max(W, H) / 11), 110, 190);
    const cols = Math.ceil(W / cell) + 1, rows = Math.ceil(H / cell) + 1;
    const pts = [];
    for (let r = 0; r <= rows; r++) {
      pts.push([]);
      for (let c = 0; c <= cols; c++) {
        const edgeX = c === 0 || c === cols, edgeY = r === 0 || r === rows;
        pts[r].push([edgeX ? (c === 0 ? 0 : W) : (c / cols) * W + (seeded() - 0.5) * cell * 0.7, edgeY ? (r === 0 ? 0 : H) : (r / rows) * H + (seeded() - 0.5) * cell * 0.7]);
      }
    }
    const impact = [W * 0.5, H * 0.42];
    const tris = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const a = pts[r][c], b = pts[r][c + 1], d = pts[r + 1][c], e = pts[r + 1][c + 1];
        for (const t of (r + c) % 2 ? [[a, b, d], [b, e, d]] : [[a, b, e], [a, e, d]]) {
          const cx = (t[0][0] + t[1][0] + t[2][0]) / 3, cy = (t[0][1] + t[1][1] + t[2][1]) / 3;
          tris.push({ p: t, cx, cy, dist: Math.hypot(cx - impact[0], cy - impact[1]), x: 0, y: 0, vx: (cx - impact[0]) * 0.18 + (seeded() - 0.5) * 120, vy: -60 - seeded() * 160, rot: 0, vr: (seeded() - 0.5) * 5 });
        }
      }
    }
    const edges = new Map();
    for (const t of tris) {
      for (let i = 0; i < 3; i++) {
        const p = t.p[i], q = t.p[(i + 1) % 3];
        const key = [p, q].map((v) => Math.round(v[0]) + ',' + Math.round(v[1])).sort().join('|');
        if (!edges.has(key)) edges.set(key, { p, q, dist: Math.min(Math.hypot(p[0] - impact[0], p[1] - impact[1]), Math.hypot(q[0] - impact[0], q[1] - impact[1])) });
      }
    }
    const far = Math.max(...tris.map((t) => t.dist));
    return { tris, edges: [...edges.values()], impact, far };
  }

  async function crack(L) {
    const g = L.glass.getContext('2d');
    g.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
    const W = window.innerWidth, H = window.innerHeight;
    if (calm()) { // no cracks: the black simply fades away
      for (let t = 0; t < 1; t += 1 / 40) { g.clearRect(0, 0, W, H); g.fillStyle = `rgba(0,0,0,${1 - t})`; g.fillRect(0, 0, W, H); await frame(); }
      return;
    }
    const S = shards(W, H);
    // 1. the cracks run out from where it was hit
    sfx.thump();
    [0.25, 0.5, 0.8, 1.1].forEach((d, i) => setTimeout(() => sfx.crackTick(), d * 1000 + i * 20));
    const growth = 1700;
    const start = performance.now();
    for (;;) {
      const k = (performance.now() - start) / growth;
      const reach = out(k) * S.far * 1.04;
      g.clearRect(0, 0, W, H);
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
      g.lineCap = 'round';
      for (const e of S.edges) {
        if (e.dist > reach) continue;
        const near = clamp(1 - e.dist / S.far, 0, 1);
        g.strokeStyle = `rgba(255,255,255,${0.35 + near * 0.6})`;
        g.lineWidth = 0.8 + near * 2.2;
        g.beginPath(); g.moveTo(e.p[0], e.p[1]); g.lineTo(e.q[0], e.q[1]); g.stroke();
      }
      if (k < 0.3) { g.fillStyle = `rgba(255,255,255,${0.5 * (1 - k / 0.3)})`; g.beginPath(); g.arc(S.impact[0], S.impact[1], 18 + k * 90, 0, Math.PI * 2); g.fill(); }
      if (k >= 1) break;
      await frame();
    }
    await sleep(420);
    // 2. the pieces come away and fall, the nearest first
    const fall = start + growth + 420;
    let last = performance.now();
    const clinks = setInterval(() => sfx.tinkle(), 55);
    stop.add(() => clearInterval(clinks));
    sfx.whoosh();
    for (;;) {
      const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      g.clearRect(0, 0, W, H);
      let alive = 0;
      for (const t of S.tris) {
        const delay = (fall + (t.dist / S.far) * 650) - now;
        if (delay > 0) { alive++; draw(g, t, 0, 0, 0, 1); continue; }
        t.vy += 2600 * dt; t.x += t.vx * dt; t.y += t.vy * dt; t.rot += t.vr * dt;
        if (t.cy + t.y < H + 260) { alive++; draw(g, t, t.x, t.y, t.rot, clamp(1 + (H - t.cy - t.y) / 900, 0.25, 1)); }
      }
      if (!alive) break;
      await frame();
    }
    clearInterval(clinks);
    g.clearRect(0, 0, W, H);
  }
  function draw(g, t, x, y, rot, alpha) {
    g.save();
    g.translate(t.cx + x, t.cy + y); g.rotate(rot); g.translate(-t.cx, -t.cy);
    g.beginPath(); g.moveTo(t.p[0][0], t.p[0][1]); g.lineTo(t.p[1][0], t.p[1][1]); g.lineTo(t.p[2][0], t.p[2][1]); g.closePath();
    g.globalAlpha = alpha; g.fillStyle = '#05080c'; g.fill();
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.4; g.stroke();
    g.restore();
  }

  /* ---------- the blue mouse ---------- */
  function paintMouse(L) {
    L.mouse.style.transform = `translate(${cursor.x + Math.sin(cursor.drift) * 3}px, ${cursor.y + Math.cos(cursor.drift * 1.3) * 3}px)`;
    const g = L.trail.getContext('2d');
    g.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
    g.clearRect(0, 0, window.innerWidth, window.innerHeight);
    const now = performance.now();
    cursor.trail = cursor.trail.filter((p) => now - p.t < 520);
    for (const p of cursor.trail) {
      const k = 1 - (now - p.t) / 520;
      g.fillStyle = `rgba(31,79,191,${0.35 * k})`;
      g.beginPath(); g.arc(p.x, p.y, 3 + 9 * k, 0, Math.PI * 2); g.fill();
    }
  }
  function loopMouse(L) {
    let running = true;
    stop.add(() => { running = false; });
    (function tick() {
      if (!running) return;
      cursor.drift += 0.05;
      paintMouse(L);
      requestAnimationFrame(tick);
    })();
  }
  async function moveTo(L, x, y) {
    const x0 = cursor.x, y0 = cursor.y, dist = Math.hypot(x - x0, y - y0);
    const time = calm() ? 200 : clamp(520 + dist * 0.6, 650, 1500);
    const side = (cursor.flip = !cursor.flip) ? 1 : -1;
    const nx = -(y - y0) / (dist || 1), ny = (x - x0) / (dist || 1), bend = dist * 0.2 * side;
    const c1 = [x0 + (x - x0) * 0.3 + nx * bend, y0 + (y - y0) * 0.3 + ny * bend];
    const c2 = [x0 + (x - x0) * 0.78 - nx * bend * 0.4, y0 + (y - y0) * 0.78 - ny * bend * 0.4];
    const start = performance.now();
    for (;;) {
      const k = clamp((performance.now() - start) / time, 0, 1), e = ease(k), u = 1 - e;
      cursor.x = u * u * u * x0 + 3 * u * u * e * c1[0] + 3 * u * e * e * c2[0] + e * e * e * x;
      cursor.y = u * u * u * y0 + 3 * u * u * e * c1[1] + 3 * u * e * e * c2[1] + e * e * e * y;
      cursor.trail.push({ x: cursor.x + 6, y: cursor.y + 8, t: performance.now() });
      if (k >= 1) break;
      await frame();
    }
  }
  function ripple(x, y) {
    const r = document.createElement('div');
    r.className = 'pz-ripple';
    r.style.left = x + 'px'; r.style.top = y + 'px';
    document.body.append(r);
    setTimeout(() => r.remove(), 800);
  }
  // Brings what is to be shown into the middle of the screen, and waits until
  // the page has stopped moving.
  async function bring(el, top, force) {
    const r = el.getBoundingClientRect();
    const wanted = top ? 0 : clamp(r.top + window.scrollY - (window.innerHeight - Math.min(r.height, window.innerHeight * 0.7)) / 2, 0, document.documentElement.scrollHeight);
    if (!top && !force && r.top > 90 && r.bottom < window.innerHeight - 90) return;
    window.scrollTo({ top: wanted, behavior: calm() ? 'auto' : 'smooth' });
    let still = 0, before = -1;
    const began = performance.now();
    while (still < 8 && performance.now() - began < 3500) {
      await frame();
      still = Math.abs(window.scrollY - before) < 0.5 ? still + 1 : 0;
      before = window.scrollY;
    }
  }

  /* ---------- the tour ---------- */
  function lightOn(L, el) {
    const r = el.getBoundingClientRect(), pad = 12;
    L.spot.style.left = r.left - pad + 'px'; L.spot.style.top = r.top - pad + 'px';
    L.spot.style.width = r.width + pad * 2 + 'px'; L.spot.style.height = r.height + pad * 2 + 'px';
    L.spot.classList.add('on');
  }
  async function showStep(L, i, durations, audio) {
    const step = STEPS[i], D = (durations[i] || 8) * 1000;
    if (step.top && window.scrollY > 4) { L.spot.classList.remove('on'); await bring(document.body, true); }
    const sentences = SUBTITLES[i].split(/(?<=[.!?])\s+/);
    const letters = sentences.reduce((n, s) => n + s.length, 0);
    // the voice
    let ended = new Promise((resolve) => setTimeout(resolve, D + 500));
    audio.src = 'present/he-' + i + '.mp3';
    const began = performance.now();
    try {
      await audio.play();
      ended = new Promise((resolve) => { audio.onended = resolve; setTimeout(resolve, D + 1500); });
    } catch (e) { /* the browser did not allow sound: the words and the mouse go on */ }
    const t0 = performance.now();
    // the words, sentence by sentence
    (async () => {
      let at = 0;
      for (const s of sentences) {
        await sleep(t0 + (at / letters) * (D - 400) - performance.now());
        L.sub.textContent = s; L.sub.classList.add('on');
        at += s.length;
      }
    })().catch(() => {});
    // the mouse
    for (const m of step.moves) {
      await sleep(t0 + m.at * D - performance.now());
      const el = m.to();
      if (!el) continue;
      L.spot.classList.remove('on');
      const seen = el.getBoundingClientRect();
      const inView = seen.top > 90 && seen.bottom < window.innerHeight - 90;
      // a card in the story sits in a tall chapter: the chapter is brought into view
      await bring(el.closest('.chapter') || el);
      let q = el.getBoundingClientRect();
      if (q.top < 70 || q.bottom > window.innerHeight - 70) await bring(el, false, true);
      if (!inView) await sleep(450); // cards pop in as they arrive
      const r = el.getBoundingClientRect();
      const x = r.left + r.width * (el.tagName === 'INPUT' ? 0.3 : 0.5), y = r.top + Math.min(r.height * 0.45, 140);
      await moveTo(L, x, y);
      if (m.spot) lightOn(L, el);
      (window.__present = window.__present || { log: [] }).log.push({ step: i, x: Math.round(x), y: Math.round(y), box: [r.left, r.top, r.right, r.bottom].map(Math.round) });
      if (m.click) {
        L.mouse.classList.add('down'); sfx.click(); ripple(cursor.x, cursor.y);
        el.classList.add('pz-press');
        await sleep(140);
        L.mouse.classList.remove('down'); el.classList.remove('pz-press');
        if (m.open) el.open = true;
      }
    }
    await Promise.race([ended, sleep(D + 2500)]);
    L.sub.classList.remove('on');
    await sleep(350);
  }

  async function run() {
    const before = { lang: document.documentElement.lang, sound: !!(window.BHSound && window.BHSound.isOn()) };
    aborted = false;
    document.body.classList.add('presenting');
    // the site's music would talk over the voice
    window.BHSound?.choose(false);
    if (before.lang !== 'he') $('lang-toggle')?.click();
    window.scrollTo(0, 0);
    const AC = window.AudioContext || window.webkitAudioContext;
    ac = AC ? new AC() : null;
    if (ac) { ac.resume(); audioMaster = ac.createGain(); audioMaster.gain.value = 0.8; audioMaster.connect(ac.destination); }
    const audio = new Audio();
    audio.preload = 'auto';
    // one tap of sound now, so the browser lets this page speak later
    audio.src = 'present/he-0.mp3'; audio.muted = true;
    audio.play().then(() => { audio.pause(); audio.currentTime = 0; audio.muted = false; }).catch(() => { audio.muted = false; });
    const durationsAsked = fetch('present/he.json').then((r) => r.json()).catch(() => ({}));
    layers = build();
    const L = layers;
    const g = L.glass.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, L.glass.width, L.glass.height);
    stop = new Set();
    try {
      await sleep(BLACK_MS);
      await crack(L);
      L.glass.remove();
      L.shield.hidden = false;
      L.hint.classList.add('on');
      setTimeout(() => L.hint.classList.remove('on'), 4500);
      cursor.x = window.innerWidth * 0.85; cursor.y = window.innerHeight + 30;
      loopMouse(L);
      L.mouse.classList.add('on');
      const durations = await durationsAsked;
      await sleep(500);
      for (let i = 0; i < STEPS.length; i++) await showStep(L, i, durations, audio);
      // done: the light goes out and the mouse leaves
      L.spot.classList.remove('on');
      await moveTo(L, window.innerWidth * 0.9, window.innerHeight + 40);
      L.mouse.classList.remove('on');
      await sleep(400);
    } catch (e) {
      if (e && e.message !== 'stopped') console.error(e);
    } finally {
      for (const fn of stop) fn();
      audio.pause(); audio.removeAttribute('src');
      for (const el of Object.values(L)) if (el && el.remove) el.remove();
      document.body.classList.remove('presenting');
      for (const el of document.querySelectorAll('.pz-press')) el.classList.remove('pz-press');
      ac?.close();
      ac = null; layers = null; stop = null; running = false;
      if (before.lang !== 'he') $('lang-toggle')?.click();
      if (before.sound) window.BHSound?.choose(true);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }

  const keys = (e) => {
    if (!running) return;
    if (e.key === 'Escape') { aborted = true; for (const fn of [...(stop || [])]) fn(); return; }
    e.preventDefault();
  };
  const block = (e) => { if (running && layers && layers.shield && !layers.shield.hidden) e.preventDefault(); };
  window.addEventListener('keydown', keys, true);
  window.addEventListener('wheel', block, { passive: false });
  window.addEventListener('touchmove', block, { passive: false });

  button.addEventListener('click', () => {
    if (running) return;
    running = true;
    run();
  });
  window.Present = { running: () => running };
})();
