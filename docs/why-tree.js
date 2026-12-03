// "Why I made it" as a 3D apple tree: each apple is one reason. The six cards stay
// in the page; without 3D they are simply listed.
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
  const apple = mesh((b) => {
    b.add(ball(0.36, 20, 14), size(1.06, 0.98, 1), '#ee5f50');
    b.add(ball(0.09, 10, 8), move(-0.14, 0.13, 0.31), '#ffb3a4');
    b.add(tube(0.03, 0.045, 0.24, 8), chain(move(0.02, 0.42, 0), rotZ(-0.25)), '#7a5236');
    b.add(ball(0.13, 10, 8), chain(move(0.2, 0.47, 0), rotZ(0.4), size(1.25, 0.55, 0.6)), '#8fd08c');
  });
  // reading order: top row, then bottom row (mirrored for Hebrew)
  const SPOTS = [[-1.55, 5.15], [0.05, 5.85], [1.6, 5.1], [-1.75, 3.75], [0.02, 4.35], [1.72, 3.7]];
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
      const [x, y] = spot(i), on = i === now;
      const bob = on && !calm.matches ? Math.abs(Math.sin(t * 3)) * 0.12 : 0;
      list.push({ mesh: apple, model: chain(move(x, y + bob, Z), rotZ(Math.sin(t * (on ? 5 : 1.4) + i) * (on ? 0.16 : 0.07)), size(on ? 1.45 : 1)), line: 0.035 });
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
