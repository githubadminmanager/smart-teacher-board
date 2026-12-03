// The student page in the same world as the teacher's app: the meadow behind,
// the 3D trees beside the join card, the cloud that helps with the code, and a
// sweep through the clouds into the class. It only watches the page; watch.js
// does all the work.
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const join = $('join'), screen = $('screen');
  if (!join || !screen) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lang = () => (document.documentElement.lang === 'he' ? 'he' : 'en');
  const WORDS = {
    he: { code: 'היי! הדביקו כאן את קוד הכיתה.', wrong: 'הממ, בדקו את הקוד ונסו שוב.', in: 'נכנסתם! הנה הלוח.', homework: 'יש שיעורי בית חדשים!', name: 'הענן העוזר' },
    en: { code: 'Hi! Type your class code here.', wrong: 'Hmm, check the code and try again.', in: 'You’re in! Here’s the board.', homework: 'New homework!', name: 'Cloud helper' }
  };

  /* ---------- the meadow ---------- */
  const INK = '#173247';
  const line = `stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;
  const c = (x, y, r, fill, extra = line) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
  const p = (d, fill, extra = line) => `<path d="${d}" fill="${fill}" ${extra}/>`;
  const at = (x, y, s, body, cls = '') => `<g transform="translate(${x} ${y}) scale(${s})"><g class="${cls}">${body}</g></g>`;

  // a leafy crown: dark clumps behind, lighter ones in front
  const crown = (a = '#4f9d62', b = '#68b872', light = '#8fd08c') =>
    c(-34, -4, 34, a) + c(36, -8, 36, a) + c(0, -34, 44, b) + c(-18, 8, 32, b) + c(24, 10, 30, b) + c(-12, -46, 13, light, '') + c(20, -22, 8, light, '');
  const tree = (x, y, s, colors) => at(x, y, s, p('M-9 2 L-6 -52 L6 -52 L9 2Z', '#9a6a45') + `<g transform="translate(0 -78)">${crown(...(colors || []))}</g>`, 'sway');
  const pine = (x, y, s) => at(x, y, s, p('M-6 0 H6 V-16 H-6Z', '#8a5a3c') + p('M-30 -14 L0 -62 L30 -14Z', '#3f8a66') + p('M-23 -40 L0 -84 L23 -40Z', '#4d9c74'), 'sway');
  const bush = (x, y, s) => at(x, y, s, c(-20, -10, 18, '#5ba868') + c(20, -10, 18, '#5ba868') + c(0, -20, 24, '#6fbd77'));
  const flower = (x, y, color) => at(x, y, 1, p('M0 0 V-16', 'none') + [0, 72, 144, 216, 288].map((a) => c(Math.cos(a * Math.PI / 180) * 7, -20 + Math.sin(a * Math.PI / 180) * 7, 6, color, '')).join('') + c(0, -20, 4.5, '#ffd24d', ''), 'sway');
  // soft, with no outline and no face: only the guide is a cloud with a line round it
  const puffy = (x, y, s, fill = 'rgba(255,255,255,.72)', cls = 'float') => at(x, y, s, p('M-90 30 C-124 30 -128 -12 -92 -16 C-96 -52 -50 -66 -30 -38 C-16 -82 52 -78 56 -34 C84 -54 122 -32 108 -4 C138 4 128 34 100 32Z', fill, ''), cls);
  const bird = (x, y, s) => at(x, y, s, p('M-22 0 Q-11 -14 0 0 Q11 -14 22 0', 'none'), 'flap');
  const balloon = (x, y, s, color) => at(x, y, s, p('M0 40 C-60 -4 -52 -84 0 -84 C52 -84 60 -4 0 40Z', color) + p('M-18 -78 C-34 -40 -20 8 0 40 C20 8 34 -40 18 -78', '#fff4d6') + p('M-8 40 L-12 62 M8 40 L12 62', 'none') + p('M-16 62 H16 L12 86 H-12Z', '#b5805a'), 'bob');

  const MEADOW =
    // 0: the meadow
    p('M0 640 L190 450 L300 550 L470 400 L650 590 L860 430 L1010 560 L1180 420 L1440 620 V900 H0Z', '#a9cfc4') +
    p('M436 434 L470 400 L508 438 L488 434 L470 450 L454 434Z M1144 456 L1180 420 L1218 458 L1198 454 L1180 470 L1164 454Z', '#fff') +
    p('M0 670 C240 570 420 640 640 655 S1040 570 1440 645 V900 H0Z', '#b9dc9f') +
    p('M0 745 C260 675 520 780 800 725 S1220 670 1440 735 V900 H0Z', '#8fcb7f') +
    p('M700 690 C760 734 640 758 690 800 S640 872 590 900 H800 C820 858 760 840 800 804 S860 740 724 689Z', '#8fd3e3') +
    at(1000, 706, 0.7, p('M-60 0 V-66 H60 V0Z', '#fdf3dc') + p('M-76 -62 L0 -118 L76 -62Z', '#e9705c') + p('M-14 0 V-34 H14 V0Z', '#b5805a') + c(36, -38, 12, '#bfe6f5')) +
    at(430, 690, 0.7, p('M-22 40 L-10 -80 H10 L22 40Z', '#fdf3dc') + `<g transform="translate(0 -80)"><g class="spin">${p('M0 0 L-10 -64 H10Z M0 0 L64 -10 V10Z M0 0 L10 64 H-10Z M0 0 L-64 10 V-10Z', '#f0b25c')}${c(0, 0, 8, '#fff')}</g></g>`) +
    p('M0 825 C300 775 560 872 900 830 S1300 810 1440 835 V900 H0Z', '#72b86b') +
    pine(560, 716, 0.55) + pine(600, 724, 0.42) + pine(890, 712, 0.5) +
    [[420, 872, '#fff'], [500, 852, '#f6a9c0'], [900, 868, '#f6a9c0'], [980, 886, '#fff']].map((f) => flower(...f)).join('') +
    puffy(330, 210, 0.7) + bird(560, 250, 0.8) + bird(610, 280, 0.6);
  const meadow = document.createElement('div');
  meadow.id = 'meadow';
  meadow.setAttribute('aria-hidden', 'true');
  meadow.innerHTML = `<svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice">${MEADOW}</svg>`;
  document.body.prepend(meadow);

  /* ---------- the cloud ---------- */
  const buddy = document.createElement('div');
  buddy.id = 'buddy';
  buddy.innerHTML = '<div class="say" hidden lang="he" dir="rtl"><p aria-hidden="true"></p><span class="visually-hidden" role="status"></span><div class="say-buttons"></div></div>' +
    '<button type="button" class="puff"><svg viewBox="0 0 140 100" aria-hidden="true"><g class="body">' +
    '<path d="M34 86 C14 86 6 72 10 60 C2 46 16 32 30 36 C32 14 60 6 74 22 C86 8 116 14 114 38 C132 38 140 58 128 70 C132 82 116 90 104 84 C94 94 74 94 66 86 C56 94 40 94 34 86Z" fill="#fff" stroke="#173247" stroke-width="4" stroke-linejoin="round"/>' +
    '<g class="eyes"><ellipse cx="52" cy="54" rx="5.5" ry="7.5" fill="#173247"/><ellipse cx="86" cy="54" rx="5.5" ry="7.5" fill="#173247"/><circle cx="54" cy="51" r="2" fill="#fff"/><circle cx="88" cy="51" r="2" fill="#fff"/></g>' +
    '<ellipse cx="40" cy="67" rx="7" ry="4.5" fill="#f6a9c0"/><ellipse cx="99" cy="67" rx="7" ry="4.5" fill="#f6a9c0"/>' +
    '<path class="smile" d="M61 66 Q69 75 77 66" fill="none" stroke="#173247" stroke-width="4" stroke-linecap="round"/><ellipse class="mouth" cx="69" cy="70" rx="7" ry="6" fill="#173247"/>' +
    '</g></svg></button>';
  document.body.append(buddy);
  const say = buddy.querySelector('.say'), words = say.querySelector('p'), spoken = say.querySelector('[role=status]');
  const puff = buddy.querySelector('.puff'), eyes = buddy.querySelector('.eyes');
  say.querySelector('.say-buttons').remove();

  let typing = 0, current = '';
  function talk(message) {
    if (message === current) return;
    current = message;
    clearInterval(typing);
    say.hidden = !message;
    say.lang = lang();
    say.dir = lang() === 'he' ? 'rtl' : 'ltr';
    spoken.textContent = message;
    say.classList.remove('pop'); void say.offsetWidth; say.classList.add('pop');
    if (calm.matches) { words.textContent = message; return; }
    let n = 0;
    words.textContent = '';
    buddy.classList.add('talking');
    typing = setInterval(() => {
      words.textContent = message.slice(0, n += 1);
      if (n >= message.length) { clearInterval(typing); buddy.classList.remove('talking'); }
    }, 24);
  }
  function hop() {
    if (calm.matches) return;
    puff.animate([{ transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(-42px) scale(.9, 1.12) rotate(180deg)', offset: 0.55 }, { transform: 'translateY(0) rotate(360deg)' }], { duration: 850, easing: 'cubic-bezier(.45, 0, .25, 1)' });
  }
  const shake = () => { if (!calm.matches) puff.animate([0, -14, 14, -10, 10, -4, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 520 }); };

  // where it hovers: on the right-hand tree, beside the join card, or below it
  let visit = null; // a short call during the lesson: { text, until }
  function spot() {
    const W = window.innerWidth, H = window.innerHeight, narrow = W < 760;
    if (!join.hidden) {
      const perch = window.Grove?.perch();
      if (perch) return { x: perch.x, y: clamp(perch.y, 230, H - 70), side: 'above' };
      const r = join.getBoundingClientRect();
      if (W - r.right > 250) return { x: (W + r.right) / 2, y: clamp(r.top + r.height / 2, 230, H - 70), side: 'above' };
      return { x: W - 62, y: clamp(r.bottom + 110, 200, H - 50), side: 'left' };
    }
    return { x: narrow ? W - 52 : 86, y: H - 56, side: narrow ? 'left' : 'above' };
  }
  const pos = { x: window.innerWidth + 120, y: 200 }, speed = { x: 0, y: 0 };
  let last = performance.now();
  function fly(now) {
    requestAnimationFrame(fly);
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    const here = !join.hidden || visit;
    let to = spot();
    if (!here) to = { x: to.x < window.innerWidth / 2 ? -150 : window.innerWidth + 150, y: to.y, side: to.side };
    if (calm.matches) { pos.x = to.x; pos.y = to.y; } else {
      speed.x += ((to.x - pos.x) * 48 - speed.x * 10.5) * dt; speed.y += ((to.y - pos.y) * 48 - speed.y * 10.5) * dt;
      pos.x += speed.x * dt; pos.y += speed.y * dt;
    }
    const bob = calm.matches ? 0 : Math.sin(now / 520) * 6, sway = calm.matches ? 0 : Math.sin(now / 1300) * 9;
    buddy.style.transform = `translate(${pos.x + sway}px, ${pos.y + bob}px)`;
    buddy.style.setProperty('--tilt', clamp(speed.x * 0.025, -16, 16) + 'deg');
    buddy.dataset.side = to.side;
    buddy.classList.toggle('perched', !join.hidden && !!window.Grove?.perch());
    const half = say.offsetWidth / 2;
    const push = to.side === 'left' || !here ? 0 : clamp(pos.x, half + 10, window.innerWidth - half - 10) - pos.x;
    say.style.marginLeft = push + 'px';
    if (!join.hidden) {
      const r = $('code').getBoundingClientRect(), dx = r.left + r.width / 2 - pos.x, dy = r.top - pos.y, d = Math.hypot(dx, dy) || 1;
      eyes.setAttribute('transform', `translate(${(dx / d) * 4.5} ${(dy / d) * 4})`);
    }
  }
  requestAnimationFrame(fly);
  puff.addEventListener('click', hop);

  /* ---------- through the clouds into the class ---------- */
  function sweep() {
    if (calm.matches || document.hidden) return;
    const wipe = document.createElement('div');
    wipe.id = 'wipe';
    wipe.setAttribute('aria-hidden', 'true');
    const edge = (y) => Array.from({ length: 11 }, (_, i) => `<circle cx="${i * 144}" cy="${y + (i % 2) * 34}" r="${104 + (i % 3) * 18}"/>`).join('');
    wipe.innerHTML = `<svg class="curtain" viewBox="0 0 1440 1500" preserveAspectRatio="none"><g fill="#fff">${edge(170)}${edge(1300)}<rect x="0" y="170" width="1440" height="1150"/></g></svg>`;
    document.body.append(wipe);
    const curtain = wipe.querySelector('.curtain');
    for (let i = 0; i < 22; i++) {
      const leaf = document.createElement('i');
      leaf.className = 'leaf-bit';
      leaf.style.left = 20 + Math.random() * 60 + 'vw';
      leaf.style.top = 40 + Math.random() * 40 + 'vh';
      wipe.append(leaf);
      const dx = (Math.random() - 0.5) * 60, spin = (Math.random() - 0.5) * 800;
      leaf.animate([{ transform: 'translate(0, 0) rotate(0)', opacity: 1 }, { transform: `translate(${dx}vw, ${(Math.random() - 0.7) * 60}vh) rotate(${spin}deg)`, opacity: 0 }], { duration: 1100 + Math.random() * 600, delay: 150, easing: 'cubic-bezier(.2, .6, .5, 1)', fill: 'both' });
    }
    curtain.animate([{ transform: 'translateY(-25vh)', opacity: 0 }, { transform: 'translateY(-25vh)', opacity: 1, offset: 0.14 }, { transform: 'translateY(-25vh)', offset: 0.3 }, { transform: 'translateY(-165vh)' }], { duration: 900, easing: 'cubic-bezier(.45, 0, .55, 1)', fill: 'forwards' });
    screen.animate([{ transform: 'translateY(-55vh) scale(.92) rotate(-2deg)' }, { transform: 'translateY(18px) scale(1.015, .98)', offset: 0.7 }, { transform: 'translateY(-7px)', offset: 0.86 }, { transform: 'none' }], { duration: 850, delay: 300, easing: 'cubic-bezier(.3, .6, .35, 1)', fill: 'backwards' });
    setTimeout(() => wipe.remove(), 2100);
  }

  /* ---------- what the cloud notices ---------- */
  let wasJoining = !join.hidden, error = '', homework = null;
  new MutationObserver(() => {
    if (wasJoining && join.hidden && !screen.hidden) {
      sweep();
      visit = { text: WORDS[lang()].in, until: performance.now() + 3800 };
      homework = null;
      setTimeout(hop, 900);
    }
    wasJoining = !join.hidden;
  }).observe(screen, { attributes: true, attributeFilter: ['hidden'] });

  setInterval(() => {
    const w = WORDS[lang()], now = performance.now();
    puff.setAttribute('aria-label', w.name);
    buddy.hidden = !!document.querySelector('dialog[open]') || ($('reader') && !$('reader').hidden) || !!document.fullscreenElement;
    if (!join.hidden) {
      visit = null;
      const problem = $('join-error').textContent.trim();
      if (problem && problem !== error) shake();
      error = problem;
      talk(problem ? w.wrong : w.code);
      return;
    }
    const badge = $('hw-badge'), count = badge && !badge.hidden ? Number(badge.textContent) || 0 : 0;
    if (homework !== null && count > homework) { visit = { text: w.homework, until: now + 4500 }; setTimeout(hop, 500); }
    if (!screen.hidden && now > 0) homework = count;
    if (visit && now > visit.until) visit = null;
    if (visit) talk(visit.text); else if (current) talk('');
  }, 200);
  window.StudentWorld = { visiting: () => !!visit };
})();
