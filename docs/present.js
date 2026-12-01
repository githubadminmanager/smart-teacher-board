// Present mode. A black screen, cracks that break away, and then a blue mouse
// that moves around the site while a voice explains it (Hebrew). Esc stops it.
// Nothing here is sent anywhere: the voice lines are files on this website.
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const button = $('present');
  if (!button) return;

  const BLACK_MS = Number(new URLSearchParams(window.location.search).get('black')) || 1200;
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
    { t: "בלי לוח חכם ובלי לשנות איך שהמורה מלמד: כל מה שנכתב נשאר ברור מהשורה האחרונה, אחרי שמוחקים, וגם כשחולים בבית.", to: one('.tagline'), spot: true },
    { t: "למה בנינו את עוזר הלוח? כי כמעט בכל שיעור קורות אותן בעיות קטנות שמפריעות ללמוד.", to: one('#why h2') },
    { t: "תלמידים מאחורה מתקשים לראות כתב יד קטן, סנוור על הלוח, או מישהו שמסתיר להם.", to: card('p1Title'), spot: true },
    { t: "עוד לא מספיקים להעתיק, והמורה כבר מוחק את הלוח כדי להמשיך בשיעור.", to: card('p2Title'), spot: true },
    { t: "כשחולים בבית, צריך לבקש מחברים צילומים מטושטשים ולנסות להבין מה היה.", to: card('p3Title'), spot: true },
    { t: "ובכיתה, כשממהרים להעתיק כל מילה, מפספסים את ההסבר של המורה.", to: card('p4Title'), spot: true },
    { t: "שיעורי הבית נמחקים מהלוח, והספרים והקישורים מפוזרים בכל מקום.", to: card('p5Title'), spot: true },
    { t: "הרעיון שלנו פשוט: הלוח, הסיכומים, שיעורי הבית והספרים ביחד במקום אחד.", to: one('[data-t="probEnd"]'), spot: true },
    { t: "איך זה עובד בשיעור? המורה מלמד כרגיל על הלוח. מצלמה אחת בכיתה פונה רק אל הלוח, אף פעם לא אל אנשים.", to: card('c1Title'), spot: true },
    { t: "המורה מסמן מלבן סביב הלוח בלבד, והאפליקציה עוקבת מיד אחרי כל מה שנכתב או נמחק בפנים.", to: card('c2Title'), spot: true },
    { t: "הבינה המלאכותית מקלידה עברית, אנגלית ומתמטיקה, שומרת על המיקום והגודל מהלוח, ומוצאת שיעורי בית.", to: card('c3Title'), spot: true },
    { t: "התלמידים נכנסים ברשת הכיתתית עם קוד בן שש ספרות, או בקישור מהבית באישור המורה, בלי צורך בחשבון.", to: card('c4Title'), spot: true },
    { t: "ועכשיו בואו נראה איך האפליקציה נראית בפועל, מסך אחרי מסך.", to: one('#screens h2') },
    { t: "זה המסך של התלמיד: הכתוב מופיע בדיוק במיקום ובגודל שעל הלוח. אפשר להגדיל כתב, לעצור ולהעתיק, ולפתוח ספרי כיתה.", to: one('#screens .shot', 0), spot: true },
    { t: "כאן הלוח מסודר למחברת שורות או משבצות עם כותרת, ומראה שורה אחרי שורה מה להעתיק.", to: one('#screens .shot', 1), spot: true },
    { t: "וכאן נשמרים אוטומטית סיכומי השיעורים בתיקיות לפי מקצוע, כדי ששום דבר לא ילך לאיבוד.", to: one('#screens .shot', 2), spot: true },
    { t: "בנוסף לצפייה בלוח, יש לתלמידים עוד שלוש יכולות שעוזרות כל יום:", to: one('[data-t="featTitle"]') },
    { t: "מעקב שיעורי בית אוטומטי שמוצא משימות מהלוח ושומר אותן לפי מקצוע ותאריך הגשה.", to: card('f2Title'), spot: true },
    { t: "עזרה בלימוד עם חשבון ה-ChatGPT האישי של התלמיד, בלי לגעת בחשבון של המורה.", to: card('f3Title'), spot: true },
    { t: "וכפתורי ספרים חכמים: כשכתוב על הלוח 'לפתוח עמוד 48', לוחצים ונפתחים ישר בעמוד הזה.", to: card('o1Title'), spot: true },
    { t: "יש תקופת ניסיון חינם ל-14 יום עם כל היכולות ובלי פרטי תשלום, ותלמידים מצטרפים תמיד בחינם.", to: one('#pricing h2'), spot: true },
    { t: "כדי להתחיל בכיתה צריך רק מחשב אחד, מצלמה וחשבון ChatGPT. פותחים כיתה ומשתפים, וכאן התלמידים מקלידים את הקוד.", to: one('#address'), spot: true },
    { t: "עכשיו צפו בסרטון הקצר הזה, ובסוף: עוזר הלוח — הלוח של הכיתה על המסך של כל תלמיד. תודה שהקשבתם!", to: one('#video video'), spot: true, play: true }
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
  // Center-out glass fracture: starts with a tight jagged core dead-center, spreads in
  // organic branching cracks to the edges, then bursts outward from the middle.
  function jaggedEdge(p, q, amp) {
    const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy) || 1;
    const t = 0.35 + seeded() * 0.3, offset = (seeded() - 0.5) * 2 * amp;
    const mx = p[0] + dx * t + (-dy / len) * offset, my = p[1] + dy * t + (dx / len) * offset;
    return [p, [mx, my], q];
  }
  function glassModel(W, H) {
    const ox = W * 0.5, oy = H * 0.5;
    const far = Math.hypot(ox, oy) * 1.15;
    const N = 20, ringsAt = [];
    for (let r = 18; r < far * 1.18; r *= 1.34 + seeded() * 0.24) ringsAt.push(r);
    const R = ringsAt.length;
    const angles = [];
    for (let i = 0; i < N; i++) angles.push(((i + (seeded() - 0.5) * 0.72) / N) * Math.PI * 2);
    angles.sort((a, b) => a - b);
    const V = []; // V[i][k]: where ray i crosses ring k
    for (let i = 0; i < N; i++) {
      V.push([]);
      let drift = 0;
      for (let k = 0; k < R; k++) {
        drift += (seeded() - 0.5) * 0.11;
        const a = angles[i] + drift, r = ringsAt[k] * (0.86 + seeded() * 0.28);
        V[i].push([ox + Math.cos(a) * r, oy + Math.sin(a) * r]);
      }
    }
    const C = [ox, oy];
    const edges = [], pieces = [];
    const hit = (p) => Math.hypot(p[0] - ox, p[1] - oy);
    const firstRays = [1, 6, 11, 16];
    const pushPiece = (poly) => {
      const cx = poly.reduce((s, v) => s + v[0], 0) / poly.length;
      const cy = poly.reduce((s, v) => s + v[1], 0) / poly.length;
      if (cx <= -400 || cx >= W + 400 || cy <= -400 || cy >= H + 400) return;
      const ang = Math.atan2(cy - oy, cx - ox), dist = Math.hypot(cx - ox, cy - oy);
      const blast = 90 + (1 - clamp(dist / far, 0, 1)) * 220 + seeded() * 110;
      pieces.push({
        poly, cx, cy, d: dist, x: 0, y: 0,
        vx: Math.cos(ang) * blast + (seeded() - 0.5) * 90,
        vy: Math.sin(ang) * blast * 0.65 - 70 - seeded() * 140,
        rot: 0, vr: (seeded() - 0.5) * 5.2,
        sheen: seeded() * Math.PI * 2, vz: 0.08 + seeded() * 0.22
      });
    };
    for (let i = 0; i < N; i++) {
      for (let k = 0; k < R; k++) {
        const p = k ? V[i][k - 1] : C, q = V[i][k];
        const dP = hit(p), rayLen = Math.max(12, hit(q) - dP);
        edges.push({ pts: jaggedEdge(p, q, Math.min(10, rayLen * 0.12)), d: dP, len: rayLen, ray: true, first: firstRays.includes(i) && k <= 3, late: seeded() * far * 0.04 });
        const j = (i + 1) % N;
        const rp = V[i][k], rq = V[j][k], ringLen = Math.hypot(rp[0] - rq[0], rp[1] - rq[1]);
        if (k <= 2 || seeded() < 0.62) {
          edges.push({ pts: jaggedEdge(rp, rq, Math.min(8, ringLen * 0.1)), d: Math.min(hit(rp), hit(rq)), len: Math.max(12, ringLen), ray: false, first: false, late: seeded() * far * 0.05 });
        }
        // Fine secondary splinters sprouting off mid-ring junctions
        if (k >= 1 && k <= R - 2 && seeded() < 0.48) {
          const sign = seeded() < 0.5 ? 1 : -1;
          const ba = angles[i] + sign * (0.44 + seeded() * 0.38);
          const bLen = (ringsAt[k] - ringsAt[k - 1]) * (0.55 + seeded() * 0.7);
          const bq = [rp[0] + Math.cos(ba) * bLen, rp[1] + Math.sin(ba) * bLen];
          edges.push({ pts: jaggedEdge(rp, bq, 5), d: hit(rp) + 12, len: bLen, ray: false, first: false, late: seeded() * far * 0.06, branch: true });
        }
        const a = k ? V[i][k - 1] : C, b = k ? V[j][k - 1] : C;
        if (k === 0) pushPiece([C, V[i][0], V[j][0]]);
        else if (seeded() < 0.5) {
          pushPiece([a, V[i][k], V[j][k]]);
          pushPiece([a, V[j][k], b]);
        } else {
          pushPiece([a, V[i][k], V[j][k], b]);
        }
      }
    }
    const sparks = [];
    for (let i = 0; i < 45; i++) {
      const a = seeded() * Math.PI * 2, spd = 160 + seeded() * 520;
      sparks.push({ x: ox, y: oy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 40, size: 1 + seeded() * 2.2, alpha: 0.5 + seeded() * 0.5 });
    }
    return { ox, oy, far, edges, pieces, sparks, firstReach: (ringsAt[3] || ringsAt[ringsAt.length - 1]) * 1.04 };
  }
  function drawPolySegment(g, pts, frac) {
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    if (frac <= 0.5) {
      const t = frac * 2;
      g.lineTo(pts[0][0] + (pts[1][0] - pts[0][0]) * t, pts[0][1] + (pts[1][1] - pts[0][1]) * t);
    } else {
      const t = (frac - 0.5) * 2;
      g.lineTo(pts[1][0], pts[1][1]);
      g.lineTo(pts[1][0] + (pts[2][0] - pts[1][0]) * t, pts[1][1] + (pts[2][1] - pts[1][1]) * t);
    }
    g.stroke();
  }
  function strokeCracks(g, M, reach, firstOnly) {
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (reach > 0) {
      const core = g.createRadialGradient(M.ox, M.oy, 0, M.ox, M.oy, 26);
      core.addColorStop(0, 'rgba(225,245,255,.85)');
      core.addColorStop(0.35, 'rgba(175,225,255,.35)');
      core.addColorStop(1, 'rgba(175,225,255,0)');
      g.fillStyle = core;
      g.beginPath(); g.arc(M.ox, M.oy, 26, 0, Math.PI * 2); g.fill();
    }
    for (const e of M.edges) {
      if (firstOnly && !e.first) continue;
      const birth = e.first ? e.d : e.d + e.late;
      if (reach <= birth) continue;
      const f = clamp((reach - birth) / Math.max(24, e.len * (e.ray ? 0.9 : 0.72)), 0, 1);
      const near = clamp(1 - e.d / M.far, 0, 1);
      const aHalo = (e.branch ? 0.08 : 0.14) + near * 0.18;
      g.strokeStyle = `rgba(175,225,255,${aHalo})`;
      g.lineWidth = (e.ray ? 2.6 : 1.9) + near * 1.6;
      drawPolySegment(g, e.pts, f);
      g.strokeStyle = `rgba(245,252,255,${(e.branch ? 0.42 : 0.62) + near * 0.36})`;
      g.lineWidth = (e.ray ? 1.15 : 0.75) + near * 0.65;
      drawPolySegment(g, e.pts, f);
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
    const later = (ms, fn) => { const id = setTimeout(() => { if (!aborted) fn(); }, ms); stop.add(() => clearTimeout(id)); };
    const paint = (reach, firstOnly, flash) => {
      const age = (performance.now() - shakeAt) / 340, sh = age < 1 ? shakeSize * (1 - age) : 0;
      g.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      g.save();
      g.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
      const bg = g.createRadialGradient(M.ox, M.oy, 0, M.ox, M.oy, M.far);
      bg.addColorStop(0, '#0b1018'); bg.addColorStop(1, '#020306');
      g.fillStyle = bg; g.fillRect(-30, -30, W + 60, H + 60);
      strokeCracks(g, M, reach, firstOnly);
      if (flash > 0) {
        const grad = g.createRadialGradient(M.ox, M.oy, 0, M.ox, M.oy, 95);
        grad.addColorStop(0, `rgba(240,250,255,${0.92 * flash})`);
        grad.addColorStop(0.35, `rgba(175,225,255,${0.45 * flash})`);
        grad.addColorStop(1, 'rgba(175,225,255,0)');
        g.fillStyle = grad; g.beginPath(); g.arc(M.ox, M.oy, 95, 0, Math.PI * 2); g.fill();
      }
      g.restore();
    };
    // 1. first hit dead-center: four jagged cracks shoot out from the middle
    sfx.thump(); shake(12);
    const t1 = performance.now(), grow1 = 650;
    for (;;) {
      const k = (performance.now() - t1) / grow1;
      paint(out(k) * M.firstReach, true, clamp(1 - k * 2.4, 0, 1));
      if (k >= 1) break;
      await frame();
    }
    sfx.crackTick();
    // 2. center cracks creep and branch outward under stress
    const t2 = performance.now(), grow2 = 600;
    [110, 310].forEach((d) => later(d, () => sfx.crackTick()));
    for (;;) {
      const k = (performance.now() - t2) / grow2;
      paint(M.firstReach * (1 + 0.38 * out(k)), true, 0);
      if (k >= 1) break;
      await frame();
    }
    // 3. second shatter hit: full web races smoothly from the middle to every edge
    sfx.thump(); shake(20);
    [90, 240, 420, 680, 960].forEach((d) => later(d, () => sfx.crackTick()));
    const t3 = performance.now(), grow3 = 1200, from = M.firstReach * 1.1;
    for (;;) {
      const k = (performance.now() - t3) / grow3;
      paint(from + out(k) * (M.far * 1.25 - from), false, clamp(0.85 - k * 3.2, 0, 1));
      if (k >= 1) break;
      await frame();
    }
    await sleep(220);
    // 4. center bursts open first as glossy glass shards and sparks tumble away
    const fall = performance.now();
    let last = fall;
    const clinks = setInterval(() => sfx.tinkle(), 50);
    stop.add(() => clearInterval(clinks));
    sfx.whoosh();
    for (;;) {
      const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      g.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      let alive = 0;
      for (const s of M.sparks) {
        s.vy += 1200 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.alpha = Math.max(0, s.alpha - dt * 1.4);
        if (s.alpha > 0.02) {
          g.fillStyle = `rgba(215,242,255,${s.alpha})`;
          g.fillRect(s.x, s.y, s.size, s.size);
        }
      }
      for (const t of M.pieces) {
        const delay = (fall + (t.d / M.far) * 520) - now;
        if (delay > 0) { alive++; piece(g, t, 0, 0, 0, 1, 1); continue; }
        const elapsed = (now - (fall + (t.d / M.far) * 520)) / 1000;
        const sc = 1 + Math.min(0.28, elapsed * t.vz);
        t.vy += 2600 * dt; t.x += t.vx * dt; t.y += t.vy * dt; t.rot += t.vr * dt;
        if (t.cy + t.y < H + 340) { alive++; piece(g, t, t.x, t.y, t.rot, sc, clamp(1 + (H - t.cy - t.y) / 900, 0.25, 1)); }
      }
      if (!alive) break;
      await frame();
    }
    clearInterval(clinks);
    g.clearRect(0, 0, W, H);
  }
  function piece(g, t, x, y, rot, scale, alpha) {
    g.save();
    g.translate(t.cx + x, t.cy + y); g.rotate(rot); g.scale(scale, scale); g.translate(-t.cx, -t.cy);
    g.beginPath(); g.moveTo(t.poly[0][0], t.poly[0][1]);
    for (let i = 1; i < t.poly.length; i++) g.lineTo(t.poly[i][0], t.poly[i][1]);
    g.closePath();
    g.globalAlpha = alpha; g.fillStyle = '#060a10'; g.fill();
    const glint = 0.06 + 0.16 * Math.abs(Math.sin(rot * 1.8 + t.sheen));
    const sheen = g.createLinearGradient(t.cx - 70, t.cy - 70, t.cx + 70, t.cy + 70);
    sheen.addColorStop(0, 'rgba(205,235,255,0)');
    sheen.addColorStop(0.5, `rgba(205,235,255,${glint})`);
    sheen.addColorStop(1, 'rgba(205,235,255,0)');
    g.fillStyle = sheen; g.fill();
    g.strokeStyle = 'rgba(220,242,255,.72)'; g.lineWidth = 1.1; g.stroke();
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
  // Brings what is to be shown inside the safe viewport band (below nav bar,
  // above bottom subtitles) and waits until scrolling finishes.
  async function bring(el, top, force) {
    const r = el.getBoundingClientRect();
    const safeTop = 84, safeBottom = 150;
    const safeH = Math.max(200, window.innerHeight - safeTop - safeBottom);
    const wanted = top ? 0 : clamp(r.top + window.scrollY - safeTop - Math.max(0, (safeH - r.height) / 2), 0, document.documentElement.scrollHeight);
    if (!top && !force && r.top >= safeTop && r.bottom <= window.innerHeight - safeBottom) return;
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
    const r = el.getBoundingClientRect(), pad = 8;
    const left = clamp(r.left - pad, 4, window.innerWidth - 12);
    const top = clamp(r.top - pad, 4, window.innerHeight - 12);
    L.spot.style.left = left + 'px'; L.spot.style.top = top + 'px';
    L.spot.style.width = clamp(r.width + pad * 2, 16, window.innerWidth - left - 4) + 'px';
    L.spot.style.height = clamp(r.height + pad * 2, 16, window.innerHeight - top - 4) + 'px';
    L.spot.classList.add('on');
  }
  // Every line is fetched whole before the show starts, so the voice cannot stall
  // on a slow connection. If a line still stops, it is started again.
  const VOICE_V = 'clone1';
  async function loadVoices(count) {
    const urls = [];
    for (let i = 0; i < count; i++) {
      let url = 'present/he-' + i + '.mp3?v=' + VOICE_V;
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
      const inView = seen.top >= 84 && seen.bottom <= window.innerHeight - 150;
      await bring(el);
      if (!inView) await sleep(300); // cards pop in as they arrive
      const r = el.getBoundingClientRect();
      // Keep subtitle bar clear of whatever is spotlighted.
      const subH = (L.sub.offsetHeight || 72) + 32;
      const overlapsBottom = r.bottom > window.innerHeight - subH;
      const fitsTop = r.top > subH + 78;
      L.sub.classList.toggle('at-top', overlapsBottom && fitsTop);
      // Anchor the cursor tip at the bottom-right corner so its body hangs outside.
      const x = el.tagName === 'INPUT'
        ? clamp(r.left + 18, 16, window.innerWidth - 44)
        : clamp(r.right - 6, 16, window.innerWidth - 44);
      const y = el.tagName === 'INPUT'
        ? clamp(r.bottom + 4, 16, window.innerHeight - 44)
        : clamp(r.bottom - 6, 16, window.innerHeight - 44);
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
    audio.src = 'present/he-0.mp3?v=' + VOICE_V; audio.muted = true;
    audio.play().then(() => { audio.pause(); audio.currentTime = 0; audio.muted = false; }).catch(() => { audio.muted = false; });
    const voicesLoaded = loadVoices(BEATS.length);
    const durationsAsked = fetch('present/he.json?v=' + VOICE_V).then((r) => r.json()).catch(() => ({}));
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
