// Homepage motion. Everything here is decoration: the page is complete without
// it, and nothing moves when the visitor asks for reduced motion.
(function () {
  'use strict';
  const nav = document.querySelector('.nav-wrap');
  const shade = () => nav && nav.classList.toggle('is-scrolled', window.scrollY > 8);
  window.addEventListener('scroll', shade, { passive: true });
  shade();

  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (still.matches || !window.IntersectionObserver || !Element.prototype.animate) return;
  const root = document.documentElement;
  root.classList.add('motion');

  const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
  const EASE_IN_OUT = 'cubic-bezier(0.77, 0, 0.175, 1)';

  // Draws SVG lines one after another, like a marker. Returns when it ends (ms).
  function drawStrokes(paths, start, each, running) {
    let at = start;
    for (const path of paths) {
      path.setAttribute('pathLength', '1');
      path.style.strokeDasharray = '1 1';
      const long = Number(path.getAttribute('stroke-width')) < 3 ? each * 2.2 : each;
      // Hidden until its turn: a round line end would otherwise show as a dot.
      running.push(path.animate(
        [{ strokeDashoffset: 1, opacity: 0 }, { opacity: 1, offset: 0.05 }, { strokeDashoffset: 0, opacity: 1 }],
        { duration: long, delay: at, easing: EASE_IN_OUT, fill: 'backwards' }));
      at += long * 0.82;
    }
    return at;
  }

  // Splits a line of SVG text into letters (a space stays with the letter before it).
  function letters(text) {
    const parts = text.textContent.match(/\S\s*/g) || [];
    text.textContent = '';
    return parts.map((part) => {
      const span = document.createElementNS('http://www.w3.org/2000/svg', 'tspan');
      span.textContent = part;
      text.appendChild(span);
      return span;
    });
  }

  let paused = false;

  /* ---------- the board in the student screen writes itself ---------- */
  const board = document.querySelector('.marker-board');
  const pill = document.querySelector('.hw-pill');
  let syncBoard = () => {};
  if (board && pill) {
    const strokes = [...board.querySelectorAll('path')];
    const lines = [...board.querySelectorAll('text')];
    for (const line of lines) line.setAttribute('xml:space', 'preserve');
    const typed = lines.map(letters);
    let running = [], timer = 0, visible = false, playing = false;

    const clear = () => {
      clearTimeout(timer);
      for (const a of running) a.cancel();
      running = [];
      playing = false;
    };

    function write() {
      clear();
      playing = true;
      let at = drawStrokes(strokes, 500, 150, running) + 200;
      for (const line of typed) {
        for (const letter of line) {
          running.push(letter.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 90, delay: at, fill: 'backwards' }));
          at += 105;
        }
        at += 300;
      }
      // The homework arrives after the writing, as it does in class.
      running.push(pill.animate(
        [{ opacity: 0, transform: 'translateY(8px) scale(.95)' }, { opacity: 1, transform: 'none' }],
        { duration: 400, delay: at + 500, easing: EASE_OUT, fill: 'backwards' }));
      // Stay long enough to read, wipe, write again.
      timer = setTimeout(() => {
        running.push(...[board, pill].map((el) => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, easing: EASE_OUT, fill: 'forwards' })));
        timer = setTimeout(write, 500);
      }, at + 900 + 7000);
    }

    syncBoard = () => {
      if (visible && !document.hidden && !paused) { if (!playing) write(); }
      else if (playing) clear(); // off screen or paused: stop, leaving the finished board
    };
    new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; syncBoard(); }, { threshold: 0.2 }).observe(board);
    document.addEventListener('visibilitychange', () => syncBoard());
  }

  /* ---------- parts arrive every time they come into view, both ways ---------- */
  const groups = ['.hero-copy > *', '.hero-stage', '#join-class .head', '#join-class .action-card',
    '#features .head, #features .sub', '#features .feature', '#how .head, #how .sub', '#how .node',
    '.video-copy > *', '.video-frame', '.privacy'];
  const parts = [];
  for (const selector of groups) {
    document.querySelectorAll(selector).forEach((el, i) => {
      el.style.setProperty('--delay', (selector === '.hero-stage' ? 120 : i * 90) + 'ms');
      el.classList.add('reveal');
      parts.push(el);
    });
  }

  const drawings = new WeakMap();
  function show(el) {
    if (el.classList.contains('is-in')) return;
    el.classList.add('is-in', 'has-played');
    const lines = el.querySelectorAll('.mini-he-svg path');
    if (lines.length) {
      const running = [];
      drawStrokes([...lines], 500, 110, running);
      drawings.set(el, running);
    }
  }
  // Only once a part is completely out of sight, so nothing flickers at an edge.
  function hide(el, wentAbove) {
    if (!el.classList.contains('is-in')) return;
    el.style.setProperty('--from', wentAbove ? '-24px' : '24px');
    el.classList.remove('is-in', 'has-played');
    for (const a of drawings.get(el) || []) a.cancel();
  }

  const arriving = new IntersectionObserver((entries) => {
    for (const entry of entries) if (entry.isIntersecting) show(entry.target);
  }, { rootMargin: '-40px 0px -40px 0px' });
  const leaving = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) hide(entry.target, entry.boundingClientRect.top < 0);
    }
  });
  for (const el of parts) { arriving.observe(el); leaving.observe(el); }

  // A part reached with the keyboard must never stay invisible.
  document.addEventListener('focusin', (e) => { const el = e.target.closest('.reveal'); if (el) show(el); });
  window.addEventListener('beforeprint', () => parts.forEach(show));

  /* ---------- pause everything that keeps moving ---------- */
  const toggle = document.getElementById('motion-toggle');
  if (toggle) {
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      paused = !paused;
      root.classList.toggle('paused', paused);
      toggle.setAttribute('aria-pressed', String(paused));
      // door.js translates by this key, so the label stays right in both languages.
      toggle.dataset.t = paused ? 'motionPlay' : 'motionPause';
      const hebrew = root.lang === 'he';
      toggle.textContent = paused ? (hebrew ? 'הפעלת האנימציות' : 'Play animations') : (hebrew ? 'עצירת האנימציות' : 'Pause animations');
      syncBoard();
    });
  }

  still.addEventListener('change', () => { if (still.matches) window.location.reload(); });

  /* ---------- a wrong address shakes, so the message is noticed ---------- */
  const error = document.getElementById('error');
  const address = document.getElementById('address');
  const form = document.getElementById('watch');
  if (error && address && form) {
    // door.js runs first, so the message is already there when this runs.
    form.addEventListener('submit', () => {
      if (!error.textContent) return;
      address.animate(
        [0, -9, 8, -6, 4, 0].map((x) => ({ transform: 'translateX(' + x + 'px)' })),
        { duration: 320, easing: 'ease-in-out' });
    });
  }
})();
