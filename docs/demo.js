// The website's demo: a made-up lesson that writes itself. It is separate from
// the app: no camera, no sign-in, no AI, and nothing is sent anywhere.
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const WORDS = {
    en: { home: 'Back to the site', title: 'Try the student page', other: 'עברית', truth: 'This is a demo with a made-up lesson. There is no camera, sign-in or AI here: it shows what a student can do.',
      lesson: 'Maths: Linear functions', replay: '▶ Write it again', bigger: 'A+ Bigger writing', notebook: '📓 Notebook lines',
      says: '📖 The board says page 48.', openBook: 'Open the maths book, page 48', bookName: 'Sample book page 48', close: 'Close', bookText: 'A made-up page for the demo. In the real app, the teacher adds a link to the class book.',
      homework: 'Homework', hwText: 'Page 48, questions 1 to 3. Due Thursday.',
      missed: 'Missed class?', missedText: 'The teacher can save the day as one file and send it. Here is a sample.', getFile: 'Download the sample file', fileTitle: 'What you missed in class (sample)',
      board: ['Linear functions', 'y = mx + b', 'm is the slope', 'b is where the line crosses the y axis', 'Example: y = 3x − 4  →  (0, −4)', 'Open the maths book to page 48'] },
    he: { home: 'חזרה לאתר', title: 'מנסים את עמוד התלמידים', other: 'English', truth: 'זו הדגמה עם שיעור מומצא. אין כאן מצלמה, התחברות או AI: היא מראה מה תלמידים יכולים לעשות.',
      lesson: 'מתמטיקה: פונקציה ליניארית', replay: '▶ לכתוב שוב', bigger: 'A+ כתב גדול', notebook: '📓 שורות מחברת',
      examAlert: '📅 מבחן במתמטיקה בעוד 4 ימים — זמן להתכונן!', jumpExam: '📝 יצירת מבחן תרגול',
      tabTutor: '💬 מורה פרטי', tabExam: '📝 יצירת מבחן',
      tutorSub: 'שואלים שאלה על הלוח שלמעלה, או בוחרים שאלה מהירה (בהדגמה התשובות מוכנות מראש):',
      examSub: 'בוחרים רמה ומספר שאלות ומתרגלים למבחן על פונקציה ליניארית:',
      examLevel: 'רמה', examLen: 'שאלות', levelEasy: 'קל', levelMid: 'בינוני', levelHard: 'מאתגר',
      makeExam: '📝 יצירת מבחן חדש', send: 'שליחה',
      says: '📖 על הלוח כתוב עמוד 48.', openBook: 'לפתוח את ספר המתמטיקה, עמוד 48', bookName: 'עמוד 48 לדוגמה', close: 'סגירה', bookText: 'עמוד מומצא להדגמה. באפליקציה עצמה המורה מוסיפים קישור לספר של הכיתה.',
      homework: 'שיעורי בית', hwText: 'עמוד 48, שאלות 1 עד 3. להגשה ביום חמישי.',
      missed: 'החסרתם שיעור?', missedText: 'המורה יכולים לשמור את היום כקובץ אחד ולשלוח. הנה דוגמה.', getFile: 'הורדת קובץ לדוגמה', fileTitle: 'מה החסרתם בשיעור (דוגמה)',
      board: ['פונקציה ליניארית', 'y = mx + b', 'm הוא השיפוע', 'b הוא המקום שבו הישר חוצה את ציר y', 'דוגמה: y = 3x − 4  ←  (0, −4)', 'לפתוח את ספר המתמטיקה בעמוד 48'] }
  };
  let lang = 'he'; // Hebrew only for now (9 December 2026)
  if (!WORDS[lang]) lang = 'en';
  const t = (key) => WORDS[lang][key];
  let timer = null, shown = 0;

  function line(i) {
    const p = document.createElement('p');
    p.textContent = t('board')[i];
    p.dir = 'auto';
    p.className = (i === 0 ? 'title ' : '') + 'new';
    return p;
  }
  function write() {
    clearInterval(timer);
    shown = 0;
    $('board').replaceChildren();
    $('card').hidden = true;
    $('book').hidden = true;
    const next = () => {
      if (shown >= t('board').length) { clearInterval(timer); $('card').hidden = false; return; }
      $('board').append(line(shown++));
    };
    next();
    timer = setInterval(next, 1100);
  }
  function draw() { $('notebook').textContent = t('notebook'); }
  function language() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
    for (const el of document.querySelectorAll('[data-d]')) el.textContent = t(el.dataset.d);
    draw();
    write();
  }
  const toggle = (id, name) => { const on = !$('board').classList.contains(name); $('board').classList.toggle(name, on); $(id).setAttribute('aria-pressed', String(on)); };

  $('lang').addEventListener('click', () => { lang = lang === 'he' ? 'en' : 'he'; try { localStorage.setItem('bh-door-lang', lang); } catch (e) { /* storage blocked */ } language(); });
  $('replay').addEventListener('click', write);
  $('bigger').addEventListener('click', () => toggle('bigger', 'big'));
  $('notebook').addEventListener('click', () => toggle('notebook', 'lined'));
  $('open-book').addEventListener('click', () => { $('book').hidden = false; $('book').scrollIntoView({ block: 'nearest' }); });
  $('close-book').addEventListener('click', () => { $('book').hidden = true; });
  $('file').addEventListener('click', () => {
    const safe = (s) => s.replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
    const html = '<!doctype html><html lang="' + lang + '" dir="' + (lang === 'he' ? 'rtl' : 'ltr') + '"><meta charset="utf-8"><title>' + safe(t('fileTitle')) + '</title><body style="font:18px/1.7 system-ui;max-width:700px;margin:24px auto;padding:0 16px">' +
      '<h1>' + safe(t('fileTitle')) + '</h1><h2>' + safe(t('homework')) + '</h2><p>' + safe(t('hwText')) + '</p><h2>' + safe(t('lesson')) + '</h2>' + t('board').map((x) => '<p dir="auto">' + safe(x) + '</p>').join('');
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sample-missed-class.html';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  });
  language();

  /* ---------- Interactive Demo Tutor & Exam Maker ---------- */
  const make = (tag, text, props = {}) => { const el = document.createElement(tag); if (text != null) el.textContent = text; Object.assign(el, props); return el; };
  function setStudyTab(which) {
    const isExam = which === 'exam';
    $('tab-tutor').setAttribute('aria-pressed', String(!isExam));
    $('tab-exam').setAttribute('aria-pressed', String(isExam));
    $('demo-tutor').hidden = isExam;
    $('demo-exam').hidden = !isExam;
  }
  $('tab-tutor').addEventListener('click', () => setStudyTab('tutor'));
  $('tab-exam').addEventListener('click', () => setStudyTab('exam'));
  $('jump-exam').addEventListener('click', () => {
    setStudyTab('exam');
    startDemoExam();
    $('study-box').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  // Tutor responses grounded in the Linear Functions demo board
  const CHIPS = [
    'תסביר לי את הלוח',
    'מה זה m ו-b?',
    'תן לי תרגיל דומה',
    'תעזור לי להתחיל את שיעורי הבית'
  ];
  function demoTutorReply(q) {
    const s = q.toLowerCase();
    if (/m|b|שיפוע|חיתוך|ציר/.test(s)) {
      return 'בפונקציה y = mx + b:\n• m הוא השיפוע — כמה y עולה (או יורד) כש-x גדל ב-1.\n• b הוא נקודת החיתוך עם ציר y, כלומר הנקודה (0, b).\n\nלמשל בלוח: ב-y = 3x − 4, השיפוע הוא 3 והחיתוך עם ציר y הוא (0, −4).\n\nבדיקה קצרה: מה נקודת החיתוך של y = 2x + 5?';
    }
    if (/תרגיל|דוגמה|דומה|שאלה/.test(s)) {
      const m = [2, 3, -2, 4, -3][Math.floor(Math.random() * 5)];
      const b = [1, -5, 6, -2, 3][Math.floor(Math.random() * 5)];
      const sign = b >= 0 ? ' + ' + b : ' − ' + Math.abs(b);
      return 'בואו ננסה תרגיל דומה ללוח:\nנתונה הפונקציה: y = ' + m + 'x' + sign + '\n1. מה השיפוע (m)?\n2. מה נקודת החיתוך עם ציר y?\n3. מה הערך של y כאשר x = 2?\n\nרוצים לבדוק את עצמכם? לחצו על "📝 יצירת מבחן"!';
    }
    if (/שיעורי|בית|48|להתחיל/.test(s)) {
      return 'בשיעורי הבית (עמוד 48, שאלות 1–3) בודקים לכל משוואה את m ו-b:\nבשאלה 1: y = 2x + 1\n• המספר ליד x הוא השיפוע → m = 2 (הקו עולה!).\n• המספר החופשי הוא b = 1 → חיתוך עם ציר y ב-(0, 1).\n\nעכשיו נסו את שאלה 2: y = −x + 4. מה המקדם של x שם?';
    }
    if (/מבחן|תרגול|בוחן/.test(s)) {
      return 'יש מבחן בעוד 4 ימים! הכי טוב לתרגל עכשיו בלשונית "📝 יצירת מבחן" — אפשר לבחור רמה (קל, בינוני או מאתגר) ולקבל שאלות חדשות עם רמזים והסברים.';
    }
    return 'על הלוח היום: פונקציה ליניארית y = mx + b.\n1. m קובע את השיפוע (חיובי = עולה, שלילי = יורד).\n2. b קובע איפה הקו חוצה את ציר y בנקודה (0, b).\n3. בדוגמה y = 3x − 4, השיפוע 3 והחיתוך (0, −4).\n\nמה החלק שהכי פחות ברור? (בכיתה אמיתית, המורה הממוחשב עונה על כל נושא.)';
  }
  const chatLog = $('demo-chat');
  function askDemoTutor(text) {
    const clean = text.trim();
    if (!clean) return;
    chatLog.append(make('li', clean, { className: 'user', dir: 'auto' }));
    const dots = make('li', null, { className: 'bot typing' });
    dots.append(make('i'), make('i'), make('i'));
    chatLog.append(dots);
    chatLog.scrollTop = chatLog.scrollHeight;
    setTimeout(() => {
      dots.remove();
      chatLog.append(make('li', demoTutorReply(clean), { className: 'bot', dir: 'auto' }));
      chatLog.scrollTop = chatLog.scrollHeight;
    }, 520);
  }
  $('demo-chips').replaceChildren(...CHIPS.map((text) => {
    const b = make('button', text, { type: 'button' });
    b.addEventListener('click', () => askDemoTutor(text));
    return b;
  }));
  $('demo-ask').addEventListener('submit', (e) => {
    e.preventDefault();
    askDemoTutor($('demo-input').value);
    $('demo-input').value = '';
  });

  // Dynamic randomized Exam Maker on Linear Functions
  const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const ltr = (s) => '\u2066' + s + '\u2069';
  const fmtEq = (m, b) => ltr('y = ' + (m === 1 ? '' : m === -1 ? '−' : m < 0 ? '−' + Math.abs(m) : m) + 'x' + (b === 0 ? '' : b > 0 ? ' + ' + b : ' − ' + Math.abs(b)));
  const uniqueOpts = (right, cand) => {
    const out = [right];
    for (const c of shuffle(cand)) if (!out.includes(c) && out.length < 4) out.push(c);
    return shuffle(out);
  };
  function makeDemoQuestions(level, count) {
    const makers = [
      () => {
        const m = rand(level === 'easy' ? [2, 3, 4, 5] : [-4, -3, -2, 2, 3, 5]);
        const b = rand([-6, -4, -1, 2, 5, 7]);
        const right = String(m);
        const opts = uniqueOpts(right, [String(b), String(-m), String(m + b), String(m + 1), String(-b)]);
        return {
          q: 'מה השיפוע (m) של הפונקציה ' + fmtEq(m, b) + '?',
          options: opts, answer: opts.indexOf(right),
          hint: 'השיפוע m הוא תמיד המספר שכופל את x.',
          explain: 'במשוואה y = mx + b המקדם של x הוא ' + m + ', לכן השיפוע m = ' + m + '.'
        };
      },
      () => {
        const m = rand([-3, -2, 2, 3, 4]);
        const b = rand(level === 'easy' ? [1, 3, 5, 6] : [-7, -5, -4, -2, 3, 6]);
        const right = '(0, ' + b + ')';
        const opts = uniqueOpts(right, ['(' + b + ', 0)', '(0, ' + m + ')', '(0, ' + (-b) + ')', '(' + m + ', ' + b + ')']);
        return {
          q: 'באיזו נקודה הפונקציה ' + fmtEq(m, b) + ' חותכת את ציר y?',
          options: opts, answer: opts.indexOf(right),
          hint: 'על ציר y תמיד x = 0, ואז נשאר רק b.',
          explain: 'מציבים x = 0 ומקבלים y = ' + b + ', לכן נקודת החיתוך היא (0, ' + b + ').'
        };
      },
      () => {
        const m = rand(level === 'easy' ? [2, 3] : [-3, -2, 2, 4]);
        const b = rand([-4, -1, 2, 5]);
        const x = rand(level === 'hard' ? [-2, 3, 4] : [1, 2, 3]);
        const y = m * x + b;
        const right = 'y = ' + y;
        const opts = uniqueOpts(right, ['y = ' + (y + 2), 'y = ' + (y - m), 'y = ' + (m * x - b), 'y = ' + (m + x + b)]);
        return {
          q: 'נתונה הפונקציה ' + fmtEq(m, b) + '. מה הערך של y כאשר ' + ltr('x = ' + x) + '?',
          options: opts, answer: opts.indexOf(right),
          hint: 'מציבים ' + ltr('x = ' + x) + ' במקום x ומחשבים כפל לפני חיבור/חיסור.',
          explain: 'מציבים: ' + ltr('y = ' + m + ' · (' + x + ')' + (b >= 0 ? ' + ' + b : ' − ' + Math.abs(b)) + ' = ' + y) + '.'
        };
      },
      () => {
        const m = rand([-5, -3, -1, 2, 4, 6]);
        const b = rand([-3, 2, 4]);
        const right = m > 0 ? 'עולה' : 'יורדת';
        const opts = shuffle(['עולה', 'יורדת', 'קבועה (אופקית)', 'אי אפשר לדעת בלי x']);
        return {
          q: 'האם הפונקציה ' + fmtEq(m, b) + ' עולה או יורדת?',
          options: opts, answer: opts.indexOf(right),
          hint: 'בודקים את הסימן של השיפוע m: חיובי = עולה, שלילי = יורד.',
          explain: 'השיפוע הוא ' + ltr('m = ' + m) + ' (' + (m > 0 ? 'חיובי' : 'שלילי') + '), לכן הפונקציה ' + right + '.'
        };
      },
      () => {
        const m = rand(level === 'hard' ? [-3, -2, 2, 4] : [2, 3]);
        const root = rand([-3, -2, 2, 3, 4]);
        const b = -m * root;
        const right = '(' + root + ', 0)';
        const opts = uniqueOpts(right, ['(0, ' + root + ')', '(' + (-root) + ', 0)', '(0, ' + b + ')', '(' + m + ', 0)']);
        return {
          q: 'באיזו נקודה הפונקציה ' + fmtEq(m, b) + ' חותכת את ציר x?',
          options: opts, answer: opts.indexOf(right),
          hint: 'על ציר x תמיד y = 0. פתרו ' + fmtEq(m, b).replace('y = ', '') + ' = 0.',
          explain: 'מציבים y = 0: ' + m + 'x = ' + (-b) + ' → x = ' + root + ', לכן הנקודה היא (' + root + ', 0).'
        };
      }
    ];
    return shuffle(makers).slice(0, count).map((fn) => fn());
  }

  let demoExam = null;
  function renderDemoExam() {
    const stage = $('demo-exam-stage');
    if (!demoExam) return;
    const { qs, i, score, picked, hint } = demoExam;
    if (i >= qs.length) {
      const box = make('div', null, { className: 'exam-score' });
      const msg = score === qs.length ? 'מושלם! מוכנים למבחן!' : score >= Math.ceil(qs.length * 0.6) ? 'עבודה מעולה! עוד קצת תרגול ואתם על 100.' : 'התחלה טובה! שווה לעבור רגע על הלוח ולנסות שוב.';
      const again = make('button', 'לנסות שוב', { type: 'button' });
      again.addEventListener('click', () => { demoExam = { qs, i: 0, score: 0, picked: null, hint: false }; renderDemoExam(); });
      const fresh = make('button', 'מבחן חדש', { type: 'button', className: 'btn-yellow' });
      fresh.addEventListener('click', startDemoExam);
      const foot = make('div', null, { className: 'exam-foot' });
      foot.append(fresh, again);
      box.append(make('strong', '🏆 ציון: ' + score + ' מתוך ' + qs.length), make('p', msg), foot);
      stage.replaceChildren(box);
      return;
    }
    const item = qs[i];
    const top = make('div', null, { className: 'exam-top' });
    top.append(make('span', 'שאלה ' + (i + 1) + ' מתוך ' + qs.length), make('span', '🏆 ' + score));
    const bar = make('div', null, { className: 'exam-bar' });
    const fill = make('i');
    fill.style.width = Math.round(((i + (picked !== null ? 1 : 0)) / qs.length) * 100) + '%';
    bar.append(fill);
    const choices = make('div', null, { className: 'exam-choices' });
    item.options.forEach((opt, idx) => {
      const b = make('button', opt, { type: 'button', className: 'exam-choice', dir: 'auto', disabled: picked !== null });
      if (picked !== null) {
        if (idx === item.answer) b.classList.add('ok');
        else if (idx === picked) b.classList.add('no');
      }
      b.addEventListener('click', () => {
        if (demoExam.picked !== null) return;
        demoExam.picked = idx;
        if (idx === item.answer) demoExam.score++;
        renderDemoExam();
      });
      choices.append(b);
    });
    const nodes = [top, bar, make('p', item.q, { className: 'exam-q', dir: 'auto' }), choices];
    if (hint && picked === null) nodes.push(make('p', '💡 ' + item.hint, { className: 'exam-hint' }));
    if (picked !== null) nodes.push(make('p', (picked === item.answer ? '✅ ' : '📌 ') + item.explain, { className: 'exam-explain' }));
    const foot = make('div', null, { className: 'exam-foot' });
    if (picked === null && !hint) {
      const hb = make('button', '💡 רמז', { type: 'button' });
      hb.addEventListener('click', () => { demoExam.hint = true; renderDemoExam(); });
      foot.append(hb);
    }
    if (picked !== null) {
      const nxt = make('button', i + 1 < qs.length ? 'לשאלה הבאה ←' : 'לציון הסופי 🏆', { type: 'button', className: 'main' });
      nxt.addEventListener('click', () => { demoExam.i++; demoExam.picked = null; demoExam.hint = false; renderDemoExam(); });
      foot.append(nxt);
    }
    if (foot.childElementCount) nodes.push(foot);
    stage.replaceChildren(...nodes);
  }
  function startDemoExam() {
    demoExam = { qs: makeDemoQuestions($('demo-level').value, Number($('demo-len').value)), i: 0, score: 0, picked: null, hint: false };
    $('demo-exam-stage').hidden = false;
    renderDemoExam();
  }
  $('demo-make-exam').addEventListener('click', startDemoExam);
})();
