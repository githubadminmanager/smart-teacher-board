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
    const direct = /^https:\/\/([a-z0-9]+(?:-[a-z0-9]+){1,9})\.trycloudflare\.com\/?#h-([0-9a-hjkmnp-tv-z]{12})$/i.exec(clean);
    const m = direct || /^([a-z0-9]+(?:-[a-z0-9]+){1,9})\.([0-9a-hjkmnp-tv-z]{12})$/i.exec(clean);
    return m ? 'https://' + m[1].toLowerCase() + '.trycloudflare.com/#h-' + m[2].toUpperCase() : null;
  }
  root.readHomeCode = readHomeCode;
  // Stable hosted classrooms use a short BH-prefixed code, never a home IP.
  function readRelayCode(typed) {
    const relayBase = "https://board-helper-class-relay.carefulwoodpecker8.chatgpt.site";
    const siteBase = "https://githubadminmanager.github.io/smart-teacher-board";
    let clean=String(typed).trim().replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff\s]/g,'');
    if (/^https:\/\//i.test(clean)) {
      const allowed = [
        siteBase+'/student.html#',
        'https://boardhelper-il.vercel.app/student#',
        'https://boardhelper-il.vercel.app/student.html#',
        relayBase+'/student.html#',
        relayBase+'/student#',
        relayBase+'/#'
      ];
      if (root.location && /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(root.location.origin)) {
        allowed.push(root.location.origin + '/student#', root.location.origin + '/student.html#');
      }
      const prefix = allowed.find(part => clean.toLowerCase().startsWith(part.toLowerCase()));
      if (!prefix) return null;
      const code=clean.slice(prefix.length).toUpperCase();
      return /^[0-9A-HJKMNP-TV-Z]{8}$/.test(code) ? siteBase+'/student.html#'+code : null;
    }
    const code=/^BH-?([0-9A-HJKMNP-TV-Z]{4})-?([0-9A-HJKMNP-TV-Z]{4})$/i.exec(clean);
    return code ? siteBase+'/student.html#'+(code[1]+code[2]).toUpperCase() : null;
  }
  root.readRelayCode = readRelayCode;
  // Where a student goes: with a class code the sharing number goes along.
  function joinTarget(typed) {
    const relay = readRelayCode(typed);
    if (relay) return relay;
    const home = readHomeCode(typed);
    if (home) return home;
    const code = readClassCode(typed);
    return code ? code.url + '#' + code.pin : watchUrl(typed);
  }
  root.joinTarget = joinTarget;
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
      "navDemo": "Demo",
      "navGame": "Game",
      "p1Title": "The back row can’t see",
      "p1Body": "Small writing, glare, or someone sitting in front.",
      "p2Title": "Erased too soon",
      "p2Body": "The board is wiped before everyone has copied it.",
      "p3Title": "Sick at home",
      "p3Body": "A missed lesson means asking around for notes and homework.",
      "m1Title": "AI tutor & practice exams",
      "m1Body": "Stuck on something from the board? Ask the AI tutor or build a practice exam and flashcards straight from the lesson.",
      "rights": "All rights reserved.",
      "c4Body": "Students join with a class code to read, copy and save the board.",
      "c4Title": "Everyone can read along",
      "c3Body": "ChatGPT turns the board into typed notes and picks out homework.",
      "c3Title": "ChatGPT types it up",
      "c2Body": "Draw a box around the writing. The laptop captures it when it changes.",
      "c2Title": "It sees only the board",
      "c1Body": "A camera connected to the teacher’s laptop looks at the board.",
      "c1Title": "The teacher writes",
      "soundLabel": "Music and sounds",
      "begin": "Begin",
      "word2": "Helper",
      "word1": "Board",
      "brand": "Board Helper",
      "joinHead": "Join a class or set one up",
      "motionPlay": "Play animations",
      "motionPause": "Pause animations",
      "skip": "Skip to the content",
      "otherLang": "עברית",
      "navHow": "How it works",
      "navVideo": "Video",
      "navSetup": "Set up for your class",
      "navPricing": "Pricing",
      "navAccount": "Account",
      "navJoin": "Join a class",
      "joinHint": "Students? Join here",
      "o1Title": "Class books",
      "o1Body": "Open the books and links your teacher adds, next to the board.",
      "o3Title": "Copy to your notebook",
      "o3Body": "The List view shows the board as a notebook page — lined or squared for maths — ready to copy.",
      "featTitle": "The board, notes and homework",
      "f1Title": "Typed board notes",
      "f1Body": "Read the board in Hebrew, English and maths — including tables and diagrams — on your screen.",
      "f2Title": "Homework and exams",
      "f2Body": "Keep homework and exam dates from the board with the lesson, with a countdown reminder to prepare.",
      "vidTitle": "Ever been this student?",
      "vidLabel": "Board Helper cartoon",
      "vidSub": "A short story. Turn your sound on.",
      "joinTitle": "Students",
      "joinDesc": "Enter your class code or open the link your teacher sends.",
      "addrLabel": "Class code or link",
      "watchBtn": "Join the class",
      "joinNote": "Paste your class link. Older class codes also work.",
      "tryDemoLink": "No class code? Try the live demo →",
      "setupCardTitle": "For teachers",
      "setupCardDesc": "Run Board Helper on one laptop, point a camera at the board and share it.",
      "chk1": "Runs on the teacher’s laptop",
      "chk2": "Uses your own ChatGPT sign-in",
      "chk3": "Saves your class notes",
      "openGuide": "Open the setup guide",
      "copyBtn": "Copy",
      "copiedBtn": "Copied!",
      "footSetup": "Set up for your class",
      "footJoin": "Join a class",
      "footHome": "Home",
      "footPrivacy": "Privacy",
      "footTerms": "Terms",
      "setupTitle": "Set up Board Helper for your class",
      "setupSub": "Board Helper runs on the teacher’s laptop in class, and students join from anywhere with the class link. Get these ready, and the app guides you through the rest.",
      "readyHead": "Have these ready",
      "readyNote": "That’s all. Inside Board Helper, a little cloud guides you through every step.",
      "ready1Title": "A laptop",
      "ready1Body": "Board Helper runs on the teacher’s laptop in class.",
      "ready2Title": "A camera",
      "ready2Body": "A webcam or a phone that can see the whole board.",
      "ready3Title": "A ChatGPT account",
      "ready3Body": "The teacher’s own. It reads the writing on the board.",
      "ready4Title": "Permission",
      "ready4Body": "Ask the school first.",
      "openAdminShort": "Open Board Helper on this laptop",
      "badAddr": "That code is not right. Check every letter and number.",
      "notesTitle": "Saved lessons & AI help",
      "notesBody": "Find every lesson by subject, reopen the real board, and practice with the built-in AI helper.",
      "setupOpenNote": "Board Helper needs to be running on this laptop.",
      "setupWord1": "Class",
      "setupWord2": "Setup",
      "dlZip": "Download coming soon",
      "tryLocalTitle": "Already set up on this laptop?",
      "tryLocalBody": "Start Board Helper on this laptop, then open it with the button below.",
      "goJoin": "Student? Join a class",
      "safeTitle": "Classroom safety rules",
      "safe1": "Point the camera only at the board, never at people",
      "safe2": "Recordings contain only the board and stay on your laptop.",
      "safe3": "Students get the board, homework and lessons, never your ChatGPT account or the camera video"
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
      "navDemo": "הדגמה",
      "navGame": "משחק",
      "p1Title": "מהשורה האחורית לא רואים",
      "p1Body": "כתב קטן, סנוור, או מישהו שיושב לפניכם.",
      "p2Title": "מחקו מוקדם מדי",
      "p2Body": "הלוח נמחק לפני שכולם הספיקו להעתיק.",
      "p3Title": "חולים בבית",
      "p3Body": "שיעור שהחסרתם אומר לחפש סיכום ושיעורי בית.",
      "m1Title": "מורה פרטי ומבחני תרגול",
      "m1Body": "לא הבנתם משהו מהלוח? שואלים את המורה הפרטי או יוצרים מבחן תרגול וכרטיסיות ישירות מהחומר של השיעור.",
      "rights": "כל הזכויות שמורות.",
      "c4Body": "מצטרפים עם קוד כיתה כדי לקרוא, להעתיק ולשמור את הלוח.",
      "c4Title": "כולם קוראים יחד",
      "c3Body": "ChatGPT הופך את הכתוב לסיכום מוקלד ומוצא את שיעורי הבית.",
      "c3Title": "ChatGPT מקליד",
      "c2Body": "מסמנים תיבה סביב הכתב. המחשב מצלם את האזור כשהוא משתנה.",
      "c2Title": "המצלמה רואה רק את הלוח",
      "c1Body": "מצלמה שמחוברת למחשב הנייד של המורה מצלמת את הלוח.",
      "c1Title": "המורה כותבים",
      "soundLabel": "מוזיקה וצלילים",
      "begin": "מתחילים",
      "word2": "הלוח",
      "word1": "עוזר",
      "brand": "עוזר הלוח",
      "joinHead": "מצטרפים לכיתה או מתקינים כיתה",
      "motionPlay": "הפעלת האנימציות",
      "motionPause": "עצירת האנימציות",
      "skip": "דילוג לתוכן",
      "otherLang": "English",
      "navHow": "איך זה עובד",
      "navVideo": "סרטון",
      "navSetup": "התקנה לכיתה",
      "navJoin": "הצטרפות לכיתה",
      "joinHint": "תלמידים? נכנסים כאן",
      "o1Title": "ספרי הכיתה",
      "o1Body": "פותחים את הספרים והקישורים שהמורה מוסיפים, ליד הלוח.",
      "o3Title": "העתקה למחברת",
      "o3Body": "תצוגת הרשימה מציגה את הלוח כעמוד מחברת (שורות או משבצות במתמטיקה), מוכן להעתקה.",
      "featTitle": "הלוח, הסיכומים ושיעורי הבית",
      "f1Title": "סיכום מוקלד מהלוח",
      "f1Body": "קוראים את הלוח בעברית, באנגלית ובמתמטיקה — כולל טבלאות ושרטוטים — ישירות על המסך.",
      "f2Title": "שיעורי בית ומבחנים",
      "f2Body": "שומרים את שיעורי הבית ותאריכי המבחנים מהלוח יחד עם השיעור, עם ספירה לאחור להתכונן.",
      "vidTitle": "קרה לכם פעם?",
      "vidLabel": "סרטון האנימציה של עוזר הלוח",
      "vidSub": "סיפור קצר. להפעיל קול.",
      "joinTitle": "תלמידים",
      "joinDesc": "מקלידים את קוד הכיתה או פותחים את הקישור שהמורה שולחים.",
      "addrLabel": "קוד או קישור הכיתה",
      "watchBtn": "הצטרפות לכיתה",
      "joinNote": "מדביקים את קישור הכיתה. גם קודי כיתה קודמים עובדים.",
      "tryDemoLink": "אין קוד כיתה? מנסים את ההדגמה החיה ←",
      "setupCardTitle": "למורים",
      "setupCardDesc": "מריצים את עוזר הלוח על מחשב אחד, מכוונים מצלמה ללוח ומשתפים.",
      "chk1": "רץ על המחשב הנייד של המורה",
      "chk2": "משתמש בהתחברות ה־ChatGPT שלך",
      "chk3": "שומר את סיכומי השיעורים",
      "openGuide": "פתיחת מדריך ההתקנה",
      "copyBtn": "העתקה",
      "copiedBtn": "הועתק!",
      "footSetup": "התקנה לכיתה",
      "footJoin": "הצטרפות לכיתה",
      "footHome": "דף הבית",
      "footPrivacy": "מדיניות פרטיות",
      "footTerms": "תנאי שימוש",
      "navPricing": "מחירים",
      "navAccount": "החשבון שלי",
      "setupTitle": "התקנת עוזר הלוח לכיתה",
      "setupSub": "עוזר הלוח רץ על המחשב הנייד של המורה בכיתה, והתלמידים מצטרפים מכל מקום עם קישור הכיתה. מכינים את אלה, והאפליקציה מדריכה בכל השאר.",
      "readyHead": "מה צריך להכין",
      "readyNote": "זה הכול. בתוך עוזר הלוח ענן קטן מלווה אתכם בכל שלב.",
      "ready1Title": "מחשב נייד",
      "ready1Body": "עוזר הלוח רץ על המחשב הנייד של המורה בכיתה.",
      "ready2Title": "מצלמה",
      "ready2Body": "מצלמת רשת או טלפון שרואים את כל הלוח.",
      "ready3Title": "חשבון ChatGPT",
      "ready3Body": "החשבון של המורה. הוא קורא את הכתוב על הלוח.",
      "ready4Title": "אישור",
      "ready4Body": "מבקשים קודם אישור מבית הספר.",
      "openAdminShort": "פתיחת עוזר הלוח במחשב הזה",
      "badAddr": "הקוד לא נכון. בודקים כל אות ומספר.",
      "notesTitle": "שיעורים שמורים ועוזר AI",
      "notesBody": "מוצאים כל שיעור בתיקייה לפי מקצוע, חוזרים ללוח המקורי ומתרגלים עם עוזר ה־AI.",
      "setupOpenNote": "עוזר הלוח צריך לפעול במחשב הזה.",
      "setupWord1": "התקנה",
      "setupWord2": "לכיתה",
      "dlZip": "ההורדה בקרוב",
      "tryLocalTitle": "כבר מותקן במחשב הזה?",
      "tryLocalBody": "מפעילים את עוזר הלוח במחשב הזה, ואז פותחים אותו בכפתור למטה.",
      "goJoin": "תלמידים? הצטרפות לכיתה",
      "safeTitle": "כללי בטיחות בכיתה",
      "safe1": "מכוונים את המצלמה אל הלוח בלבד, לעולם לא אל אנשים",
      "safe2": "ההקלטות כוללות רק את הלוח ונשארות במחשב הנייד.",
      "safe3": "התלמידים מקבלים את הלוח, שיעורי הבית והשיעורים, ואף פעם לא את חשבון ה-ChatGPT או את הווידאו מהמצלמה"
    }
  };

  let lang = 'en';
  try {
    const qLang = new URLSearchParams(window.location.search).get('lang');
    lang = 'he'; // Hebrew only for now (9 December 2026)
  } catch (e) { /* storage blocked */ }
  if (!TEXT[lang]) lang = 'en';

  const cloudMode = document.body?.dataset?.cloud === 'true';
  const CLOUD_TEXT = {
    en: {
      setupSub: 'Board Helper runs right in your browser — no download or installation needed. Students join from any device with the class code.',
      openAdminShort: 'Open Teacher App in browser',
      setupOpenNote: 'Runs directly in your browser — no install needed.',
      ready1Title: 'A browser',
      ready1Body: 'Open /teacher on any laptop, tablet or phone in class.',
      ready3Title: 'Built-in cloud AI',
      ready3Body: 'Reads the board and powers the student tutor automatically.',
      tryLocalTitle: 'Ready to start class?',
      tryLocalBody: 'Open the Teacher App right in this browser, turn on your camera, and share a live code with your class.'
    },
    he: {
      setupSub: 'עוזר הלוח רץ ישירות בדפדפן — בלי הורדה ובלי התקנה. התלמידים מצטרפים מכל מכשיר עם קוד הכיתה.',
      openAdminShort: 'פתיחת אפליקציית המורה בדפדפן',
      setupOpenNote: 'פועל ישירות בדפדפן — בלי הורדה ובלי התקנה.',
      ready1Title: 'דפדפן במחשב או בטלפון',
      ready1Body: 'פותחים את אפליקציית המורה ישירות מהדפדפן בכיתה — בלי להתקין כלום.',
      ready3Title: 'בינה מלאכותית מובנית בענן',
      ready3Body: 'קוראת את הלוח ומפעילה מורה פרטי ויוצר מבחנים אוטומטית.',
      tryLocalTitle: 'מוכנים להתחיל שיעור?',
      tryLocalBody: 'פותחים את אפליקציית המורה ישירות בדפדפן, מכוונים מצלמה ללוח ומשתפים קוד חי לכיתה.'
    }
  };

  function applyLang() {
    // A language supplied in the URL also follows visitors to the other pages.
    try { localStorage.setItem('bh-door-lang', lang); } catch (e) { /* storage blocked */ }
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
    const dict = cloudMode ? { ...TEXT[lang], ...(CLOUD_TEXT[lang] || {}) } : TEXT[lang];
    for (const el of document.querySelectorAll('[data-t]')) {
      const val = dict[el.dataset.t];
      if (val !== undefined) el.textContent = val;
    }
    if (cloudMode) {
      for (const a of document.querySelectorAll('a[href^="http://localhost:8770"]')) {
        a.href = '/teacher';
        a.removeAttribute('target');
        a.removeAttribute('rel');
      }
      for (const a of document.querySelectorAll('a[href="/teacher"]')) {
        a.addEventListener('click', async (e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey) return;
          e.preventDefault();
          try {
            const r = await fetch('/api/auth/me', { credentials: 'same-origin' });
            const data = r.ok ? await r.json() : null;
            if (!data || !data.user) {
              window.location.assign('/account?role=teacher&next=' + encodeURIComponent('/teacher'));
              return;
            }
          } catch (_) {}
          window.location.assign('/teacher');
        });
      }
      for (const soon of document.querySelectorAll('.btn.soon[data-t="dlZip"]')) soon.hidden = true;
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
    const watchForm = document.getElementById('watch');
    let savedBtn = null;
    function renderSavedClassLink() {
      let code = '', name = '';
      try {
        const raw = localStorage.getItem('watch-home') || '';
        if (/^[0-9A-HJKMNP-TV-Z]{8}$/i.test(raw)) code = raw.toUpperCase();
        const saved = JSON.parse(localStorage.getItem('bh-student-classes') || '[]');
        if (code && Array.isArray(saved)) name = saved.find((c) => c && c.code === code)?.name || '';
      } catch (e) {}
      if (!code) { if (savedBtn) savedBtn.hidden = true; return; }
      if (!savedBtn) {
        savedBtn = document.createElement('a');
        savedBtn.className = 'btn btn-blue wide';
        savedBtn.style.marginBottom = '10px';
        watchForm.before(savedBtn);
      }
      const codeLabel = 'BH-' + code.slice(0, 4) + '-' + code.slice(4);
      savedBtn.href = (cloudMode ? '/student#' : 'student.html#') + code;
      savedBtn.textContent = (lang === 'he' ? 'פתיחת הכיתה שלי: ' : 'Open my class: ') + (name || codeLabel);
      savedBtn.hidden = false;
    }
    const fill = () => { const shared = window.location.hash.slice(1); if (joinTarget(shared)) input.value = shared; };
    input.addEventListener('input', () => { document.getElementById('error').textContent = ''; });
    window.addEventListener('hashchange', fill);
    if (langBtn) langBtn.addEventListener('click', renderSavedClassLink);
    fill();
    renderSavedClassLink();
    watchForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      let url = joinTarget(input.value);
      if (cloudMode && url) {
        const relayMatch = /^https:\/\/githubadminmanager\.github\.io\/smart-teacher-board\/student\.html#([0-9A-HJKMNP-TV-Z]{8})$/.exec(url);
        if (relayMatch) url = '/student#' + relayMatch[1];
        try {
          const r = await fetch('/api/auth/me', { credentials: 'same-origin' });
          const data = r.ok ? await r.json() : null;
          if (!data || !data.user) {
            window.location.assign('/account?role=student&next=' + encodeURIComponent(url));
            return;
          }
        } catch (_) {}
      }
      if (url) window.location.assign(url);
      else document.getElementById('error').textContent = TEXT[lang].badAddr;
    });
  }

  // Essential-storage & legal notice banner (shown once until dismissed).
  try {
    if (!localStorage.getItem('bh-consent-v1') && !document.body.classList.contains('legal')) {
      const box = document.createElement('aside');
      box.className = 'bh-consent';
      box.setAttribute('role', 'region');
      box.setAttribute('aria-label', 'הודעת פרטיות ואחסון מקומי');
      const p = document.createElement('p');
      p.append(
        'האתר משתמש באחסון מקומי חיוני בלבד לשמירת הכיתה וההעדפות שלך (ללא עוגיות פרסום או מעקב). המשך השימוש מהווה הסכמה ל',
        Object.assign(document.createElement('a'), { href: cloudMode ? '/terms' : 'terms.html', textContent: 'תנאי השימוש' }),
        ' ול',
        Object.assign(document.createElement('a'), { href: cloudMode ? '/privacy' : 'privacy.html', textContent: 'מדיניות הפרטיות' }),
        '.'
      );
      const ok = document.createElement('button');
      ok.type = 'button';
      ok.className = 'btn btn-yellow';
      ok.textContent = 'הבנתי ✓';
      ok.addEventListener('click', () => {
        try { localStorage.setItem('bh-consent-v1', '1'); } catch (_) {}
        box.remove();
      });
      box.append(p, ok);
      document.body.append(box);
    }
  } catch (_) { /* storage blocked */ }
})(typeof window !== 'undefined' ? window : globalThis);
