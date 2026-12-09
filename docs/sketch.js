(function (root) {
  'use strict';

  // An AI answer may hold a ```draw block: one shape per line on a grid 100 wide
  // and 60 tall. The AI writes a few short lines instead of making a picture, so
  // the drawing arrives fast and is drawn stroke by stroke, like a teacher's hand.
  const SIZES = { line: 4, arrow: 4, rect: 4, circle: 3, dot: 2 };
  const COLORS = { black: '#1f2d3a', blue: '#2563eb', red: '#dc2626', green: '#16a34a', orange: '#ea580c', purple: '#7c3aed' };
  const clamp = (v) => Math.min(100, Math.max(0, v));

  function parse(src) {
    const shapes = [];
    let color = COLORS.black;
    for (const raw of String(src).split('\n').slice(0, 60)) {
      const p = raw.trim().split(/\s+/);
      const kind = (p[0] || '').toLowerCase();
      if (kind === 'color') { color = COLORS[(p[1] || '').toLowerCase()] || color; continue; }
      if (kind === 'text') {
        const x = Number(p[1]), y = Number(p[2]), words = p.slice(3).join(' ').slice(0, 60);
        if (isFinite(x) && isFinite(y) && p[1] && p[2] && words) shapes.push({ kind, n: [clamp(x), clamp(y)], text: words, color });
        continue;
      }
      if (kind !== 'path' && !SIZES[kind]) continue;
      const n = p.slice(1).map(Number);
      if (n.some((v) => !isFinite(v))) continue;
      if (kind === 'path' ? n.length < 4 || n.length % 2 : n.length !== SIZES[kind]) continue;
      shapes.push({ kind, n: n.slice(0, 40).map(clamp), color });
    }
    return shapes;
  }

  // Splits an answer into text parts and drawings, in order.
  function split(answer) {
    const parts = [];
    const re = /```draw[^\n]*\n([\s\S]*?)(?:```|$)/g;
    let at = 0, m;
    while ((m = re.exec(answer))) {
      if (m.index > at) parts.push({ text: answer.slice(at, m.index) });
      const shapes = parse(m[1]);
      if (shapes.length) parts.push({ shapes });
      at = re.lastIndex;
    }
    if (at < answer.length) parts.push({ text: answer.slice(at) });
    return parts.filter((x) => x.shapes || x.text.trim());
  }

  function render(shapes, doc) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = doc.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 60');
    svg.setAttribute('class', 'sketch');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', shapes.filter((s) => s.text).map((s) => s.text).join(', ') || 'drawing');
    const add = (tag, attrs, i, s) => {
      const el = doc.createElementNS(NS, tag);
      for (const k in attrs) el.setAttribute(k, attrs[k]);
      el.setAttribute('class', tag === 'text' ? 'sk-text' : 'sk-ink');
      el.style.animationDelay = (i * 0.32) + 's';
      if (tag === 'text') el.setAttribute('fill', s.color);
      else { el.setAttribute('stroke', s.color); el.setAttribute('pathLength', '1'); }
      svg.append(el);
    };
    shapes.forEach((s, i) => {
      const n = s.n;
      if (s.kind === 'line') add('line', { x1: n[0], y1: n[1], x2: n[2], y2: n[3] }, i, s);
      if (s.kind === 'rect') add('rect', { x: n[0], y: n[1], width: n[2], height: n[3], fill: 'none' }, i, s);
      if (s.kind === 'circle') add('circle', { cx: n[0], cy: n[1], r: n[2], fill: 'none' }, i, s);
      if (s.kind === 'dot') add('circle', { cx: n[0], cy: n[1], r: 0.9, fill: s.color }, i, s);
      if (s.kind === 'path') add('polyline', { points: n.join(' '), fill: 'none' }, i, s);
      if (s.kind === 'text') { add('text', { x: n[0], y: n[1], 'font-size': 4 }, i, s); svg.lastChild.textContent = s.text; }
      if (s.kind === 'arrow') {
        const a = Math.atan2(n[3] - n[1], n[2] - n[0]), h = 3;
        const wing = (t) => (n[2] - h * Math.cos(a + t)) + ' ' + (n[3] - h * Math.sin(a + t));
        add('polyline', { points: n.join(' ') + ' ' + wing(0.5) + ' ' + n[2] + ' ' + n[3] + ' ' + wing(-0.5), fill: 'none' }, i, s);
      }
    });
    return svg;
  }

  root.Sketch = { parse, split, render };
})(typeof window !== 'undefined' ? window : this);
