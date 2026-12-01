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
      says: '📖 על הלוח כתוב עמוד 48.', openBook: 'לפתוח את ספר המתמטיקה, עמוד 48', bookName: 'עמוד 48 לדוגמה', close: 'סגירה', bookText: 'עמוד מומצא להדגמה. באפליקציה עצמה המורה מוסיפים קישור לספר של הכיתה.',
      homework: 'שיעורי בית', hwText: 'עמוד 48, שאלות 1 עד 3. להגשה ביום חמישי.',
      missed: 'החסרתם שיעור?', missedText: 'המורה יכולים לשמור את היום כקובץ אחד ולשלוח. הנה דוגמה.', getFile: 'הורדת קובץ לדוגמה', fileTitle: 'מה החסרתם בשיעור (דוגמה)',
      board: ['פונקציה ליניארית', 'y = mx + b', 'm הוא השיפוע', 'b הוא המקום שבו הישר חוצה את ציר y', 'דוגמה: y = 3x − 4  ←  (0, −4)', 'לפתוח את ספר המתמטיקה בעמוד 48'] }
  };
  let lang = 'en';
  try { lang = new URLSearchParams(location.search).get('lang') || localStorage.getItem('bh-door-lang') || ((navigator.language || '').startsWith('he') ? 'he' : 'en'); } catch (e) { /* storage blocked */ }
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
})();
