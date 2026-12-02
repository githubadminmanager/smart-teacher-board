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
        relayBase+'/student.html#',
        relayBase+'/student#',
        relayBase+'/#'
      ];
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
      "p1Title": "The back row can’t see",
      "p1Body": "Small writing, glare, or someone sitting in front.",
      "p2Title": "Erased too soon",
      "p2Body": "The board is wiped before everyone has copied it.",
      "p3Title": "Sick at home",
      "p3Body": "A missed lesson means asking around for notes and homework.",
      "m1Title": "Catch up at home",
      "m1Body": "Open the lesson notes and homework your teacher sends you.",
      "rights": "All rights reserved.",
      "stepsHead": "Five steps before class",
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
      "joinDesc": "Enter your class code or open the link your teacher sends.",
      "addrLabel": "Class code or link",
      "watchBtn": "Watch the board",
      "joinNote": "Paste your class link. Older class codes also work.",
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
      "setupTitle": "Set up Board Helper for your class",
      "setupSub": "Board Helper runs on one laptop in the classroom. Five short steps, and your class can read along.",
      "openAdminShort": "Open Board Helper on this laptop",
      "camHead": "Connect another camera",
      "camU": "USB webcam",
      "st1Title": "Get permission",
      "st1Body": "Ask the teacher and school before using a camera in class.",
      "st3Title": "Connect ChatGPT",
      "st3Body": "Open your class and sign in with your ChatGPT account. Follow the setup steps one at a time.",
      "st4Title": "Show it the board",
      "st4Body": "Press Turn on camera, answer the permission window and drag a box tightly around the board. Only what is inside the box is shown, saved or sent to ChatGPT.",
      "st6Title": "Share with your class",
      "st6Body": "Start sharing and send the class link to your students. They can join from school or home.",
      "badAddr": "That code is not right. Check every letter and number.",
      "notesTitle": "Saved lessons",
      "notesBody": "Find your lesson notes in a folder for each subject.",
      "setupOpenNote": "Board Helper needs to be running on this laptop.",
      "camPhone": "Phone camera",
      "camUsbBody": "Plug it into the laptop, point it at the board and select it in Board Helper.",
      "camPhoneBody": "Connect your phone with a webcam app, or USB Webcam mode if your phone supports it. Then select it in Board Helper.",
      "setupWord1": "Class",
      "setupWord2": "Setup",
      "dlZip": "Download coming soon",
      "meta1": "Only the board, and sound is off",
      "st2Title": "Open Board Helper",
      "st2Body": "The download is coming soon. Once you have Board Helper, double-click the file called start.command. It opens in your web browser by itself. Keep the small window that appears open while you use it.",
      "meta4": "Draw the box before reading starts",
      "meta6": "Students need only the class code",
      "camSub": "The laptop’s own camera usually faces you. Inside Board Helper, press “Connect another camera” to see these steps and the cameras it finds.",
      "camI": "iPhone",
      "camI1": "Connect your iPhone to the laptop using a compatible webcam app or camera connection.",
      "camI2": "Turn on Wi-Fi and Bluetooth on both, or use a cable and tap Trust.",
      "camI3": "Stand it sideways, back camera facing the board, and lock it.",
      "camI4": "Choose it in Board Helper. If the picture moves by itself, turn off automatic framing in the camera settings.",
      "camA": "Android phone",
      "camA1": "Many phones with Android 14 or newer can be a webcam by cable. Not all can.",
      "camA2": "Plug in a USB data cable.",
      "camA3": "On the phone, tap the USB notice and choose Webcam.",
      "camA4": "Point the back camera at the board and choose it in Board Helper.",
      "camU1": "The simplest for a classroom. It can stay mounted.",
      "camU2": "Plug it into the laptop. Use a USB adapter if needed.",
      "camU3": "Point it only at the board.",
      "camU4": "Choose it in Board Helper.",
      "camNote": "Bluetooth alone does not send the picture. Use a camera only with permission, never pointed at people.",
      "tryLocalTitle": "Already set up on this laptop?",
      "tryLocalBody": "Double-click start.command to open Board Helper. No camera yet? Press Try it with a practice board.",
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
      "p1Title": "מהשורה האחורית לא רואים",
      "p1Body": "כתב קטן, סנוור, או מישהו שיושב לפניכם.",
      "p2Title": "מחקו מוקדם מדי",
      "p2Body": "הלוח נמחק לפני שכולם הספיקו להעתיק.",
      "p3Title": "חולים בבית",
      "p3Body": "שיעור שהחסרתם אומר לחפש סיכום ושיעורי בית.",
      "m1Title": "השלמת שיעור בבית",
      "m1Body": "פותחים את הסיכומים ושיעורי הבית שהמורה שולחים.",
      "rights": "כל הזכויות שמורות.",
      "stepsHead": "חמישה צעדים לפני השיעור",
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
      "joinDesc": "מקלידים את קוד הכיתה או פותחים את הקישור שהמורה שולחים.",
      "addrLabel": "קוד או קישור הכיתה",
      "watchBtn": "צפייה בלוח",
      "joinNote": "מדביקים את קישור הכיתה. גם קודי כיתה קודמים עובדים.",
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
      "setupTitle": "התקנת עוזר הלוח לכיתה",
      "setupSub": "עוזר הלוח רץ על מחשב נייד אחד בכיתה. חמישה צעדים קצרים, והכיתה יכולה לקרוא יחד.",
      "openAdminShort": "פתיחת עוזר הלוח במחשב הזה",
      "camHead": "חיבור מצלמה אחרת",
      "camU": "מצלמת USB",
      "st1Title": "מבקשים אישור",
      "st1Body": "מבקשים אישור מהמורה ומבית הספר לפני שימוש במצלמה בכיתה.",
      "st3Title": "מחברים את ChatGPT",
      "st3Body": "פותחים את הכיתה ומתחברים עם חשבון ה־ChatGPT שלכם. ממשיכים שלב אחרי שלב.",
      "st4Title": "מראים לו את הלוח",
      "st4Body": "לוחצים על הפעלת מצלמה, עונים על חלון ההרשאה וגוררים תיבה צמודה סביב הלוח. רק מה שבתוך התיבה מוצג, נשמר או נשלח ל-ChatGPT.",
      "st6Title": "משתפים עם הכיתה",
      "st6Body": "מפעילים שיתוף ושולחים לתלמידים את קישור הכיתה. אפשר להצטרף בכיתה וגם בבית.",
      "badAddr": "הקוד לא נכון. בודקים כל אות ומספר.",
      "notesTitle": "שיעורים שמורים",
      "notesBody": "מוצאים את הסיכומים בתיקייה לכל מקצוע.",
      "setupOpenNote": "עוזר הלוח צריך לפעול במחשב הזה.",
      "camPhone": "מצלמת הטלפון",
      "camUsbBody": "מחברים למחשב הנייד, מכוונים אל הלוח ובוחרים את המצלמה בעוזר הלוח.",
      "camPhoneBody": "מחברים את הטלפון בעזרת אפליקציית מצלמת רשת, או במצב מצלמת USB אם הטלפון תומך בו. אחר כך בוחרים אותו בעוזר הלוח.",
      "setupWord1": "התקנה",
      "setupWord2": "לכיתה",
      "dlZip": "ההורדה בקרוב",
      "meta1": "רק הלוח, והקול כבוי",
      "st2Title": "פותחים את עוזר הלוח",
      "st2Body": "ההורדה תגיע בקרוב. כשעוזר הלוח אצלכם, לוחצים פעמיים על הקובץ start.command. הוא נפתח לבד בדפדפן. משאירים פתוח את החלון הקטן שמופיע כל זמן השימוש.",
      "meta4": "מסמנים תיבה לפני שהקריאה מתחילה",
      "meta6": "התלמידים צריכים רק את קוד הכיתה",
      "camSub": "המצלמה של המחשב הנייד בדרך כלל מופנית אליכם. בתוך עוזר הלוח לוחצים ״חיבור מצלמה אחרת״ ורואים את השלבים ואת המצלמות שנמצאו.",
      "camI": "אייפון",
      "camI1": "מחברים את האייפון למחשב הנייד בעזרת אפליקציית מצלמת רשת או חיבור מצלמה תואם.",
      "camI2": "מפעילים Wi-Fi ו-Bluetooth בשניהם, או מחברים בכבל ולוחצים ״אמון״.",
      "camI3": "מעמידים לרוחב, המצלמה האחורית מול הלוח, ונועלים.",
      "camI4": "בוחרים אותו בעוזר הלוח. אם התמונה זזה מעצמה, מכבים מסגור אוטומטי בהגדרות המצלמה.",
      "camA": "טלפון אנדרואיד",
      "camA1": "הרבה טלפונים עם Android 14 ומעלה יכולים לשמש מצלמה בכבל. לא כולם.",
      "camA2": "מחברים כבל USB שמעביר נתונים.",
      "camA3": "בטלפון לוחצים על הודעת ה-USB ובוחרים Webcam.",
      "camA4": "מכוונים את המצלמה האחורית ללוח ובוחרים אותה בעוזר הלוח.",
      "camU1": "הכי פשוט לכיתה. אפשר להשאיר אותה מותקנת.",
      "camU2": "מחברים למחשב הנייד. משתמשים במתאם USB אם צריך.",
      "camU3": "מכוונים רק ללוח.",
      "camU4": "בוחרים אותה בעוזר הלוח.",
      "camNote": "התמונה לא נשלחת ב-Bluetooth לבדו. משתמשים במצלמה רק באישור, ואף פעם לא מול אנשים.",
      "tryLocalTitle": "כבר מותקן במחשב הזה?",
      "tryLocalBody": "לוחצים פעמיים על start.command כדי לפתוח את עוזר הלוח. עוד אין מצלמה? מנסים עם לוח לתרגול.",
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
      savedBtn.href = 'student.html#' + code;
      savedBtn.textContent = (lang === 'he' ? 'פתיחת הכיתה שלי: ' : 'Open my class: ') + (name || codeLabel);
      savedBtn.hidden = false;
    }
    const fill = () => { const shared = window.location.hash.slice(1); if (joinTarget(shared)) input.value = shared; };
    input.addEventListener('input', () => { document.getElementById('error').textContent = ''; });
    window.addEventListener('hashchange', fill);
    if (langBtn) langBtn.addEventListener('click', renderSavedClassLink);
    fill();
    renderSavedClassLink();
    watchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const url = joinTarget(input.value);
      if (url) window.location.assign(url);
      else document.getElementById('error').textContent = TEXT[lang].badAddr;
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
