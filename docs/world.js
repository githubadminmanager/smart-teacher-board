// The homepage world: a tiny school planet that turns as you scroll. Everything
// here is decoration. The words and the join box work without it.
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const root = document.documentElement;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const sound = window.BHSound;
  let paused = false;
  const calm = () => still.matches || paused;

  /* ---------- the big block letters of the title ---------- */
  const title = $('title');
  function buildTitle() {
    const words = [...title.querySelectorAll('.title-words [data-t]')].map((el) => el.textContent);
    const tiles = $('tiles');
    let n = 0;
    tiles.replaceChildren(...words.map((word) => {
      const line = document.createElement('span');
      line.className = 'tile-line';
      line.append(...[...word].map((letter) => {
        const tile = document.createElement('span');
        tile.className = letter === ' ' ? 'tile-gap' : 'tile';
        tile.textContent = letter;
        if (letter !== ' ') {
          tile.style.setProperty('--i', n);
          tile.style.setProperty('--tilt', ((n * 47) % 11 - 5) + 'deg');
          n++;
          tile.addEventListener('pointerenter', () => {
            sound.pop(n % 2);
            tile.classList.remove('is-hit');
            void tile.offsetWidth;
            tile.classList.add('is-hit');
          });
        }
        return tile;
      }));
      return line;
    }));
  }
  buildTitle();

  /* ---------- sound buttons ---------- */
  const soundButton = $('sound-toggle');
  function drawSound(on) {
    if (!soundButton) return;
    soundButton.setAttribute('aria-pressed', String(on));
    soundButton.classList.toggle('is-on', on);
  }
  if (soundButton) {
    sound.onChange(drawSound);
    drawSound(sound.isOn());
    soundButton.addEventListener('click', () => { sound.toggle(); sound.pop(true); });
  }

  const goTo = (id) => $(id).scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
  // The setup page has no Begin buttons.
  $('begin')?.addEventListener('click', () => { sound.choose(true); sound.begin(); goTo('how'); });
  sound.auto();
  for (const el of document.querySelectorAll('.btn')) {
    if (el.id !== 'begin' && el.id !== 'sound-toggle') el.addEventListener('click', () => sound.pop(true));
  }

  const pauseButton = $('motion-toggle');
  pauseButton.hidden = false;
  pauseButton.addEventListener('click', () => {
    paused = !paused;
    root.classList.toggle('paused', paused);
    pauseButton.setAttribute('aria-pressed', String(paused));
    pauseButton.dataset.t = paused ? 'motionPlay' : 'motionPause';
    pauseButton.textContent = paused ? (root.lang === 'he' ? 'הפעלת האנימציות' : 'Play animations') : (root.lang === 'he' ? 'עצירת האנימציות' : 'Pause animations');
    dirty = true;
  });

  /* ---------- slow, gliding scroll for mouse and trackpad; touch screens keep their own ---------- */
  if (window.matchMedia('(pointer: fine)').matches) {
    let goal = null, at = 0, set = 0, then = 0;
    const stop = () => { goal = null; };
    const inner = (el) => {
      for (; el && el !== document.body && el !== root; el = el.parentElement) {
        if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return true;
      }
      return false;
    };
    const glide = (now) => {
      // the scrollbar, a link or the keyboard moved the page: let go
      if (goal === null || Math.abs(window.scrollY - set) > 4) { stop(); return; }
      at += (goal - at) * (1 - Math.exp(-Math.min(50, Math.max(0, now - then)) / 170));
      then = now;
      if (Math.abs(goal - at) < 0.6) at = goal;
      window.scrollTo({ top: at, behavior: 'instant' });
      set = window.scrollY;
      if (at === goal) stop(); else requestAnimationFrame(glide);
    };
    window.addEventListener('wheel', (e) => {
      if (e.defaultPrevented || e.ctrlKey || calm() || Math.abs(e.deltaX) > Math.abs(e.deltaY) || inner(e.target)) { stop(); return; }
      e.preventDefault();
      const step = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? window.innerHeight : 1) * 0.7;
      if (goal === null) { at = set = window.scrollY; goal = at; then = performance.now(); requestAnimationFrame(glide); }
      goal = Math.max(0, Math.min(root.scrollHeight - window.innerHeight, goal + step));
    }, { passive: false });
    window.addEventListener('pointerdown', stop);
    window.addEventListener('keydown', stop);
  }

  /* ---------- reveal once; never hide readable content on the way back ---------- */
  const chapters = [...document.querySelectorAll('.chapter')];
  if (window.IntersectionObserver) {
    root.classList.add('reveals');
    const watcher = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('is-here');
        watcher.unobserve(e.target);
      }
    }, { rootMargin: '80px 0px' });
    for (const el of chapters) watcher.observe(el);
    // Stop observing after the first reveal so animation cannot retrigger it.
    const lower = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('is-here');
        lower.unobserve(e.target);
      }
    }, { rootMargin: '80px 0px' });
    for (const el of document.querySelectorAll('.pop-in')) lower.observe(el);
  }
  const dots = [...document.querySelectorAll('.route a')];
  const route = document.querySelector('.route');
  const nav = document.querySelector('.nav-wrap');

  // Where the visitor is, as a number: 2.5 is half way from chapter 2 to 3.
  function position() {
    const mid = window.innerHeight / 2;
    const centres = chapters.map((el) => { const r = el.getBoundingClientRect(); return r.top + Math.min(r.height, window.innerHeight) / 2; });
    if (mid <= centres[0]) return 0;
    for (let i = 0; i < centres.length - 1; i++) {
      if (mid < centres[i + 1]) return i + (mid - centres[i]) / (centres[i + 1] - centres[i]);
    }
    return centres.length - 1;
  }

  let place = -1;
  let dirty = true;
  function arrivedAt(index) {
    if (index === place) return;
    if (place >= 0) { sound.whoosh(); setTimeout(() => sound.arrive(index), 520); }
    place = index;
    dots.forEach((a, i) => { if (i === index) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
  }
  function onScroll() {
    const current = Math.round(position());
    arrivedAt(current);
    if (route) route.hidden = current === 0 || current === chapters.length - 1;
    nav.classList.toggle('is-scrolled', window.scrollY > 8);
    dirty = true;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- the 3D world ---------- */
  const T = window.Toon;
  const canvas = $('world');
  let R3 = null;
  try { R3 = T && T.createRenderer(canvas); } catch (e) { console.error(e); }
  new MutationObserver(() => { buildTitle(); if (R3) redrawPictures(); dirty = true; }).observe(root, { attributes: true, attributeFilter: ['lang'] });
  if (!R3) { document.body.classList.add('no3d'); return; }

  const { Bundle, box, tube, ball, roof, chain, move, size, rotX, rotY, rotZ, standOn, mul, identity } = T;
  const R = 10;
  const C = {
    grass: '#8fd17f', grass2: '#7cc472', path: '#f2dca6', trunk: '#a8754f', leaf: '#4fae6c', leaf2: '#6cc477', white: '#fbfcfc',
    cream: '#fff4d6', coral: '#f08a6c', blue: '#3a6fd8', navy: '#24425c', yellow: '#ffd24d', metal: '#cfd8de', wood: '#d9a66f',
    dark: '#2f4558', red: '#e4574c', purple: '#9b86e0', glass: '#a9e1f5', stone: '#b9c6c9', pink: '#f6a9c0'
  };

  let seed = 7;
  const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };

  // A spot on the ground near the top of the planet, standing straight up there.
  const ground = (x, z, yaw = 0, lift = 0) => {
    const d = T.unit([x, R, z]);
    return chain(move(d[0] * (R + lift), d[1] * (R + lift), d[2] * (R + lift)), standOn(d), rotY(yaw));
  };
  // Adds a shape relative to a spot.
  const putter = (bundle, base) => (shape, x, y, z, hex, ...more) => bundle.add(shape, chain(base, move(x, y, z), ...more), hex);

  function tree(bundle, base, tall = 1) {
    const put = putter(bundle, chain(base, size(tall)));
    put(tube(0.09, 0.14, 0.8, 8), 0, 0.4, 0, C.trunk);
    put(ball(0.52, 12, 9), 0, 1.15, 0, C.leaf);
    put(ball(0.36, 10, 8), 0.3, 0.9, 0.1, C.leaf2);
    put(ball(0.3, 10, 8), -0.24, 1.5, -0.05, C.leaf2);
  }
  function bush(bundle, base) {
    const put = putter(bundle, base);
    put(ball(0.28, 9, 7), 0, 0.14, 0, C.leaf);
    put(ball(0.2, 9, 7), 0.25, 0.08, 0.06, C.leaf2);
  }
  function flower(bundle, base, hex) {
    const put = putter(bundle, base);
    put(tube(0.02, 0.02, 0.12, 5, false), 0, 0.06, 0, C.leaf);
    put(ball(0.1, 10, 6), 0, 0.13, 0, hex, size(1, 0.45, 1));
    put(ball(0.035, 7, 5), 0, 0.17, 0, hex === C.yellow ? C.coral : C.yellow);
  }
  function house(bundle, base, wall, top, big = 1) {
    const put = putter(bundle, chain(base, size(big)));
    put(box(2.1, 1.35, 1.5), 0, 0.68, 0, wall);
    put(roof(2.4, 0.95, 1.75), 0, 1.34, 0, top);
    put(box(0.42, 0.72, 0.08), 0, 0.36, 0.77, C.navy);
    for (const x of [-0.66, 0.66]) {
      put(box(0.46, 0.46, 0.06), x, 0.78, 0.76, C.glass);
      put(box(0.04, 0.46, 0.07), x, 0.78, 0.765, C.white);
    }
    put(box(0.22, 0.55, 0.22), 0.62, 1.95, -0.2, C.stone);
  }

  /* ---------- the planet ---------- */
  function buildPlanet() {
    const b = new Bundle();
    // soft patches, and a sandy path along the way the planet turns
    b.add(ball(R, 96, 64), identity(), (p) => {
      if (Math.abs(p[0] + Math.sin(Math.atan2(p[2], p[1]) * 5) * 0.7 - 0.2) < 0.75) return C.path;
      return Math.sin(p[0] * 0.9) + Math.sin(p[1] * 1.3 + 1) + Math.sin(p[2] * 1.1 + 2) > 0.7 ? C.grass2 : C.grass;
    });
    let made = 0;
    while (made < 150) {
      const y = rnd() * 2 - 1, a = rnd() * Math.PI * 2, s = Math.sqrt(1 - y * y);
      const d = [s * Math.cos(a), y, s * Math.sin(a)];
      if (Math.abs(d[0]) < 0.43) continue; // keep the path and the stops clear
      const base = chain(move(d[0] * R, d[1] * R, d[2] * R), standOn(d), rotY(rnd() * 6));
      const kind = rnd();
      if (kind < 0.3) tree(b, base, 0.65 + rnd() * 0.6);
      else if (kind < 0.55) bush(b, base);
      else if (kind < 0.9) flower(b, base, [C.pink, C.yellow, C.white, C.coral][Math.floor(rnd() * 4)]);
      else b.add(ball(0.22 + rnd() * 0.2, 8, 6), chain(base, move(0, 0.05, 0), size(1, 0.6, 1)), C.stone);
      made++;
    }
    return b;
  }

  /* ---------- the four stops ---------- */
  const STOP_TURN = Math.PI / 2;
  const panels = []; // pictures fixed to a stop

  function board(b, base, wide, tall, y) {
    const put = putter(b, base);
    for (const x of [-wide / 2 + 0.25, wide / 2 - 0.25]) {
      put(tube(0.08, 0.08, y, 8), x, y / 2, -0.12, C.dark);
      put(box(0.2, 0.14, 0.9), x, 0.07, -0.12, C.dark);
    }
    put(box(wide + 0.28, tall + 0.28, 0.2), 0, y + tall / 2, -0.12, C.metal);
    put(box(wide * 0.7, 0.12, 0.26), 0, y - 0.18, 0.02, C.metal);
    put(box(0.34, 0.1, 0.12), -wide * 0.2, y - 0.07, 0.06, C.blue);
    put(box(0.34, 0.1, 0.12), -wide * 0.05, y - 0.07, 0.06, C.red);
    return chain(base, move(0, y + tall / 2, 0.005));
  }

  function stopTeacher() {
    const b = new Bundle();
    const face = board(b, ground(0.2, 0.2), 4.8, 3.0, 0.95);
    panels.push({ stop: 0, key: 'board', w: 4.8, h: 3.0, model: face });
    house(b, ground(-4.1, -2.0, 0.45), C.cream, C.coral, 1.05);
    tree(b, ground(3.9, -1.0), 1.5);
    tree(b, ground(4.9, 0.9), 1.0);
    tree(b, ground(-3.3, 1.3), 0.8);
    // a flag by the school
    const flag = putter(b, ground(-2.5, -2.4));
    flag(tube(0.05, 0.05, 2.9, 6), 0, 1.45, 0, C.metal);
    flag(box(0.95, 0.55, 0.05), 0.5, 2.6, 0, C.yellow);
    // a desk with an apple
    const desk = putter(b, ground(3.0, 1.6, -0.35));
    desk(box(1.15, 0.12, 0.7), 0, 0.72, 0, C.wood);
    for (const [x, z] of [[-0.48, -0.25], [0.48, -0.25], [-0.48, 0.25], [0.48, 0.25]]) desk(tube(0.05, 0.05, 0.7, 6), x, 0.35, z, C.dark);
    desk(ball(0.17, 10, 8), 0.25, 0.93, 0, C.red);
    desk(box(0.45, 0.1, 0.32), -0.22, 0.83, 0, C.blue);
    for (let i = 0; i < 26; i++) flower(b, ground(rnd() * 7 - 3.5, 1.5 + rnd() * 1.7), [C.pink, C.yellow, C.white][i % 3]);
    return b;
  }

  function stopCamera() {
    const b = new Bundle();
    const face = board(b, ground(1.1, -1.3, -0.12), 3.7, 2.3, 0.8);
    panels.push({ stop: 1, key: 'full', w: 3.7, h: 2.3, model: face });
    // the box that shows what the camera may see: only the board
    const frame = putter(b, face);
    for (const [w, h, x, y] of [[4.3, 0.09, 0, 1.46], [4.3, 0.09, 0, -1.46], [0.09, 3.0, -2.12, 0], [0.09, 3.0, 2.12, 0]]) frame(box(w, h, 0.09), x, y, 0.2, C.yellow);
    const cam = ground(-2.0, 2.0, 0.78);
    const put = putter(b, cam);
    for (let i = 0; i < 3; i++) put(tube(0.045, 0.055, 1.75, 7), 0, 0.78, 0, C.dark, rotY(i * 2.094), rotX(0.36), move(0, 0, 0));
    put(box(0.95, 0.66, 0.62), 0, 1.86, 0, C.blue);
    put(tube(0.24, 0.24, 0.34, 18), 0, 1.86, -0.45, C.navy, rotX(Math.PI / 2));
    put(tube(0.16, 0.16, 0.06, 18), 0, 1.86, -0.64, C.glass, rotX(Math.PI / 2));
    put(box(0.34, 0.16, 0.3), -0.18, 2.27, 0.02, C.navy);
    put(ball(0.075, 8, 6), 0.3, 2.24, 0.12, C.red);
    // a laptop on a crate beside the camera
    const lap = putter(b, ground(-3.5, 0.9, 0.55));
    lap(box(1.0, 0.75, 0.8), 0, 0.38, 0, C.wood);
    lap(box(1.05, 0.08, 0.74), 0, 0.8, 0, C.metal);
    lap(box(1.05, 0.68, 0.06), 0, 1.16, -0.38, C.metal, rotX(-0.18));
    panels.push({ stop: 1, key: 'screen', w: 0.94, h: 0.57, model: chain(ground(-3.5, 0.9, 0.55), move(0, 1.162, -0.343), rotX(-0.18)) });
    tree(b, ground(4.3, -0.4), 1.25);
    tree(b, ground(-4.4, -1.8), 1.6);
    house(b, ground(3.9, -3.2, -0.5), C.white, C.purple, 0.8);
    for (let i = 0; i < 20; i++) flower(b, ground(rnd() * 8 - 4, 2.6 + rnd() * 1.2), [C.pink, C.yellow, C.white][i % 3]);
    return b;
  }

  function stopReader() {
    const b = new Bundle();
    const put = putter(b, ground(0.3, -0.4));
    put(tube(1.15, 1.45, 0.45, 22), 0, 0.22, 0, C.stone);
    put(tube(0.62, 0.8, 1.15, 18), 0, 1.0, 0, C.white);
    put(tube(0.82, 0.82, 0.16, 22), 0, 1.65, 0, C.blue);
    // the reading cloud, with a friendly face
    for (const [x, y, z, r] of [[0, 2.85, 0, 1.12], [-0.95, 2.62, 0, 0.72], [0.98, 2.66, 0, 0.76], [-0.45, 3.5, -0.1, 0.66], [0.52, 3.48, -0.1, 0.7]]) put(ball(r, 20, 15), x, y, z, C.white);
    for (const x of [-0.38, 0.38]) {
      put(ball(0.15, 12, 9), x, 2.98, 1.04, C.navy);
      put(ball(0.05, 8, 6), x + 0.05, 3.04, 1.17, C.white);
    }
    for (const x of [-0.72, 0.72]) put(ball(0.13, 10, 8), x, 2.66, 0.96, C.pink, size(1.2, 0.7, 0.5));
    put(box(0.46, 0.1, 0.1), 0, 2.62, 1.12, C.navy);
    put(tube(0.04, 0.04, 0.75, 6), 0, 4.35, 0, C.dark);
    put(ball(0.19, 12, 9), 0, 4.8, 0, C.yellow);
    // piles of typed pages
    for (const [x, z, n] of [[-2.8, 0.9, 6], [2.9, 0.5, 4], [-2.1, 1.9, 3]]) {
      const pile = putter(b, ground(x, z, rnd()));
      for (let i = 0; i < n; i++) pile(box(0.86, 0.07, 0.62), rnd() * 0.1 - 0.05, 0.05 + i * 0.085, 0, i % 2 ? C.white : C.cream, rotY(rnd() * 0.4 - 0.2));
    }
    tree(b, ground(-4.2, -1.2), 1.4);
    tree(b, ground(4.0, -1.8), 1.7);
    bush(b, ground(2.0, 2.2));
    for (let i = 0; i < 22; i++) flower(b, ground(rnd() * 8 - 4, 1.8 + rnd() * 1.6), [C.purple, C.yellow, C.white][i % 3]);
    return b;
  }

  function stopStudents() {
    const b = new Bundle();
    const seats = [[-2.4, -0.3, 0.34, C.coral], [0.15, 0.75, 0.0, C.purple], [2.7, -0.3, -0.34, C.yellow]];
    seats.forEach(([x, z, yaw, hex]) => {
      const base = ground(x, z, yaw);
      const put = putter(b, base);
      put(box(1.95, 0.13, 1.05), 0, 1.0, 0, C.wood);
      for (const [lx, lz] of [[-0.85, -0.4], [0.85, -0.4], [-0.85, 0.4], [0.85, 0.4]]) put(tube(0.06, 0.06, 0.98, 6), lx, 0.49, lz, C.dark);
      put(box(1.3, 0.08, 0.7), 0, 1.1, 0.1, C.metal);
      put(box(1.42, 0.92, 0.07), 0, 1.58, -0.34, C.metal, rotX(-0.14));
      panels.push({ stop: 3, key: 'screen', w: 1.29, h: 0.8, model: chain(base, move(0, 1.585, -0.3), rotX(-0.14)) });
      put(box(0.62, 0.72, 0.34), 1.18, 0.37, 0.35, hex, rotZ(0.1));
      put(box(0.42, 0.28, 0.1), 1.2, 0.26, 0.55, C.white, rotZ(0.1));
      put(tube(0.13, 0.1, 0.26, 12), -0.72, 1.19, 0.22, hex);
    });
    house(b, ground(-3.2, -3.1, 0.35), C.cream, C.blue, 0.85);
    house(b, ground(3.3, -3.2, -0.35), C.white, C.coral, 0.85);
    const pole = putter(b, ground(0, -2.0));
    pole(tube(0.07, 0.1, 2.9, 8), 0, 1.45, 0, C.metal);
    pole(box(0.7, 0.3, 0.45), 0, 3.0, 0, C.navy);
    pole(ball(0.09, 8, 6), 0.18, 3.02, 0.26, C.yellow);
    tree(b, ground(-4.8, 0.2), 1.2);
    tree(b, ground(4.9, 0.4), 1.35);
    for (let i = 0; i < 24; i++) flower(b, ground(rnd() * 8 - 4, 2.1 + rnd() * 1.5), [C.pink, C.yellow, C.white][i % 3]);
    return b;
  }

  const planet = R3.mesh(buildPlanet());
  const stops = [stopTeacher(), stopCamera(), stopReader(), stopStudents()].map((bundle, i) => ({ mesh: R3.mesh(bundle), base: rotX(-i * STOP_TURN) }));

  /* ---------- things that move on their own ---------- */
  const cloudShape = new Bundle();
  for (const [x, y, z, r] of [[0, 0, 0, 0.7], [-0.7, -0.12, 0, 0.48], [0.72, -0.1, 0.1, 0.52], [0.2, 0.3, -0.1, 0.45]]) cloudShape.add(ball(r, 14, 10), chain(move(x, y, z), size(1, 0.72, 0.8)), '#ffffff');
  const cloud = R3.mesh(cloudShape);
  const clouds = Array.from({ length: 11 }, (_, i) => ({
    angle: (i / 11) * Math.PI * 2, tilt: rnd() * 6, side: (i % 2 ? 1 : -1) * (5.5 + rnd() * 9), high: 14 + rnd() * 5, s: 0.55 + rnd() * 0.75, speed: 0.012 + rnd() * 0.02
  }));

  const planeShape = new Bundle();
  planeShape.add(roof(1.1, 0.07, 0.9), chain(rotY(Math.PI)), C.white);
  planeShape.add(box(0.07, 0.24, 0.85), move(0, -0.08, 0.03), C.yellow);
  const plane = R3.mesh(planeShape);

  const cardShape = new Bundle();
  cardShape.add(box(0.62, 0.42, 0.05), identity(), C.white);
  cardShape.add(box(0.4, 0.05, 0.07), move(-0.04, 0.08, 0), C.blue);
  cardShape.add(box(0.46, 0.05, 0.07), move(0, -0.05, 0), C.dark);
  const card = R3.mesh(cardShape);

  const ringShape = new Bundle(); // one bead of a Wi-Fi wave
  ringShape.add(ball(0.075, 8, 6), identity(), C.blue);
  const bead = R3.mesh(ringShape);

  /* ---------- the writing on the boards and screens ---------- */
  const makeCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const sheets = { board: makeCanvas(1024, 640), full: makeCanvas(1024, 640), screen: makeCanvas(512, 320) };
  const HAND = '"Playpen Sans Hebrew","Gveret Levin","Bradley Hand","Segoe Print","Comic Sans MS",cursive';

  function writeBoard(canvas2d, amount) {
    const g = canvas2d.getContext('2d');
    g.fillStyle = '#fdfefe';
    g.fillRect(0, 0, 1024, 640);
    const he = root.lang === 'he';
    const lines = [
      { text: he ? 'אלגברה' : 'Algebra', y: 150, px: 112, color: '#1f4fbf' },
      { text: '2x + 6 = 14', y: 300, px: 104, color: '#173247', ltr: true },
      { text: 'x = 4', y: 425, px: 104, color: '#173247', ltr: true },
      { text: he ? 'שיעורי בית: עמוד 42' : 'Homework: page 42', y: 560, px: 70, color: '#c2453b' }
    ];
    const letters = lines.reduce((n, l) => n + l.text.length, 0);
    let left = amount * letters;
    g.textAlign = 'center';
    let pen = null;
    for (const line of lines) {
      if (left <= 0) break;
      const part = Math.min(1, left / line.text.length);
      left -= line.text.length;
      g.font = `700 ${line.px}px ${HAND}`;
      g.direction = he && !line.ltr ? 'rtl' : 'ltr';
      const wide = g.measureText(line.text).width, x0 = 512 - wide / 2;
      g.save();
      g.beginPath();
      if (g.direction === 'rtl') g.rect(x0 + wide * (1 - part), line.y - line.px, wide * part + 8, line.px * 1.5);
      else g.rect(x0, line.y - line.px, wide * part, line.px * 1.5);
      g.clip();
      g.fillStyle = line.color;
      g.fillText(line.text, 512, line.y);
      g.restore();
      if (part < 1) pen = [g.direction === 'rtl' ? x0 + wide * (1 - part) : x0 + wide * part, line.y - line.px * 0.3];
    }
    if (pen) { g.fillStyle = '#ffd24d'; g.beginPath(); g.arc(pen[0], pen[1], 15, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = '#173247'; g.stroke(); }
  }

  function writeScreen(amount) {
    const g = sheets.screen.getContext('2d');
    g.fillStyle = '#e7efeb';
    g.fillRect(0, 0, 512, 320);
    g.fillStyle = '#fbfcfc';
    g.fillRect(0, 0, 512, 52);
    g.fillStyle = '#12704a';
    g.beginPath(); g.arc(30, 26, 9, 0, 7); g.fill();
    g.fillStyle = '#173247';
    const he = root.lang === 'he';
    g.direction = he ? 'rtl' : 'ltr';
    g.textAlign = he ? 'right' : 'left';
    g.font = '700 26px system-ui,sans-serif';
    g.fillText(he ? 'עוזר הלוח' : 'Board Helper', he ? 484 : 50, 35);
    const sheet = makeCanvas(1024, 640);
    writeBoard(sheet, amount);
    g.drawImage(sheet, 26, 68, 460, 238);
  }

  writeBoard(sheets.board, 1);
  writeBoard(sheets.full, 1);
  writeScreen(1);
  const pictures = Object.fromEntries(Object.entries(sheets).map(([k, c]) => [k, R3.picture(c)]));
  for (const p of panels) p.mesh = R3.panel(p.w, p.h);
  let written = 1, shownOnScreen = 1;
  function redrawPictures() {
    writeBoard(sheets.board, written); pictures.board.update();
    writeBoard(sheets.full, 1); pictures.full.update();
    writeScreen(shownOnScreen); pictures.screen.update();
  }
  document.fonts?.ready.then(redrawPictures);

  /* ---------- where the camera is in each chapter ---------- */
  // turn: how far the planet has rolled. look/eye are for a wide window; `side`
  // shifts the view so the words have room beside the world.
  const VIEWS = [
    { turn: -0.12, eye: [0, 18.1, 27], look: [0, 13.5, 0], side: 0 },
    { turn: 0, eye: [1.4, 14.9, 13.6], look: [0, 12.2, 0], side: 3.5 },
    { turn: STOP_TURN, eye: [-1.0, 15.6, 13.8], look: [0, 11.7, 0], side: 3.4 },
    { turn: STOP_TURN * 2, eye: [1.2, 15.0, 14.2], look: [0, 12.4, 0], side: 3.5 },
    { turn: STOP_TURN * 3, eye: [0, 15.9, 13.4], look: [0, 11.3, 0], side: 3.4 },
    { turn: STOP_TURN * 4, eye: [0, 23, 38], look: [0, 17.5, 0], side: 0 }
  ];
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t * t * (3 - 2 * t);

  let width = 0, height = 0;
  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1.5 : 1.75);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.max(1, Math.round(width * ratio));
    canvas.height = Math.max(1, Math.round(height * ratio));
    dirty = true;
  }
  window.addEventListener('resize', resize);
  resize();

  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  window.addEventListener('pointermove', (e) => {
    pointer.x = e.clientX / window.innerWidth - 0.5;
    pointer.y = e.clientY / window.innerHeight - 0.5;
  }, { passive: true });

  let smooth = position(), clock = 0, last = performance.now(), writingSince = 0, screenSince = 0, lastStop = -1;
  const story = $('story');
  let visible = true;
  if (window.IntersectionObserver) new IntersectionObserver((e) => { visible = e[e.length - 1].isIntersecting; dirty = true; }).observe(story);

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (document.hidden || !visible) return;
    const quiet = calm();
    if (quiet && !dirty) return;
    dirty = false;
    if (!quiet) clock += dt;

    // Follow reversals without a spring overshoot. Snap after a long jump or
    // a return from outside the story so the old view cannot flash on screen.
    const goal = quiet ? Math.round(position()) : position();
    if (quiet || Math.abs(goal - smooth) > 1.25 || window.scrollY <= 1) { smooth = goal; }
    else {
      smooth += (goal - smooth) * (1 - Math.exp(-14 * dt));
    }
    const p = Math.max(0, Math.min(VIEWS.length - 1, smooth));
    const i = Math.min(VIEWS.length - 2, Math.floor(p)), f = p - i;
    const t = ease(Math.max(0, Math.min(1, (f - 0.1) / 0.8)));
    const A = VIEWS[i], B = VIEWS[i + 1];
    const aspect = width / Math.max(1, height);
    const tall = Math.max(0, Math.min(1, (1.15 - aspect) / 0.65)); // 1 on a phone held upright
    const rtl = root.dir === 'rtl' ? -1 : 1;
    const hop = Math.sin(Math.PI * t) * (i === 0 || i === VIEWS.length - 2 ? 0 : 1);

    const eye = [0, 1, 2].map((k) => lerp(A.eye[k], B.eye[k], t));
    const look = [0, 1, 2].map((k) => lerp(A.look[k], B.look[k], t));
    const sideShift = lerp(A.side, B.side, t) * rtl * (1 - tall) * Math.min(1, aspect / 1.5);
    eye[0] -= sideShift; look[0] -= sideShift;
    // On a narrow screen: step back, and keep the world in the upper part.
    const back = 1 + tall * lerp(i === 0 ? 0.5 : 0.62, 0.62, t) + hop * 0.16;
    for (let k = 0; k < 3; k++) eye[k] = look[k] + (eye[k] - look[k]) * back;
    const lower = tall * lerp(A.side ? 3.4 : (i === 0 ? 1.2 : 0), B.side ? 3.4 : 0, t);
    eye[1] -= lower; look[1] -= lower;
    pointer.sx += (pointer.x - pointer.sx) * Math.min(1, dt * 4);
    pointer.sy += (pointer.y - pointer.sy) * Math.min(1, dt * 4);
    if (!quiet) { eye[0] += pointer.sx * 1.5; eye[1] -= pointer.sy * 0.9; }

    const view = mul(T.perspective(0.66, aspect, 0.5, 140), T.lookAt(eye, look));
    let roll = lerp(A.turn, B.turn, t);
    if (p > VIEWS.length - 2) roll += Math.max(0, p - (VIEWS.length - 2)) * clock * 0.05;
    if (p < 0.5 && !quiet) roll += Math.sin(clock * 0.35) * 0.05 * (1 - p * 2);
    const world = rotX(roll);
    // the little arrival bounce of each stop
    const near = Math.round(p) - 1;
    if (near !== lastStop) {
      lastStop = near;
      if (near === 0) writingSince = clock;
      if (near === 3) screenSince = clock;
    }

    // the teacher writes; the students' screens fill a moment later
    const writing = quiet ? 1 : near === 0 ? Math.min(1, Math.max(0, (clock - writingSince - 0.5) / 5)) : 1;
    if (Math.abs(writing - written) > 0.006 || (writing === 1 && written !== 1)) {
      if (writing > written && writing < 1) sound.chalk();
      written = writing;
      writeBoard(sheets.board, written);
      pictures.board.update();
    }
    const filling = quiet ? 1 : near === 3 ? Math.min(1, Math.max(0, (clock - screenSince - 0.4) / 2.6)) : 1;
    if (Math.abs(filling - shownOnScreen) > 0.02 || (filling === 1 && shownOnScreen !== 1)) {
      shownOnScreen = filling;
      writeScreen(filling);
      pictures.screen.update();
    }

    const solids = [{ mesh: planet, model: world, line: 0.04 }];
    stops.forEach((s, k) => {
      const away = Math.abs(roll - k * STOP_TURN);
      const turned = Math.min(away % (Math.PI * 2), Math.PI * 2 - (away % (Math.PI * 2)));
      if (turned < 2.3) solids.push({ mesh: s.mesh, model: mul(world, s.base), line: 0.028 });
    });
    for (const c of clouds) {
      const a = c.angle + clock * c.speed + roll * 0.35;
      solids.push({ mesh: cloud, line: 0.022, model: chain(rotX(a), move(c.side, c.high, 0), rotX(-a), size(c.s)) });
    }
    for (let k = 0; k < 4; k++) {
      const a = clock * (0.28 + k * 0.045) + k * 1.9;
      const radius = 14.2 + (k % 2) * 1.6;
      const x = Math.sin(a) * radius, z = Math.cos(a) * radius * 0.62, y = 11.2 + k * 1.5 + Math.sin(a * 2.3 + k) * 0.7;
      solids.push({ mesh: plane, line: 0.018, model: chain(move(x * 0.85, y, z), rotY(a + Math.PI / 2 + Math.PI), rotZ(Math.sin(a * 2) * 0.35), size(0.62)) });
    }
    // typed pages circle the reading cloud, and fly on to the students
    const reader = mul(world, stops[2].base);
    for (let k = 0; k < 9; k++) {
      const a = clock * 0.75 + (k / 9) * Math.PI * 2;
      solids.push({ mesh: card, line: 0.016, model: chain(reader, move(0.3 + Math.cos(a) * (2.5 + (k % 3) * 0.28), R + 2.5 + Math.sin(a * 2 + k) * 0.5 + (k % 3) * 0.45, Math.sin(a) * 1.7 - 0.4), rotY(-a + 1.57), rotZ(Math.sin(a + k) * 0.25), size(0.9)) });
    }
    // Wi-Fi waves above the students' router
    const wifi = mul(mul(world, stops[3].base), ground(0, -2.0));
    for (let ring = 0; ring < 3; ring++) {
      const grow = (clock * 0.6 + ring / 3) % 1;
      const radius = 0.5 + grow * 1.9;
      for (let k = 0; k <= 10; k++) {
        const a = 0.55 + (k / 10) * 2.04;
        solids.push({ mesh: bead, line: 0.012, model: chain(wifi, move(Math.cos(a) * radius, 3.1 + Math.sin(a) * radius, 0), size(1.15 - grow * 0.8)) });
      }
    }
    // a red light blinking on the camera
    const flats = [];
    for (const panel of panels) {
      const base = mul(world, stops[panel.stop].base);
      flats.push({ panel: panel.mesh, picture: pictures[panel.key], model: mul(base, panel.model) });
    }
    R3.draw(view, eye, solids, flats);
    if (!canvas.classList.contains('is-ready')) { canvas.classList.add('is-ready'); document.body.classList.add('world-ready'); }
  }
  still.addEventListener('change', () => { dirty = true; });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); document.body.classList.add('no3d'); });
  requestAnimationFrame(frame);
})();
