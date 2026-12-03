// "Why I made it" as a 3D tree hung with boxes: the reasons on top, what the app
// does below. Tap a box to read its card. Without 3D the cards are simply listed.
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

  const tree = mesh((b) => {
    const put = (r, x, y, z, hex, sx = 1, sy = 1) => b.add(ball(r, 20, 14), chain(move(x, y, z), size(sx, sy, 1)), hex);
    put(2.2, 0, -0.08, -0.4, '#7fc474', 1.35, 0.22);
    b.add(tube(0.34, 0.55, 3, 20, false), move(0, 1.5, 0), '#a5744c');
    [[-0.7, 0.75], [0.7, -0.75]].forEach(([x, a]) => b.add(tube(0.14, 0.24, 1.7, 12), chain(move(x, 2.5, 0), rotZ(a)), '#9b6b46'));
    [[0, 4.5, 0, 1.75, '#63b370'], [-1.6, 4.1, 0.1, 1.2, '#4a9663'], [1.65, 4.15, 0.1, 1.2, '#4a9663'], [-0.95, 5.3, 0.4, 1.15, '#7cc682'],
      [1, 5.25, 0.3, 1.2, '#63b370'], [0, 5.9, -0.1, 1.05, '#7cc682'], [-0.7, 3.5, 0.9, 1.05, '#7cc682'], [0.8, 3.55, 0.9, 1.05, '#63b370'], [0, 4.4, 1, 1.15, '#7cc682']]
      .forEach(([x, y, z, r, hex]) => put(r, x, y, z, hex));
    [[-1.3, 5.75, 1, 0.28], [0.55, 6.5, 0.6, 0.22], [-2.3, 4.6, 0.8, 0.24], [2.2, 4.9, 0.7, 0.22]].forEach(([x, y, z, r]) => put(r, x, y, z, '#a8dd98'));
    [[-1.7, 0.1, '#ffffff'], [-1, -0.05, '#ffd24d'], [1.1, -0.02, '#f6a9c0'], [1.85, 0.12, '#ffffff']].forEach(([x, y, hex]) => put(0.16, x, y + 0.2, 0.9, hex, 1, 0.65));
  });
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
  const Z = 2.45, EYE = [0, 3.15, 16], FOV = 0.5;

  const cards = [...box.querySelectorAll('article')];
  const stand = document.createElement('div');
  stand.className = 'apple-stand';
  stand.append(canvas);
  const picks = cards.map((card, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.addEventListener('click', () => { touched = true; choose(i); });
    stand.append(button);
    return button;
  });
  box.prepend(stand);
  box.classList.add('is-tree');

  const rtl = () => document.documentElement.dir === 'rtl';
  const spot = (i) => { const [x, y] = SPOTS[i]; return [rtl() ? -x : x, y]; };
  let now = 0, touched = false, seen = false;
  function choose(i) {
    now = i;
    cards.forEach((card, n) => card.classList.toggle('on', n === i));
    picks.forEach((button, n) => button.setAttribute('aria-pressed', String(n === i)));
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
    if (canvas.width !== px) canvas.width = canvas.height = px;
    const t = calm.matches ? 0 : time / 1000;
    const list = [{ mesh: tree, model: T.identity(), line: 0.04 }];
    cards.forEach((card, i) => {
      const kind = BOXES[['blue', 'yellow', 'coral'].find((c) => card.classList.contains(c))];
      const [x, y] = spot(i), on = i === now;
      const bob = on && !calm.matches ? Math.abs(Math.sin(t * 3)) * 0.12 : 0;
      list.push({ mesh: kind, model: chain(move(x, y + bob, Z), rotZ(Math.sin(t * (on ? 5 : 1.4) + i) * (on ? 0.16 : 0.07) + (i % 2 ? 0.1 : -0.1)), T.rotY(0.28), T.rotX(0.16), size(on ? 1.3 : 1)), line: 0.035 });
    });
    renderer.draw(T.mul(T.perspective(FOV, 1, 1, 60), T.lookAt(EYE, [0, EYE[1], 0])), EYE, list, []);
  }
  // a change of language rewrites the titles: relabel and mirror the apples
  const relabel = new MutationObserver(() => { place(); draw(performance.now()); });
  relabel.observe(document.documentElement, { attributes: true, attributeFilter: ['lang', 'dir'] });
  cards.forEach((card) => relabel.observe(card.querySelector('h3'), { childList: true, characterData: true, subtree: true }));
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; }).observe(box);
  addEventListener('resize', () => draw(performance.now()));
  let last = 0;
  (function frame(time) {
    requestAnimationFrame(frame);
    if (!seen || document.hidden || calm.matches || time - last < 33) return;
    last = time;
    draw(time);
  }(0));
  // until someone picks an apple, the tree shows them one by one
  setInterval(() => { if (seen && !touched && !calm.matches && !document.hidden) choose((now + 1) % cards.length); }, 4500);
  place();
  choose(0);
}());
