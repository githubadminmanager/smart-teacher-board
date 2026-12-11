// "Why I made it" as a 3D tree hung with boxes: the reasons on top, what the app
// does below. The tree grows out of the ground as the page scrolls, then the boxes
// grow on it. Tap a box to read its card. Without 3D the cards are simply listed.
(function () {
  'use strict';
  const T = window.Toon;
  const box = document.querySelector('.whys');
  if (!T || !box) return;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  let renderer = null;
  try { renderer = T.createRenderer(canvas); } catch (e) { console.error(e); }
  if (!renderer) return;
  const { Bundle, tube, ball, chain, move, size, rotZ } = T;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const mesh = (fill) => { const b = new Bundle(); fill(b); return renderer.mesh(b); };

  const put = (b, r, x, y, z, hex, sx = 1, sy = 1) => b.add(ball(r, 20, 14), chain(move(x, y, z), size(sx, sy, 1)), hex);
  // the tree is planted on its own hill, which runs down into the meadow behind
  const HILL = { w: 6.8, h: 4.5, d: 2.4, y: -4.28, z: -0.4 };
  const onHill = (x, z) => HILL.y + HILL.h * Math.sqrt(Math.max(0, 1 - (x / HILL.w) ** 2 - ((z - HILL.z) / HILL.d) ** 2));
  const ground = mesh((b) => {
    // a stretched ball with true shading (a scaled ball would shade wrongly)
    const dome = ball(1, 72, 36).map(([p, n]) => {
      const m = T.unit([n[0] / HILL.w, n[1] / HILL.h, n[2] / HILL.d]);
      return [[p[0] * HILL.w, p[1] * HILL.h, p[2] * HILL.d], m, m];
    });
    const hex = (from, to, t) => '#' + from.map((v, i) => Math.round(v + (to[i] - v) * t).toString(16).padStart(2, '0')).join('');
    b.add(dome, move(0, HILL.y, HILL.z), (wp) => hex([150, 213, 127], [111, 190, 105], Math.max(0, Math.min(1, (0.2 - wp[1]) / 2.4))));
    [[-3.1, 1.1, '#ffffff'], [-1.7, 1.5, '#ffd24d'], [-0.8, 1.1, '#f6a9c0'], [1.2, 1.4, '#ffffff'], [2.3, 0.9, '#f6a9c0'], [3.7, 0.8, '#ffd24d'], [-4.5, 0.5, '#ffd24d'], [4.9, 0.3, '#ffffff']]
      .forEach(([x, z, petal]) => {
        const y = onHill(x, z);
        b.add(tube(0.025, 0.025, 0.24, 6), move(x, y + 0.1, z), '#4a9663');
        put(b, 0.13, x, y + 0.25, z, petal, 1, 0.8);
      });
    // roots, so the trunk grips the ground
    [-1, 1].forEach((side) => put(b, 0.3, side * 0.5, 0.14, 0.25, '#9b6b46', 1.2, 0.45));
  });
  const trunk = mesh((b) => {
    b.add(tube(0.34, 0.55, 3, 20, false), move(0, 1.5, 0), '#a5744c');
    [[-0.7, 0.75], [0.7, -0.75]].forEach(([x, a]) => b.add(tube(0.14, 0.24, 1.7, 12), chain(move(x, 2.5, 0), rotZ(a)), '#9b6b46'));
  });
  // each clump of leaves is its own piece, so the crown can fill out one puff at a time
  const leaves = [[0, 4.4, 1, 1.15, '#7cc682'], [-0.7, 3.5, 0.9, 1.05, '#7cc682'], [0.8, 3.55, 0.9, 1.05, '#63b370'], [0, 4.5, 0, 1.75, '#63b370'],
    [-1.6, 4.1, 0.1, 1.2, '#4a9663'], [1.65, 4.15, 0.1, 1.2, '#4a9663'], [-0.95, 5.3, 0.4, 1.15, '#7cc682'], [1, 5.25, 0.3, 1.2, '#63b370'], [0, 5.9, -0.1, 1.05, '#7cc682'],
    [-1.3, 5.75, 1, 0.28, '#a8dd98'], [0.55, 6.5, 0.6, 0.22, '#a8dd98'], [-2.3, 4.6, 0.8, 0.24, '#a8dd98'], [2.2, 4.9, 0.7, 0.22, '#a8dd98']]
    .map(([x, y, z, r, hex]) => ({ at: [x, y, z], piece: mesh((b) => put(b, r, 0, 0, 0, hex)) }));
  // growth runs 0 to 1: trunk, then leaves, then the boxes one after another
  const part = (g, from, to) => Math.max(0, Math.min(1, (g - from) / (to - from)));
  const out = (t) => 1 - (1 - t) ** 3;
  const pop = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2; // overshoots a little, then settles
  const fruit = (g, i) => part(g, 0.58 + i * 0.03, 0.67 + i * 0.03);
  // a rounded box: a ball squeezed toward a cube
  const squeeze = (v, k) => T.unit(v).map((c) => Math.sign(c) * Math.pow(Math.abs(c), k));
  const cube = ball(1, 28, 20).map(([, n]) => {
    const p = n.map((c) => Math.sign(c) * Math.pow(Math.abs(c), 0.35) * 0.33);
    const m = T.unit(squeeze(n, 1.65));
    return [p, m, m];
  });
  const BOXES = Object.fromEntries([['blue', '#2f52bd'], ['yellow', '#ffd34e'], ['coral', '#ef8a6c']].map(([name, hex]) => [name, mesh((b) => {
    b.add(cube, T.identity(), hex);
    b.add(tube(0.025, 0.035, 0.22, 8), move(0, 0.42, 0), '#7a5236');
    b.add(ball(0.12, 10, 8), chain(move(0.15, 0.47, 0), rotZ(0.4), size(1.25, 0.55, 0.6)), '#a8dd98');
  })]));
  // reading order, top row first (mirrored for Hebrew)
  const SPOTS = [[-0.62, 5.95], [0.62, 5.95], [-1.85, 5.05], [-0.62, 5.05], [0.62, 5.05], [1.85, 5.05],
    [-1.85, 4.12], [-0.62, 4.12], [0.62, 4.12], [1.85, 4.12], [-0.9, 3.18], [0.9, 3.18]];
  const Z = 2.45, EYE = [0, 3.15, 16], FOV = 0.54;
  const ROOM_X = 1.8, ROOM_Y = 2; // the same numbers as the canvas size in world.css

  const cards = [...box.querySelectorAll('article')];
  const stand = document.createElement('div');
  stand.className = 'apple-stand';
  stand.append(canvas);
  const picks = cards.map((card, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.addEventListener('click', () => { touched = true; choose(i); });
    // keyboard users get the whole tree at once
    button.addEventListener('focus', () => { if (button.matches(':focus-visible')) forced = true; });
    stand.append(button);
    return button;
  });
  box.prepend(stand);
  box.classList.add('is-tree');
  // a tall track holds the tree still on screen while scrolling grows it
  const track = document.createElement('div');
  track.className = 'grow-track';
  box.before(track);
  track.append(box);
  const mark = document.createElement('span');
  mark.className = 'grow-mark';
  mark.id = box.id;
  box.removeAttribute('id');
  track.append(mark);
  const still = () => calm.matches || document.documentElement.classList.contains('paused');
  let grown = 0, forced = false;
  function target() {
    if (still() || forced) return 1;
    const top = track.getBoundingClientRect().top, pin = parseFloat(box.style.top) || 0;
    // start once the ground is on screen
    const from = Math.max(pin + 40, innerHeight - stand.offsetHeight), to = pin - (track.offsetHeight - box.offsetHeight) * 0.85;
    return part(from - top, 0, from - to);
  }
  function measure() {
    const pin = Math.max(84, (innerHeight - box.offsetHeight) / 2);
    box.style.top = pin + 'px';
    // links to #features land where the tree is fully grown (96 is the page's scroll padding)
    mark.style.top = Math.max(0, track.offsetHeight - box.offsetHeight - pin + 96) + 'px';
  }

  const rtl = () => document.documentElement.dir === 'rtl';
  const spot = (i) => { const [x, y] = SPOTS[i]; return [rtl() ? -x : x, y]; };
  // Add a clean 1/12 navigator and tap hint inside the active tree card so all 12 boxes are easy to discover.
  const nav = document.createElement('div');
  nav.className = 'why-nav';
  const stepper = document.createElement('span');
  stepper.dir = 'ltr';
  stepper.style.display = 'inline-flex';
  stepper.style.alignItems = 'center';
  stepper.style.gap = '10px';
  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'why-step';
  prevBtn.textContent = '←';
  const counter = document.createElement('span');
  counter.className = 'why-count';
  counter.dir = 'ltr';
  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'why-step';
  nextBtn.textContent = '→';
  const hint = document.createElement('span');
  hint.className = 'why-tip';
  stepper.append(prevBtn, counter, nextBtn);
  nav.append(stepper, hint);
  const syncNavText = () => {
    const he = document.documentElement.lang === 'he';
    prevBtn.setAttribute('aria-label', he ? 'הקודם' : 'Previous');
    nextBtn.setAttribute('aria-label', he ? 'הבא' : 'Next');
    hint.textContent = he ? 'לוחצים על קובייה בעץ' : 'Tap any box on the tree';
  };
  prevBtn.addEventListener('click', () => { touched = true; choose((now + cards.length - 1) % cards.length); });
  nextBtn.addEventListener('click', () => { touched = true; choose((now + 1) % cards.length); });

  let now = 0, touched = false, seen = false;
  function choose(i) {
    now = i;
    cards.forEach((card, n) => card.classList.toggle('on', n === i));
    picks.forEach((button, n) => button.setAttribute('aria-pressed', String(n === i)));
    counter.textContent = (i + 1) + ' / ' + cards.length;
    syncNavText();
    cards[i].append(nav);
    draw(performance.now());
  }
  function place() {
    const half = (EYE[2] - Z) * Math.tan(FOV / 2);
    picks.forEach((button, i) => {
      const [x, y] = spot(i);
      button.style.left = 50 + (x / half) * 50 + '%';
      button.style.top = 50 - ((y - EYE[1]) / half) * 50 + '%';
      button.setAttribute('aria-label', cards[i].querySelector('h3').textContent);
    });
  }
  function draw(time) {
    const wide = canvas.clientWidth;
    if (!wide) return;
    const px = Math.round(wide * Math.min(devicePixelRatio || 1, 1.75));
    if (canvas.width !== px) { canvas.width = px; canvas.height = Math.round((px * ROOM_Y) / ROOM_X); }
    const t = calm.matches ? 0 : time / 1000;
    const g = grown;
    // the same scroll turns the sky behind from day to sunset
    const evening = still() ? 0.35 : g;
    const sky = box.closest('section'), land = sky?.querySelector('#meadow');
    if (land) { land.dataset.dusk = evening.toFixed(3); sky.style.setProperty('--dusk', evening.toFixed(3)); }
    const list = [{ mesh: ground, model: T.identity(), line: 0.04 }];
    const up = out(part(g, 0, 0.34));
    if (up > 0.01) list.push({ mesh: trunk, model: size(0.35 + 0.65 * up, up, 0.35 + 0.65 * up), line: 0.04 });
    leaves.forEach(({ at: [x, y, z], piece }, i) => {
      const t = part(g, 0.22 + i * 0.022, 0.38 + i * 0.022);
      if (t <= 0.02) return;
      const k = out(t);
      list.push({ mesh: piece, model: chain(move(x * k, 3 + (y - 3) * k, z * k), size(pop(t))), line: 0.04 });
    });
    box.classList.toggle('growing', g < 0.6);
    cards.forEach((card, i) => {
      const kind = BOXES[['blue', 'yellow', 'coral'].find((c) => card.classList.contains(c))];
      const [x, y] = spot(i), on = i === now;
      const ripe = fruit(g, i);
      picks[i].style.pointerEvents = ripe > 0.5 ? '' : 'none';
      if (ripe <= 0.02) return;
      const bob = on && !calm.matches ? Math.abs(Math.sin(t * 3)) * 0.12 : 0;
      list.push({ mesh: kind, model: chain(move(x, y + bob, Z), rotZ(Math.sin(t * (on ? 5 : 1.4) + i) * (on ? 0.16 : 0.07) + (i % 2 ? 0.1 : -0.1)), T.rotY(0.28), T.rotX(0.16), size((on && g > 0.99 ? 1.3 : 1) * pop(ripe))), line: 0.035 });
    });
    // the canvas is bigger than the square the tree fills, leaving room for the hill
    const room = chain(move(0, 1 - 1 / ROOM_Y, 0), size(1 / ROOM_X, 1 / ROOM_Y, 1));
    renderer.draw(T.mul(room, T.mul(T.perspective(FOV, 1, 1, 60), T.lookAt(EYE, [0, EYE[1], 0]))), EYE, list, []);
  }
  // a change of language rewrites the titles: relabel and mirror the apples
  const relabel = new MutationObserver(() => { place(); syncNavText(); draw(performance.now()); });
  relabel.observe(document.documentElement, { attributes: true, attributeFilter: ['lang', 'dir'] });
  cards.forEach((card) => relabel.observe(card.querySelector('h3'), { childList: true, characterData: true, subtree: true }));
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; }).observe(box);
  addEventListener('resize', () => { measure(); draw(performance.now()); });
  new ResizeObserver(() => { measure(); draw(performance.now()); }).observe(box);
  let last = 0;
  (function frame(time) {
    requestAnimationFrame(frame);
    if (document.hidden) return;
    const goal = target(), moving = Math.abs(goal - grown) > 0.001;
    if (still() || !seen) { if (grown !== goal) { grown = goal; draw(time); } last = time; return; }
    // idle sway runs at 30 frames a second, growing at full rate
    if (!moving && time - last < 33) return;
    grown = moving ? grown + (goal - grown) * (1 - Math.exp(-Math.min(50, time - last) / 140)) : goal;
    last = time;
    draw(time);
  }(0));
  // until someone picks an apple, the tree shows them one by one
  setInterval(() => { if (seen && !touched && grown > 0.99 && !still() && !document.hidden) choose((now + 1) % cards.length); }, 4500);
  measure();
  grown = target();
  place();
  choose(0);
}());
