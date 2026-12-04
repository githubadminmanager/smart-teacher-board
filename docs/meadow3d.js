// The land behind the setup steps, the camera page, the student page and the
// website's tree, in real 3D, drawn with the same cartoon
// renderer as the trees: mountains, rolling hills, a windmill, a cottage, little
// woods, drifting clouds and a balloon. The flat drawing (scene.js) stays as the
// fallback when 3D is not available.
(function () {
  'use strict';
  const T = window.Toon;
  const land = document.getElementById('meadow');
  if (!T || !land) return;
  const { Bundle, tube, ball, box, roof, chain, move, size, rotX, rotY, rotZ, unit } = T;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const canvas = document.createElement('canvas');
  canvas.id = 'meadow3d';
  let renderer = null;
  try { renderer = T.createRenderer(canvas); } catch (e) { console.error(e); }
  if (!renderer) return;
  land.append(canvas);
  land.classList.add('is-3d');

  // a stretched ball with true shading (a scaled ball would shade wrongly)
  function dome(a, b, c, seg = 72, rings = 30) {
    return ball(1, seg, rings).map(([p, n]) => {
      const m = unit([n[0] / a, n[1] / b, n[2] / c]);
      return [[p[0] * a, p[1] * b, p[2] * c], m, m];
    });
  }

  const FOV = 0.5, TAN = Math.tan(FOV / 2), DROP = 0.1; // DROP puts the horizon a little low
  let W = 0, H = 0, still = null, mill = null, balloon = null, clouds = [], seed = 1;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  // Everything is placed by where it should appear (pixels) and how far away.
  const unitsPerPx = (d) => (2 * d * TAN) / H;
  const place = (x, y, d) => [(x - W / 2) * unitsPerPx(d), (1 - (2 * y) / H + DROP) * d * TAN, -d];

  const shade = (hex, f) => '#' + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f)).toString(16).padStart(2, '0')).join('');
  // rolling ground: each hill is [middle x, crest y, half width, half height] in pixels
  function hills(bundle, list, d, colours) {
    list.forEach(([x, y, hw, hh], i) => {
      const k = unitsPerPx(d), at = place(x, y + hh, d - i * 0.35), crest = at[1] + hh * k, tint = colours[i % colours.length];
      // sunny along the top, deeper lower down, so each hill reads as round
      bundle.add(dome(hw * k, hh * k, Math.min(hw * k * 0.5, 4.5)), move(...at), (wp) => {
        const down = Math.max(0, Math.min(1, (crest - wp[1]) / (150 * k)));
        return shade(tint, 1.09 - 0.25 * Math.pow(down, 0.7));
      });
    });
    const top = (x) => Math.min(H + 40, ...list.map(([cx, y, hw, hh]) => {
      const u = (x - cx) / hw;
      return Math.abs(u) < 1 ? y + hh - hh * Math.sqrt(1 - u * u) : H + 40;
    }));
    // how far away the grass is at a spot below the crest, so small things sit on it
    top.depth = (x, y) => Math.min(d, ...list.map(([cx, cy, hw, hh], i) => {
      const u = (x - cx) / hw, v = (cy + hh - y) / hh, in_ = 1 - u * u - v * v;
      return in_ > 0 ? d - i * 0.35 - Math.min(hw * unitsPerPx(d) * 0.5, 4.5) * Math.sqrt(in_) : d;
    })) - 0.3;
    return top;
  }
  // little clumps of grass scattered down a row of hills
  function tufts(b, top, gap, from, to, big, tint) {
    for (let x = gap * 0.3; x < W; x += gap * (0.6 + rnd() * 0.8)) {
      const y = top(x) + from + rnd() * (to - from);
      if (y > H) continue;
      const far = top.depth(x, y), k = unitsPerPx(far) * H * big, m = move(...place(x, y, far));
      [[-0.55, 0.7, 0.4], [0, 1.1, 0], [0.55, 0.75, -0.4]].forEach(([px, tall, lean]) => b.add(tube(0, 0.28, tall, 6), chain(m, size(k), move(px, tall / 2, 0), rotZ(lean)), tint));
    }
  }
  // s is the height in pixels
  function roundTree(b, x, y, d, s, leaf, light) {
    const k = unitsPerPx(d) * s, m = move(...place(x, y, d));
    b.add(tube(0.05, 0.08, 0.5, 8), chain(m, size(k), move(0, 0.22, 0)), '#9b6b46');
    [[0, 0.66, 0, 0.32, leaf], [-0.2, 0.52, 0.1, 0.21, leaf], [0.21, 0.55, 0.08, 0.2, light], [0.04, 0.86, 0.08, 0.19, light]]
      .forEach(([px, py, pz, r, c]) => b.add(ball(r, 12, 9), chain(m, size(k), move(px, py, pz)), c));
  }
  function pine(b, x, y, d, s, leaf) {
    const k = unitsPerPx(d) * s, m = move(...place(x, y, d));
    b.add(tube(0.05, 0.07, 0.24, 8), chain(m, size(k), move(0, 0.1, 0)), '#9b6b46');
    [[0.34, 0.31], [0.57, 0.25], [0.8, 0.19]].forEach(([py, r]) => b.add(tube(0, r, 0.38, 11), chain(m, size(k), move(0, py, 0)), leaf));
  }
  function bush(b, x, y, d, s) {
    const k = unitsPerPx(d) * s, m = move(...place(x, y, d));
    [[0, 0.3, 0, 0.5, '#5fae6c'], [-0.45, 0.18, 0.1, 0.35, '#78c47f'], [0.46, 0.2, 0.1, 0.36, '#6bbb75']]
      .forEach(([px, py, pz, r, c]) => b.add(ball(r, 12, 9), chain(m, size(k), move(px, py, pz)), c));
  }
  function flower(b, x, y, d, s, hex) {
    const k = unitsPerPx(d) * s, m = move(...place(x, y, d));
    b.add(tube(0.07, 0.07, 0.9, 6, false), chain(m, size(k), move(0, 0.45, 0)), '#4a9663');
    for (let i = 0; i < 5; i++) b.add(ball(0.24, 8, 6), chain(m, size(k), move(Math.cos(i * 1.257) * 0.28, 1 + Math.sin(i * 1.257) * 0.28, 0)), hex);
    b.add(ball(0.19, 8, 6), chain(m, size(k), move(0, 1, 0.18)), '#f0a93c');
  }
  // a rocky peak made of flat faces, with a ragged cap of snow
  function mountain(b, x, base, top, half, d, rock) {
    const k = unitsPerPx(d), high = (base - top) * k, wide = half * k, at = place(x, base, d), SIDES = 9;
    const apex = [at[0], at[1] + high, at[2]];
    const mix = (from, to, t) => from.map((v, j) => v + (to[j] - v) * t);
    const foot = [], snow = [];
    for (let i = 0; i < SIDES; i++) {
      const a = (i / SIDES) * Math.PI * 2 + 0.2, r = wide * (0.84 + rnd() * 0.3);
      foot.push([at[0] + Math.cos(a) * r, at[1] + (rnd() - 0.5) * high * 0.08, at[2] + Math.sin(a) * r * 0.55]);
      snow.push(mix(foot[i], apex, 0.66 + rnd() * 0.11)); // how far up this ridge the snow begins
    }
    const middle = [at[0], at[1] + high * 0.35, at[2]];
    const face = (list, hex) => {
      const [p, q, r] = list;
      const u = q.map((v, j) => v - p[j]), w = r.map((v, j) => v - p[j]);
      let n = unit([u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]);
      let order = list;
      if (n[0] * (p[0] - middle[0]) + n[1] * (p[1] - middle[1]) + n[2] * (p[2] - middle[2]) < 0) { n = n.map((v) => -v); order = [p, r, q]; }
      b.add(order.map((v) => [v, n, unit(v.map((c, j) => c - middle[j]))]), T.identity(), hex);
    };
    for (let i = 0; i < SIDES; i++) {
      const j = (i + 1) % SIDES, tone = i % 2 ? rock[0] : rock[1];
      // the snow runs down the middle of each face in a point
      const point = mix(mix(foot[i], foot[j], 0.5), apex, 0.53 + rnd() * 0.09);
      face([foot[i], foot[j], point], tone);
      face([foot[i], point, snow[i]], tone);
      face([point, foot[j], snow[j]], tone);
      face([snow[i], point, apex], '#fbfdff');
      face([point, snow[j], apex], '#fbfdff');
    }
  }
  // the cottage, s pixels wide
  function cottage(b, x, y, d, s) {
    const k = unitsPerPx(d) * s, m = chain(move(...place(x, y, d)), rotY(-0.5), size(k));
    const part = (shape, px, py, pz, hex) => b.add(shape, chain(m, move(px, py, pz)), hex);
    part(box(1, 0.66, 0.74), 0, 0.3, 0, '#fff1d6');
    part(roof(1.2, 0.48, 0.92), 0, 0.62, 0, '#ee7e63');
    part(box(0.13, 0.34, 0.13), 0.26, 0.94, -0.1, '#c9604c');
    part(box(0.22, 0.38, 0.05), -0.2, 0.16, 0.38, '#9b6b46');
    part(box(0.24, 0.22, 0.05), 0.22, 0.36, 0.38, '#8fd3e8');
    part(box(0.05, 0.22, 0.3), 0.5, 0.36, 0, '#8fd3e8');
  }
  // the windmill's tower, s pixels tall; its sails turn on their own
  function windmill(b, x, y, d, s) {
    const k = unitsPerPx(d) * s, m = chain(move(...place(x, y, d)), size(k));
    b.add(tube(0.14, 0.25, 0.8, 12), chain(m, move(0, 0.38, 0)), '#fff1d6');
    b.add(tube(0, 0.2, 0.24, 12), chain(m, move(0, 0.9, 0)), '#ee7e63');
    b.add(box(0.11, 0.2, 0.06), chain(m, move(0, 0.09, 0.23)), '#9b6b46');
    b.add(box(0.09, 0.09, 0.06), chain(m, move(0, 0.46, 0.2)), '#8fd3e8');
    const sails = new Bundle();
    for (let i = 0; i < 4; i++) {
      const turn = rotZ((i * Math.PI) / 2);
      sails.add(box(0.045, 0.62, 0.03), chain(turn, move(0, 0.31, 0)), '#9b6b46');
      sails.add(box(0.15, 0.44, 0.025), chain(turn, move(0.09, 0.38, 0)), '#f6bd5c');
    }
    sails.add(ball(0.07, 10, 8), move(0, 0, 0.03), '#ffffff');
    return { mesh: renderer.mesh(sails), at: chain(m, move(0, 0.74, 0.24)) };
  }
  function cloudMesh() {
    const b = new Bundle();
    [[0, 0, 0, 0.6], [-0.62, -0.12, 0, 0.42], [0.66, -0.1, 0, 0.46], [-0.24, 0.3, 0.05, 0.4], [0.32, 0.26, 0.05, 0.38], [-1.04, -0.24, 0, 0.26], [1.1, -0.22, 0, 0.28]]
      .forEach(([x, y, z, r]) => b.add(ball(r, 14, 10), chain(move(x, y, z), size(1, 0.82, 0.7)), '#ffffff'));
    return renderer.mesh(b);
  }
  function balloonMesh() {
    const b = new Bundle();
    const stripes = ['#ee7e63', '#ffd34e', '#4a6fd0', '#ffd34e'];
    // each wedge of the balloon gets one colour
    const skin = dome(0.62, 0.72, 0.62, 24, 16);
    for (let i = 0; i < skin.length; i += 6) {
      const wedge = Math.floor((i / 6) % 24 / 3);
      b.add(skin.slice(i, i + 6), move(0, 0.5, 0), stripes[wedge % 4]);
    }
    b.add(box(0.3, 0.22, 0.3), move(0, -0.62, 0), '#b27a4f');
    [-0.13, 0.13].forEach((x) => b.add(tube(0.012, 0.012, 0.4, 5, false), chain(move(x * 1.2, -0.36, 0.13), rotZ(x * 1.2)), '#7a5236'));
    return renderer.mesh(b);
  }
  // for the top step of the setup
  function rainbowMesh() {
    const b = new Bundle();
    ['#ef7f72', '#f7ae5e', '#ffd96a', '#8fd08c', '#7fc2ea', '#a99be0'].forEach((hex, band) => {
      const r = 1 - band * 0.045;
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * Math.PI;
        b.add(box((r * Math.PI) / 46, 0.047, 0.02), chain(move(Math.cos(a) * r, Math.sin(a) * r, 0), rotZ(a + Math.PI / 2)), hex);
      }
    });
    return renderer.mesh(b);
  }
  function sunMesh() {
    const b = new Bundle();
    b.add(ball(1, 28, 20), T.identity(), '#ffd34e');
    return renderer.mesh(b);
  }
  const CLOUD = cloudMesh(), BALLOON = balloonMesh(), RAINBOW = rainbowMesh(), SUN = sunMesh();
  // the setup climbs a step at a time; the website's tree turns day into sunset
  const inSetup = () => document.body.classList.contains('setup-mode');
  const step = () => (inSetup() ? window.Scene?.level() || 0 : 0);
  const dusk = () => (land.dataset.dusk === undefined ? null : Number(land.dataset.dusk));
  let climb = 0, evening = 0;

  // the free space beside the middle column, where there is something to see
  // (on the student page the column is the join card or the class; else the board)
  function beside() {
    const column = inSetup() ? document.getElementById('guide')
      : document.body.dataset.relay && document.querySelector('#join:not([hidden]), #screen:not([hidden])');
    const wide = column ? column.offsetWidth || window.innerWidth : Math.min(dusk() === null ? 852 : 980, window.innerWidth - 28);
    return Math.max(0, Math.round((window.innerWidth - wide) / 2));
  }
  let side = 0;

  function build() {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.6);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio);
    seed = 29;
    if (still) renderer.gl.deleteBuffer(still.buffer);
    if (mill) renderer.gl.deleteBuffer(mill.mesh.buffer);
    side = beside();
    const roomy = side >= 150;
    const b = new Bundle();

    // mountains, far away
    const peak = (u, top, half, base, d, rock) => mountain(b, u * W, H * base, H * top, Math.min(H * half, W * 0.3), d, rock);
    const NEAR = ['#6f9fae', '#8ab9c0'], FAR = ['#8bb9c6', '#a2ccd3'];
    peak(0.03, 0.43, 0.27, 0.8, 52, FAR);
    peak(0.2, 0.33, 0.31, 0.82, 45, NEAR);
    peak(0.37, 0.48, 0.24, 0.8, 53, FAR);
    peak(0.63, 0.45, 0.28, 0.8, 53, FAR);
    peak(0.8, 0.29, 0.34, 0.82, 45, NEAR);
    peak(0.98, 0.42, 0.26, 0.8, 52, FAR);

    // three rows of hills, nearer ones greener
    const farY = hills(b, [[W * 0.06, H * 0.63, W * 0.24, H * 0.34], [W * 0.33, H * 0.68, W * 0.22, H * 0.3], [W * 0.57, H * 0.655, W * 0.21, H * 0.32], [W * 0.78, H * 0.69, W * 0.2, H * 0.3], [W * 0.97, H * 0.61, W * 0.23, H * 0.37]], 34, ['#b7df97', '#a9d68e', '#c0e49f']);
    for (let i = 0; i < Math.round(W / 62); i++) {
      const x = (i + rnd() * 0.8) * 62, s = H * (0.036 + rnd() * 0.026);
      if (rnd() < 0.45) continue;
      if (rnd() < 0.6) pine(b, x, farY(x) + 8, 33, s, rnd() < 0.5 ? '#5fa679' : '#6fb586');
      else roundTree(b, x, farY(x) + 8, 33, s, '#78bd7c', '#92cd8e');
    }

    const midY = hills(b, [[W * 0.12, H * 0.755, W * 0.3, H * 0.3], [W * 0.86, H * 0.74, W * 0.32, H * 0.32], [W * 0.47, H * 0.8, W * 0.27, H * 0.26]], 24, ['#8fd07a', '#84c871', '#96d57f']);
    tufts(b, midY, 92, 22, 70, 0.011, '#6fb968');
    if (roomy) {
      // in a narrow margin the windmill is smaller and nearer the middle, clear of the tree
      // (the setup's trees stand further in, so there it moves up against the card)
      const narrow = side < 340, x = side * (narrow || inSetup() ? 0.85 : 0.8);
      mill = windmill(b, x, midY(x) + 6, 23, Math.min(H * 0.2, side * (inSetup() ? 0.3 : narrow ? 0.4 : 0.5)));
      const hx = W - side * (inSetup() ? 0.82 : 0.76);
      cottage(b, hx, midY(hx) + 14, 23, Math.min(H * 0.115, side * 0.34));
      pine(b, W - side * 0.99, midY(W - side * 0.99) + 14, 22.5, H * 0.1, '#4f9a6e');
      pine(b, side * 0.12, midY(side * 0.12) + 12, 23, H * 0.12, '#4f9a6e');
      pine(b, side * 0.22, midY(side * 0.22) + 22, 22.5, H * 0.085, '#5fa679');
      roundTree(b, W - side * 0.1, midY(W - side * 0.1) + 14, 23, H * 0.11, '#6ab474', '#86c885');
    } else {
      mill = null;
    }

    const nearY = hills(b, [[W * 0.04, H * 0.875, W * 0.44, H * 0.24], [W * 0.6, H * 0.915, W * 0.42, H * 0.22], [W * 1.02, H * 0.865, W * 0.36, H * 0.25]], 16, ['#6fbe69', '#66b463', '#74c26c']);
    for (let i = 0; i < Math.round(W / 46); i++) {
      const x = (i + rnd()) * 46, y = Math.min(H - 6, nearY(x) + 18 + rnd() * H * 0.07);
      const pick = rnd(), far = nearY.depth(x, y);
      if (pick < 0.2) bush(b, x, y, far, H * (0.016 + rnd() * 0.012));
      else if (pick < 0.72) flower(b, x, y, far, H * (0.011 + rnd() * 0.006), ['#ffffff', '#ffd34e', '#f6a9c0', '#ffffff'][Math.floor(rnd() * 4)]);
      else if (pick < 0.8) b.add(ball(1, 10, 8), chain(move(...place(x, y, far)), size(unitsPerPx(far) * H * 0.016, unitsPerPx(far) * H * 0.01, unitsPerPx(far) * H * 0.012)), '#cfd9d4');
    }
    tufts(b, nearY, 120, 40, 120, 0.012, '#57a558');
    still = renderer.mesh(b);

    // sky things: [where across, how high, how big, speed]
    clouds = [[0.07, 0.17, 0.052, 5], [0.31, 0.07, 0.036, 3], [0.7, 0.1, 0.04, 4], [0.9, 0.27, 0.047, 6]];
    balloon = roomy ? { x: side * 0.5, y: H * 0.31, s: Math.min(H * 0.075, side * 0.3) } : null;
  }

  function draw(clock) {
    const list = [];
    const D = 30;
    // climbing lifts the camera, so near hills sink faster than far mountains
    const rise = climb * 0.1 * 2 * 24 * TAN;
    const sky = move(0, rise, 0); // what stays put on screen while the camera climbs
    const at = (x, y, d) => chain(sky, move(...place(x, y, d)));
    if (dusk() !== null) {
      const u = document.documentElement.dir === 'rtl' ? 0.09 : 0.91;
      // nearer than the mountains (farther things fade to grey), so it stays above their slopes
      list.push({ mesh: SUN, model: chain(at(u * W, H * (0.14 + 0.25 * evening), 33), size(unitsPerPx(33) * H * 0.06)), line: 0.015 });
    }
    // high up: a sea of clouds comes up from below, then a rainbow
    if (climb > 1.5) {
      for (let i = 0; i < 9; i++) {
        const x = (i / 8) * W + Math.sin(clock * 0.3 + i) * 14, y = H * (1.42 - 0.13 * climb + (i % 2) * 0.05);
        list.push({ mesh: CLOUD, model: chain(at(x, y, 14 + (i % 3) * 0.6), size(unitsPerPx(14) * H * (0.11 + (i % 3) * 0.02))), line: 0.016 });
      }
    }
    if (climb > 3.05) list.push({ mesh: RAINBOW, model: chain(at(W / 2, H * 0.92, 40), size(unitsPerPx(40) * Math.min(W * 0.47, H * 0.8) * Math.min(1, climb - 3))), line: 0 });
    clouds.forEach(([u, v, s, speed], i) => {
      const span = W + 400, x = ((u * W + 200 + clock * speed) % span) - 200;
      list.push({ mesh: CLOUD, model: chain(at(x, v * H + Math.sin(clock * 0.4 + i) * 3, D + i), size(unitsPerPx(D + i) * s * H)), line: 0.022 });
    });
    if (balloon) {
      const bob = Math.sin(clock * 0.7) * 9, k = unitsPerPx(26) * balloon.s;
      // on the website the sun changes sides with the language, so the balloon does too
      const bx = dusk() !== null && document.documentElement.dir === 'rtl' ? W - balloon.x : balloon.x;
      list.push({ mesh: BALLOON, model: chain(move(...place(bx + Math.sin(clock * 0.23) * 14, balloon.y + bob, 26)), rotY(clock * 0.25), rotZ(Math.sin(clock * 0.7) * 0.04), size(k)), line: 0.025 });
    }
    list.push({ mesh: still, model: T.identity(), line: 0.024 });
    if (mill) list.push({ mesh: mill.mesh, model: chain(mill.at, rotZ(-clock * 0.7)), line: 0.016 });
    const lens = T.perspective(FOV, W / H, 1, 90);
    lens[9] = DROP;
    renderer.draw(T.mul(lens, T.lookAt([0, rise, 0], [0, rise, -1])), [0, rise, 0], list, []);
  }

  let onScreen = true;
  if (window.IntersectionObserver) new IntersectionObserver((e) => { onScreen = e[e.length - 1].isIntersecting; }).observe(land.parentElement === document.body ? document.body : land.parentElement);
  const seen = () => !document.hidden && onScreen;
  let clock = 0, last = 0, stale = true;
  window.addEventListener('resize', () => { stale = true; });
  function frame(now) {
    requestAnimationFrame(frame);
    if (!seen()) { last = now; return; }
    if (beside() !== side) stale = true;
    const wantClimb = step(), wantDusk = dusk() || 0;
    const moving = Math.abs(wantClimb - climb) > 0.002 || Math.abs(wantDusk - evening) > 0.002;
    // a quiet background: about twenty pictures a second leaves the laptop free
    if (!stale && !moving && (calm.matches || now - last < 48)) return;
    const ease = calm.matches ? 1 : 1 - Math.exp(-Math.min(64, now - last) / 380);
    climb += (wantClimb - climb) * ease;
    evening += (wantDusk - evening) * ease;
    clock += Math.min(0.1, (now - last) / 1000 || 0);
    last = now;
    if (stale) { build(); stale = false; }
    draw(clock);
  }
  requestAnimationFrame(frame);
  canvas.addEventListener('webglcontextlost', () => { land.classList.remove('is-3d'); canvas.remove(); });
}());
