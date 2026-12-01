(function (root) {
  'use strict';

  // Turns what was typed into the watcher address, or null. Only addresses on a
  // home or school network are accepted, so a link cannot send students to a website.
  function watchUrl(typed) {
    // Copying next to Hebrew can bring invisible direction marks along. A whole
    // pasted student link also works: only the part after # is used.
    const clean = String(typed).replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '').replace(/^\s*https:\/\/githubadminmanager\.github\.io\/smart-teacher-board\/?#/, '');
    const m = /^\s*(?:http:\/\/)?(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?::8771)?\/?\s*$/.exec(clean);
    if (!m) return null;
    const [a, b, c, d] = m.slice(1).map(Number);
    if ([a, b, c, d].some((n) => n > 255)) return null;
    const local = a === 10 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31);
    return local ? 'http://' + [a, b, c, d].join('.') + ':8771/' : null;
  }
  root.watchUrl = watchUrl;

  // The class code from the teacher's screen (made by classCode in the app).
  // Returns { url, pin }, or null. It can only ever lead to an address on a home
  // or school network.
  function readClassCode(typed) {
    const LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
    const clean = String(typed).replace(/[​-‏‪-‮⁦-⁩﻿]/g, '')
      .replace(/^\s*https:\/\/githubadminmanager\.github\.io\/smart-teacher-board\/?#/, '')
      .toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
    if (!/^[0-9A-HJKMNP-TV-Z]{6,11}$/.test(clean)) return null;
    let number = 0;
    for (const letter of clean.slice(0, -1)) number = number * 32 + LETTERS.indexOf(letter);
    if (LETTERS[number % 31] !== clean.slice(-1)) return null;
    const kind = number % 3, rest = (number - kind) / 3;
    const pin = rest % 1000000, host = Math.floor(rest / 1000000);
    if (host >= [65536, 16777216, 1048576][kind]) return null;
    const low = [Math.floor(host / 256) % 256, host % 256];
    const parts = kind === 0 ? [192, 168, ...low] : kind === 1 ? [10, Math.floor(host / 65536), ...low] : [172, 16 + Math.floor(host / 65536), ...low];
    return { url: 'http://' + parts.join('.') + ':8771/', pin: String(pin).padStart(6, '0') };
  }
  root.readClassCode = readClassCode;
  // A home code is the tunnel's words, a dot and a long secret. It can only ever
  // lead to a trycloudflare.com address.
  function readHomeCode(typed) {
    const clean = String(typed).replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff\s]/g, '')
      .replace(/^https:\/\/githubadminmanager\.github\.io\/smart-teacher-board\/?#/i, '');
    const m = /^([a-z0-9]+(?:-[a-z0-9]+){1,9})\.([0-9a-hjkmnp-tv-z]{12})$/i.exec(clean);
    return m ? 'https://' + m[1].toLowerCase() + '.trycloudflare.com/#h-' + m[2].toUpperCase() : null;
  }
  root.readHomeCode = readHomeCode;
  // Where a student goes: with a class code the sharing number goes along.
  function joinTarget(typed) {
    const home = readHomeCode(typed);
    if (home) return home;
    const code = readClassCode(typed);
    return code ? code.url + '#' + code.pin : watchUrl(typed);
  }
  if (!root.document) return;

  const TEXT = {
    "en": {
      "probTitle": "Why I made it",
      "probIntro": "Small problems in a lesson add up. I hate it when things are not all in one place, so I wanted one helper for all of them.",
      "p4Title": "Copying instead of listening",
      "p4Body": "While you rush to write everything down, it is easy to miss the explanation.",
      "p5Title": "What was the homework?",
      "p5Body": "It is on the board for a short time. Later, you are not sure which page or which questions.",
      "p6Title": "Everything is spread out",
      "p6Body": "Notes, books, links and homework live in different places.",
      "probEnd": "So the idea is simple: the board, the notes, the homework and the class books, together in one place.",
      "heroSub": "Every student gets the board: from the back row, after it’s erased, and when they missed class.",
      "heroDemo": "Try the demo",
      "heroFilm": "Watch the video",
      "navDemo": "Demo",
      "p1Title": "The back row can’t see",
      "p1Body": "Small writing, glare, or someone sitting in front.",
      "p2Title": "Erased too soon",
      "p2Body": "The board is wiped before everyone has copied it.",
      "p3Title": "Sick at home",
      "p3Body": "A missed lesson means asking around for notes and homework.",
      "m1Title": "Catch up at home",
      "m1Body": "Open the lesson notes and homework your teacher sends you.",
      "rights": "All rights reserved.",
      "stepsHead": "Before class",
      "c4Body": "Students join with a class code to read, copy and save the board.",
      "c4Title": "Everyone can read along",
      "c3Body": "ChatGPT turns the board into typed notes and picks out homework.",
      "c3Title": "ChatGPT types it up",
      "c2Body": "Draw a box around the writing. The laptop captures it when it changes.",
      "c2Title": "It sees only the board",
      "c1Body": "A camera connected to the teacher’s laptop looks at the board.",
      "c1Title": "The teacher writes",
      "soundLabel": "Music and sounds",
      "soundNote": "Music starts with your first click, tap or key.",
      "beginQuiet": "Explore without sound",
      "begin": "Begin",
      "word2": "Helper",
      "word1": "Board",
      "joinHead": "Join a class or set one up",
      "motionPlay": "Play animations",
      "motionPause": "Pause animations",
      "skip": "Skip to the content",
      "otherLang": "עברית",
      "navFeatures": "Features",
      "navHow": "How it works",
      "navVideo": "Video",
      "navSetup": "Set up for your class",
      "navJoin": "Join a class",
      "o1Title": "Class books",
      "o1Body": "Open the books and links your teacher adds, next to the board.",
      "o3Title": "Copy to your notebook",
      "o3Body": "Fit the board onto notebook pages and copy it line by line.",
      "featTitle": "The board, notes and homework",
      "f1Title": "Typed board notes",
      "f1Body": "Read the board in Hebrew, English and maths on your screen.",
      "f2Title": "Homework",
      "f2Body": "Keep the homework from the board with the lesson.",
      "vidTitle": "Ever been this student?",
      "vidLabel": "Board Helper cartoon",
      "vidSub": "A short story. Turn your sound on.",
      "joinTitle": "Students",
      "joinDesc": "On the class Wi-Fi, enter your class code. At home, use the home code from your teacher.",
      "addrLabel": "Class code or home code",
      "watchBtn": "Watch the board",
      "joinNote": "Use the code your teacher shares.",
      "setupCardTitle": "Teachers and admins",
      "setupCardDesc": "Run Board Helper on one laptop, point a camera at the board and share it.",
      "chk1": "Runs on one laptop",
      "chk2": "Uses your own ChatGPT sign-in",
      "chk3": "Saves your class notes",
      "openGuide": "Open the setup guide",
      "copyBtn": "Copy",
      "copiedBtn": "Copied!",
      "footSetup": "Class Setup",
      "footJoin": "Join a class",
      "footHome": "Home",
      "setupTitle": "Set up your class",
      "setupSub": "One laptop, a camera and your ChatGPT account.",
      "openAdminShort": "Open Board Helper on this laptop",
      "camHead": "Connect a camera",
      "camU": "USB webcam",
      "st1Title": "Choose a camera",
      "st1Body": "Connect a webcam or phone, then choose it in Board Helper.",
      "st3Title": "Sign in and create a class",
      "st3Body": "Sign in with your ChatGPT account, then create your class.",
      "st4Title": "Frame the board",
      "st4Body": "Turn on the camera and draw a box around the board.",
      "st6Title": "Share the class code",
      "st6Body": "Press Share. Students on the same Wi-Fi join with the class code.",
      "badAddr": "That code is not right. Check every letter and number.",
      "notesTitle": "Saved lessons",
      "notesBody": "Find your lesson notes in a folder for each subject.",
      "setupOpenNote": "Board Helper needs to be running on this laptop.",
      "camPhone": "Phone camera",
      "camUsbBody": "Plug it into the laptop, point it at the board and select it in Board Helper.",
      "camPhoneBody": "Connect your phone with a webcam app, or USB Webcam mode if your phone supports it. Then select it in Board Helper."
    },
    "he": {
      "probTitle": "למה עשיתי את זה",
      "probIntro": "בעיות קטנות בשיעור מצטברות. מציק לי כשדברים לא נמצאים במקום אחד, אז רציתי עוזר אחד לכולן.",
      "p4Title": "מעתיקים במקום להקשיב",
      "p4Body": "כשממהרים לכתוב הכול, קל לפספס את ההסבר.",
      "p5Title": "מה היו שיעורי הבית?",
      "p5Body": "הם על הלוח לזמן קצר. אחר כך לא בטוחים איזה עמוד ואילו שאלות.",
      "p6Title": "הכול מפוזר",
      "p6Body": "סיכומים, ספרים, קישורים ושיעורי בית נמצאים במקומות שונים.",
      "probEnd": "אז הרעיון פשוט: הלוח, הסיכומים, שיעורי הבית וספרי הכיתה, יחד במקום אחד.",
      "heroSub": "הלוח מגיע לכל תלמיד: מהשורה האחורית, אחרי שמחקו אותו, וגם כשהחסירו שיעור.",
      "heroDemo": "לנסות הדגמה",
      "heroFilm": "לצפות בסרטון",
      "navDemo": "הדגמה",
      "p1Title": "מהשורה האחורית לא רואים",
      "p1Body": "כתב קטן, סנוור, או מישהו שיושב לפניכם.",
      "p2Title": "מחקו מוקדם מדי",
      "p2Body": "הלוח נמחק לפני שכולם הספיקו להעתיק.",
      "p3Title": "חולים בבית",
      "p3Body": "שיעור שהחסרתם אומר לחפש סיכום ושיעורי בית.",
      "m1Title": "השלמת שיעור בבית",
      "m1Body": "פותחים את הסיכומים ושיעורי הבית שהמורה שולחים.",
      "rights": "כל הזכויות שמורות.",
      "stepsHead": "לפני השיעור",
      "c4Body": "מצטרפים עם קוד כיתה כדי לקרוא, להעתיק ולשמור את הלוח.",
      "c4Title": "כולם קוראים יחד",
      "c3Body": "ChatGPT הופך את הכתוב לסיכום מוקלד ומוצא את שיעורי הבית.",
      "c3Title": "ChatGPT מקליד",
      "c2Body": "מסמנים תיבה סביב הכתב. המחשב מצלם את האזור כשהוא משתנה.",
      "c2Title": "המצלמה רואה רק את הלוח",
      "c1Body": "מצלמה שמחוברת למחשב הנייד של המורה מצלמת את הלוח.",
      "c1Title": "המורה כותבים",
      "soundLabel": "מוזיקה וצלילים",
      "soundNote": "המוזיקה מתחילה בלחיצה או בהקשה הראשונה.",
      "beginQuiet": "להמשיך בלי קול",
      "begin": "מתחילים",
      "word2": "הלוח",
      "word1": "עוזר",
      "joinHead": "מצטרפים לכיתה או מתקינים כיתה",
      "motionPlay": "הפעלת האנימציות",
      "motionPause": "עצירת האנימציות",
      "skip": "דילוג לתוכן",
      "otherLang": "English",
      "navFeatures": "יכולות",
      "navHow": "איך זה עובד",
      "navVideo": "סרטון",
      "navSetup": "התקנה לכיתה",
      "navJoin": "הצטרפות לכיתה",
      "o1Title": "ספרי הכיתה",
      "o1Body": "פותחים את הספרים והקישורים שהמורה מוסיפים, ליד הלוח.",
      "o3Title": "העתקה למחברת",
      "o3Body": "מסדרים את הלוח בעמודי מחברת ומעתיקים שורה אחרי שורה.",
      "featTitle": "הלוח, הסיכומים ושיעורי הבית",
      "f1Title": "סיכום מוקלד מהלוח",
      "f1Body": "קוראים את הלוח בעברית, באנגלית ובמתמטיקה על המסך שלכם.",
      "f2Title": "שיעורי בית",
      "f2Body": "שומרים את שיעורי הבית מהלוח יחד עם השיעור.",
      "vidTitle": "קרה לכם פעם?",
      "vidLabel": "סרטון האנימציה של עוזר הלוח",
      "vidSub": "סיפור קצר. להפעיל קול.",
      "joinTitle": "תלמידים",
      "joinDesc": "בכיתה מתחברים ל-Wi-Fi ומקלידים את קוד הכיתה. בבית משתמשים בקוד הבית מהמורה.",
      "addrLabel": "קוד כיתה או קוד בית",
      "watchBtn": "צפייה בלוח",
      "joinNote": "משתמשים בקוד שהמורה משתפים.",
      "setupCardTitle": "מורים ומנהלים",
      "setupCardDesc": "מריצים את עוזר הלוח על מחשב אחד, מכוונים מצלמה ללוח ומשתפים.",
      "chk1": "רץ על מחשב נייד אחד",
      "chk2": "משתמש בהתחברות ה־ChatGPT שלך",
      "chk3": "שומר את סיכומי השיעורים",
      "openGuide": "פתיחת מדריך ההתקנה",
      "copyBtn": "העתקה",
      "copiedBtn": "הועתק!",
      "footSetup": "התקנה לכיתה",
      "footJoin": "הצטרפות לכיתה",
      "footHome": "דף הבית",
      "setupTitle": "הכנת הכיתה",
      "setupSub": "מחשב נייד אחד, מצלמה וחשבון ה-ChatGPT שלכם.",
      "openAdminShort": "פתיחת עוזר הלוח במחשב הזה",
      "camHead": "חיבור מצלמה",
      "camU": "מצלמת USB",
      "st1Title": "בוחרים מצלמה",
      "st1Body": "מחברים מצלמת רשת או טלפון ובוחרים אותם בעוזר הלוח.",
      "st3Title": "מתחברים ויוצרים כיתה",
      "st3Body": "מתחברים לחשבון ה-ChatGPT שלכם ויוצרים כיתה.",
      "st4Title": "מסמנים את הלוח",
      "st4Body": "מפעילים את המצלמה ומסמנים תיבה סביב הלוח.",
      "st6Title": "משתפים את קוד הכיתה",
      "st6Body": "לוחצים על שיתוף. התלמידים מצטרפים באותה רשת Wi-Fi עם קוד הכיתה.",
      "badAddr": "הקוד לא נכון. בודקים כל אות ומספר.",
      "notesTitle": "שיעורים שמורים",
      "notesBody": "מוצאים את הסיכומים בתיקייה לכל מקצוע.",
      "setupOpenNote": "עוזר הלוח צריך לפעול במחשב הזה.",
      "camPhone": "מצלמת הטלפון",
      "camUsbBody": "מחברים למחשב הנייד, מכוונים אל הלוח ובוחרים את המצלמה בעוזר הלוח.",
      "camPhoneBody": "מחברים את הטלפון בעזרת אפליקציית מצלמת רשת, או במצב מצלמת USB אם הטלפון תומך בו. אחר כך בוחרים אותו בעוזר הלוח."
    }
  };

  let lang = 'en';
  try {
    const qLang = new URLSearchParams(window.location.search).get('lang');
    lang = qLang || localStorage.getItem('bh-door-lang') || ((navigator.language || '').startsWith('he') ? 'he' : 'en');
  } catch (e) { /* storage blocked */ }
  if (!TEXT[lang]) lang = 'en';

  function applyLang() {
    // A language supplied in the URL also follows visitors to the other pages.
    try { localStorage.setItem('bh-door-lang', lang); } catch (e) { /* storage blocked */ }
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
    const dict = TEXT[lang];
    for (const el of document.querySelectorAll('[data-t]')) {
      const val = dict[el.dataset.t];
      if (val !== undefined) el.textContent = val;
    }
    showFilm();
    for (const el of document.querySelectorAll('[data-t-label]')) {
      const val = dict[el.dataset.tLabel];
      if (val !== undefined) el.setAttribute('aria-label', val);
    }
  }

  // The video follows the language button: the Hebrew one or the English one.
  function showFilm() {
    const film = document.querySelector('video[data-src-en]');
    if (!film) return;
    const he = lang === 'he';
    const src = he ? film.dataset.srcHe : film.dataset.srcEn;
    if (film.getAttribute('src') === src) return;
    film.pause();
    film.setAttribute('poster', he ? film.dataset.posterHe : film.dataset.posterEn);
    film.setAttribute('src', src);
  }

  const menuBtn = document.getElementById('menu-toggle');
  const navLinks = document.getElementById('nav-links');
  if (menuBtn && navLinks) {
    menuBtn.addEventListener('click', () => {
      const open = navLinks.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    function closeMenu() {
      navLinks.classList.remove('is-open');
      menuBtn.setAttribute('aria-expanded', 'false');
    }
    navLinks.addEventListener('click', (event) => { if (event.target.closest('a')) closeMenu(); });
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeMenu(); });
  }

  for (const btn of document.querySelectorAll('.copy-btn')) {
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy || '');
        btn.textContent = TEXT[lang].copiedBtn;
        setTimeout(() => { btn.textContent = TEXT[lang].copyBtn; }, 1600);
      } catch (e) { /* clipboard blocked */ }
    });
  }

  const shotTarget = new URLSearchParams(window.location.search).get('shot');
  if (shotTarget) {
    const scrollShot = () => {
      const el = document.getElementById(shotTarget);
      if (!el) return;
      document.documentElement.style.scrollBehavior = 'auto';
      const top = el.getBoundingClientRect().top + window.scrollY - 72;
      window.scrollTo(0, Math.max(0, top));
    };
    requestAnimationFrame(scrollShot);
    window.addEventListener('load', scrollShot);
  }

  const langBtn = document.getElementById('lang-toggle');
  if (langBtn) {
    langBtn.addEventListener('click', () => {
      lang = lang === 'he' ? 'en' : 'he';
      try { localStorage.setItem('bh-door-lang', lang); } catch (e) { /* storage blocked */ }
      applyLang();
    });
  }
  applyLang();

  const input = document.getElementById('address');
  if (input) {
    const fill = () => { const shared = window.location.hash.slice(1); if (joinTarget(shared)) input.value = shared; };
    input.addEventListener('input', () => { document.getElementById('error').textContent = ''; });
    window.addEventListener('hashchange', fill);
    fill();
    document.getElementById('watch').addEventListener('submit', (e) => {
      e.preventDefault();
      const url = joinTarget(input.value);
      if (url) window.location.assign(url);
      else document.getElementById('error').textContent = TEXT[lang].badAddr;
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
