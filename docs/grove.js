// The two 3D trees of the teacher's app, here on the student page: they stand in
// the empty space beside the join card (and beside the board on very wide
// screens). Made from the app's public/js/grove.js.
(function () {
  'use strict';
  const T = window.Toon;
  if (!T) return;
  const { Bundle, tube, ball, chain, move, size, rotZ, rotY, mul } = T;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const canvas = document.createElement('canvas');
  canvas.id = 'grove';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);
  let renderer = null;
  try { renderer = T.createRenderer(canvas); } catch (e) { console.error(e); }
  if (!renderer) { canvas.remove(); return; }

  /* ---------- the shapes, each made once ---------- */
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const mesh = (fill) => { const b = new Bundle(); fill(b); return renderer.mesh(b); };
  const put = (b, shape, x, y, z, hex, ...more) => b.add(shape, chain(move(x, y, z), ...more), hex);

  // a round, full head of leaves, about 1 unit in every direction
  const crown = (leaf, leaf2, deep, light, fruit) => mesh((b) => {
    put(b, ball(0.62, 18, 13), 0, 0, 0, leaf);
    [[-0.56, -0.12, 0.08, 0.43, deep], [0.58, -0.1, 0.02, 0.42, deep], [-0.34, 0.36, 0.2, 0.42, leaf2], [0.36, 0.34, 0.16, 0.44, leaf],
      [0, 0.56, -0.04, 0.4, leaf2], [-0.22, -0.34, 0.36, 0.38, leaf2], [0.3, -0.3, 0.34, 0.36, leaf], [0.02, 0.1, 0.5, 0.4, leaf2],
      [-0.46, 0.08, -0.34, 0.4, deep], [0.46, 0.14, -0.34, 0.4, deep], [0, -0.2, -0.45, 0.42, deep]]
      .forEach(([x, y, z, r, c]) => put(b, ball(r, 14, 10), x, y, z, c));
    // little shining tufts
    [[-0.3, 0.62, 0.42, 0.13], [0.2, 0.78, 0.24, 0.1], [-0.62, 0.3, 0.3, 0.1], [0.12, 0.36, 0.8, 0.11]].forEach(([x, y, z, r]) => put(b, ball(r, 10, 8), x, y, z, light));
    [[-0.5, -0.18, 0.5], [0.52, 0.12, 0.46], [0.06, -0.44, 0.7], [-0.14, 0.3, 0.84], [0.74, -0.26, 0.24]].forEach(([x, y, z]) => put(b, ball(0.085, 10, 8), x, y, z, fruit));
  });
  const CROWNS = [crown('#63b370', '#7cc682', '#4a9663', '#a8dd98', '#f0705f'), crown('#f2a3bd', '#f9c2d4', '#dd84a8', '#fde0ea', '#ffd24d')];
  const SPRIGS = [['#63b370', '#7cc682'], ['#f2a3bd', '#f9c2d4']].map(([a, c]) => mesh((b) => {
    put(b, ball(0.3, 12, 9), 0, 0, 0, a); put(b, ball(0.21, 10, 8), 0.22, 0.12, 0.08, c); put(b, ball(0.18, 10, 8), -0.2, 0.08, 0.1, c);
  }));
  // a smooth trunk one unit tall, thicker toward the roots
  const TRUNK = mesh((b) => {
    put(b, tube(0.12, 0.185, 1, 20, false), 0, 0.5, 0, '#a5744c');
    put(b, tube(0.185, 0.27, 0.09, 20, false), 0, 0.045, 0, '#9b6b46');
  });
  const BRANCH = mesh((b) => put(b, tube(0.05, 0.1, 0.62, 10), 0, 0.31, 0, '#9b6b46'));
  // what stands at the foot: a grassy mound, roots, stones and flowers
  const FOOT = mesh((b) => {
    put(b, ball(0.9, 20, 12), 0, -0.22, -0.1, '#7fc474', size(1, 0.36, 0.8));
    [[-0.22, 0.75], [0.22, -0.75], [0, 0]].forEach(([x, a]) => b.add(tube(0.05, 0.13, 0.34, 10), chain(move(x, 0.12, 0.12), rotZ(a)), '#9b6b46'));
    [[-0.55, 0.16, 0.45, 0.15], [0.6, 0.14, 0.4, 0.13]].forEach(([x, y, z, r]) => { put(b, ball(r, 12, 9), x, y, z, '#5fae6c'); put(b, ball(r * 0.7, 10, 8), x + r, y - 0.03, z + 0.04, '#78c47f'); });
    [[-0.34, '#ffffff'], [0.34, '#ffd24d'], [-0.74, '#f6a9c0'], [0.78, '#ffffff']].forEach(([x, hex]) => {
      b.add(tube(0.015, 0.015, 0.16, 6, false), move(x, 0.12, 0.55), '#4a9663'); put(b, ball(0.075, 10, 6), x, 0.21, 0.55, hex, size(1, 0.6, 1)); put(b, ball(0.03, 8, 6), x, 0.25, 0.58, '#f0b25c');
    });
  });
  // the leafy seat that carries the card upward
  const SEAT = mesh((b) => {
    for (let i = 0; i < 11; i++) {
      const x = -1.5 + i * 0.3, r = 0.26 + rnd() * 0.1 - Math.abs(x) * 0.03;
      put(b, ball(r, 12, 9), x, rnd() * 0.08 - Math.abs(x) * 0.05, rnd() * 0.3, ['#63b370', '#7cc682', '#4a9663'][i % 3]);
    }
    [[-0.9, '#f0705f'], [0.2, '#ffd24d'], [1.05, '#f6a9c0']].forEach(([x, hex]) => put(b, ball(0.08, 10, 8), x, 0.02, 0.62, hex));
  });

  /* ---------- the page, measured in units of 100 pixels ---------- */
  let W = 0, H = 0;
  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.75);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio);
  }
  window.addEventListener('resize', resize);
  resize();
  const wx = (px) => (px - W / 2) / 100, wy = (py) => (H - py) / 100;

  // How big a tree may be so that it never covers the card, the buttons at the
  // top or the cloud (which keeps to the upper right).
  const onCameraPage = () => !catching && !document.body.classList.contains('setup-mode');
  function layout(i, all) {
    if (onCameraPage()) {
      const column = document.querySelector('#join:not([hidden]), #screen:not([hidden])');
      const margin = (W - (column && column.offsetWidth ? column.offsetWidth : W)) / 2;
      const radius = Math.max(40, Math.min(104, margin * 0.27));
      // toward the screen's edges, leaving room for the windmill and the cottage
      return { margin, radius, baseX: i ? W - margin * 0.31 : margin * 0.31, baseY: H - 16, reach: Math.max(70, H - 16 - Math.max(H * 0.4, 290) - radius * 0.95) };
    }
    const card = document.getElementById('guide');
    const cw = card && !card.hidden ? card.offsetWidth : Math.min(720, W - 32);
    const margin = (W - cw) / 2;
    const radius = Math.max(40, Math.min(112, margin * 0.36));
    const baseX = i ? W - margin * 0.47 : margin * 0.47;
    const highest = i && !all ? Math.max(H * 0.55, 400) : 112; // the top of its leaves
    return { margin, radius, baseX, baseY: H - 16, reach: Math.max(70, H - 16 - highest - radius * 0.95) };
  }

  const GROWTH = [0.34, 0.5, 0.64, 0.78, 0.92, 1];
  let step = 0, grown = GROWTH[0], speed = 0, bendDeg = 0, tween = null, catching = false, lift = null, shown = false;

  const tips = [{ x: 0, y: 0, r: 0 }, { x: 0, y: 0, r: 0 }];
  function tree(list, i, clock) {
    const L = layout(i, catching);
    // no room beside the card: no tree. On a narrower screen the cloud sits at
    // the bottom right, so only the left tree stands there.
    if (onCameraPage() ? L.margin < 150 : !catching && (L.margin < 165 || (i === 1 && L.margin <= 250))) return;
    const g = catching ? Math.max(grown, 0.9) : onCameraPage() ? 0.95 : grown;
    const high = L.reach * Math.min(1.06, g) / 100, r = (L.radius * (0.6 + 0.4 * Math.min(1, g))) / 100;
    const side = i ? 1 : -1;
    const sway = calm.matches ? 0 : Math.sin(clock * 1.1 + i * 2) * 0.014;
    const angle = side * (bendDeg * Math.PI / 180) + sway; // positive: toward the card
    const base = [wx(L.baseX), wy(L.baseY), 0];
    const whole = chain(move(...base), rotZ(angle));
    const thick = Math.max(0.55, Math.min(1.25, L.radius / 95)) * (0.7 + 0.3 * Math.min(1, g));
    list.push({ mesh: FOOT, model: chain(move(...base), size(L.radius / 100)) });
    list.push({ mesh: TRUNK, model: mul(whole, size(thick, high, thick)) });
    // two branches that come out as the tree gets older
    [[0.44, -side, 0.34], [0.66, side, 0.6]].forEach(([at, out, from]) => {
      const k = Math.max(0, Math.min(1, (g - from) / 0.2));
      if (!k) return;
      const joint = mul(whole, chain(move(0, high * at, 0), rotZ(-out * 0.95), size(k * thick)));
      list.push({ mesh: BRANCH, model: joint });
      list.push({ mesh: SPRIGS[i], model: mul(joint, chain(move(0, 0.66, 0.02), rotY(clock * 0.15 * (calm.matches ? 0 : 1)))) });
    });
    const puff = calm.matches ? 1 : 1 + Math.sin(clock * 1.7 + i) * 0.012;
    list.push({ mesh: CROWNS[i], model: mul(whole, chain(move(0, high + r * 0.34, 0), rotY(Math.sin(clock * 0.5 + i * 3) * 0.32 * (calm.matches ? 0 : 1)), size(r * puff))) });
    const top = high + r * 0.34;
    tips[i] = { x: L.baseX - Math.sin(angle) * top * 100, y: L.baseY - Math.cos(angle) * top * 100, r: r * 100 };
  }

  function seat(list, now) {
    if (!lift) return;
    const age = now - lift.from;
    const box = lift.card.getBoundingClientRect();
    if (age < 1350 && box.height) lift.at = { x: box.left + box.width / 2, y: box.bottom + 8, wide: box.width };
    const sink = age > 1550 ? Math.pow((age - 1550) / 700, 2) * H : 0;
    if (age > 2300 || !lift.at) { lift = null; return; }
    const y = lift.at.y + sink, k = Math.min(1.25, lift.at.wide / 440);
    list.push({ mesh: SEAT, model: chain(move(wx(lift.at.x), wy(y), 0), size(k)) });
    list.push({ mesh: TRUNK, model: chain(move(wx(lift.at.x), wy(y) - 12, 0), size(1.5, 12, 1.5)) });
  }

  let last = performance.now(), clock = 0, drawn = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.04, (now - last) / 1000);
    last = now;
    const visible = !document.hidden && (document.body.classList.contains('setup-mode') || catching || layout(0).margin >= 150);
    // during a lesson the trees are drawn less often, to leave the computer free
    if (visible && onCameraPage()) { if (now - drawn < 45) { last = now - dt * 1000; return; } }
    drawn = now;
    if (!visible) { if (shown) { canvas.style.display = 'none'; shown = false; } return; }
    if (!shown) { canvas.style.display = 'block'; shown = true; resize(); }
    if (!calm.matches) clock += dt;
    const goal = GROWTH[step];
    if (calm.matches) grown = goal; else { speed += ((goal - grown) * 38 - speed * 7.5) * dt; grown += speed * dt; }
    if (tween) {
      const t = Math.min(1, (now - tween.from) / tween.ms);
      let a = tween.keys[0];
      for (const key of tween.keys.slice(1)) {
        if (t <= key[1]) { const f = (t - a[1]) / (key[1] - a[1] || 1), s = f * f * (3 - 2 * f); bendDeg = a[0] + (key[0] - a[0]) * s; break; }
        a = key; bendDeg = key[0];
      }
      if (t >= 1) tween = null;
    }
    const list = [];
    seat(list, now);
    tree(list, 0, clock);
    tree(list, 1, clock);
    const fov = 0.5, far = (H / 200) / Math.tan(fov / 2), eye = [0, H / 200, far];
    renderer.draw(mul(T.perspective(fov, W / H, 0.5, 90), T.lookAt(eye, [0, H / 200, 0])), eye, list, []);
  }
  requestAnimationFrame(frame);

  window.Grove = {
    grow(n) { step = Math.max(0, Math.min(5, n)); },
    ride(card) { lift = { card, from: performance.now(), at: null }; speed += 1.6; },
    // how far each tree must lean for its leaves to hold the card by the sides
    reach(cardLeft, grabY) {
      const L = layout(0, true), top = Math.max(150, L.baseY - grabY);
      return Math.max(5, Math.min(30, Math.asin(Math.max(0, Math.min(0.85, (cardLeft + 4 - L.baseX) / top))) * 180 / Math.PI));
    },
    catch(on) { catching = on; if (!on) { bendDeg = 0; tween = null; } },
    // keys: [degrees, moment from 0 to 1]
    pose(keys, ms) { tween = { keys, ms, from: performance.now() }; },
    tip: (i) => tips[i],
    // on the camera page the cloud waits on top of the right-hand tree
    perch: () => (shown && onCameraPage() && layout(1).margin >= 175 ? { x: layout(1).baseX, y: tips[1].y - tips[1].r - 34 } : null),
    drawing: () => shown
  };
})();
