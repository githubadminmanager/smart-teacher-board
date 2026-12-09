(function (root) {
  'use strict';

  // The AI tutor's whiteboard. An answer may hold ```draw blocks: one command per
  // line on a grid 100 wide and 60 tall. The AI writes a few short lines instead of
  // making a picture, so drawing starts fast and goes stroke by stroke, with a
  // slightly shaky hand. Shapes can get a #name so later answers can erase them.
  const SIZES = { line: 4, arrow: 4, rect: 4, circle: 3, dot: 2 };
  const COLORS = { black: '#1f2d3a', blue: '#2563eb', red: '#dc2626', green: '#16a34a', orange: '#ea580c', purple: '#7c3aed' };
  const STEP = 0.3; // seconds between strokes
  const clamp = (v) => Math.min(100, Math.max(0, v));
  const nameOf = (s) => (/^#[\w-]{1,24}$/.test(s || '') ? s.slice(1).toLowerCase() : null);

  function parse(src) {
    const ops = [];
    let color = COLORS.black;
    for (const raw of String(src).split('\n').slice(0, 60)) {
      const p = raw.trim().split(/\s+/);
      const kind = (p[0] || '').toLowerCase();
      if (kind === 'color') { color = COLORS[(p[1] || '').toLowerCase()] || color; continue; }
      if (kind === 'clear') { ops.push({ kind }); continue; }
      if (kind === 'erase') { const id = nameOf(p[1]) || nameOf('#' + (p[1] || '')); if (id) ops.push({ kind, id }); continue; }
      const id = nameOf(p[p.length - 1]);
      if (id) p.pop();
      if (kind === 'text') {
        const x = Number(p[1]), y = Number(p[2]), words = p.slice(3).join(' ').slice(0, 60);
        if (p[1] && p[2] && isFinite(x) && isFinite(y) && words) ops.push({ kind, n: [clamp(x), clamp(y)], text: words, color, id });
        continue;
      }
      if (kind !== 'path' && !SIZES[kind]) continue;
      const n = p.slice(1).map(Number);
      if (n.some((v) => !isFinite(v))) continue;
      if (kind === 'path' ? n.length < 4 || n.length % 2 : n.length !== SIZES[kind]) continue;
      ops.push({ kind, n: n.slice(0, 40).map(clamp), color, id });
    }
    return ops;
  }

  // Splits an answer into text parts and drawing commands, in order.
  function split(answer) {
    const parts = [];
    const re = /```draw[^\n]*\n([\s\S]*?)(?:```|$)/g;
    let at = 0, m;
    while ((m = re.exec(answer))) {
      if (m.index > at) parts.push({ text: answer.slice(at, m.index) });
      const ops = parse(m[1]);
      if (ops.length) parts.push({ ops });
      at = re.lastIndex;
    }
    if (at < answer.length) parts.push({ text: answer.slice(at) });
    return parts.filter((x) => x.ops || x.text.trim());
  }

  // Same shake every time for the same stroke, so a drawing never jumps.
  function random(seed) {
    return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const f = (v) => Math.round(v * 100) / 100;
  function shakyLine(x1, y1, x2, y2, rnd) {
    const len = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / len, ny = (x2 - x1) / len;
    const k = Math.max(2, Math.min(8, Math.round(len / 6))), pts = [];
    for (let i = 0; i <= k; i++) {
      const t = i / k, wob = (i === 0 || i === k ? 0.25 : 0.45) * (rnd() - 0.5) * Math.min(1, len / 15);
      pts.push([x1 + (x2 - x1) * t + nx * wob, y1 + (y2 - y1) * t + ny * wob]);
    }
    return pts;
  }
  const toD = (pts, start) => pts.map((q, i) => (i || !start ? 'L' : 'M') + f(q[0]) + ' ' + f(q[1])).join(' ');
  function strokes(op, rnd) {
    const n = op.n;
    if (op.kind === 'line') return toD(shakyLine(n[0], n[1], n[2], n[3], rnd), true);
    if (op.kind === 'path') { let d = ''; for (let i = 2; i < n.length; i += 2) d += ' ' + toD(shakyLine(n[i - 2], n[i - 1], n[i], n[i + 1], rnd), i === 2); return d.trim(); }
    if (op.kind === 'rect') { const [x, y, w, h] = n; return strokes({ kind: 'path', n: [x, y, x + w, y, x + w, y + h, x, y + h, x, y] }, rnd); }
    if (op.kind === 'circle') {
      const [cx, cy, r] = n, a0 = rnd() * 6.28, pts = [];
      for (let i = 0; i <= 30; i++) { const a = a0 + (i / 30) * 6.6, rr = r * (1 + (rnd() - 0.5) * 0.06); pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]); }
      return toD(pts, true);
    }
    if (op.kind === 'arrow') {
      const a = Math.atan2(n[3] - n[1], n[2] - n[0]), h = 3;
      const wing = (t) => [n[2] - h * Math.cos(a + t), n[3] - h * Math.sin(a + t)];
      const w1 = wing(0.5), w2 = wing(-0.5);
      return toD(shakyLine(n[0], n[1], n[2], n[3], rnd), true) + ' ' + toD(shakyLine(w1[0], w1[1], n[2], n[3], rnd), true) + ' ' + toD(shakyLine(n[2], n[3], w2[0], w2[1], rnd), false);
    }
    return '';
  }

  // A whiteboard that stays between answers. apply() draws, erases and clears.
  function board(svg, doc) {
    const NS = 'http://www.w3.org/2000/svg';
    const named = new Map();
    let seed = 1;
    const vanish = (el, at) => {
      el.style.strokeDashoffset = '0';
      el.style.animation = 'sk-erase .3s ease-out ' + at + 's both';
      setTimeout(() => el.remove(), (at + 0.35) * 1000);
    };
    function apply(ops) {
      let i = 0;
      for (const op of ops) {
        const at = i++ * STEP;
        if (op.kind === 'clear') { for (const el of [...svg.children]) vanish(el, at); named.clear(); continue; }
        if (op.kind === 'erase') { const el = named.get(op.id); if (el) { vanish(el, at); named.delete(op.id); } continue; }
        const rnd = random(seed++);
        let el;
        if (op.kind === 'text') {
          el = doc.createElementNS(NS, 'text');
          el.setAttribute('x', op.n[0]); el.setAttribute('y', op.n[1]); el.setAttribute('font-size', 4.2);
          el.setAttribute('fill', op.color); el.setAttribute('class', 'sk-text');
          el.textContent = op.text;
        } else if (op.kind === 'dot') {
          el = doc.createElementNS(NS, 'circle');
          el.setAttribute('cx', op.n[0]); el.setAttribute('cy', op.n[1]); el.setAttribute('r', 1);
          el.setAttribute('fill', op.color); el.setAttribute('class', 'sk-text');
        } else {
          el = doc.createElementNS(NS, 'path');
          el.setAttribute('d', strokes(op, rnd)); el.setAttribute('stroke', op.color); el.setAttribute('fill', 'none');
          el.setAttribute('pathLength', '1'); el.setAttribute('class', 'sk-ink');
        }
        el.style.animationDelay = at + 's';
        if (op.id) { const old = named.get(op.id); if (old) vanish(old, at); named.set(op.id, el); }
        svg.append(el);
      }
      svg.setAttribute('aria-label', [...svg.querySelectorAll('text')].map((x) => x.textContent).join(', '));
    }
    function clear() { svg.replaceChildren(); named.clear(); }
    return { apply, clear };
  }

  root.Sketch = { parse, split, board, strokes, random };
})(typeof window !== 'undefined' ? window : this);
