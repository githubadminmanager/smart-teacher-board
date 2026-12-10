// "The last row" (השורה האחרונה): a small game on the website. You sit at the back of
// the class and must read the board before it is erased: it is blurry, heads move in
// the way, the teacher walks past it and the sun shines on it. Plain JS, no libraries.
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const sound = window.BHSound || null;
  const sfx = (name, arg) => { if (sound && sound[name]) sound[name](arg); };
  const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const INK = '#173247';
  const W = 800;
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    return list;
  }
  const store = {
    get(key) { try { return localStorage.getItem(key); } catch (e) { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* storage blocked */ } }
  };

  /* ---------- what the teacher writes ---------- */
  const SUBJECTS = ['מתמטיקה', 'אנגלית', 'היסטוריה', 'תנ״ך', 'מדעים', 'ספרות', 'לשון', 'גאוגרפיה', 'אזרחות', 'אמנות', 'פיזיקה', 'ביולוגיה', 'כימיה', 'מוזיקה'];
  const ITEMS = ['מחשבון', 'סרגל', 'מחוגה', 'אטלס', 'מילון', 'מספריים', 'צבעים', 'מחברת', 'דבק', 'מחק', 'מד זווית', 'טוש'];
  const TOPICS = ['שברים', 'משוואות', 'אחוזים', 'חזקות', 'זוויות', 'המהפכה הצרפתית', 'מערכת העיכול', 'פוטוסינתזה', 'מעגל המים', 'התא החי', 'שירה', 'קווי גובה'];
  const DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי'];
  const EXTRAS = ['בוקר טוב כיתה ח׳!', 'לא לשכוח לחתום על הטופס', 'מי שסיים: דף עבודה', 'שקט בבקשה'];
  // digits that look alike when the board is blurry
  const LOOK = { 0: '869', 1: '74', 2: '73', 3: '852', 4: '91', 5: '638', 6: '850', 7: '12', 8: '3609', 9: '480' };

  // Wrong answers that look like the right one: a look-alike digit, or two digits swapped.
  function nearText(s, count, ok) {
    const spots = [];
    for (let i = 0; i < s.length; i++) if (/\d/.test(s[i])) spots.push(i);
    const out = new Set();
    const fine = (v) => v !== s && !/(^|[^\d:])0\d/.test(v) && (!ok || ok(v));
    for (let guard = 0; out.size < count && guard < 300; guard++) {
      const a = s.split('');
      const roll = Math.random();
      if (roll < 0.25 && spots.length > 1) {
        const k = rnd(0, spots.length - 2), i = spots[k], j = spots[k + 1];
        [a[i], a[j]] = [a[j], a[i]];
      } else {
        const n = roll > 0.85 && spots.length > 1 ? 2 : 1;
        for (let c = 0; c < n; c++) { const i = pick(spots); a[i] = pick(LOOK[a[i]]); }
      }
      const v = a.join('');
      if (fine(v)) out.add(v);
    }
    // short numbers can run out of look-alikes: any other digit fills in
    for (let guard = 0; out.size < count && guard < 300; guard++) {
      const a = s.split('');
      a[pick(spots)] = String(rnd(0, 9));
      const v = a.join('');
      if (fine(v)) out.add(v);
    }
    return [...out].slice(0, count);
  }
  function nearWords(word, list, count = 3) {
    const others = shuffle(list.filter((w) => w !== word));
    others.sort((a, b) => Math.abs(a.length - word.length) - Math.abs(b.length - word.length));
    return shuffle(others.slice(0, count + 2)).slice(0, count);
  }
  const validDate = (v) => { const [d, m] = v.split('.').map(Number); return d >= 1 && d <= 31 && m >= 1 && m <= 12; };
  const validTime = (v) => { const [h, m] = v.split(':'); return +h >= 7 && +h <= 17 && m.length === 2 && +m <= 59; };

  const KINDS = {
    subject() {
      const s = pick(SUBJECTS);
      return { text: `מחר מבחן ב${s}`, q: 'באיזה מקצוע יש מבחן מחר?', answer: s, wrong: nearWords(s, SUBJECTS), color: 'red' };
    },
    bring() {
      const s = pick(ITEMS);
      return { text: `לשיעור הבא להביא ${s}`, q: 'מה צריך להביא לשיעור הבא?', answer: s, wrong: nearWords(s, ITEMS) };
    },
    page(lv) {
      const p = String(lv.r < 4 ? rnd(12, 98) : rnd(21, 289));
      return {
        text: `שיעורי בית: עמוד ${p}` + (lv.r >= 3 ? `, תרגיל ${rnd(1, 9)}` : ''),
        q: 'איזה עמוד בשיעורי הבית?', answer: p, wrong: nearText(p, 3),
        twin: () => `בכיתה פתרנו בעמוד ${nearText(p, 1)[0]}`
      };
    },
    exercises() {
      const s = `${rnd(1, 9)}, ${rnd(11, 19)}, ${rnd(21, 39)}`;
      return { text: `לפתור את תרגילים ${s}`, q: 'אילו תרגילים צריך לפתור?', answer: s, wrong: nearText(s, 3) };
    },
    date() {
      const s = `${rnd(2, 28)}.${rnd(1, 12)}`, subject = pick(SUBJECTS);
      return {
        text: `מבחן ב${subject} ב-${s}`, q: `באיזה תאריך המבחן ב${subject}?`, answer: s, wrong: nearText(s, 3, validDate), color: 'red',
        twin: () => `העבודה להגשה ב-${nearText(s, 1, validDate)[0]}`
      };
    },
    sum(lv) {
      let a, b, c, op;
      const kind = lv.r < 4 ? 0 : rnd(0, 2);
      if (kind === 0) { a = rnd(12, 59); b = rnd(11, 39); c = a + b; op = '+'; }
      else if (kind === 1) { a = rnd(3, 9); b = rnd(6, 12); c = a * b; op = '×'; }
      else { a = rnd(40, 99); b = rnd(11, 38); c = a - b; op = '−'; }
      const s = String(c);
      return { text: `${a} ${op} ${b} = ${c}`, dir: 'ltr', q: 'מה התוצאה שכתובה על הלוח?', answer: s, wrong: nearText(s, 3) };
    },
    time() {
      const s = `${rnd(9, 13)}:${pick(['05', '10', '15', '20', '25', '30', '35', '40', '45', '50'])}`;
      return {
        text: `ההפסקה נגמרת ב-${s}`, q: 'מתי נגמרת ההפסקה?', answer: s, wrong: nearText(s, 3, validTime),
        twin: () => `ההפסקה מתחילה ב-${nearText(s, 1, validTime)[0]}`
      };
    },
    room(lv) {
      const n = String(lv.r < 6 ? rnd(11, 49) : rnd(101, 248));
      return { text: `השיעור הבא בחדר ${n}`, q: 'באיזה חדר השיעור הבא?', answer: n, wrong: nearText(n, 3) };
    }
  };
  function poolFor(r) {
    if (r <= 2) return ['subject', 'bring', 'page'];
    if (r <= 4) return ['subject', 'bring', 'page', 'room', 'sum', 'date'];
    return ['page', 'room', 'sum', 'date', 'time', 'exercises', 'bring', 'subject'];
  }

  // How hard each round is.
  function level(r) {
    return {
      r,
      blur: Math.min(1.3 + 0.42 * (r - 1), 6.4),
      font: Math.max(30, 50 - 1.7 * (r - 1)),
      time: Math.max(3.4, 8 - 0.38 * (r - 1)),
      lines: r < 3 ? 2 : r < 7 ? 3 : 4,
      hands: r >= 2, walks: r >= 3, stand: r >= 4, plane: r >= 3, twins: r >= 6,
      glare: r >= 5 ? Math.min(0.62 + 0.05 * (r - 5), 0.92) : 0,
      speed: 90 + 10 * r,
      sway: Math.min(6 + r * 1.6, 24)
    };
  }
  const NEWS = {
    1: 'קראו את הלוח וענו על השאלה',
    2: '🙋 מצביעים בכיתה! זוזו כדי לראות',
    3: '🚶 המורה מתחילה להסתובב ליד הלוח',
    4: '🧍 מישהו קם מהכיסא…',
    5: '☀️ השמש מסנוורת! זוזו והבוהק יזוז',
    6: '🔢 מספרים דומים על הלוח. קראו בעיון',
    8: '⚡ הלוח נמחק מהר יותר',
    11: '🌫️ עכשיו באמת קשה לראות'
  };
  const PRAISE = ['יפה מאוד!', 'עין של נשר!', 'בול!', 'מעולה!', 'קראתם נכון!', 'אלופים!'];

  let lastKind = '';
  function makeBoard(lv) {
    let kind = pick(poolFor(lv.r));
    for (let i = 0; kind === lastKind && i < 5; i++) kind = pick(poolFor(lv.r));
    lastKind = kind;
    const item = KINDS[kind](lv);
    const body = [{ text: item.text, dir: item.dir || 'rtl', color: item.color || 'blue', target: true }];
    if (lv.twins && item.twin && Math.random() < 0.7) body.push({ text: item.twin(), color: 'ink' });
    const fillers = shuffle([{ text: `נושא: ${pick(TOPICS)}`, color: 'green' }, { text: pick(EXTRAS), color: 'ink' }]);
    const header = lv.r >= 2;
    while (body.length < lv.lines - (header ? 1 : 0) && fillers.length) body.push(fillers.pop());
    shuffle(body);
    item.lines = header ? [{ text: `יום ${pick(DAYS)}, ${rnd(1, 28)}.${rnd(1, 12)}`, color: 'ink', small: true }, ...body] : body;
    item.options = shuffle([item.answer, ...item.wrong]);
    item.dir = item.dir || 'rtl';
    return item;
  }

  /* ---------- drawings ---------- */
  const SKIN = ['#f6d3b3', '#e8b48c', '#c98d62', '#9a6643', '#6e4630'];
  const HAIR = ['#2b1d16', '#4a2f1f', '#6b4226', '#a8652c', '#d9b05b', '#1a1a1a', '#7a3b1b'];
  const SHIRT = ['#1f4fbf', '#f08a6c', '#ffd24d', '#8fd6d8', '#6b6cb8', '#6cbf7c', '#e86f9a', '#fbfcfc'];
  const CAPS = ['#1f4fbf', '#f08a6c', '#173247', '#6cbf7c', '#e86f9a'];
  const STYLES = ['short', 'short', 'ponytail', 'bun', 'curly', 'kippah', 'cap'];
  const S = `stroke="${INK}" stroke-width="4" stroke-linejoin="round"`;

  // A student seen from behind: shoulders, neck, ears and hair.
  function student() {
    const skin = pick(SKIN), hair = pick(HAIR), shirt = pick(SHIRT), extra = pick(CAPS), style = pick(STYLES);
    let head = `<circle cx="70" cy="58" r="36" fill="${hair}" ${S}/>`, top = '';
    if (style === 'curly') {
      const bumps = [];
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; bumps.push([(70 + Math.cos(a) * 30).toFixed(1), (56 + Math.sin(a) * 30).toFixed(1)]); }
      head = bumps.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="${hair}" stroke="${INK}" stroke-width="8"/>`).join('') +
        `<circle cx="70" cy="56" r="33" fill="${hair}"/>` + bumps.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="${hair}"/>`).join('');
    }
    if (style === 'ponytail') top = `<path d="M62 80 Q56 110 70 136 Q84 110 78 80 Z" fill="${hair}" ${S}/><rect x="60" y="74" width="20" height="10" rx="5" fill="${extra}" stroke="${INK}" stroke-width="3"/>`;
    if (style === 'bun') top = `<circle cx="70" cy="44" r="16" fill="${hair}" ${S}/>`;
    if (style === 'kippah') top = `<ellipse cx="70" cy="30" rx="22" ry="11" fill="${extra}" stroke="${INK}" stroke-width="3"/><path d="M53 30 Q70 23 87 30" stroke="#fff" stroke-width="2.5" fill="none" stroke-dasharray="4 4"/>`;
    if (style === 'cap') top = `<path d="M33 54 A37 37 0 0 1 107 54 Z" fill="${extra}" ${S}/><path d="M50 54 h40 v6 a20 11 0 0 1 -40 0 Z" fill="${extra}" ${S}/><path d="M62 54 a8 7 0 0 1 16 0" fill="${skin}" stroke="${INK}" stroke-width="3"/>`;
    return `<svg viewBox="0 0 140 170" overflow="visible" aria-hidden="true">
      <g class="g-arm"><path d="M110 132 L122 6" stroke="${INK}" stroke-width="27" stroke-linecap="round"/><path d="M110 132 L122 6" stroke="${shirt}" stroke-width="19" stroke-linecap="round"/><circle cx="123" cy="-4" r="13" fill="${skin}" stroke="${INK}" stroke-width="4"/></g>
      <path d="M6 172 C6 126 36 108 70 108 C104 108 134 126 134 172 Z" fill="${shirt}" ${S}/>
      <rect x="56" y="82" width="28" height="32" rx="9" fill="${skin}" ${S}/>
      <circle cx="35" cy="64" r="9" fill="${skin}" ${S}/><circle cx="105" cy="64" r="9" fill="${skin}" ${S}/>
      ${head}${top}
    </svg>`;
  }
  const TEACHER = `<svg viewBox="0 0 120 250" overflow="visible" aria-hidden="true">
    <rect x="42" y="192" width="14" height="48" rx="6" fill="#e8b48c" ${S}/><rect x="64" y="192" width="14" height="48" rx="6" fill="#e8b48c" ${S}/>
    <ellipse cx="47" cy="242" rx="13" ry="7" fill="${INK}"/><ellipse cx="73" cy="242" rx="13" ry="7" fill="${INK}"/>
    <path d="M30 148 L90 148 L100 202 L20 202 Z" fill="#1f4fbf" ${S}/>
    <path d="M36 94 L24 160" stroke="${INK}" stroke-width="20" stroke-linecap="round"/><path d="M36 94 L24 160" stroke="#f08a6c" stroke-width="12" stroke-linecap="round"/><circle cx="23" cy="164" r="8" fill="#e8b48c" ${S}/>
    <path d="M28 92 C28 80 42 72 60 72 C78 72 92 80 92 92 L94 154 L26 154 Z" fill="#f08a6c" ${S}/>
    <rect x="52" y="56" width="16" height="22" rx="6" fill="#e8b48c" ${S}/>
    <circle cx="60" cy="40" r="25" fill="#5b3b24" ${S}/><circle cx="60" cy="18" r="13" fill="#5b3b24" ${S}/>
    <g class="g-t-arm"><path d="M86 94 L106 26" stroke="${INK}" stroke-width="20" stroke-linecap="round"/><path d="M86 94 L106 26" stroke="#f08a6c" stroke-width="12" stroke-linecap="round"/><circle cx="108" cy="20" r="8" fill="#e8b48c" ${S}/><rect x="104" y="2" width="7" height="16" rx="2" fill="#1f4fbf" stroke="${INK}" stroke-width="2.5"/></g>
  </svg>`;
  const SCENE = `
    <div class="g-wall"></div>
    <div class="g-far" id="far">
      <div class="g-window"><svg viewBox="0 0 96 190" aria-hidden="true"><rect x="3" y="3" width="90" height="184" rx="8" fill="#bfe8f2" stroke="${INK}" stroke-width="5"/><circle cx="64" cy="42" r="18" fill="#ffd24d" stroke="${INK}" stroke-width="3"/><path d="M12 74 a9 9 0 0 1 16 -6 a11 11 0 0 1 20 4 a7 7 0 0 1 0 14 h-32 a6 6 0 0 1 -4 -12z" fill="#fff" stroke="${INK}" stroke-width="2.5"/><path d="M6 152 Q30 128 50 146 T90 138 V184 H6Z" fill="#7cc47c" stroke="${INK}" stroke-width="3"/><path d="M48 6 V186 M6 100 H90" stroke="${INK}" stroke-width="5"/></svg></div>
      <div class="g-poster"><svg viewBox="0 0 100 120" aria-hidden="true"><rect x="3" y="3" width="94" height="114" rx="8" fill="#d9a066" stroke="${INK}" stroke-width="4"/><g transform="rotate(-6 31 36)"><rect x="14" y="16" width="34" height="40" fill="#fff7c2" stroke="${INK}" stroke-width="2.5"/><path d="M19 28 H42 M19 36 H38 M19 44 H40" stroke="${INK}" stroke-width="2"/></g><g transform="rotate(5 70 36)"><rect x="54" y="20" width="32" height="32" fill="#c9ecff" stroke="${INK}" stroke-width="2.5"/><path d="M60 42 L68 30 L76 40 L80 34" stroke="${INK}" stroke-width="2" fill="none"/></g><rect x="22" y="66" width="56" height="40" fill="#ffd3c8" stroke="${INK}" stroke-width="2.5"/><path d="M30 78 H70 M30 86 H62 M30 94 H66" stroke="${INK}" stroke-width="2"/><circle cx="31" cy="16" r="3.5" fill="#e05050"/><circle cx="70" cy="20" r="3.5" fill="#1f4fbf"/><circle cx="50" cy="66" r="3.5" fill="#6cbf7c"/></svg></div>
      <div class="g-clock"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="#fff" stroke="${INK}" stroke-width="3.5"/><path d="M20 20 V10 M20 20 L27 23" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><line id="clock-hand" x1="20" y1="22" x2="20" y2="6" stroke="#e05050" stroke-width="1.6" stroke-linecap="round"/></svg></div>
      <div class="g-board">
        <div class="g-face" id="face">
          <div class="g-lines" id="lines"></div>
          <div class="g-glare" id="glare"></div>
          <div class="g-eraser" id="eraser"><i></i></div>
        </div>
        <div class="g-tray"><i></i><i></i><i></i></div>
      </div>
      <div class="g-teacher" id="teacher">${TEACHER}</div>
      <div class="g-plane" id="plane"><svg viewBox="0 0 60 30" aria-hidden="true"><path d="M2 16 L58 4 L30 28 Z" fill="#fff" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M58 4 L24 18 L30 28" fill="#dfe8e4" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/></svg></div>
    </div>
    <div class="g-row" id="row-far"></div>
    <div class="g-row" id="row-near"></div>
    <div class="g-desk"><svg viewBox="0 0 800 60" preserveAspectRatio="none" aria-hidden="true"><rect x="-10" y="10" width="820" height="60" fill="#d79b5f" stroke="${INK}" stroke-width="4"/><rect x="-10" y="12" width="820" height="8" fill="#e9b47a"/><g transform="rotate(-3 560 34)"><rect x="500" y="-4" width="150" height="58" rx="4" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M575 -4 V54 M512 12 H566 M512 24 H560 M584 12 H640 M584 24 H630 M584 36 H636" stroke="#9cc3e6" stroke-width="2"/></g><g transform="rotate(-12 210 30)"><rect x="150" y="22" width="110" height="12" rx="3" fill="#ffd24d" stroke="${INK}" stroke-width="3"/><path d="M260 22 L280 28 L260 34 Z" fill="#f6d3b3" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><rect x="140" y="22" width="12" height="12" rx="3" fill="#f08a6c" stroke="${INK}" stroke-width="3"/></g></svg></div>
    <div class="g-lids"><i></i><i></i></div>`;

  /* ---------- page parts ---------- */
  const box = $('box'), stage = $('stage'), play = $('play');
  stage.innerHTML = SCENE;
  const far = $('far'), face = $('face'), linesEl = $('lines'), glare = $('glare'), eraser = $('eraser');
  const teacherEl = $('teacher'), plane = $('plane'), clockHand = $('clock-hand');
  const rowFar = $('row-far'), rowNear = $('row-near');
  const optionsEl = $('options'), question = $('question'), toastEl = $('toast');
  const squintBtn = $('squint'), squintFill = $('squint-fill'), phoneBtn = $('phone'), pips = $('pips');
  const timerEl = $('timer'), timerFill = $('timer-fill');
  const pauseBtn = $('pause');

  // Parts drawn at screen size (not scaled with the classroom), so they stay readable on phones.
  const banner = document.createElement('div');
  banner.className = 'g-banner';
  banner.innerHTML = '<b></b><span></span>';
  const phoneView = document.createElement('div');
  phoneView.className = 'g-phone';
  phoneView.innerHTML = '<div class="g-phone-top"><span class="mark" aria-hidden="true"></span>עוזר הלוח</div><div class="g-phone-lines"></div>';
  box.append(banner, phoneView);
  const phoneLines = phoneView.querySelector('.g-phone-lines');

  function fit() { stage.style.transform = `scale(${box.clientWidth / W})`; }
  if (window.ResizeObserver) new ResizeObserver(fit).observe(box); else window.addEventListener('resize', fit);
  fit();

  /* ---------- the class ---------- */
  let heads = [];
  function seat() {
    heads = [];
    rowFar.textContent = '';
    rowNear.textContent = '';
    const place = (row, near, x) => {
      const el = document.createElement('div');
      el.className = near ? 'g-kid g-kid-near' : 'g-kid';
      el.innerHTML = student();
      row.append(el);
      heads.push({ el, near, x, phase: rand(0, 6), speed: rand(0.6, 1.2), sway: rand(0.5, 1), up: 0, standing: false, until: 0 });
    };
    for (let x = -30; x <= 880; x += rand(138, 162)) place(rowFar, false, x);
    for (let x = -70; x <= 900; x += rand(215, 245)) place(rowNear, true, x);
  }
  seat();

  /* ---------- game state ---------- */
  const state = {
    phase: 'title', t: 0, len: 0, paused: false,
    round: 0, lives: 3, score: 0, right: 0, streak: 0, bestStreak: 0,
    charges: 2, energy: 1, squinting: false, tired: false, phoneOn: false,
    lean: 0, leanTo: 0, keyLean: 0, item: null, events: [], reveals: []
  };
  let lv = level(1);
  let best = Number(store.get('bh-game-best')) || 0;
  const teacher = { x: 660, to: 660, wait: 0, walking: false, speed: 140 };
  const flight = { on: false, t: 0, dur: 1.8, y: 140, back: false };
  let glareSpot = { x: 120, y: 30 };

  /* ---------- heads-up display ---------- */
  const HEART = '<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 20.5C5 15 1 11 1 6.6A5.4 5.4 0 0 1 12 4a5.4 5.4 0 0 1 11 2.6C23 11 19 15 12 20.5Z" fill="#f05a5a" stroke="#173247" stroke-width="2.2" stroke-linejoin="round"/></svg>';
  const heartsEl = $('hearts');
  heartsEl.innerHTML = HEART + HEART + HEART;
  let shownScore = 0, scoreRaf = 0;
  function rollScore() {
    cancelAnimationFrame(scoreRaf);
    const from = shownScore, to = state.score, start = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - start) / 500);
      shownScore = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      $('score').textContent = shownScore.toLocaleString('he-IL');
      if (k < 1) scoreRaf = requestAnimationFrame(step);
    };
    scoreRaf = requestAnimationFrame(step);
  }
  function drawHud() {
    [...heartsEl.children].forEach((h, i) => h.classList.toggle('is-lost', i >= state.lives));
    heartsEl.setAttribute('aria-label', `${state.lives} לבבות`);
    $('round').textContent = String(Math.max(1, state.round));
    $('best').textContent = best.toLocaleString('he-IL');
    $('streak-chip').hidden = state.streak < 2;
    $('streak').textContent = `×${state.streak}`;
    pips.textContent = '';
    for (let i = 0; i < 3; i++) { const dot = document.createElement('i'); if (i < state.charges) dot.className = 'on'; pips.append(dot); }
    phoneBtn.setAttribute('aria-label', `עוזר הלוח, נשארו ${state.charges}`);
    const live = ['write', 'read'].includes(state.phase);
    phoneBtn.disabled = !live || state.charges < 1 || state.phoneOn;
    squintBtn.disabled = !live && state.phase !== 'erase';
    pauseBtn.disabled = ['title', 'over'].includes(state.phase);
  }
  let toastTimer = 0;
  function toast(text, kind, ms = 1500) {
    clearTimeout(toastTimer);
    toastEl.className = 'g-toast';
    toastEl.textContent = text;
    void toastEl.offsetWidth; // restart the pop
    toastEl.className = `g-toast is-on is-${kind}`;
    toastTimer = setTimeout(() => { toastEl.className = 'g-toast'; }, ms);
  }
  function showBanner(big, small, ms) {
    banner.querySelector('b').textContent = big;
    banner.querySelector('span').textContent = small;
    banner.classList.remove('is-on');
    clearTimeout(toastTimer);
    toastEl.className = 'g-toast';
    void banner.offsetWidth;
    banner.classList.add('is-on');
    setTimeout(() => banner.classList.remove('is-on'), ms);
  }

  /* ---------- the board ---------- */
  function setBlur() {
    const amount = state.phase === 'reveal' || state.phase === 'title' ? (state.phase === 'title' ? 1.6 : 0) : lv.blur * (state.squinting ? 0.36 : 1);
    linesEl.style.filter = amount > 0.05 ? `blur(${amount.toFixed(2)}px)` : 'none';
  }
  function drawLines(lines, size) {
    linesEl.textContent = '';
    linesEl.style.clipPath = '';
    linesEl.style.fontSize = `${size}px`;
    for (const line of lines) {
      const p = document.createElement('p');
      p.className = `g-line c-${line.color}${line.small ? ' g-line-small' : ''}${line.target ? ' g-line-target' : ''}`;
      p.dir = line.dir || 'rtl';
      p.textContent = line.text;
      p.style.rotate = `${rand(-1.6, 1.6).toFixed(2)}deg`;
      p.style.setProperty('--d', `${clamp(line.text.length * 0.032, 0.3, 0.85).toFixed(2)}s`);
      linesEl.append(p);
    }
    // shrink the writing until the longest line and all the lines fit on the board
    let widest = 0;
    for (const p of linesEl.children) widest = Math.max(widest, p.offsetWidth);
    const k = Math.min(1, (linesEl.clientWidth - 8) / widest, (linesEl.clientHeight - 4) / linesEl.scrollHeight);
    if (k < 1) linesEl.style.fontSize = `${(size * k).toFixed(1)}px`;
  }
  function idleBoard() {
    drawLines([{ text: 'בוקר טוב כיתה!', color: 'blue' }, { text: 'היום: קוראים מהשורה האחרונה', color: 'ink' }], 44);
    for (const p of linesEl.children) p.classList.add('is-on');
    glare.style.opacity = '0';
    setBlur();
  }

  /* ---------- answers ---------- */
  function drawOptions(list, dir) {
    optionsEl.textContent = '';
    for (let i = 0; i < 4; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'g-opt';
      b.innerHTML = '<span class="g-key" aria-hidden="true"></span><bdi></bdi>';
      b.querySelector('.g-key').textContent = String(i + 1);
      const text = list ? list[i] : '?';
      b.querySelector('bdi').textContent = text;
      b.querySelector('bdi').dir = dir || 'rtl';
      b.disabled = !list;
      if (list) b.addEventListener('click', () => answer(i));
      optionsEl.append(b);
    }
  }
  drawOptions(null);

  /* ---------- rounds ---------- */
  function setPhase(name, len = 0) { state.phase = name; state.t = 0; state.len = len; drawHud(); }
  function startGame() {
    Object.assign(state, { round: 0, lives: 3, score: 0, right: 0, streak: 0, bestStreak: 0, charges: 2, energy: 1, tired: false });
    shownScore = 0;
    $('score').textContent = '0';
    $('start').hidden = true;
    $('over').hidden = true;
    play.classList.remove('has-screen');
    seat();
    sfx('begin');
    nextRound();
  }
  function nextRound() {
    state.round += 1;
    lv = level(state.round);
    state.item = makeBoard(lv);
    stage.classList.remove('is-reveal');
    linesEl.textContent = '';
    linesEl.style.clipPath = '';
    eraser.classList.remove('is-on');
    phoneView.classList.remove('is-on');
    state.phoneOn = false;
    question.textContent = ' ';
    drawOptions(null);
    const news = NEWS[state.round] || (state.round % 5 === 0 ? 'עדיין פה? כל הכבוד!' : '');
    showBanner(`סיבוב ${state.round}`, news, news ? 1900 : 1100);
    setPhase('intro', news ? 2 : 1.1);
    timerFill.style.transform = 'scaleX(1)';
    sfx('arrive', state.round);
  }
  function beginWrite() {
    const item = state.item;
    banner.classList.remove('is-on');
    drawLines(item.lines, lv.font);
    glare.style.opacity = String(lv.glare);
    glareSpot = { x: rand(-40, 260), y: rand(-10, 60) };
    setBlur();
    question.textContent = item.q;
    drawOptions(item.options, item.dir);
    teacher.to = 660;
    teacherEl.classList.add('is-writing');
    // the lines appear one after another, written right to left (sums left to right)
    let at = 0.15;
    state.reveals = [...linesEl.children].map((p) => {
      const start = at;
      at += parseFloat(p.style.getPropertyValue('--d')) + 0.12;
      return { p, start };
    });
    setPhase('write', at + 0.1);
  }
  function beginRead() {
    teacherEl.classList.remove('is-writing');
    teacher.to = lv.walks ? rand(220, 580) : 730;
    teacher.wait = 0;
    state.events = plan();
    timerEl.classList.remove('is-low');
    setPhase('read', lv.time);
  }
  function plan() {
    const events = [], T = lv.time;
    if (lv.hands) for (let i = 0, n = Math.random() < 0.5 ? 1 : 2; i < n; i++) events.push({ at: rand(0, T * 0.7), dur: rand(1.2, 2.4), kind: 'hand' });
    if (lv.stand && Math.random() < 0.75) events.push({ at: rand(0.2, T * 0.55), dur: rand(1.3, 2.3), kind: 'stand' });
    if (lv.plane && Math.random() < 0.35) events.push({ at: rand(0, T * 0.5), kind: 'plane' });
    if (lv.r >= 5 && Math.random() < 0.45) events.push({ at: rand(0.3, T * 0.5), dur: rand(1, 1.6), kind: 'block' });
    return events;
  }
  function runEvents() {
    for (const ev of state.events) {
      if (ev.done || state.t < ev.at) continue;
      ev.done = true;
      if (ev.kind === 'hand') {
        const kid = pick(heads.filter((h) => !h.near && !h.hand));
        if (kid) { kid.hand = true; kid.el.classList.add('hand-up'); kid.handUntil = state.t + ev.dur; }
      } else if (ev.kind === 'stand') {
        const kid = pick(heads.filter((h) => h.near && h.x > 120 && h.x < 640));
        if (kid) { kid.standing = true; kid.until = state.t + ev.dur; }
      } else if (ev.kind === 'plane' && !calm()) {
        Object.assign(flight, { on: true, t: 0, dur: rand(1.5, 2.2), y: rand(90, 190), back: Math.random() < 0.5 });
      } else if (ev.kind === 'block') {
        teacher.to = 400 + rand(-70, 70);
        teacher.wait = ev.dur;
      }
    }
    for (const h of heads) {
      if (h.hand && state.t > h.handUntil) { h.hand = false; h.el.classList.remove('hand-up'); }
      if (h.standing && state.t > h.until) h.standing = false;
    }
  }
  function calmClass() {
    for (const h of heads) { h.hand = false; h.standing = false; h.el.classList.remove('hand-up'); }
  }
  function beginErase() {
    sfx('whoosh');
    eraser.classList.add('is-on');
    setPhase('erase', 0.75);
  }
  function beginMemory() {
    eraser.classList.remove('is-on');
    linesEl.style.clipPath = 'inset(0 100% 0 0)';
    if (state.phoneOn) phoneView.classList.remove('is-on');
    toast('נמחק! עכשיו מהזיכרון 🧠', 'info', 1800);
    setPhase('memory');
  }

  function answer(i) {
    if (!['write', 'read', 'erase', 'memory'].includes(state.phase) || state.paused) return;
    const item = state.item, buttons = [...optionsEl.children];
    if (!buttons[i]) return;
    const right = item.options[i] === item.answer;
    const memory = state.phase === 'erase' || state.phase === 'memory';
    const left = state.phase === 'read' ? 1 - state.t / state.len : state.phase === 'write' ? 1 : 0;
    buttons.forEach((b, k) => {
      b.disabled = true;
      if (item.options[k] === item.answer) b.classList.add('is-right');
    });
    if (!right) buttons[i].classList.add('is-wrong');
    if (right) {
      state.right += 1;
      state.streak += 1;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
      let points = memory ? 50 : 100 + Math.round(100 * left);
      if (state.phoneOn) points = Math.round(points / 2);
      points = Math.round(points * (1 + Math.min(state.streak - 1, 8) * 0.25) / 5) * 5;
      state.score += points;
      rollScore();
      sfx('pop', true);
      let note = `${memory ? 'מהזיכרון!' : pick(PRAISE)} +${points}`;
      if (state.right % 5 === 0 && state.charges < 3) { state.charges += 1; note += ' · 📱 +1'; }
      toast(note, 'good');
    } else {
      state.lives -= 1;
      state.streak = 0;
      sfx('pop', false);
      toast(`אוי! היה כתוב: ${item.answer}`, 'bad', 2200);
      if (!calm()) { box.classList.remove('g-shake'); void box.offsetWidth; box.classList.add('g-shake'); }
      const lost = heartsEl.children[state.lives];
      if (lost) lost.classList.add('is-breaking');
    }
    reveal(right);
  }
  function reveal(right) {
    setSquint(false);
    eraser.classList.remove('is-on');
    linesEl.style.clipPath = '';
    for (const p of linesEl.children) p.classList.add('is-on');
    stage.classList.add('is-reveal');
    calmClass();
    flight.on = false;
    teacherEl.classList.remove('is-writing');
    phoneView.classList.remove('is-on');
    setPhase('reveal', right ? 1.7 : state.lives > 0 ? 2.5 : 2.6);
    setBlur();
  }
  function gameOver() {
    const newBest = state.score > best;
    if (newBest) { best = state.score; store.set('bh-game-best', String(best)); }
    setPhase('over');
    $('over-title').textContent = rank(state.right);
    $('final').textContent = state.score.toLocaleString('he-IL');
    $('newbest').hidden = !newBest || state.score === 0;
    $('st-rounds').textContent = String(state.round);
    $('st-right').textContent = String(state.right);
    $('st-streak').textContent = String(state.bestStreak);
    $('copy').textContent = 'העתקת התוצאה';
    $('over').hidden = false;
    play.classList.add('has-screen');
    drawHud();
    question.textContent = ' ';
    drawOptions(null);
    if (newBest && state.score > 0) confetti();
    $('again').focus({ preventScroll: true });
  }
  function rank(right) {
    if (right >= 20) return 'רואים דרך קירות 🦸';
    if (right >= 14) return 'עין של נשר 🦅';
    if (right >= 9) return 'עיניים של חתול 🐱';
    if (right >= 5) return 'קוראים מהשורה האחרונה 📚';
    if (right >= 2) return 'מתחילים לראות משהו 👀';
    return 'איפה הלוח? 🔍';
  }
  function confetti() {
    if (calm()) return;
    const card = $('over').querySelector('.g-card');
    const colors = ['#ffd24d', '#f08a6c', '#1f4fbf', '#8fd6d8', '#6cbf7c', '#e86f9a'];
    for (let i = 0; i < 46; i++) {
      const bit = document.createElement('i');
      bit.className = 'g-confetti';
      bit.style.setProperty('--x', `${rand(-260, 260).toFixed(0)}px`);
      bit.style.setProperty('--y', `${rand(-240, -90).toFixed(0)}px`);
      bit.style.setProperty('--r', `${rand(-540, 540).toFixed(0)}deg`);
      bit.style.background = pick(colors);
      bit.style.animationDelay = `${rand(0, 0.15).toFixed(2)}s`;
      card.append(bit);
      setTimeout(() => bit.remove(), 1600);
    }
  }

  /* ---------- powers ---------- */
  function setSquint(on) {
    const want = on && !state.tired && ['write', 'read', 'erase'].includes(state.phase) && !state.paused;
    if (want === state.squinting) return;
    state.squinting = want;
    stage.classList.toggle('is-squint', want);
    squintBtn.classList.toggle('is-held', want);
    setBlur();
  }
  function usePhone() {
    if (phoneBtn.disabled) return;
    state.charges -= 1;
    state.phoneOn = true;
    phoneLines.textContent = '';
    for (const line of state.item.lines) {
      const p = document.createElement('p');
      p.className = line.small ? 'is-small' : '';
      p.dir = line.dir || 'rtl';
      p.textContent = line.text;
      phoneLines.append(p);
    }
    phoneView.classList.add('is-on');
    sfx('pop', true);
    drawHud();
  }

  /* ---------- every frame ---------- */
  function moveTeacher(dt, time) {
    const live = ['read', 'memory'].includes(state.phase) && lv.walks;
    const gap = teacher.to - teacher.x;
    teacher.walking = Math.abs(gap) > 2;
    if (teacher.walking) {
      const speed = state.phase === 'write' || !lv.walks ? 200 : lv.speed;
      teacher.x += Math.sign(gap) * Math.min(Math.abs(gap), speed * dt);
    } else if (live) {
      teacher.wait -= dt;
      if (teacher.wait <= 0) { teacher.to = rand(200, 600); teacher.wait = rand(0.6, 2.1); }
    } else if (state.phase === 'title') {
      teacher.wait -= dt;
      if (teacher.wait <= 0) { teacher.to = teacher.x > 400 ? rand(110, 250) : rand(560, 720); teacher.wait = rand(2.5, 4.5); }
    }
    const bob = teacher.walking ? Math.abs(Math.sin(time * 9)) * -5 : 0;
    const flip = teacher.walking && gap < 0 ? -1 : 1;
    teacherEl.style.transform = `translate(${(teacher.x - 60).toFixed(1)}px, ${bob.toFixed(1)}px) scaleX(${flip})`;
  }
  function moveHeads(dt) {
    const still = calm() ? 0.35 : 1;
    for (const h of heads) {
      h.phase += dt * h.speed * still;
      h.up += ((h.standing ? 1 : 0) - h.up) * Math.min(1, dt * 7);
      const sway = Math.sin(h.phase) * lv.sway * h.sway * (state.phase === 'title' ? 0.6 : 1);
      const bob = Math.sin(h.phase * 1.7 + h.x) * 4;
      const x = h.x + sway - state.lean * (h.near ? 150 : 70);
      const y = bob - h.up * (h.near ? 150 : 0);
      h.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
  }
  function moveGlare(time) {
    const x = glareSpot.x + Math.sin(time * 0.45) * 40 - state.lean * 150;
    const y = glareSpot.y + Math.cos(time * 0.3) * 14;
    glare.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  }
  function movePlane(dt) {
    if (!flight.on) { plane.style.opacity = '0'; return; }
    flight.t += dt;
    const k = flight.t / flight.dur;
    if (k >= 1) { flight.on = false; return; }
    const x = flight.back ? 860 - k * 960 : -80 + k * 960;
    const y = flight.y + Math.sin(k * Math.PI * 2) * 26;
    plane.style.opacity = '1';
    plane.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scaleX(${flight.back ? -1 : 1}) rotate(${(Math.cos(k * Math.PI * 2) * -14).toFixed(1)}deg)`;
  }
  function phaseTick() {
    const p = state.phase;
    if (p === 'intro' && state.t >= state.len) beginWrite();
    else if (p === 'write') {
      for (const r of state.reveals) if (!r.done && state.t >= r.start) { r.done = true; r.p.classList.add('is-on'); }
      if (state.t % 0.1 < 0.02) sfx('chalk');
      if (state.t >= state.len) beginRead();
    } else if (p === 'read') {
      runEvents();
      const left = Math.max(0, 1 - state.t / state.len);
      timerFill.style.transform = `scaleX(${left.toFixed(3)})`;
      timerEl.classList.toggle('is-low', left < 0.3);
      if (state.t >= state.len) beginErase();
    } else if (p === 'erase') {
      const k = Math.min(1, state.t / state.len);
      linesEl.style.clipPath = `inset(0 ${(k * 100).toFixed(1)}% 0 0)`;
      const fw = face.clientWidth;
      eraser.style.transform = `translate(${((1 - k) * (fw + 40) - 70).toFixed(1)}px, ${(70 + Math.sin(k * 20) * 55).toFixed(1)}px) rotate(${(Math.sin(k * 20) * 8).toFixed(1)}deg)`;
      timerFill.style.transform = 'scaleX(0)';
      if (state.t >= state.len) beginMemory();
    } else if (p === 'reveal' && state.t >= state.len) {
      if (state.lives > 0) nextRound(); else gameOver();
    }
  }
  function tick(dt, time) {
    state.t += dt;
    state.leanTo = clamp(state.leanTo + state.keyLean * dt * 2.2, -1, 1);
    state.lean += (state.leanTo - state.lean) * Math.min(1, dt * 9);
    if (state.squinting) {
      state.energy -= dt * 0.42;
      if (state.energy <= 0) { state.energy = 0; state.tired = true; setSquint(false); }
    } else {
      state.energy = Math.min(1, state.energy + dt * 0.16);
      if (state.energy > 0.3) state.tired = false;
    }
    squintFill.style.transform = `scaleX(${state.energy.toFixed(3)})`;
    squintBtn.classList.toggle('is-tired', state.tired);
    phaseTick();
    moveTeacher(dt, time);
    moveHeads(dt);
    moveGlare(time);
    movePlane(dt);
    far.style.transform = `translateX(${(state.lean * 10).toFixed(1)}px)`;
    clockHand.setAttribute('transform', `rotate(${((time * 6) % 360).toFixed(1)} 20 20)`);
  }
  let last = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - (last || now)) / 1000); // slow devices still keep time
    last = now;
    if (!state.paused) tick(dt, now / 1000);
    requestAnimationFrame(frame);
  }

  /* ---------- pause ---------- */
  function pause(on) {
    if (['title', 'over'].includes(state.phase) || on === state.paused) return;
    state.paused = on;
    setSquint(false);
    $('paused').hidden = !on;
    play.classList.toggle('has-screen', on);
    if (on) $('resume').focus({ preventScroll: true });
  }
  pauseBtn.addEventListener('click', () => pause(true));
  $('resume').addEventListener('click', () => pause(false));
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });

  /* ---------- controls ---------- */
  box.addEventListener('pointermove', (e) => {
    const r = box.getBoundingClientRect();
    if (e.pointerType === 'mouse') state.leanTo = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
    else if (box.dragX != null) { state.leanTo = clamp(state.leanTo + ((e.clientX - box.dragX) / r.width) * 2.6, -1, 1); box.dragX = e.clientX; }
  });
  box.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') box.dragX = e.clientX; });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) box.addEventListener(type, () => { box.dragX = null; });

  squintBtn.addEventListener('pointerdown', (e) => {
    if (squintBtn.disabled) return;
    try { squintBtn.setPointerCapture(e.pointerId); } catch (err) { /* old browser */ }
    setSquint(true);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) squintBtn.addEventListener(type, () => setSquint(false));
  squintBtn.addEventListener('contextmenu', (e) => e.preventDefault());
  phoneBtn.addEventListener('click', usePhone);

  const KEYS_LEFT = ['ArrowLeft', 'KeyA'], KEYS_RIGHT = ['ArrowRight', 'KeyD'];
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape' || e.code === 'KeyP') { if (state.paused) pause(false); else pause(true); return; }
    if (state.paused) return;
    if (e.code === 'Space') {
      if (['write', 'read', 'erase'].includes(state.phase)) { e.preventDefault(); if (!e.repeat) setSquint(true); }
      return;
    }
    if (KEYS_LEFT.includes(e.code)) { state.keyLean = -1; e.preventDefault(); }
    else if (KEYS_RIGHT.includes(e.code)) { state.keyLean = 1; e.preventDefault(); }
    else if (e.code === 'KeyH') usePhone();
    else if (/^(Digit|Numpad)[1-4]$/.test(e.code)) answer(Number(e.code.slice(-1)) - 1);
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') setSquint(false);
    if (KEYS_LEFT.includes(e.code) && state.keyLean < 0) state.keyLean = 0;
    if (KEYS_RIGHT.includes(e.code) && state.keyLean > 0) state.keyLean = 0;
  });
  window.addEventListener('blur', () => { state.keyLean = 0; setSquint(false); });

  $('go').addEventListener('click', startGame);
  $('again').addEventListener('click', startGame);
  $('copy').addEventListener('click', () => {
    const url = location.href.split('#')[0];
    const text = `קראתי ${state.right} לוחות ועשיתי ${state.score.toLocaleString('he-IL')} נקודות ב"השורה האחרונה" של עוזר הלוח. תצליחו יותר? ${url}`;
    const done = (ok) => { $('copy').textContent = ok ? 'הועתק ✓' : 'לא הצלחנו להעתיק'; };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => done(true), () => done(false));
    else done(false);
  });

  /* ---------- music button (same as the homepage) ---------- */
  const soundButton = $('sound-toggle');
  if (sound && soundButton) {
    const draw = (on) => { soundButton.setAttribute('aria-pressed', String(on)); soundButton.classList.toggle('is-on', on); };
    sound.onChange(draw);
    draw(sound.isOn());
    soundButton.addEventListener('click', () => { sound.toggle(); sound.pop(true); });
    sound.auto();
  } else if (soundButton) soundButton.hidden = true;

  $('start-best').textContent = best ? `השיא שלכם: ${best.toLocaleString('he-IL')}` : '';
  play.classList.add('has-screen');
  idleBoard();
  drawHud();
  requestAnimationFrame(frame);
})();
