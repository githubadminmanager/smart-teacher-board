// Present mode. A black screen, cracks that break away, and then a blue mouse
// that moves around the site while a voice explains it (Hebrew). Esc stops it.
// Nothing here is sent anywhere: the voice lines are files on this website.
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const button = $('present');
  if (!button) return;

  const BLACK_MS = Number(new URLSearchParams(window.location.search).get('black')) || 2000;
  const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const out = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const seeded = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();

  // One short line per thing shown. The mouse goes to the thing while its line is
  // spoken, so the words and the light always match.
  const all = (sel) => [...document.querySelectorAll(sel)];
  const one = (sel, i = 0) => () => all(sel)[i];
  const card = (key) => () => document.querySelector('[data-t="' + key + '"]')?.closest('article, .card');
  const BEATS = [
    { t: "הכירו את עוזר הלוח — מערכת חכמה שהופכת כל לוח כיתה רגיל ללוח דיגיטלי חי וברור על המסך של כל תלמיד, בזמן אמת.", to: one('#tiles'), top: true },
    { t: "בלי לוח חכם ובלי לשנות את צורת הלימוד: כל מה שנכתב בכיתה נשאר ברור ומסודר גם מהשורה האחרונה, גם אחרי שהמורה מוחקים, וגם כשחולים בבית.", to: one('.tagline'), spot: true },
    { t: "למה בכלל בנינו את עוזר הלוח? כי כמעט בכל שיעור קורות אותן בעיות קטנות שפוגעות בלמידה.", to: one('#why h2') },
    { t: "תלמידים שיושבים מאחורה מתקשים לראות כתב יד קטן, סנוור של אור על הלוח, או מישהו שמסתיר להם.", to: card('p1Title'), spot: true },
    { t: "לפעמים עוד לא מספיקים לסיים להעתיק, והמורה כבר מוחקים את הלוח כדי להמשיך בשיעור.", to: card('p2Title'), spot: true },
    { t: "כשחולים ונשארים בבית, צריך להתחיל לרדוף אחרי חברים בשביל צילומים מטושטשים ולשאול מה היה בשיעור.", to: card('p3Title'), spot: true },
    { t: "ובכיתה עצמה, כשעסוקים בלמהר ולהעתיק כל מילה מהלוח, מפספסים את ההסבר של המורה.", to: card('p4Title'), spot: true },
    { t: "מעבר לזה, שיעורי הבית נמחקים מהלוח לפני שכולם רשמו אותם, והספרים, הקישורים והמחברות מפוזרים בעשרה מקומות שונים.", to: card('p5Title'), spot: true },
    { t: "אז הרעיון פשוט: לרכז את הלוח, הסיכומים, שיעורי הבית והספרים של הכיתה במקום אחד מסודר.", to: one('[data-t="probEnd"]'), spot: true },
    { t: "איך זה עובד בפועל? שלב ראשון: המורה מלמדים כרגיל על הלוח הרגיל. מצלמה שמחוברת למחשב אחד בכיתה מסתכלת רק על הלוח, ולא על תלמידים.", to: card('c1Title'), spot: true },
    { t: "שלב שני: המורה מסמנים מלבן סביב הלוח בלבד. המערכת עוקבת רק אחרי מה שבתוך המלבן ומזהה מיד כשנכתב או נמחק משהו חדש.", to: card('c2Title'), spot: true },
    { t: "שלב שלישי: הבינה המלאכותית קוראת את כתב היד בעברית, באנגלית ובמתמטיקה, שומרת על המיקום והגודל המקוריים על הלוח, ושולפת אוטומטית את שיעורי הבית.", to: card('c3Title'), spot: true },
    { t: "שלב רביעי: התלמידים פותחים את הדף ברשת הכיתתית ונכנסים עם קוד בן שש ספרות, או עם קישור מהבית אם המורה אישרו — בלי התקנה ובלי חשבון.", to: card('c4Title'), spot: true },
    { t: "ועכשיו בואו נראה איך האפליקציה נראית באמת, מסך אחרי מסך.", to: one('#screens h2') },
    { t: "זה המסך החי של התלמיד: מה שנכתב על הלוח מופיע בדיוק במקום ובגודל הנכונים. אפשר להגדיל כתב, לעצור את המסך להעתיק, ולפתוח את ספרי הכיתה ממש מהלוח.", to: one('#screens .shot', 0), spot: true },
    { t: "זה מצב 'להעתיק למחברת': המערכת מסדרת את הלוח על דף שורות או משבצות עם כותרת, ומדריכה את התלמיד שורה אחרי שורה מה להעתיק למחברת הנייר.", to: one('#screens .shot', 1), spot: true },
    { t: "וכאן נשמרים אוטומטית כל סיכומי השיעורים בתיקיות מסודרות לפי מקצוע — מתמטיקה, אנגלית, היסטוריה — כך ששום סיכום לא נעלם בסוף השיעור.", to: one('#screens .shot', 2), spot: true },
    { t: "ומעבר לצפייה בלוח עצמו, הנה עוד כמה כלים שעוזרים לתלמידים במהלך היום:", to: one('[data-t="featTitle"]') },
    { t: "מעקב שיעורי בית אוטומטי: כל משימה שהמורה כותבים על הלוח נכנסת ישר לרשימת שיעורי הבית עם המקצוע ותאריך ההגשה.", to: card('f2Title'), spot: true },
    { t: "למידה עם הבינה המלאכותית האישית שלך: תלמידים שלא הבינו נושא יכולים לשאול שאלות עם חשבון ה-ChatGPT שלהם, בלי גישה ובלי שימוש בחשבון של המורה.", to: card('f3Title'), spot: true },
    { t: "ספרים וקישורים חכמים: המורה מוסיפים פעם אחת את ספרי הכיתה והכלים, וכשכתוב על הלוח 'לפתוח עמוד 48' — התלמיד מקבל כפתור שפותח ישר את העמוד הנכון.", to: card('o1Title'), spot: true },
    { t: "איך מתחילים? יש תקופת ניסיון חינם ל-14 יום עם כל היכולות ובלי פרטי תשלום, ותלמידים תמיד מצטרפים בחינם לגמרי.", to: one('#pricing h2'), spot: true },
    { t: "כדי להפעיל בכיתה צריך רק מחשב אחד, מצלמה רגילה או מצלמת טלפון, וחיבור לחשבון ChatGPT. פותחים כיתה ולוחצים על שיתוף.", to: one('.setup-card'), spot: true },
    { t: "התלמידים מקלידים כאן את הקוד בן שש הספרות — ותוך שניות כל הכיתה מחוברת ללוח החי.", to: one('#address'), spot: true },
    { t: "ולסיום, צפו בסרטון הקצר הזה שמראה איך זה מרגיש לפספס את הלוח בכיתה — ואיך עוזר הלוח פותר את זה.", to: one('#video video'), spot: true, play: true },
    { t: "זה עוזר הלוח: הלוח של הכיתה על המסך של כל תלמיד, ברור ומסודר, גם אחרי שהוא נמחק. תודה רבה שהקשבתם!", to: one('#tiles'), top: true }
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
  // A hit in the middle: first one crack, then a web that spreads out, then the glass falls.
  function glassModel(W, H) {
    const ox = W * 0.5, oy = H * 0.46;
    const far = Math.hypot(Math.max(ox, W - ox), Math.max(oy, H - oy)) * 1.08;
    const N = 15, ringsAt = [];
    for (let r = 38, k = 0; r < far * 1.25; r *= 1.5 + seeded() * 0.25, k++) ringsAt.push(r);
    const R = ringsAt.length;
    const angle = [];
    for (let i = 0; i < N; i++) angle.push(((i + (seeded() - 0.5) * 0.7) / N) * Math.PI * 2);
    const V = []; // V[i][k]: where ray i crosses ring k (the centre is shared)
    for (let i = 0; i < N; i++) {
      V.push([]);
      let drift = 0;
      for (let k = 0; k < R; k++) {
        drift += (seeded() - 0.5) * 0.09; // the cracks wander a little
        const a = angle[i] + drift, r = ringsAt[k] * (0.9 + seeded() * 0.2);
        V[i].push([ox + Math.cos(a) * r, oy + Math.sin(a) * r]);
      }
    }
    const C = [ox, oy];
    const edges = [], pieces = [];
    const hit = (p) => Math.hypot(p[0] - ox, p[1] - oy);
    const firstRays = [0, Math.round(N / 2)];
    for (let i = 0; i < N; i++) {
      for (let k = 0; k < R; k++) {
        const p = k ? V[i][k - 1] : C, q = V[i][k];
        edges.push({ p, q, d: hit(p), len: hit(q) - hit(p), ray: true, first: firstRays.includes(i) && k <= 2, late: seeded() * far * 0.06 });
        const j = (i + 1) % N;
        edges.push({ p: V[i][k], q: V[j][k], d: Math.min(hit(V[i][k]), hit(V[j][k])), len: Math.hypot(V[i][k][0] - V[j][k][0], V[i][k][1] - V[j][k][1]), ray: false, first: false, late: seeded() * far * 0.06 });
        const a = k ? V[i][k - 1] : C, b = k ? V[j][k - 1] : C;
        const poly = k ? [a, V[i][k], V[j][k], b] : [C, V[i][0], V[j][0]];
        const cx = poly.reduce((s, v) => s + v[0], 0) / poly.length, cy = poly.reduce((s, v) => s + v[1], 0) / poly.length;
        if (cx > -400 && cx < W + 400 && cy > -400 && cy < H + 400) pieces.push({ poly, cx, cy, d: Math.hypot(cx - ox, cy - oy), x: 0, y: 0, vx: (cx - ox) * 0.16 + (seeded() - 0.5) * 140, vy: -50 - seeded() * 170, rot: 0, vr: (seeded() - 0.5) * 4 });
      }
    }
    return { ox, oy, far, edges, pieces, firstReach: ringsAt[2] * 1.05 };
  }
  function strokeCracks(g, M, reach, firstOnly) {
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const e of M.edges) {
      if (firstOnly && !e.first) continue;
      const birth = e.first ? e.d : e.d + e.late;
      if (reach <= birth) continue;
      const f = e.ray ? clamp((reach - birth) / Math.max(40, e.len), 0, 1) : clamp((reach - birth) / Math.max(60, e.len * 0.8), 0, 1);
      const near = clamp(1 - e.d / M.far, 0, 1);
      const x = e.p[0] + (e.q[0] - e.p[0]) * f, y = e.p[1] + (e.q[1] - e.p[1]) * f;
      g.strokeStyle = `rgba(255,255,255,${0.14 + near * 0.2})`; g.lineWidth = 5 + near * 5;
      g.beginPath(); g.moveTo(e.p[0], e.p[1]); g.lineTo(x, y); g.stroke();
      g.strokeStyle = `rgba(255,255,255,${0.55 + near * 0.45})`; g.lineWidth = (e.ray ? 1.2 : 0.8) + near * 1.8;
      g.beginPath(); g.moveTo(e.p[0], e.p[1]); g.lineTo(x, y); g.stroke();
    }
  }
  async function crack(L) {
    const g = L.glass.getContext('2d');
    g.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
    const W = window.innerWidth, H = window.innerHeight;
    if (calm()) { // no cracks: the black simply fades away
      for (let t = 0; t < 1; t += 1 / 40) { g.clearRect(0, 0, W, H); g.fillStyle = `rgba(0,0,0,${1 - t})`; g.fillRect(0, 0, W, H); await frame(); }
      return;
    }
    const M = glassModel(W, H);
    let shakeAt = -1e9, shakeSize = 0;
    const shake = (size) => { shakeAt = performance.now(); shakeSize = size; };
    const paint = (reach, firstOnly, flash) => {
      const age = (performance.now() - shakeAt) / 380, sh = age < 1 ? shakeSize * (1 - age) : 0;
      g.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      g.save();
      g.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
      g.fillStyle = '#000'; g.fillRect(-30, -30, W + 60, H + 60);
      strokeCracks(g, M, reach, firstOnly);
      if (flash > 0) {
        const grad = g.createRadialGradient(M.ox, M.oy, 0, M.ox, M.oy, 110);
        grad.addColorStop(0, `rgba(255,255,255,${0.85 * flash})`); grad.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = grad; g.beginPath(); g.arc(M.ox, M.oy, 110, 0, Math.PI * 2); g.fill();
      }
      g.restore();
    };
    // 1. the first hit: one crack in the middle
    sfx.thump(); shake(14);
    const t1 = performance.now(), grow1 = 950;
    for (;;) {
      const k = (performance.now() - t1) / grow1;
      paint(out(k) * M.firstReach, true, clamp(1 - k * 2.2, 0, 1));
      if (k >= 1) break;
      await frame();
    }
    sfx.crackTick();
    // 2. a breath, and the crack creeps a little
    const t2 = performance.now();
    [120, 330].forEach((d) => setTimeout(() => sfx.crackTick(), d));
    for (;;) {
      const k = (performance.now() - t2) / 650;
      paint(M.firstReach * (1 + 0.12 * out(k)), true, 0);
      if (k >= 1) break;
      await frame();
    }
    // 3. the second hit: the web runs out to the edges
    sfx.thump(); shake(22);
    [0.1, 0.3, 0.55, 0.85, 1.1].forEach((d) => setTimeout(() => sfx.crackTick(), d * 1000));
    const t3 = performance.now(), grow3 = 1500, from = M.firstReach * 1.12;
    for (;;) {
      const k = (performance.now() - t3) / grow3;
      paint(from + out(k) * (M.far * 1.3 - from), false, clamp(0.8 - k * 3, 0, 1));
      if (k >= 1) break;
      await frame();
    }
    await sleep(380);
    // 4. the pieces come away and fall, the nearest first
    const fall = performance.now();
    let last = fall;
    const clinks = setInterval(() => sfx.tinkle(), 55);
    stop.add(() => clearInterval(clinks));
    sfx.whoosh();
    for (;;) {
      const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      g.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      let alive = 0;
      for (const t of M.pieces) {
        const delay = (fall + (t.d / M.far) * 650) - now;
        if (delay > 0) { alive++; piece(g, t, 0, 0, 0, 1); continue; }
        t.vy += 2600 * dt; t.x += t.vx * dt; t.y += t.vy * dt; t.rot += t.vr * dt;
        if (t.cy + t.y < H + 300) { alive++; piece(g, t, t.x, t.y, t.rot, clamp(1 + (H - t.cy - t.y) / 900, 0.25, 1)); }
      }
      if (!alive) break;
      await frame();
    }
    clearInterval(clinks);
    g.clearRect(0, 0, W, H);
  }
  function piece(g, t, x, y, rot, alpha) {
    g.save();
    g.translate(t.cx + x, t.cy + y); g.rotate(rot); g.translate(-t.cx, -t.cy);
    g.beginPath(); g.moveTo(t.poly[0][0], t.poly[0][1]);
    for (let i = 1; i < t.poly.length; i++) g.lineTo(t.poly[i][0], t.poly[i][1]);
    g.closePath();
    g.globalAlpha = alpha; g.fillStyle = '#05080c'; g.fill();
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.3; g.stroke();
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
  // Every line is fetched whole before the show starts, so the voice cannot stall
  // on a slow connection. If a line still stops, it is started again.
  async function loadVoices(count) {
    const urls = [];
    for (let i = 0; i < count; i++) {
      let url = 'present/he-' + i + '.mp3';
      try { const r = await fetch(url); if (r.ok) url = URL.createObjectURL(await r.blob()); } catch (e) { /* the plain file is used */ }
      urls.push(url);
    }
    return urls;
  }
  function speak(audio, url, wanted) {
    return new Promise((resolve) => {
      let done = false, tries = 0, lastTime = -1, watch = 0;
      const finish = () => { if (done) return; done = true; clearInterval(watch); audio.onended = null; resolve(); };
      const begin = () => {
        tries++; lastTime = -1;
        audio.onended = finish;
        audio.src = url; audio.currentTime = 0;
        audio.play().catch(() => { if (tries < 3) setTimeout(begin, 250); });
      };
      begin();
      let quiet = 0;
      watch = setInterval(() => {
        if (done) return;
        const moved = audio.currentTime > lastTime + 0.02;
        lastTime = audio.currentTime;
        quiet = moved ? 0 : quiet + 1;
        // not moving for 1.2 s before the end: start the line again (twice at most)
        if (quiet >= 6 && !audio.ended && tries < 3) { quiet = 0; begin(); }
      }, 200);
      stop.add(() => { done = true; clearInterval(watch); audio.pause(); });
      setTimeout(finish, wanted * 1000 + 6000);
    });
  }
  async function playBeat(L, i, durations, audio, urls) {
    const b = BEATS[i], D = durations[i] || 3;
    L.spot.classList.remove('on');
    L.sub.textContent = b.t; L.sub.classList.add('on');
    if (b.top && window.scrollY > 4) await bring(document.body, true);
    const said = speak(audio, urls[i], D);
    const el = b.to();
    if (el) {
      const seen = el.getBoundingClientRect();
      const inView = seen.top > 90 && seen.bottom < window.innerHeight - 90;
      await bring(el.closest('.chapter') || el);
      let q = el.getBoundingClientRect();
      if (q.top < 70 || q.bottom > window.innerHeight - 70) await bring(el, false, true);
      if (!inView) await sleep(350); // cards pop in as they arrive
      const r = el.getBoundingClientRect();
      const x = r.left + r.width * (el.tagName === 'INPUT' ? 0.3 : 0.5), y = r.top + Math.min(r.height * 0.45, 140);
      await moveTo(L, x, y);
      if (b.spot) lightOn(L, el);
      (window.__present = window.__present || { log: [] }).log.push({ step: i, x: Math.round(x), y: Math.round(y), box: [r.left, r.top, r.right, r.bottom].map(Math.round) });
      if (b.click) {
        L.mouse.classList.add('down'); sfx.click(); ripple(cursor.x, cursor.y);
        el.classList.add('pz-press');
        await sleep(140);
        L.mouse.classList.remove('down'); el.classList.remove('pz-press');
        if (b.open) el.open = true;
      }
    }
    await said;
    if (b.play && el) await watchFilm(L, el);
    await sleep(220);
  }
  // The short film is played from start to end, with its own sound. The mouse and
  // the words step aside while it runs.
  async function watchFilm(L, film) {
    L.sub.classList.remove('on');
    const r = film.getBoundingClientRect();
    await moveTo(L, r.right + 30, r.bottom - 40);
    L.mouse.classList.remove('on');
    film.currentTime = 0;
    film.muted = false;
    let playing = true;
    try { await film.play(); } catch (e) {
      // this browser wants it silent: it is still shown
      film.muted = true;
      try { await film.play(); } catch (again) { playing = false; }
    }
    if (playing) {
      const longest = (Number.isFinite(film.duration) ? film.duration : 60) * 1000 + 6000;
      const from = performance.now();
      while (!film.ended && performance.now() - from < longest) await sleep(250);
      (window.__present = window.__present || { log: [] }).film = { watched: Math.round(film.currentTime), ended: film.ended, muted: film.muted };
      film.pause();
    }
    L.mouse.classList.add('on');
  }

  async function run() {
    const before = { lang: document.documentElement.lang, sound: !!(window.BHSound && window.BHSound.isOn()) };
    aborted = false;
    document.body.classList.add('presenting');
    // the site's music would talk over the voice
    window.BHSound?.choose(false);
    if (before.lang !== 'he') $('lang-toggle')?.click();
    window.scrollTo(0, 0);
    const film = document.querySelector('#video video');
    if (film) {
      film.preload = 'auto'; film.muted = true;
      film.play().then(() => { film.pause(); film.currentTime = 0; }).catch(() => {});
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    ac = AC ? new AC() : null;
    if (ac) { ac.resume(); audioMaster = ac.createGain(); audioMaster.gain.value = 0.8; audioMaster.connect(ac.destination); }
    const audio = new Audio();
    audio.preload = 'auto';
    // one tap of sound now, so the browser lets this page speak later
    audio.src = 'present/he-0.mp3'; audio.muted = true;
    audio.play().then(() => { audio.pause(); audio.currentTime = 0; audio.muted = false; }).catch(() => { audio.muted = false; });
    const voicesLoaded = loadVoices(BEATS.length);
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
      const urls = await voicesLoaded;
      await sleep(500);
      for (let i = 0; i < BEATS.length; i++) await playBeat(L, i, durations, audio, urls);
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
      if (film) { film.pause(); film.muted = false; }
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
