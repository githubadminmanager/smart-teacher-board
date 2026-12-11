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
      tabTutor: '💬 מורה פרטי', tabExam: '📝 מבחן / כרטיסיות',
      tutorSub: 'שואלים שאלה על הלוח שלמעלה, או בוחרים שאלה מהירה (בהדגמה התשובות מוכנות מראש):',
      examSub: 'בוחרים שיעור או מקלידים נושא שניתן בכיתה — המערכת סורקת את הלוחות ויוצרת מבחן, כרטיסיות או PDF:',
      examLesson: 'מקצוע / שיעור מהכיתה', examTopic: 'סריקת לוחות הכיתה לפי נושא (אופציונלי)', examFormat: 'סוג תוצר',
      examLevel: 'רמה', examLen: 'כמות', levelEasy: 'קל', levelMid: 'בינוני', levelHard: 'מאתגר',
      makeExam: '✨ יצירה מהלוח', send: 'שליחה',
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
    const html = '<!doctype html><html lang="' + lang + '" dir="' + (lang === 'he' ? 'rtl' : 'ltr') + '"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><title>' + safe(t('fileTitle')) + '</title><body style="font:18px/1.7 system-ui;max-width:700px;margin:24px auto;padding:0 16px">' +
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

  // Dynamic multi-subject Demo Exam Maker, 3D Flashcards & Printable PDF Exam (up to 20 items)
  const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const ltr = (s) => '\u2066' + s + '\u2069';
  const fmtEq = (m, b) => ltr('y = ' + (m === 1 ? '' : m === -1 ? '−' : m < 0 ? '−' + Math.abs(m) : m) + 'x' + (b === 0 ? '' : b > 0 ? ' + ' + b : ' − ' + Math.abs(b)));
  const uniqueOpts = (right, cand) => {
    const out = [right];
    for (const c of shuffle(cand)) if (!out.includes(c) && out.length < 4) out.push(c);
    return shuffle(out);
  };
  const DEMO_BANKS = {
    history: {
      name: 'היסטוריה: המהפכה התעשייתית',
      items: [
        { q: 'באיזו מדינה התחילה המהפכה התעשייתית במאה ה־18?', options: ['בריטניה', 'צרפת', 'ספרד', 'איטליה'], answer: 0, front: 'איפה התחילה המהפכה התעשייתית?', back: 'בבריטניה (אנגליה) במאה ה־18.', hint: 'מדינה עם מרבצי פחם וברזל גדולים.', explain: 'המהפכה התעשייתית התחילה בבריטניה בזכות פחם, ברזל, נמלים ומושבות.' },
        { q: 'מי שכלל את מנוע הקיטור והפך אותו למנוע המרכזי של המפעלים?', options: ['ג׳יימס ואט', 'אלברט איינשטיין', 'גלילאו גליליי', 'נפוליאון בונפרטה'], answer: 0, front: 'מי שכלל את מנוע הקיטור?', back: 'ג׳יימס ואט (James Watt).', hint: 'יחידת ההספק "ואט" נקראת על שמו.', explain: 'ג׳יימס ואט שכלל את מנוע הקיטור ואפשר להניע מפעלים ורכבות.' },
        { q: 'מהו תהליך ה"עיור" שהתחזק בזמן המהפכה התעשייתית?', options: ['מעבר המוני מהכפרים אל הערים', 'בניית חוות חקלאיות חדשות', 'ביטול כל המפעלים בעיר', 'מעבר מסחר ליערות'], answer: 0, front: 'מהו תהליך העיור?', back: 'מעבר המוני של תושבים מהכפר אל העיר בחיפוש אחר עבודה במפעלים.', hint: 'המילה מגיעה מהשורש "עיר".', explain: 'עיור הוא מעבר גדול של אנשים מהכפרים לערים סביב המפעלים.' },
        { q: 'איזה כלי תחבורה חדש שינה את המסחר והנסיעות במאה ה־19?', options: ['רכבת הקיטור', 'מטוס סילון', 'רכב חשמלי', 'חללית'], answer: 0, front: 'איזה כלי תחבורה חדש נולד ממנוע הקיטור?', back: 'רכבת הקיטור ואוניית הקיטור.', hint: 'נוסעת על פסים ומונעת בקיטור.', explain: 'רכבות הקיטור קיצרו מרחקים והוזילו מאוד הובלת סחורות.' },
        { q: 'מה היה אחד הקשיים המרכזיים של הפועלים במפעלים בתחילת המהפכה?', options: ['שעות עבודה ארוכות ושכר נמוך', 'חופשות ארוכות מדי', 'עבודה מהבית בלבד', 'עודף רופאים במפעל'], answer: 0, front: 'מה אפיין את תנאי הפועלים במפעלים?', back: 'שעות עבודה ארוכות מאוד, שכר נמוך ותנאים צפופים ומסוכנים.', hint: 'הפועלים הקימו איגודים כדי לשפר את המצב.', explain: 'התנאים הקשים הובילו להקמת איגודי עובדים ולחוקי הגנה על עובדים.' },
        { q: 'איזה ענף תעשייה היה הראשון שעבר למיכון במפעלים?', options: ['תעשיית הטקסטיל (אריגה וטווייה)', 'תעשיית המחשבים', 'תעשיית הקולנוע', 'תעשיית התעופה'], answer: 0, front: 'איזה ענף עבר ראשון למיכון?', back: 'תעשיית הטקסטיל (מכונות טווייה ואריגה).', hint: 'קשור לבדים ובגדים.', explain: 'מכונות טווייה ואריגה הפכו את הטקסטיל לענף הממוכן הראשון.' },
        { q: 'מדוע הפחם היה חומר גלם קריטי במהפכה התעשייתית?', options: ['להפקת אנרגיה למנועי קיטור והתכת ברזל', 'לייצור זכוכית שקופה', 'לצביעת בגדים בלבד', 'להשקיית שדות'], answer: 0, front: 'למה שימש הפחם במהפכה התעשייתית?', back: 'להפקת חום וקיטור במנועים ולהתכת ברזל ופלדה.', hint: 'זה היה מקור האנרגיה העיקרי של המאה ה־19.', explain: 'הפחם הניע את מנועי הקיטור ואפשר ייצור ברזל בכמויות גדולות.' },
        { q: 'מה הייתה מטרת הקמת איגודי העובדים?', options: ['לשפר שכר, שעות עבודה ובטיחות', 'לסגור את כל בתי הספר', 'למנוע בניית רכבות', 'להעלות מיסים לפועלים'], answer: 0, front: 'למה הוקמו איגודי עובדים?', back: 'להיאבק על שכר הוגן, קיצור יום העבודה והגבלת עבודת ילדים.', hint: 'איחוד כוחות של הפועלים מול בעלי המפעלים.', explain: 'האיגודים פעלו לשיפור תנאי העבודה ולהגנה על זכויות העובדים.' }
      ]
    },
    english: {
      name: 'אנגלית: Present & Past Simple',
      items: [
        { q: 'איזה משפט כתוב נכון ב־Present Simple?', options: ['She walks to school every day.', 'She walk to school every day.', 'She walking to school every day.', 'She is walk to school every day.'], answer: 0, front: 'Present Simple עם He / She / It', back: 'מוסיפים s / es לפועל: She walks to school every day.', hint: 'עם He / She / It מוסיפים s לפועל.', explain: 'בגוף שלישי יחיד (he/she/it) מוסיפים s לפועל.' },
        { q: 'השלימו ב־Past Simple: "Yesterday we ____ a movie."', options: ['watched', 'watch', 'watches', 'watching'], answer: 0, front: 'Past Simple של watch', back: 'watched (פועל רגיל + ed).', hint: 'Yesterday מציין זמן עבר.', explain: 'לפעלים רגילים בזמן עבר מוסיפים ed: watch → watched.' },
        { q: 'מהי צורת העבר (V2) של הפועל החריג "go"?', options: ['went', 'goed', 'goes', 'going'], answer: 0, front: 'צורת עבר של go', back: 'went (פועל חריג).', hint: 'go הוא פועל חריג — לא מוסיפים ed.', explain: 'צורת העבר של go היא went.' },
        { q: 'איך שואלים נכון ב־Present Simple? "____ he like pizza?"', options: ['Does', 'Do', 'Is', 'Did'], answer: 0, front: 'מילת השאלה ב־Present Simple עם he/she/it', back: 'Does + פועל בצורת בסיס (Does he like...?).', hint: 'עם he/she/it משתמשים ב־Does.', explain: 'בשאלות בהווה פשוט עם he/she/it משתמשים ב־Does.' },
        { q: 'איך שוללים נכון ב־Past Simple? "They ____ go to the park."', options: ["didn't", "don't", "doesn't", "wasn't"], answer: 0, front: 'שלילה ב־Past Simple', back: "didn't + פועל בצורת בסיס (They didn't go).", hint: 'בעבר פשוט משתמשים ב־did not.', explain: "בשלילה בעבר פשוט משתמשים ב־didn't ואחריו פועל בבסיס." },
        { q: 'מהי צורת העבר (V2) של הפועל החריג "write"?', options: ['wrote', 'writed', 'writes', 'written'], answer: 0, front: 'צורת עבר של write', back: 'wrote.', hint: 'פועל חריג: write → wrote → written.', explain: 'צורת העבר של write היא wrote.' },
        { q: 'איזה ביטוי זמן מתאים ל־Present Simple?', options: ['every morning', 'yesterday', 'last week', 'two years ago'], answer: 0, front: 'ביטויי זמן של Present Simple', back: 'every day / always / usually / often / sometimes.', hint: 'Present Simple מתאר הרגלים ושגרה.', explain: 'every morning מתאר הרגל קבוע, ולכן מתאים להווה פשוט.' },
        { q: 'השלימו ב־Past Simple: "I ____ my homework an hour ago."', options: ['finished', 'finish', 'finishing', 'finishes'], answer: 0, front: 'Past Simple עם ago', back: 'finished (an hour ago = לפני שעה, זמן עבר).', hint: 'המילה ago תמיד מסמנת עבר.', explain: 'an hour ago מציין עבר, ולכן הפועל מקבל ed: finished.' }
      ]
    }
  };
  function makeMathQuestion(level, kind) {
    if (kind === 0) {
      const m = rand(level === 'easy' ? [2, 3, 4, 5, 6] : [-6, -5, -4, -3, -2, 2, 3, 5, 7]);
      const b = rand([-8, -6, -4, -1, 2, 5, 7, 9]);
      const right = String(m);
      const opts = uniqueOpts(right, [String(b), String(-m), String(m + b), String(m + 1), String(-b)]);
      return { q: 'מה השיפוע (m) של הפונקציה ' + fmtEq(m, b) + '?', options: opts, answer: opts.indexOf(right), front: 'מה השיפוע של ' + fmtEq(m, b) + '?', back: ltr('m = ' + m), hint: 'השיפוע m הוא המספר שכופל את x.', explain: 'במשוואה y = mx + b המקדם של x הוא ' + ltr(String(m)) + ', לכן ' + ltr('m = ' + m) + '.' };
    }
    if (kind === 1) {
      const m = rand([-4, -3, -2, 2, 3, 4, 5]);
      const b = rand(level === 'easy' ? [1, 2, 3, 5, 6, 8] : [-9, -7, -5, -4, -2, 3, 6, 8]);
      const right = ltr('(0, ' + b + ')');
      const opts = uniqueOpts(right, [ltr('(' + b + ', 0)'), ltr('(0, ' + m + ')'), ltr('(0, ' + (-b) + ')'), ltr('(' + m + ', ' + b + ')')]);
      return { q: 'באיזו נקודה הפונקציה ' + fmtEq(m, b) + ' חותכת את ציר y?', options: opts, answer: opts.indexOf(right), front: 'חיתוך עם ציר y של ' + fmtEq(m, b), back: right, hint: 'על ציר y תמיד x = 0, ואז נשאר רק b.', explain: 'מציבים x = 0 ומקבלים ' + ltr('y = ' + b) + ', לכן נקודת החיתוך היא ' + right + '.' };
    }
    if (kind === 2) {
      const m = rand(level === 'easy' ? [2, 3, 4] : [-4, -3, -2, 2, 3, 4, 5]);
      const b = rand([-5, -3, -1, 2, 4, 6]);
      const x = rand(level === 'hard' ? [-3, -2, 3, 4, 5] : [1, 2, 3, 4]);
      const y = m * x + b;
      const right = ltr('y = ' + y);
      const opts = uniqueOpts(right, [ltr('y = ' + (y + 2)), ltr('y = ' + (y - m)), ltr('y = ' + (m * x - b)), ltr('y = ' + (m + x + b))]);
      return { q: 'נתונה הפונקציה ' + fmtEq(m, b) + '. מה הערך של y כאשר ' + ltr('x = ' + x) + '?', options: opts, answer: opts.indexOf(right), front: fmtEq(m, b) + ' כאשר ' + ltr('x = ' + x), back: right, hint: 'מציבים ' + ltr('x = ' + x) + ' ומחשבים כפל לפני חיבור/חיסור.', explain: 'מציבים: ' + ltr('y = ' + m + ' · (' + x + ')' + (b >= 0 ? ' + ' + b : ' − ' + Math.abs(b)) + ' = ' + y) + '.' };
    }
    if (kind === 3) {
      const m = rand([-6, -5, -3, -2, -1, 2, 3, 4, 6]);
      const b = rand([-5, -2, 1, 3, 7]);
      const right = m > 0 ? 'עולה' : 'יורדת';
      const opts = shuffle(['עולה', 'יורדת', 'קבועה (אופקית)', 'אי אפשר לדעת בלי x']);
      return { q: 'האם הפונקציה ' + fmtEq(m, b) + ' עולה או יורדת?', options: opts, answer: opts.indexOf(right), front: 'האם ' + fmtEq(m, b) + ' עולה או יורדת?', back: right + ' (' + ltr('m = ' + m) + ')', hint: 'שיפוע חיובי = עולה, שיפוע שלילי = יורדת.', explain: 'השיפוע הוא ' + ltr('m = ' + m) + ' (' + (m > 0 ? 'חיובי' : 'שלילי') + '), לכן הפונקציה ' + right + '.' };
    }
    if (kind === 4) {
      const m = rand(level === 'hard' ? [-4, -3, -2, 2, 3, 4] : [2, 3, 4]);
      const root = rand([-4, -3, -2, 1, 2, 3, 4, 5]);
      const b = -m * root;
      const right = ltr('(' + root + ', 0)');
      const opts = uniqueOpts(right, [ltr('(0, ' + root + ')'), ltr('(' + (-root) + ', 0)'), ltr('(0, ' + b + ')'), ltr('(' + m + ', 0)')]);
      return { q: 'באיזו נקודה הפונקציה ' + fmtEq(m, b) + ' חותכת את ציר x?', options: opts, answer: opts.indexOf(right), front: 'חיתוך עם ציר x של ' + fmtEq(m, b), back: right, hint: 'על ציר x תמיד y = 0. השוו ל־0 ופתרו ל־x.', explain: 'מציבים y = 0 ומקבלים ' + ltr('x = ' + root) + ', לכן הנקודה היא ' + right + '.' };
    }
    // kind === 5: parallel lines
    const m = rand([-4, -3, -2, 2, 3, 5]);
    const b1 = rand([-5, -2, 1, 4]), b2 = rand([-7, 3, 6, 9].filter((v) => v !== b1));
    const right = fmtEq(m, b2);
    const opts = uniqueOpts(right, [fmtEq(-m, b2), fmtEq(m + 1, b1), fmtEq(b1 || 2, m), fmtEq(m - 2, b2)]);
    return { q: 'איזה ישר מקביל לישר ' + fmtEq(m, b1) + '?', options: opts, answer: opts.indexOf(right), front: 'מתי שני ישרים מקבילים?', back: 'כשיש להם אותו שיפוע m! למשל ' + right + ' מקביל ל־' + fmtEq(m, b1), hint: 'לישרים מקבילים יש בדיוק אותו שיפוע m.', explain: 'לישרים מקבילים אותו שיפוע ' + ltr('m = ' + m) + ', לכן ' + right + ' מקביל.' };
  }
  function buildDemoQuestions(lesson, topic, level, count) {
    const out = [];
    const seen = new Set();
    const want = topic.trim().toLowerCase();
    const wantWords = want ? want.split(/\s+/).filter((w) => w.length > 1) : [];
    const matchesTopic = (item, label) => {
      if (!wantWords.length) return true;
      const hay = (label + ' ' + item.q + ' ' + item.front + ' ' + item.back + ' ' + item.explain).toLowerCase();
      return wantWords.some((w) => hay.includes(w));
    };
    const addStatic = (bankKey) => {
      const bank = DEMO_BANKS[bankKey];
      for (const raw of shuffle(bank.items)) {
        if (!matchesTopic(raw, bank.name)) continue;
        const opts = shuffle(raw.options);
        const item = { ...raw, options: opts, answer: opts.indexOf(raw.options[raw.answer]) };
        if (!seen.has(item.q)) { seen.add(item.q); out.push(item); }
      }
    };
    if (lesson === 'history' || lesson === 'all') addStatic('history');
    if (lesson === 'english' || lesson === 'all') addStatic('english');
    if (lesson === 'math' || lesson === 'all') {
      let guard = 0;
      const mathLabel = 'מתמטיקה פונקציה ליניארית שיפוע חיתוך משוואה ישר מקביל';
      while (out.length < count && guard < 120) {
        guard++;
        const item = makeMathQuestion(level, guard % 6);
        if (!matchesTopic(item, mathLabel)) continue;
        if (!seen.has(item.q)) { seen.add(item.q); out.push(item); }
      }
    }
    return shuffle(out).slice(0, count);
  }
  function demoExamHeading() {
    const topic = ($('demo-topic')?.value || '').trim();
    const les = $('demo-lesson')?.selectedOptions?.[0]?.textContent || 'מתמטיקה';
    return topic || les;
  }
  function printDemoPdf(qs) {
    const sheet = $('demo-print-sheet');
    if (!sheet) return;
    const withKey = $('demo-with-key') ? $('demo-with-key').checked : true;
    const letters = ['א', 'ב', 'ג', 'ד'];
    const head = make('div', null, { className: 'pdf-head' });
    head.append(make('h1', 'מבחן תרגול: ' + demoExamHeading()), make('p', 'שם התלמיד/ה: ______________   ·   תאריך: __________   ·   ציון: _____ / 100'));
    const body = qs.map((item, idx) => {
      const box = make('div', null, { className: 'pdf-q' });
      box.append(make('p', (idx + 1) + '. ' + item.q, { dir: 'auto' }));
      const ul = make('ul', null, { className: 'pdf-opts' });
      item.options.forEach((opt, i) => ul.append(make('li', letters[i] + '. ' + opt, { dir: 'auto' })));
      box.append(ul);
      return box;
    });
    const nodes = [head, ...body];
    if (withKey) {
      const key = make('div', null, { className: 'pdf-key' });
      key.append(make('h2', 'דף תשובות והסברים'));
      qs.forEach((item, idx) => key.append(make('p', (idx + 1) + ') ' + letters[item.answer] + '. ' + item.options[item.answer] + ' — ' + item.explain, { dir: 'auto' })));
      nodes.push(key);
    }
    sheet.replaceChildren(...nodes);
    document.body.classList.add('printing');
    window.print();
  }
  window.addEventListener('afterprint', () => document.body.classList.remove('printing'));
  function downloadDemoExam(qs) {
    const withKey = $('demo-with-key') ? $('demo-with-key').checked : true;
    const safe = (s) => String(s || '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
    const letters = ['א', 'ב', 'ג', 'ד'];
    const title = demoExamHeading();
    const qHtml = qs.map((item, idx) => '<div class="q"><p><strong>' + (idx + 1) + '.</strong> ' + safe(item.q) + '</p><ul>' + item.options.map((o, i) => '<li>' + letters[i] + '. ' + safe(o) + '</li>').join('') + '</ul></div>').join('');
    const kHtml = withKey ? '<div class="key"><h2>דף תשובות והסברים</h2>' + qs.map((item, idx) => '<p><strong>' + (idx + 1) + ')</strong> ' + letters[item.answer] + '. ' + safe(item.options[item.answer]) + ' — ' + safe(item.explain) + '</p>').join('') + '</div>' : '';
    const html = '<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><title>' + safe(title) + '</title><style>body{font:16px/1.6 system-ui,sans-serif;max-width:780px;margin:24px auto;padding:0 18px;color:#111}.meta{border-bottom:2px solid #111;padding-bottom:10px;margin-bottom:18px;font-weight:700}.q{border:1px solid #bbb;border-radius:10px;padding:12px 14px;margin-bottom:14px;break-inside:avoid}ul{list-style:none;padding:0;margin:8px 0 0;display:grid;gap:5px}.key{page-break-before:always;break-before:page;border-top:2px solid #111;padding-top:16px;margin-top:24px}</style></head><body><h1>מבחן תרגול: ' + safe(title) + '</h1><p class="meta">שם התלמיד/ה: ______________   ·   תאריך: __________   ·   ציון: _____ / 100</p>' + qHtml + kHtml + '</body></html>';
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
    const a = make('a', null, { href: url, download: 'board-helper-exam.html' });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  let demoExam = null;
  function renderDemoFlashcards(stage) {
    const { qs, deck, mastered, flipped } = demoExam;
    if (!deck.length) {
      const box = make('div', null, { className: 'exam-score' });
      const again = make('button', 'לעבור שוב על הכרטיסיות', { type: 'button', className: 'btn-yellow' });
      again.addEventListener('click', () => { demoExam.deck = shuffle(qs.map((_, i) => i)); demoExam.mastered = 0; demoExam.flipped = false; renderDemoExam(); });
      const fresh = make('button', 'כרטיסיות חדשות', { type: 'button' });
      fresh.addEventListener('click', startDemoExam);
      const foot = make('div', null, { className: 'exam-foot' });
      foot.append(again, fresh);
      box.append(make('strong', '🎉 שלטת בכל ' + qs.length + ' הכרטיסיות!'), foot);
      stage.replaceChildren(box);
      return;
    }
    const card = qs[deck[0]];
    const top = make('div', null, { className: 'exam-top' });
    top.append(make('span', 'שליטה: ' + mastered + ' מתוך ' + qs.length), make('span', '🃏 נותרו ' + deck.length));
    const bar = make('div', null, { className: 'exam-bar' });
    const fill = make('i');
    fill.style.width = Math.round((mastered / qs.length) * 100) + '%';
    bar.append(fill);
    const wrap = make('div', null, { className: 'flash-wrap' });
    const btn = make('button', null, { type: 'button', className: 'flash-card' + (flipped ? ' flipped' : '') });
    const front = make('div', null, { className: 'flash-face front' });
    front.append(make('span', 'שאלה / מושג', { className: 'flash-tag' }), make('p', card.front || card.q, { className: 'flash-text', dir: 'auto' }), make('span', 'לחיצה להפיכה ↻', { className: 'flash-tap' }));
    const back = make('div', null, { className: 'flash-face back' });
    back.append(make('span', 'תשובה והסבר', { className: 'flash-tag' }), make('p', card.back || card.options[card.answer], { className: 'flash-text', dir: 'auto' }));
    btn.append(front, back);
    btn.addEventListener('click', () => { demoExam.flipped = !demoExam.flipped; renderDemoExam(); });
    wrap.append(btn);
    const actions = make('div', null, { className: 'flash-actions' });
    const ok = make('button', 'ידעתי ✅', { type: 'button', className: 'ok' });
    ok.addEventListener('click', () => { demoExam.deck.shift(); demoExam.mastered++; demoExam.flipped = false; renderDemoExam(); });
    const ag = make('button', 'לחזור שוב 🔁', { type: 'button', className: 'again' });
    ag.addEventListener('click', () => { demoExam.deck.push(demoExam.deck.shift()); demoExam.flipped = false; renderDemoExam(); });
    actions.append(ok, ag);
    stage.replaceChildren(top, bar, wrap, actions);
  }
  function renderDemoPdf(stage) {
    const { qs } = demoExam;
    const box = make('div', null, { className: 'pdf-preview' });
    const row = make('div', null, { className: 'pdf-row' });
    const pr = make('button', '📄 הדפסה / שמירה כ-PDF', { type: 'button', className: 'btn-yellow' });
    pr.addEventListener('click', () => printDemoPdf(qs));
    const dl = make('button', '⬇️ הורדת קובץ מבחן', { type: 'button', className: 'main' });
    dl.addEventListener('click', () => downloadDemoExam(qs));
    row.append(pr, dl);
    const ol = make('ol');
    qs.forEach((item) => ol.append(make('li', item.q, { dir: 'auto' })));
    box.append(make('strong', '📄 ' + demoExamHeading() + ' (' + qs.length + ' שאלות)'), row, ol);
    stage.replaceChildren(box);
  }
  function renderDemoExam() {
    const stage = $('demo-exam-stage');
    if (!demoExam) return;
    if (demoExam.format === 'cards') { renderDemoFlashcards(stage); return; }
    if (demoExam.format === 'pdf') { renderDemoPdf(stage); return; }
    const { qs, i, score, picked, hint } = demoExam;
    if (i >= qs.length) {
      const box = make('div', null, { className: 'exam-score' });
      const msg = score === qs.length ? 'מושלם! מוכנים למבחן!' : score >= Math.ceil(qs.length * 0.6) ? 'עבודה מעולה! עוד קצת תרגול ואתם על 100.' : 'התחלה טובה! שווה לעבור רגע על הלוח ולנסות שוב.';
      const again = make('button', 'לנסות שוב', { type: 'button' });
      again.addEventListener('click', () => { demoExam = { ...demoExam, i: 0, score: 0, picked: null, hint: false }; renderDemoExam(); });
      const fresh = make('button', 'מבחן חדש', { type: 'button', className: 'btn-yellow' });
      fresh.addEventListener('click', startDemoExam);
      const pdf = make('button', '📄 שמירה כ-PDF', { type: 'button', className: 'main' });
      pdf.addEventListener('click', () => printDemoPdf(qs));
      const foot = make('div', null, { className: 'exam-foot' });
      foot.append(fresh, again, pdf);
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
    const lesson = $('demo-lesson').value;
    const topic = $('demo-topic').value.trim();
    const level = $('demo-level').value;
    const count = Number($('demo-len').value);
    const format = $('demo-format').value;
    const qs = buildDemoQuestions(lesson, topic, level, count);
    if (!qs.length) {
      $('demo-exam-status').textContent = 'לא נמצאו שאלות שמתאימות לנושא "' + topic + '" — נסו מילה אחרת או "כל השיעורים בכיתה".';
      $('demo-exam-stage').hidden = true;
      return;
    }
    $('demo-exam-status').textContent = 'נסרקו לוחות הכיתה: נמצאו ' + qs.length + ' פריטים עבור ' + demoExamHeading() + '.';
    demoExam = { format, qs, i: 0, score: 0, picked: null, hint: false, deck: qs.map((_, k) => k), mastered: 0, flipped: false };
    $('demo-exam-stage').hidden = false;
    renderDemoExam();
  }
  $('demo-make-exam').addEventListener('click', startDemoExam);
})();
