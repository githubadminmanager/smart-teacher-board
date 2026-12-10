// Small effects shared by the website pages (10 December 2026), ported from open-source UI libraries.
(function () {
  'use strict';
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Magnetic, ported from Motion Primitives (ibelick/motion-primitives, MIT): while the pointer is
  // on the button and within `range` px of its centre, it leans toward the pointer by
  // intensity × closeness, on the original's soft spring, and springs back when the pointer leaves.
  // The lean goes on a wrapper, so the button's own hover and press movement still work.
  const SPRING = { k: 26.7, c: 4.1, m: 0.2 };
  function magnetic(el, intensity = 0.6, range = 100) {
    const wrap = document.createElement('span');
    wrap.className = 'magnet';
    wrap.style.display = /^(block|flex|grid|table)$/.test(getComputedStyle(el).display) ? 'block' : 'inline-block';
    el.before(wrap);
    wrap.append(el);
    let hovered = false, tx = 0, ty = 0, x = 0, y = 0, vx = 0, vy = 0, raf = 0, last = 0;
    const frame = (now) => {
      const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
      last = now;
      vx += ((-SPRING.k * (x - tx) - SPRING.c * vx) / SPRING.m) * dt; x += vx * dt;
      vy += ((-SPRING.k * (y - ty) - SPRING.c * vy) / SPRING.m) * dt; y += vy * dt;
      wrap.style.transform = 'translate(' + x.toFixed(2) + 'px, ' + y.toFixed(2) + 'px)';
      const settled = Math.abs(x - tx) < 0.05 && Math.abs(y - ty) < 0.05 && Math.abs(vx) < 0.05 && Math.abs(vy) < 0.05;
      if (settled) { x = tx; y = ty; wrap.style.transform = tx || ty ? wrap.style.transform : ''; raf = 0; return; }
      raf = requestAnimationFrame(frame);
    };
    const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    wrap.addEventListener('mouseenter', () => { hovered = true; });
    wrap.addEventListener('mouseleave', () => { hovered = false; tx = ty = 0; go(); });
    document.addEventListener('mousemove', (e) => {
      if (!hovered) return;
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy);
      const s = d <= range ? 1 - d / range : 0;
      tx = dx * intensity * s; ty = dy * intensity * s;
      go();
    });
  }
  if (mouse && !still) document.querySelectorAll('[data-magnetic]').forEach((el) => magnetic(el, Number(el.dataset.magnetic) || 0.6));

  // A highlight that follows the mouse along a row or column of links, ported from the 21st.dev
  // "Floating Navbar with Morphing Pill Indicator". It slides to the nearest item, leans a little
  // toward the pointer, and goes back to `rest()` (or fades) when the mouse leaves the bar.
  // It is the bar that is listened to, not the items: the gaps between items must not drop it.
  function follow(bar, selector, { rest, skip } = {}) {
    if (!bar || !window.ResizeObserver) return () => {};
    const pill = document.createElement('span');
    pill.className = 'follow-pill';
    pill.setAttribute('aria-hidden', 'true');
    bar.prepend(pill);
    bar.classList.add('follows');
    let hover = null, px = null, py = null;
    const items = () => [...bar.querySelectorAll(selector)].filter((el) => el.offsetWidth);
    const clamp = (v, max) => Math.max(-max, Math.min(max, v));
    function place() {
      let on = hover || (rest && rest());
      if (on && (!on.offsetWidth || (skip && skip(on)))) on = null;
      for (const el of items()) el.classList.toggle('lit', el === on);
      const was = bar.classList.contains('has-pill');
      bar.classList.toggle('has-pill', !!on);
      if (!on) return;
      let dx = 0, dy = 0;
      if (on === hover && px !== null && !still) {
        const r = on.getBoundingClientRect();
        dx = clamp((px - r.left - r.width / 2) * 0.22, 12);
        dy = clamp((py - r.top - r.height / 2) * 0.22, 4);
      }
      // appearing from nothing: show it in place instead of sliding in from the last spot
      if (!was) pill.classList.add('jump');
      for (const [k, v] of [['x', on.offsetLeft + dx], ['y', on.offsetTop + dy], ['w', on.offsetWidth], ['h', on.offsetHeight]]) pill.style.setProperty('--' + k, v + 'px');
      if (!was) { void pill.offsetWidth; pill.classList.remove('jump'); }
    }
    const nearest = (x, y) => {
      let best = null, d = Infinity;
      for (const el of items()) {
        const r = el.getBoundingClientRect();
        const far = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
        if (far < d) { d = far; best = el; }
      }
      return best;
    };
    bar.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; px = e.clientX; py = e.clientY; hover = nearest(px, py); place(); });
    bar.addEventListener('pointerleave', () => { hover = px = py = null; place(); });
    bar.addEventListener('focusin', (e) => { if (e.target.matches(selector + ':focus-visible')) { hover = e.target; px = null; place(); } });
    bar.addEventListener('focusout', () => { hover = null; place(); });
    bar.addEventListener('click', () => requestAnimationFrame(place));
    new ResizeObserver(place).observe(bar);
    place();
    return place;
  }

  // the website menu: it rests on the page you are on, or on the section you are reading
  const nav = document.getElementById('nav-links');
  if (nav) {
    const links = [...nav.querySelectorAll('a')];
    const current = links.find((a) => a.hasAttribute('aria-current')) || null;
    let active = current;
    const place = follow(nav, 'a', { rest: () => active });
    const sections = links
      .filter((a) => a.hash.length > 1 && a.pathname === location.pathname)
      .map((a) => [a, document.getElementById(a.hash.slice(1))])
      .filter(([, el]) => el);
    if (sections.length && window.IntersectionObserver) {
      const watch = new IntersectionObserver((entries) => {
        const seen = entries.filter((e) => e.isIntersecting).sort((x, y) => y.intersectionRatio - x.intersectionRatio)[0];
        if (seen) { active = sections.find(([, el]) => el === seen.target)[0]; place(); }
      }, { rootMargin: '-35% 0px -55% 0px', threshold: [0, 0.25, 0.5, 1] });
      sections.forEach(([, el]) => watch.observe(el));
      // back at the top, no section is current
      window.addEventListener('scroll', () => { if (window.scrollY < 40 && active !== current) { active = current; place(); } }, { passive: true });
    }
  }
  follow(document.querySelector('.footer-links'), 'a, button');
  // student page tabs: the chosen tab already has its own highlight (watch.js), so skip it
  follow(document.querySelector('.side .tabs'), '[role="tab"]', { skip: (el) => el.getAttribute('aria-selected') === 'true' });

  // A soft light that follows the mouse over a card (idea from Magic UI's "Magic Card") and, on cards
  // with nothing to press, a small tilt toward it (idea from Motion Primitives' "Tilt" & Aceternity UI's 3D Card).
  function glow(card, tilt) {
    card.classList.add('glow');
    if (tilt && !still) card.classList.add('glow-tilt');
    card.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      card.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      if (tilt && !still && !document.documentElement.classList.contains('paused')) {
        card.style.transform = 'perspective(900px) rotateX(' + ((0.5 - y) * tilt).toFixed(2) + 'deg) rotateY(' + ((x - 0.5) * tilt).toFixed(2) + 'deg)';
      }
    });
    card.addEventListener('pointerleave', () => {
      const from = card.style.transform;
      if (!from) return;
      card.style.removeProperty('transform');
      if (card.animate) card.animate([{ transform: from }, { transform: 'perspective(900px)' }], { duration: 400, easing: 'cubic-bezier(.23, 1, .32, 1)' });
    });
  }
  if (mouse) {
    document.querySelectorAll('.chapter.side .card, .ready-card').forEach((el) => glow(el, 8));
    document.querySelectorAll('.whys .tile-card, .plan-card, .trust-item').forEach((el) => glow(el, 5));
    document.querySelectorAll('.join-grid .card, .endings .card, #join, .auth-shell, .dash-card').forEach((el) => glow(el, 0));
  }

  // Animated border gleam around primary join, pro-plan, and account cards (Magic UI Border Beam / Motion Primitives Border Trail).
  if (!still) {
    document.querySelectorAll('.join-card, #join, .plan-card.popular, .auth-shell').forEach((card) => {
      const beam = document.createElement('span');
      beam.className = 'border-beam';
      beam.setAttribute('aria-hidden', 'true');
      card.append(beam);
    });
  }

  // Top scroll progress ribbon on marketing and SaaS pages (Magic UI Scroll Progress, RTL-aware).
  if (document.body.classList.contains('home') || document.body.classList.contains('setup') || document.body.classList.contains('saas')) {
    const track = document.createElement('div');
    track.className = 'scroll-progress';
    track.setAttribute('aria-hidden', 'true');
    const bar = document.createElement('span');
    bar.className = 'scroll-bar';
    track.append(bar);
    document.body.prepend(track);
    let ticking = false;
    const sync = () => {
      ticking = false;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.max(0, Math.min(1, window.scrollY / max));
      bar.style.setProperty('--p', p.toFixed(4));
      track.classList.toggle('is-visible', window.scrollY > 14);
    };
    const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(sync); } };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue, { passive: true });
    sync();
  }
})();
