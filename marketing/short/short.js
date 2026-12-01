// The vertical short, drawn on a 1080 x 1920 canvas. draw(time) is exact for any
// time, so single frames can be checked; record() plays it once with sound and
// returns the video. All artwork and sound effects are made here.
(() => {
const DATA = window.SHORT; // { lang, lines: [{id, who, show, audio, seconds, beeps}], planet }
const HE = DATA.lang === 'he';
const W = 1080, H = 1920;
const cv = document.getElementById('c'), g = cv.getContext('2d');
const FONT = '"Board Rounded", "Arial Rounded MT Bold", "Board Hebrew", Arial, sans-serif';
const HAND = '"Board Hand", "Bradley Hand", "Board Hebrew", Arial, sans-serif';
const INK = '#173247', YELLOW = '#ffd24d', RED = '#e4443a', BLUE = '#1f4fbf', PAPER = '#fbfcfc';
const T = (en, he) => (HE ? he : en);

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => 1 - Math.pow(1 - clamp(t), 3);
const back = (t) => { if (t <= 0) return 0; if (t >= 1) return 1; t -= 1; return 1 + t * t * (2.7 * t + 1.7); };
let seed = 1;
const rnd = (i) => { const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return x - Math.floor(x); };

/* ---------- timing: every scene lasts as long as its line ---------- */
let ctxA = null, master = null, planet = null;
const buffers = {}, envelopes = {};
const scenes = [];
let total = 0;
const GAP = { squint: 0.12, head: 0.12, erase: 0.25, home: 0.18, wish: 0.24, worry: 0.12, ad: 1.5, sick: 0.18 };
const LEAD = { squint: 0.12, head: 0.1, erase: 0.12, home: 0.16, wish: 0.24, worry: 0.18, ad: 0.38, sick: 0.65 };

async function load() {
  ctxA = new AudioContext();
  for (const line of DATA.lines) {
    const bytes = Uint8Array.from(atob(line.audio), (c) => c.charCodeAt(0));
    const buffer = await ctxA.decodeAudioData(bytes.buffer);
    buffers[line.id] = buffer;
    // how loud the voice is, 60 times a second: it opens the mouth
    const data = buffer.getChannelData(0), step = Math.floor(buffer.sampleRate / 60), env = [];
    let peak = 0.001;
    for (let i = 0; i < data.length; i += step) {
      let s = 0;
      for (let k = i; k < Math.min(data.length, i + step); k++) s += data[k] * data[k];
      const v = Math.sqrt(s / step);
      env.push(v);
      if (v > peak) peak = v;
    }
    envelopes[line.id] = { env: env.map((v) => v / peak), peak, rms: Math.sqrt(data.reduce((a, v) => a + v * v, 0) / data.length) };
  }
  planet = window.__OFFLINE_PLANET;
  if (!planet) {
    planet = new Image();
    planet.src = DATA.planet;
    await planet.decode();
  }
  let at = 0;
  for (const line of DATA.lines) {
    const lead = LEAD[line.id], speech = Math.min(buffers[line.id].duration, line.seconds + 0.15);
    const length = lead + speech + GAP[line.id];
    scenes.push({ ...line, start: at, lead, speech, length });
    at += length;
  }
  total = at;
}
const sceneAt = (t) => scenes.find((s) => t < s.start + s.length) || scenes[scenes.length - 1];
function loudness(s, local) {
  const at = (local - s.lead) * 60, i = Math.floor(at);
  const e = envelopes[s.id].env;
  if (i < 0 || i >= e.length) return 0;
  return (e[i] * 0.55 + (e[Math.max(0, i - 1)] || 0) * 0.3 + (e[Math.min(e.length - 1, i + 1)] || 0) * 0.15);
}
const beeping = (s, local) => s.beeps.some(([a, b]) => local - s.lead >= a - 0.03 && local - s.lead <= b + 0.05);

/* ---------- small drawing helpers ---------- */
function shape(fill, line = 10) { g.fillStyle = fill; g.fill(); if (line) { g.lineWidth = line; g.strokeStyle = INK; g.stroke(); } }
function box(x, y, w, h, r, fill, line = 10) { g.beginPath(); g.roundRect(x, y, w, h, r); shape(fill, line); }
function oval(x, y, rx, ry, fill, line = 10, rot = 0) { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); shape(fill, line); }
function stroke(points, width = 12, colour = INK) { g.beginPath(); points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineWidth = width; g.strokeStyle = colour; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); }
function words(text, x, y, px, { fill = '#fff', edge = INK, edgeW = px * 0.16, weight = 900, font = FONT, align = 'center', ltr = false } = {}) {
  if (!Number.isFinite(px) || px < 1) return;
  g.save();
  g.font = `${weight} ${px}px ${font}`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.direction = HE && !ltr ? 'rtl' : 'ltr';
  g.lineJoin = 'round';
  if (edgeW) { g.lineWidth = edgeW; g.strokeStyle = edge; g.strokeText(text, x, y); }
  g.fillStyle = fill;
  g.fillText(text, x, y);
  g.restore();
}
function wrap(text, px, max) {
  g.font = `900 ${px}px ${FONT}`;
  const out = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? line + ' ' + word : word;
    if (g.measureText(next).width > max && line) { out.push(line); line = word; } else line = next;
  }
  if (line) out.push(line);
  return out;
}

/* ---------- big captions: a few words at a time, the way shorts do it ---------- */
function captions(s, local) {
  const t = local - s.lead;
  if (t < 0 || t > s.speech + 0.15 || s.id === 'worry' || s.id === 'ad') return;
  // Hold complete phrases. Captions stay in their own safe area, outside the action.
  const tokens = s.show.replace(/▮+/g, '•••').split(' ');
  const chunks = [];
  let phrase = [];
  for (const token of tokens) {
    phrase.push(token);
    if (phrase.length >= 4 || phrase.join(' ').length >= 20 || /[?!…]$/.test(token)) {
      chunks.push(phrase.join(' ')); phrase = [];
    }
  }
  if (phrase.length) chunks.push(phrase.join(' '));
  const weight = c => Math.max(5, c.length);
  const letters = chunks.reduce((n, c) => n + weight(c), 0);
  let from = 0, shown = chunks[chunks.length - 1], since = 1;
  for (const chunk of chunks) {
    const span = s.speech * weight(chunk) / letters;
    if (t < from + span) { shown = chunk; since = t - from; break; }
    from += span;
  }
  const loud = /[A-Z]{3,}/.test(shown);
  const px = HE ? 80 : 82;
  const rows = wrap(shown, px, 880);
  const height = rows.length * px * 1.12 + 58;
  g.save();
  g.globalAlpha = clamp(since / 0.09);
  g.translate(W / 2, 1540 + (1 - ease(since / 0.18)) * 18);
  box(-480, -height / 2 + 8, 960, height, 36, 'rgba(23,50,71,.16)', 0);
  box(-480, -height / 2, 960, height, 36, INK, 0);
  rows.forEach((row, i) => words(row, 0, (i - (rows.length - 1) / 2) * px * 1.12, px,
    { fill: loud ? YELLOW : PAPER, edgeW: 0 }));
  g.restore();
}

/* ---------- the student ---------- */
// mood: squint | angry | panic | cry | happy
function kid(x, y, s, mood, mouth, t, { bleep = false, arms = 'down' } = {}) {
  const shake = (mood === 'angry' ? Math.sin(t * 9) * 3 : mood === 'cry' ? Math.sin(t * 5) * 2 : 0) * mouth;
  g.save();
  g.translate(x + shake, y + Math.sin(t * 2.8) * 4);
  g.scale(s, s);
  g.rotate(Math.sin(t * 2.2) * 0.009);
  const skin = mood === 'angry' ? '#f0a183' : mood === 'cry' ? '#f4b394' : '#f6c7a2';
  // hoodie
  g.beginPath(); g.moveTo(-260, 520); g.quadraticCurveTo(-240, 250, -80, 225); g.lineTo(80, 225); g.quadraticCurveTo(240, 250, 260, 520); g.closePath(); shape('#3a6fd8', 14);
  stroke([[-55, 245], [-42, 350]], 12, PAPER); stroke([[55, 245], [42, 350]], 12, PAPER);
  // Arms accelerate into a gesture, then settle. No instant swaps between poses.
  const gesture = ease((t - 0.08) / 0.4);
  for (const k of [-1, 1]) {
    let elbow = [225 * k, 400], hand = [240 * k, 465];
    if (arms === 'reach' && k === 1) { elbow = [290, 170]; hand = [350, -65]; }
    if (arms === 'head') { elbow = [330 * k, 180]; hand = [205 * k, -35]; }
    if (arms === 'up') {
      const wave = Math.sin(t * 5 + k) * 14;
      elbow = [310 * k, 190]; hand = [332 * k + wave, -55 + Math.sin(t * 5 + k) * 8];
    }
    const hx = lerp(240 * k, hand[0], gesture), hy = lerp(465, hand[1], gesture);
    const ex = lerp(225 * k, elbow[0], gesture), ey = lerp(400, elbow[1], gesture);
    stroke([[190 * k, 340], [ex, ey], [hx, hy]], 62, INK);
    stroke([[190 * k, 340], [ex, ey], [hx, hy]], 40, '#3a6fd8');
    oval(hx, hy, 42, 48, skin, 9);
    stroke([[hx - 15, hy + 4], [hx + 15, hy + 4]], 4, '#ce936f');
  }
  // neck, ears, head
  box(-46, 150, 92, 100, 30, skin);
  g.save();
  const headTilt = mood === 'squint' ? Math.sin(t * 1.6) * 0.045 : mood === 'sad' ? -0.055 + Math.sin(t * 1.4) * 0.014 : Math.sin(t * 2.5) * 0.025;
  g.translate(0, 180); g.rotate(headTilt); g.translate(0, -180);
  oval(-212, 5, 40, 52, skin); oval(212, 5, 40, 52, skin);
  oval(0, -10, 215, 222, skin, 14);
  // hair
  g.beginPath(); g.moveTo(-218, -20); g.bezierCurveTo(-250, -230, -90, -300, 40, -262); g.bezierCurveTo(190, -275, 255, -150, 218, -25);
  g.bezierCurveTo(170, -110, 130, -80, 100, -140); g.bezierCurveTo(40, -90, -20, -150, -70, -112); g.bezierCurveTo(-110, -145, -180, -110, -218, -20); g.closePath(); shape('#5a3a28', 12);
  const sweat = mood === 'panic';
  // A short blink, with a different phase for each shot.
  const blinkAt = (t + x * 0.001) % 3.7;
  const blink = blinkAt > 3.42 ? Math.sin(clamp((blinkAt - 3.42) / 0.22) * Math.PI) : 0;
  g.save(); g.scale(1, 1 - blink * 0.92);
  // eyes and eyebrows
  for (const k of [-1, 1]) {
    const ex = 82 * k, ey = -22;
    if (mood === 'squint') {
      stroke([[ex - 44, ey + 6 * k], [ex + 44, ey - 6 * k]], 15);
      oval(ex, ey + 13, 12, 7, INK, 0);
      stroke([[ex - 48 * k, ey - 62], [ex + 48 * k, ey - 28]], 17);
    } else if (mood === 'angry') {
      oval(ex, ey, 46, 40, '#fff', 9); oval(ex - 6 * k, ey + 8, 15, 17, INK, 0);
      stroke([[ex + 52 * k, ey - 94], [ex - 46 * k, ey - 38]], 24);
    } else if (mood === 'panic') {
      oval(ex, ey, 56, 62, '#fff', 9); oval(ex + Math.sin(t * 5 + k) * 6, ey - 3, 12, 14, INK, 0);
      stroke([[ex - 44, ey - 92], [ex + 44, ey - 106]], 15);
    } else if (mood === 'sad') {
      oval(ex, ey + 8, 34, 30, '#fff', 8); oval(ex, ey + 18, 15, 15, INK, 0); oval(ex + 6, ey + 12, 5, 5, '#fff', 0);
      stroke([[ex - 46 * k, ey - 76], [ex + 46 * k, ey - 40]], 15);
      stroke([[ex - 40, ey - 18], [ex + 40, ey - 18]], 14);
    } else if (mood === 'cry') {
      stroke([[ex - 46, ey - 14], [ex, ey + 12], [ex + 46, ey - 14]], 16);
      stroke([[ex + 50 * k, ey - 70], [ex - 46 * k, ey - 46]], 19);
      const flow = (t * 2.4) % 1;
      for (let d = 0; d < 3; d++) oval(ex + 22 * k, ey + 40 + ((flow + d / 3) % 1) * 190, 15, 24, '#7fd0f5', 6);
      box(ex + 6 * k - 14, ey + 14, 28, 130, 14, 'rgba(127,208,245,.8)', 0);
    } else {
      stroke([[ex - 40, ey + 8], [ex, ey - 26], [ex + 40, ey + 8]], 16);
      stroke([[ex - 40, ey - 70], [ex + 40, ey - 76]], 13);
    }
  }
  g.restore();
  oval(-132, 62, 34, 21, 'rgba(240,110,120,.55)', 0); oval(132, 62, 34, 21, 'rgba(240,110,120,.55)', 0);
  // mouth follows the voice
  const open = clamp(mouth * 1.25);
  if (mood === 'happy') {
    g.beginPath(); g.moveTo(-82, 82); g.quadraticCurveTo(0, 144 + open * 64, 82, 82); g.closePath(); shape('#8c2f39', 11);
  } else if (open < 0.1) {
    stroke(mood === 'sad' ? [[-52, 124], [0, 100], [52, 124]] : mood === 'squint' ? [[-55, 108], [-18, 96], [18, 112], [55, 98]] : [[-58, 118], [0, 98], [58, 118]], 14);
  } else {
    const wide = mood === 'angry' || mood === 'cry' ? 96 : 66, tall = 18 + open * (mood === 'squint' ? 48 : 88);
    oval(0, 112, wide * (0.75 + open * 0.25), tall, '#7d2630', 11);
    g.save(); g.beginPath(); g.ellipse(0, 112, wide * (0.75 + open * 0.25) - 8, tall - 8, 0, 0, Math.PI * 2); g.clip();
    box(-80, 112 - tall, 160, Math.min(30, tall * 0.45), 8, '#fff', 0); oval(0, 112 + tall * 0.8, wide * 0.55, tall * 0.45, '#e8737c', 0);
    g.restore();
  }
  if (sweat) for (let d = 0; d < 3; d++) { const f = (t * 1.7 + d / 3) % 1; oval(-175 + d * 175, -170 + f * 130, 13, 22, '#9fdcf8', 6); }
  // angry: round puffs of steam rise from the head. (No cross-shaped "anger
  // mark": drawn like that it can look like a hate symbol.)
  if (mood === 'angry') for (const k of [-1, 1]) for (let d = 0; d < 2; d++) {
    const f = (t * 1.5 + d / 2 + (k > 0 ? 0.25 : 0)) % 1;
    const size = (0.55 + f * 0.65) * clamp((1 - f) / 0.25) * clamp(f / 0.1);
    if (size <= 0.05) continue;
    g.save(); g.translate(k * (165 + f * 85), -225 - f * 120); g.scale(size, size);
    const puff = [[-30, 8, 30], [2, -14, 38], [34, 8, 28], [2, 18, 30]];
    for (const [px, py, r] of puff) oval(px, py, r, r, '#fff', 20);
    for (const [px, py, r] of puff) oval(px, py, r, r, '#fff', 0);
    g.restore();
  }
  // the bleep covers the mouth
  if (bleep) {
    g.save(); g.translate(0, 118); g.rotate(Math.sin(t * 12) * 0.035);
    box(-165, -62, 330, 124, 30, '#111', 10);
    words('@#$%!', 0, 4, 92, { fill: YELLOW, edgeW: 0, ltr: true });
    g.restore();
  }
  g.restore(); // head
  g.restore(); // character
}

/* ---------- places ---------- */
function room(top = '#bfe3e0', floor = '#d9b98c') {
  const wall = g.createLinearGradient(0, 0, W, 1400);
  wall.addColorStop(0, PAPER); wall.addColorStop(0.36, top); wall.addColorStop(1, top);
  g.fillStyle = wall; g.fillRect(-300, -300, W + 600, H + 600);
  g.fillStyle = floor; g.fillRect(-300, 1380, W + 600, 900);
  stroke([[-300, 1380], [W + 300, 1380]], 10);
  stroke([[-300, 1402], [W + 300, 1402]], 12, 'rgba(23,50,71,.09)');
}
function whiteboard(x, y, w, h, { blur = 0, wipe = 0 } = {}) {
  box(x - 22, y - 22, w + 44, h + 44, 28, '#cfd8de', 12);
  box(x, y, w, h, 12, PAPER, 6);
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  if (blur) g.filter = `blur(${blur}px)`;
  words(T('Algebra', 'אלגברה'), x + w / 2, y + h * 0.18, w * 0.1, { fill: BLUE, edgeW: 0, font: HAND });
  words('2x + 6 = 14', x + w / 2, y + h * 0.41, w * 0.092, { fill: INK, edgeW: 0, font: HAND, ltr: true });
  words('x = 4', x + w / 2, y + h * 0.58, w * 0.092, { fill: INK, edgeW: 0, font: HAND, ltr: true });
  words(T('Homework: page 42, 1–5', 'שיעורי בית: עמ׳ 42, שאלות 1–5'), x + w / 2, y + h * 0.81, w * (HE ? 0.052 : 0.066), { fill: '#c2453b', edgeW: 0, font: HAND });
  g.filter = 'none';
  if (wipe > 0) {
    const edge = x + w * wipe;
    g.fillStyle = PAPER; g.fillRect(x, y, edge - x, h);
    box(edge - 70, y + h * 0.5 + Math.sin(wipe * 30) * h * 0.28 - 70, 110, 150, 22, '#38424d', 9);
    oval(edge + 62, y + h * 0.5 + Math.sin(wipe * 30) * h * 0.28 + 8, 52, 60, '#d9a47c', 9);
  }
  g.restore();
}
function tallHead(x, y, t) { // the classmate who is in the way, seen from behind
  g.save(); g.translate(x + Math.sin(t * 2.4) * 65, y + (1 - ease(t / 0.35)) * 180); g.rotate(Math.sin(t * 2.4) * 0.018);
  box(-230, 190, 460, 700, 150, '#e4764f', 14);
  oval(-170, 20, 38, 52, '#d9a47c'); oval(170, 20, 38, 52, '#d9a47c');
  oval(0, 0, 175, 195, '#2b2430', 14);
  oval(-70, -165, 80, 70, '#2b2430', 12); oval(60, -185, 90, 80, '#2b2430', 12);
  g.restore();
}
function sticker(text, x, y, t, colour = YELLOW, px = 58, tilt = -0.04) {
  if (t <= 0) return;
  g.save();
  g.font = `900 ${px}px ${FONT}`;
  const natural = g.measureText(text).width;
  px = Math.min(px, px * 850 / Math.max(natural, 1));
  g.font = `900 ${px}px ${FONT}`;
  const w = g.measureText(text).width + 60;
  // Keep tilted labels inside the frame in both languages.
  x = clamp(x, w / 2 + 44, W - w / 2 - 44);
  const enter = ease(t / 0.28);
  g.translate(x, y + (1 - enter) * 28);
  g.rotate(tilt * enter); g.globalAlpha *= clamp(t / 0.1);
  g.scale(0.94 + 0.06 * enter, 0.94 + 0.06 * enter);
  box(-w / 2 + 3, -px * 0.8 + 9, w, px * 1.6, 26, INK, 0);
  box(-w / 2, -px * 0.8, w, px * 1.6, 26, colour, 9);
  words(text, 0, 4, px, { fill: INK, edgeW: 0 });
  g.restore();
}

function star(x, y, radius, turn = 0) {
  g.save(); g.translate(x, y); g.rotate(turn); g.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? radius * 0.43 : radius;
    if (i) g.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
    else g.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  g.closePath(); shape(YELLOW, Math.max(3, radius * 0.11)); g.restore();
}

function featureIcon(kind, x, y, scale) {
  g.save(); g.translate(x, y); g.scale(scale, scale);
  if (kind === 0) {
    box(-38, -36, 68, 80, 12, BLUE, 7);
    box(-22, -45, 68, 80, 12, YELLOW, 7);
    stroke([[-7, -16], [29, -16]], 6);
    stroke([[-7, 0], [19, 0]], 6);
  } else if (kind === 1) {
    box(-32, -42, 70, 88, 10, PAPER, 7);
    for (let i = 0; i < 3; i++) stroke([[-15, -15 + i * 20], [22, -15 + i * 20]], 6, BLUE);
    stroke([[27, 26], [53, -32]], 12, YELLOW);
  } else if (kind === 2) {
    oval(0, 0, 43, 43, '#fff', 7); oval(0, 0, 27, 27, RED, 0); oval(0, 0, 12, 12, PAPER, 0);
    stroke([[0, 0], [44, -44]], 7);
    stroke([[29, -44], [44, -44], [44, -29]], 7);
  } else {
    star(0, 0, 45, 0.12); star(40, -32, 16, -0.1);
  }
  g.restore();
}

/* ---------- the scenes ---------- */
const SCENES = {
  squint(s, u, mouth) {
    room();
    whiteboard(300, 300, 480, 330, { blur: 7 });
    const zoom = lerp(0.96, 1.12, ease((u - 0.35) / 0.7));
    g.save(); g.translate(W / 2, 1000); g.scale(zoom, zoom); g.translate(-W / 2, -1000);
    kid(W / 2, 1010, 1.28 + ease(u / 0.5) * 0.08, 'squint', mouth, u);
    g.restore();
    sticker(T('POV: you sit in the back row', 'POV: יושבים בשורה האחרונה'), W / 2, 190, u, '#fff', 54);
    for (let i = 0; i < 3; i++) words('?', 190 + i * 350, 520 + Math.sin(u * 5 + i * 2) * 28, 150 * back((u - 0.5 - i * 0.25) / 0.3), { fill: YELLOW });
  },
  head(s, u, mouth, bleep) {
    room('#f3c9b8');
    whiteboard(130, 330, 820, 560, { blur: 3 });
    tallHead(520, 620, u);
    kid(425 + Math.sin(u * 2.4) * 50 * ease((u - 0.2) / 0.4), 1210, 1.0, 'angry', mouth, u, { bleep, arms: 'up' });
    sticker(T('the tallest guy in class', 'הכי גבוה בכיתה'), 690, 260, u - 0.35, YELLOW, 52, 0.07);
    stroke([[690, 320], [610, 420]], 14); stroke([[606, 378], [608, 424], [652, 420]], 14);
  },
  erase(s, u, mouth) {
    room('#cfd3e8');
    const wipe = clamp((u - 0.15) / (s.length - 0.35));
    whiteboard(90, 300, 900, 640, { wipe });
    kid(300, 1240, 0.98 + wipe * 0.12, 'panic', mouth, u, { arms: 'reach' });
    sticker(T('SLOW MOTION', 'הילוך איטי'), 840, 190, u - 0.2, '#fff', 52, 0.08);
    sticker(T('copied: 0%', 'הועתק: 0%'), 270, 190, u - 0.5, '#fdeceb', 52, -0.07);
  },
  home(s, u, mouth, bleep) {
    g.fillStyle = '#1d2650'; g.fillRect(-300, -300, W + 600, H + 600);
    for (let i = 0; i < 26; i++) oval(rnd(i) * W, rnd(i + 40) * 560, 4, 4, '#fff', 0);
    oval(880, 230, 90, 90, '#fff2b8', 0); oval(838, 200, 78, 78, '#1d2650', 0);
    g.fillStyle = '#6b4b3b'; g.fillRect(-300, 1260, W + 600, 900); stroke([[-300, 1260], [W + 300, 1260]], 12);
    const rage = ease((u - s.lead - 1.1) / 0.7);
    kid(W / 2, 880, 1.18 + rage * 0.1, 'cry', mouth, u, { bleep, arms: rage > 0.5 ? 'up' : 'head' });
    // the empty notebook
    g.save(); g.translate(W / 2, 1290); g.rotate(-0.03);
    box(-330, -55, 660, 190, 18, '#fff', 11); stroke([[0, -55], [0, 135]], 9);
    for (let i = 0; i < 3; i++) { stroke([[-300, i * 44], [-30, i * 44]], 5, '#b8c7d8'); stroke([[30, i * 44], [300, i * 44]], 5, '#b8c7d8'); }
    words(T('HOMEWORK:', 'שיעורי בית:'), -165, -18, 40, { fill: INK, edgeW: 0 });
    words('???', 165, 40, 80, { fill: RED, edgeW: 0, ltr: true });
    g.restore();
    sticker(T('22:47', '22:47'), 190, 180, u, YELLOW, 60);
    if (beeping(s, u)) { g.fillStyle = 'rgba(228,68,58,.28)'; g.fillRect(-300, -300, W + 600, H + 600); }
    // every beep leaves a sticker behind
    s.beeps.forEach(([a], i) => { const since = u - s.lead - a; if (since > 0) sticker('@#$%!', [230, 850, 540][i % 3], [560, 640, 330][i % 3], since, '#111', 66, [-0.2, 0.17, -0.05][i % 3]), words('@#$%!', 0, 0, 1, { edgeW: 0, fill: 'rgba(0,0,0,0)' }); });
    s.beeps.forEach(([a], i) => { if (u - s.lead - a > 0.25) words('@#$%!', [230, 850, 540][i % 3], [560, 640, 330][i % 3], 66, { fill: YELLOW, edgeW: 0, ltr: true }); });
  },
  wish(s, u, mouth) { // the same sick day in bed, but now it is quiet
    room('#c9d0ea', '#c9a47c');
    box(650, 300, 320, 300, 24, '#bfe6f5', 12); stroke([[810, 300], [810, 600]], 10); stroke([[650, 450], [970, 450]], 10);
    oval(900, 370, 40, 40, YELLOW, 8);
    box(80, 300, 250, 120, 24, '#fff', 10);
    words('08:20', 205, 362, 64, { fill: INK, edgeW: 0, ltr: true });
    const near = 1 + ease(u / s.length) * 0.1;
    g.save(); g.translate(W / 2, 1000); g.scale(near, near); g.translate(-W / 2, -1000);
    box(70, 760, 130, 620, 40, '#8a5a3c', 12);
    box(150, 920, 560, 260, 90, '#fff', 12);
    kid(430, 940, 0.82, 'sad', mouth, u);
    g.save(); g.translate(430, 735); g.rotate(-0.12); box(-95, -38, 190, 76, 38, '#8fd0f0', 10); box(-22, -62, 44, 34, 12, '#3a6fd8', 8); g.restore();
    g.beginPath(); g.moveTo(110, 1180); g.quadraticCurveTo(430, 1090 + Math.sin(u * 1.4) * 6, 980, 1190); g.lineTo(980, 1400); g.lineTo(110, 1400); g.closePath(); shape('#3a6fd8', 14);
    stroke([[160, 1270], [940, 1280]], 12, '#8fb0ee');
    g.restore();
    // little wishing stars float up
    for (let i = 0; i < 5; i++) { const f = (u * 0.28 + i / 5) % 1; if (u > 0.6) star(640 + i * 75 + Math.sin(u * 2 + i) * 22, 900 - f * 520, 30 * Math.sin(f * Math.PI), f * 0.5); }
  },
  // The turn of the story: a sunrise bursts out of the sick room, and the
  // planet from the ad comes up to carry straight into it.
  worry(s, u) {
    const open = ease(u / 0.4);
    // what the wish left behind, until the burst covers it
    if (open < 1) SCENES.wish(s, Math.max(1, u + 3), 0);
    g.save();
    g.beginPath(); g.arc(430, 940, 40 + open * 2300, 0, Math.PI * 2); g.clip();
    g.fillStyle = '#8fd6d8'; g.fillRect(-300, -300, W + 600, H + 600);
    // slow sun rays
    g.save(); g.translate(W / 2, 1180); g.rotate(u * 0.045);
    for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.beginPath(); g.moveTo(0, 0); g.lineTo(2100, -190); g.lineTo(2100, 190); g.closePath(); g.fillStyle = 'rgba(255,255,255,.2)'; g.fill(); }
    g.restore();
    oval(W / 2, 1180, 330 + Math.sin(u * 3) * 12, 330 + Math.sin(u * 3) * 12, '#ffe38a', 0);
    // the kid looks up, and cheers up
    const up = ease((u - 0.12) / 0.6);
    kid(W / 2, 1180 + (1 - up) * 700, 1.08, u > s.lead + s.speech * 0.5 ? 'happy' : 'sad', 0, u, { arms: u > s.lead + s.speech * 0.5 ? 'up' : 'down' });
    // the words, as two big stickers
    const parts = T(['You don’t have to', 'wish anymore.'], ['כבר לא צריך', 'לאחל את זה.']);
    parts.forEach((text, i) => {
      const k = ease((u - s.lead - i * s.speech * 0.45 + 0.1) / 0.3);
      if (k <= 0) return;
      const px = i ? 118 : 88;
      g.save(); g.translate(W / 2, 360 + i * 235); g.rotate(i ? 0.035 : -0.03); g.scale(k, k);
      g.font = `900 ${px}px ${FONT}`;
      const wide = Math.min(980, g.measureText(text).width + 90);
      box(-wide / 2, -px * 0.78 + 16, wide, px * 1.6, 46, INK, 0);
      box(-wide / 2, -px * 0.78, wide, px * 1.6, 46, i ? YELLOW : PAPER, 12);
      words(text, 0, 6, Math.min(px, (px * (wide - 60)) / g.measureText(text).width), { fill: INK, edgeW: 0 });
      g.restore();
    });
    // the ad's world rises, so there is no hard cut
    const rise = ease((u - (s.length - 0.55)) / 0.55);
    if (rise > 0) {
      // a short drift and a fade, so no edge of the picture shows
      g.save(); g.globalAlpha = clamp(rise * 1.25); g.translate(0, (1 - rise) * 140); g.translate(W / 2, H / 2); g.scale(1.12 + (1 - rise) * 0.14, 1.12 + (1 - rise) * 0.14); g.translate(-W / 2, -H / 2);
      g.drawImage(planet, 0, 0, W, H);
      g.restore();
    }
    g.restore();
  },
  sick(s, u, mouth, bleep) {
    // the cut to the next day
    if (u < s.lead - 0.1) {
      g.fillStyle = '#111b2b'; g.fillRect(-300, -300, W + 600, H + 600);
      const k = back((u - 0.05) / 0.35);
      g.save(); g.translate(W / 2, H / 2 - 60); g.scale(k, k);
      words(T('THE NEXT DAY…', 'ביום למחרת…'), 0, 0, 112, { fill: YELLOW });
      g.restore();
      return;
    }
    const since = u - s.lead + 0.1;
    room('#d6dcf2', '#c9a47c');
    // a bright school morning outside, and he is not there
    box(650, 300, 320, 300, 24, '#bfe6f5', 12); stroke([[810, 300], [810, 600]], 10); stroke([[650, 450], [970, 450]], 10);
    oval(900, 370, 40, 40, YELLOW, 8);
    box(80, 300, 250, 120, 24, '#fff', 10);
    words('08:15', 205, 362, 64, { fill: INK, edgeW: 0, ltr: true });
    box(70, 760, 130, 620, 40, '#8a5a3c', 12);
    box(150, 920, 560, 260, 90, '#fff', 12);
    kid(430, 940, 0.82 + mouth * 0.03, since > s.speech * 0.55 ? 'cry' : 'sad', mouth, u, { bleep });
    // an ice pack on his head
    g.save(); g.translate(430, 735); g.rotate(-0.12 + Math.sin(u * 2.4) * 0.03);
    box(-95, -38, 190, 76, 38, '#8fd0f0', 10); box(-22, -62, 44, 34, 12, '#3a6fd8', 8);
    g.restore();
    // blanket and used tissues
    g.beginPath(); g.moveTo(110, 1180); g.quadraticCurveTo(430, 1090 + Math.sin(u * 2) * 8, 980, 1190); g.lineTo(980, 1400); g.lineTo(110, 1400); g.closePath(); shape('#3a6fd8', 14);
    stroke([[160, 1270], [940, 1280]], 12, '#8fb0ee');
    for (const [x, y, r] of [[820, 1180, 38], [880, 1230, 30], [780, 1250, 26], [190, 1440, 34], [260, 1470, 24]]) { oval(x, y, r, r * 0.75, '#fff', 8); stroke([[x - r * 0.4, y - 4], [x + r * 0.3, y + 6]], 4, '#b8c7d8'); }
    sticker(T('home sick', 'חולה בבית'), 310, 190, since - 0.1, '#fff', 66, -0.06);
    // what he cannot know
    ['?', '?', '?'].forEach((q, i) => words(q, 640 + i * 130, 720 + (i % 2) * 90 + Math.sin(u * 5 + i * 2) * 20, 130 * back((since - 0.9 - i * 0.3) / 0.3), { fill: YELLOW, ltr: true }));
    sticker(T('what did they do in class?', 'מה עשו היום בכיתה?'), W / 2, 535, since - 1.6, YELLOW, 56, 0.04);
  },
  ad(s, u, mouth) {
    const zoom = 1.035 - ease(u / 1.4) * 0.035;
    g.save(); g.translate(W / 2, H / 2); g.scale(zoom, zoom); g.translate(-W / 2, -H / 2);
    g.drawImage(planet, 0, 0, W, H);
    g.restore();
    // the name, in block letters like the website
    const names = T(['BOARD', 'HELPER'], ['עוזר', 'הלוח']);
    names.forEach((name, row) => {
      const letters = [...name], size = 148, gap = 12, wide = letters.length * (size + gap) - gap;
      letters.forEach((letter, i) => {
        const index = row * 6 + i, k = ease((u - 0.05 - index * 0.045) / 0.35);
        if (k <= 0) return;
        const slot = HE ? letters.length - 1 - i : i;
        const x = W / 2 - wide / 2 + slot * (size + gap) + size / 2, y = 200 + row * 190;
        g.save(); g.translate(x, y + (1 - k) * -90); g.rotate(((index * 47) % 11 - 5) * 0.014); g.scale(k, k);
        box(-size / 2, -size / 2 + 12, size, size * 1.08, 28, INK, 0);
        box(-size / 2, -size / 2, size, size * 1.08, 28, row ? YELLOW : PAPER, 10);
        words(letter, 0, 6, 112, { fill: INK, edgeW: 0 });
        g.restore();
      });
    });
    // when each feature is said (seconds into this scene)
    const cue = (i, spare) => s.lead + (s.cues && s.cues[i] != null ? s.cues[i] : spare);
    sticker(s.show, W / 2, 555, u - s.lead - 1.2, '#fff', HE ? 54 : 52, 0);
    // a laptop with the board, big and clear, until the features start
    const away = ease((u - (cue(0, 4.5) - 0.9)) / 0.45);
    const up = ease((u - 0.7) / 0.55);
    if (up > 0 && away < 1) {
      g.save(); g.translate(0, (1 - up) * 1100); g.globalAlpha = 1 - away;
      g.translate(W / 2, 1040); g.scale(1 - away * 0.5, 1 - away * 0.5); g.translate(-W / 2, -1040);
      box(150, 760, 780, 540, 36, '#cfd8de', 12);
      whiteboard(200, 812, 680, 430);
      box(80, 1300, 920, 56, 24, '#b9c6c9', 12);
      sticker(T('● LIVE on your screen', '● שידור חי על המסך שלך'), 540, 735, u - 1.5, '#e8f6ee', 48, -0.04);
      g.restore();
    }
    // one card for each thing it does
    const cards = [
      ['book', T('Finds your homework', 'מוצא את שיעורי הבית'), '', PAPER],
      ['notes', T('Save the lesson notes', 'שומרים את סיכום השיעור'), '', '#fff6d6'],
      ['target', T('Get ready for tests', 'מתכוננים למבחנים'), T('with your own ChatGPT', 'עם ה-ChatGPT שלך'), '#e8f6ee'],
      ['star', T('And so much more!', 'ועוד הרבה!'), T('bigger text, pause and copy', 'הגדלת כתב, עצירה והעתקה'), '#fde7e0']
    ];
    cards.forEach(([icon, title, small, colour], i) => {
      const k = ease((u - cue(i, 4.5 + i * 1.4) + 0.16) / 0.35);
      if (k <= 0) return;
      const y = 700 + i * 188, side = HE ? 1 : -1;
      g.save(); g.translate(W / 2 + (1 - Math.min(k, 1)) * 700 * side, y); g.scale(lerp(0.85, 1, k), lerp(0.85, 1, k)); g.rotate((i % 2 ? 1 : -1) * 0.012);
      box(-460, -64, 920, 150, 36, INK, 0);
      box(-460, -76, 920, 150, 36, colour, 10);
      featureIcon(i, 374 * side, -2, 0.85);
      const tx = 270 * side, align = HE ? 'right' : 'left';
      words(title, tx, small ? -24 : 2, 58, { fill: INK, edgeW: 0, align });
      if (small) words(small, tx, 36, 38, { fill: '#3d5568', edgeW: 0, weight: 700, align });
      g.restore();
    });
    const soon = u - cue(4, 10);
    sticker(T('COMING SOON', 'בקרוב'), 420, 1435, soon, YELLOW, 84, -0.05);
    kid(895, 1470, 0.4 * clamp(back((u - cue(3, 8.9)) / 0.4)), 'happy', mouth, u);
    // what must not be left out
    const note = T(['Your teacher has to use Board Helper. AI can make mistakes.', 'Pictures of the board are sent to ChatGPT to be read.', 'Test help uses your own ChatGPT (13+, under 18 ask a parent).'],
      ['המורה צריכים להשתמש בעוזר הלוח. AI יכול לטעות.', 'תמונות הלוח נשלחות ל-ChatGPT לקריאה.', 'לעזרה למבחנים צריך חשבון ChatGPT משלך (13+, מתחת ל-18 באישור הורה).']);
    box(60, 1545, 900, 150, 28, 'rgba(251,252,252,.97)', 6);
    note.forEach((row, i) => words(row, 510, 1578 + i * 42, 25, { fill: INK, edgeW: 0, weight: 700 }));
  }
};

function draw(t) {
  const s = sceneAt(t), u = t - s.start;
  const mouth = loudness(s, u), bleep = beeping(s, u);
  g.save();
  g.clearRect(0, 0, W, H);
  // A restrained push at the first reaction. Keep the camera still for dialogue.
  const cut = s.id === 'squint' ? 1 + 0.025 * (1 - ease(u / 0.4)) : 1;
  g.translate(W / 2, H / 2);
  g.scale(cut, cut);
  g.translate(-W / 2, -H / 2);
  SCENES[s.id](s, u, mouth, bleep);
  g.restore();
  captions(s, u);

}

/* ---------- sound ---------- */
function tone(freq, at, length, loud, { type = 'sine', slide = 0, rise = 0.01, flat = false } = {}) {
  const o = ctxA.createOscillator(), v = ctxA.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, at);
  if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, at + length);
  v.gain.setValueAtTime(0.0001, at);
  v.gain.exponentialRampToValueAtTime(loud, at + rise);
  if (flat) v.gain.setValueAtTime(loud, at + Math.max(rise, length - 0.015));
  v.gain.exponentialRampToValueAtTime(0.0001, at + length);
  o.connect(v); v.connect(master); o.start(at); o.stop(at + length + 0.05);
}
function hiss(at, length, loud, from, to) {
  const b = ctxA.createBuffer(1, Math.ceil(ctxA.sampleRate * length), ctxA.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const n = ctxA.createBufferSource(), f = ctxA.createBiquadFilter(), v = ctxA.createGain();
  n.buffer = b; f.type = 'bandpass'; f.Q.value = 1.1;
  f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + length);
  v.gain.setValueAtTime(0.0001, at); v.gain.exponentialRampToValueAtTime(loud, at + length * 0.3); v.gain.exponentialRampToValueAtTime(0.0001, at + length);
  n.connect(f); f.connect(v); v.connect(master); n.start(at);
}
const boom = (at) => { tone(120, at, 0.55, 0.75, { slide: 0.35 }); hiss(at, 0.12, 0.25, 900, 200); };

function schedule(t0) {
  for (const s of scenes) {
    const at = t0 + s.start, voiceAt = at + s.lead;
    const src = ctxA.createBufferSource(), v = ctxA.createGain();
    src.buffer = buffers[s.id];
    // every line at about the same loudness
    const level = clamp((s.id === 'wish' ? 0.12 : 0.14) / Math.max(0.02, envelopes[s.id].rms), 0.5, s.id === 'wish' ? 4.5 : 2.4);
    v.gain.setValueAtTime(level, voiceAt);
    for (const [a, b] of s.beeps) {
      // the stand-in word is silent, and a beep sits on top of it
      v.gain.setValueAtTime(level, voiceAt + a - 0.04);
      v.gain.linearRampToValueAtTime(0.0001, voiceAt + a - 0.01);
      v.gain.setValueAtTime(0.0001, voiceAt + b + 0.03);
      v.gain.linearRampToValueAtTime(level, voiceAt + b + 0.06);
      tone(1000, voiceAt + a - 0.03, b - a + 0.08, 0.28, { flat: true, rise: 0.008 });
    }
    src.connect(v); v.connect(master); src.start(voiceAt);
    if (s.id === 'squint') { boom(at + 0.9); tone(700, at + 0.02, 0.2, 0.18, { slide: 1.6 }); }
    if (s.id === 'head') { boom(at); hiss(at, 0.3, 0.3, 300, 2600); }
    if (s.id === 'erase') { hiss(at, 0.35, 0.3, 2600, 300); for (let i = 0; i < 7; i++) hiss(at + 0.25 + i * 0.32, 0.2, 0.16, 1200, 2400); tone(300, at + 0.2, s.length - 0.4, 0.09, { type: 'triangle', slide: 0.45, rise: 0.4 }); }
    if (s.id === 'home') { boom(at); [392, 369.99, 349.23, 329.63].forEach((f, i) => tone(f, at + 0.05 + i * 0.1, 0.16, 0.11, { type: 'triangle' })); }
    if (s.id === 'sick') { tone(180, at, 0.5, 0.16, { type: 'triangle', slide: 0.6 }); [523.25, 659.25, 783.99].forEach((f, i) => tone(f, at + 0.35 + i * 0.1, 0.35, 0.07)); hiss(at + 1.12, 0.16, 0.2, 700, 2600); }
    if (s.id === 'wish') { [329.63, 293.66, 261.63, 196].forEach((f, i) => tone(f, at + 0.1 + i * 0.75, 1.5, 0.055, { rise: 0.05 })); tone(1318.5, at + 0.9, 1.2, 0.04, { slide: 1.5, rise: 0.2 }); }
    if (s.id === 'worry') { hiss(at - 0.04, 0.2, 0.4, 3200, 120); tone(880, at + 0.4, 0.5, 0.07); }
    if (s.id === 'ad') {
      hiss(at, 0.6, 0.35, 300, 4200);
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, at + 0.12 + i * 0.08, 0.7, 0.14));
      const tune = [523.25, 783.99, 659.25, 880, 698.46, 1046.5, 783.99, 987.77];
      for (let i = 0; at + 0.7 + i * 0.28 < at + s.length - 0.5; i++) {
        tone(tune[i % tune.length], at + 0.7 + i * 0.28, 0.5, 0.045);
        if (i % 4 === 0) tone([130.81, 174.61, 196, 130.81][(i / 4) % 4], at + 0.7 + i * 0.28, 1.0, 0.1, { rise: 0.04 });
      }
      (s.cues || []).slice(0, 4).forEach((c, i) => { if (c != null) tone([523.25, 659.25, 783.99, 1046.5][i], at + s.lead + c - 0.08, 0.22, 0.2, { slide: 1.5 }); });
      if (s.cues && s.cues[4] != null) tone(1567.98, at + s.lead + s.cues[4], 0.8, 0.14);
    }
  }
}

window.prepare = async () => {
  await load();
  return { seconds: +total.toFixed(2), scenes: scenes.map((s) => ({ id: s.id, from: +s.start.toFixed(2), to: +(s.start + s.length).toFixed(2), beeps: s.beeps.length, voiceLevel: +envelopes[s.id].rms.toFixed(3) })) };
};
window.frame = (t) => { draw(t); return true; };
window.soundtrack = () => {
  master = ctxA.createGain();
  master.gain.value = 0.76;
  const compressor = ctxA.createDynamicsCompressor();
  compressor.threshold.value = -10;
  compressor.ratio.value = 8;
  master.connect(compressor);
  compressor.connect(ctxA.destination);
  schedule(0);
};
// A moment in the middle of each scene (and just after the first beep), for checking.
window.moments = () => scenes.map((s) => ({ id: s.id, t: s.start + (s.id === 'ad' ? s.length - 0.3 : s.beeps.length ? s.lead + (s.beeps[s.beeps.length - 1][0] + s.beeps[s.beeps.length - 1][1]) / 2 : s.length * 0.68) }));

window.record = async (type) => {
  await ctxA.resume();
  const out = ctxA.createMediaStreamDestination(), squash = ctxA.createDynamicsCompressor(), meter = ctxA.createAnalyser();
  master = ctxA.createGain(); master.gain.value = 0.76;
  squash.threshold.value = -10; squash.ratio.value = 8;
  master.connect(squash); squash.connect(out); squash.connect(meter);
  meter.fftSize = 2048;
  draw(0);
  const stream = new MediaStream([...cv.captureStream(30).getVideoTracks(), ...out.stream.getAudioTracks()]);
  const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 6000000, audioBitsPerSecond: 160000 });
  const chunks = [];
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise((r) => { recorder.onstop = r; });
  const t0 = ctxA.currentTime + 0.25;
  schedule(t0);
  recorder.start(500);
  let frames = 0, peak = 0;
  const buf = new Float32Array(2048);
  await new Promise((resolve) => {
    (function step() {
      const t = ctxA.currentTime - t0;
      draw(clamp(t, 0, total - 0.001));
      frames++;
      meter.getFloatTimeDomainData(buf);
      for (const v of buf) peak = Math.max(peak, Math.abs(v));
      if (t >= total) resolve(); else requestAnimationFrame(step);
    })();
  });
  recorder.stop();
  await done;
  const blob = new Blob(chunks, { type });
  window.__video = await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result.slice(f.result.indexOf('base64,') + 7)); f.readAsDataURL(blob); });
  return { bytes: blob.size, seconds: +total.toFixed(2), framesPerSecond: Math.round(frames / total), loudestPeak: +peak.toFixed(2), size: window.__video.length };
};
})();
