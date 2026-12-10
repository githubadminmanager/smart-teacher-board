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
})();
