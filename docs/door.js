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
  if (!root.document) return;

  const TEXT = {
    en: {
      joinHead: 'Join a class or set one up',
      motionPlay: 'Play animations',
      motionPause: 'Pause animations',
      tabAsk: 'Ask AI',
      tabLessons: 'Lessons',
      tabHw: 'Homework',
      appFull: 'Full screen',
      appSave: 'Save notes',
      appTitle: 'Maths: Algebra',
      appLive: 'Live',
      skip: 'Skip to the content',
      otherLang: 'עברית',
      navFeatures: 'Features',
      navHow: 'How it works',
      navVideo: '3D Demo',
      navSetup: 'Set up for your class',
      navJoin: 'Join a class',
      heroTitle: 'The classroom board, on your own laptop',
      heroSub: 'A camera on one laptop reads the board with ChatGPT. Students see typed notes and homework a few seconds later.',
      ctaSetup: 'Set up for your class',
      ctaJoin: 'Join a class',
      trustLine: 'Students join with a 6-digit code on the class Wi-Fi.',
      winTitle: 'Live Board',
      winSub: 'Hebrew + Maths',
      hwSample: 'Maths: page 42, questions 1-5',
      featTitle: 'What students get from the board',
      featSub: 'Text they can make bigger, save and study from.',
      f1Title: 'Typed board notes',
      f1Body: 'ChatGPT types out Hebrew, English and maths. It can make mistakes, so check important things.',
      f2Title: 'Homework and lessons',
      f2Body: 'Finds homework on the board and keeps boards by lesson. Due dates can be guesses.',
      f2Pill: 'Due Thu · Maths',
      tag0: 'Subject',
      tag1: 'Algebra',
      tag2: 'Page 42',
      tag3: 'Add to calendar',
      f3Title: 'Study help with your own AI',
      f3Body: 'Ask about the lesson in your own ChatGPT. Students never use the teacher’s account.',
      f3Input: 'Ask about today’s lesson...',
      howTitle: 'How the board reaches students',
      howSub: 'One laptop does the work. Board pictures go to ChatGPT to be read.',
      s1Title: 'Camera on the board',
      s1Body: 'Point it only at the board and draw a box around the writing.',
      s2Title: 'Laptop picks the moment',
      s2Body: 'It takes a picture when the writing changes and holds still.',
      s3Title: 'ChatGPT types it',
      s3Body: 'The words and any homework come back as text.',
      s4Title: 'Students read it',
      s4Body: 'It goes over the class Wi-Fi to everyone with the 6-digit code.',
      vidTitle: 'Watch the 3D demo in Hebrew',
      vidSub: 'A short animated walkthrough of the camera, the typed notes and the homework.',
      vidBtn: 'Set up for your class',
      vidSoon: 'Interactive 3D Hebrew explainer video',
      joinTitle: 'Students',
      joinDesc: 'Join the same Wi-Fi as the sharing laptop. Type the address it shows.',
      addrLabel: 'Classroom laptop address',
      watchBtn: 'Watch the board',
      joinNote: 'Then type the 6-digit code shown on the sharing laptop.',
      setupCardTitle: 'Teachers and admins',
      setupCardDesc: 'Run Board Helper on one laptop, point a camera at the board and share it.',
      chk1: 'Runs on one laptop with Ruby, tested on a Mac',
      chk2: 'Uses your own ChatGPT sign-in',
      chk3: 'Recordings stay on the laptop, with sound off',
      openGuide: 'Open the setup guide',
      openAdmin: 'Already running on this PC? Open Admin (localhost:8770) →',
      meta1: 'Board view only · Sound off',
      copyBtn: 'Copy',
      copiedBtn: 'Copied!',
      meta4: 'Crop before auto-reading',
      meta6: 'Port 8771 · 6-digit code',
      privTitle: 'Permission and privacy',
      privBody: 'Use the camera only with the teacher’s and school’s permission, pointed at the board and never at people. Board pictures are sent to ChatGPT for reading. This page only sends you to the sharing laptop, and nothing from the board is uploaded to GitHub.',
      footSetup: 'Class Setup',
      footFeat: 'Features',
      footJoin: 'Join a class',
      footHome: 'Home',
      backHome: '← Back to home',
      setupTitle: 'Set up Board Helper for your class',
      setupSub: 'Everything runs locally on a classroom PC with lightweight Ruby. Follow these steps before class starts.',
      dlZip: 'Download Board Helper (ZIP)',
      openAdminShort: 'Open Local Admin (localhost:8770)',
      st1Title: 'Get permission and place the camera',
      st1Body: 'Ask the teacher and school for permission first. Connect a USB webcam or phone webcam pointed strictly at the board, never at students or the teacher.',
      st2Title: 'Start the local app on your PC',
      st2Body: 'Unzip the download, double-click start.command, and open http://localhost:8770 in Chrome or Safari.',
      st3Title: 'Unlock Admin & connect ChatGPT',
      st3Body: 'Enter the admin password (default is 123, changeable in Application Support/BoardHelper/admin-password). Click Continue with ChatGPT and sign in with your own plan.',
      st4Title: 'Select the board area',
      st4Body: 'Click Start camera, tick the consent boxes, and drag a rectangle tightly around the whiteboard. Only that cropped area is shown, saved, or sent to ChatGPT.',
      st5Title: 'Customize your timetable',
      st5Body: 'Edit public/js/schedule.js with your class periods and subjects so Board Helper automatically splits lesson boards and predicts homework due dates.',
      st6Title: 'Share with students on Wi-Fi',
      st6Body: 'Click Share with watchers and start sharing. Give students on the same Wi-Fi the address (port 8771) and the 6-digit code, or send them the Join link.',
      tryLocalTitle: 'Already running on this PC?',
      tryLocalBody: 'Open the Admin dashboard directly on localhost:8770, or test without a camera using Try a practice board.',
      goJoin: 'Go to Student Join →',
      safeTitle: 'Classroom safety rules',
      safe1: 'Point the camera only at the board, never at people',
      safe2: 'Audio recording is off by default; recordings stay on your PC',
      safe3: 'Students see only board text, homework, and lessons, never your ChatGPT account',
      badAddr: 'That is not a laptop address. Copy the numbers from the sharing window on the laptop.'
    },
    he: {
      joinHead: 'מצטרפים לכיתה או מתקינים כיתה',
      motionPlay: 'הפעלת האנימציות',
      motionPause: 'עצירת האנימציות',
      tabAsk: 'לשאול AI',
      tabLessons: 'שיעורים',
      tabHw: 'שיעורי בית',
      appFull: 'מסך מלא',
      appSave: 'שמירת סיכום',
      appTitle: 'מתמטיקה: אלגברה',
      appLive: 'שידור חי',
      skip: 'דילוג לתוכן',
      otherLang: 'English',
      navFeatures: 'יכולות',
      navHow: 'איך זה עובד',
      navVideo: 'הדמיה תלת-ממדית',
      navSetup: 'התקנה לכיתה',
      navJoin: 'הצטרפות לכיתה',
      heroTitle: 'הלוח מהכיתה, על המחשב שלך',
      heroSub: 'מצלמה במחשב אחד, ו־ChatGPT קורא את הלוח. התלמידים רואים סיכום מוקלד ושיעורי בית אחרי כמה שניות.',
      ctaSetup: 'התקנה לכיתה',
      ctaJoin: 'הצטרפות לכיתה',
      trustLine: 'התלמידים מצטרפים עם קוד בן 6 ספרות ברשת ה־Wi-Fi של הכיתה.',
      winTitle: 'לוח חי',
      hwSample: 'מתמטיקה: עמוד 42, שאלות 1-5',
      featTitle: 'מה התלמידים מקבלים מהלוח',
      featSub: 'טקסט שאפשר להגדיל, לשמור וללמוד ממנו.',
      f1Title: 'סיכום מוקלד מהלוח',
      f1Body: 'ChatGPT מקליד עברית, אנגלית ומתמטיקה. הוא יכול לטעות, ולכן כדאי לבדוק דברים חשובים.',
      f2Title: 'שיעורי בית ושיעורים',
      f2Body: 'מוצא שיעורי בית על הלוח ושומר את הלוחות לפי שיעור. תאריך ההגשה יכול להיות ניחוש.',
      f2Pill: 'ליום ה׳ · מתמטיקה',
      tag0: 'מקצוע',
      tag1: 'אלגברה',
      tag2: 'עמוד 42',
      tag3: 'הוספה ליומן',
      f3Title: 'עזרה בלימוד עם ה־AI שלך',
      f3Body: 'שואלים על השיעור ב־ChatGPT שלך. התלמידים לא משתמשים בחשבון של המורה.',
      f3Input: 'שאלה על השיעור של היום...',
      howTitle: 'איך הלוח מגיע לתלמידים',
      howSub: 'מחשב אחד עושה את העבודה. תמונות הלוח נשלחות ל־ChatGPT לקריאה.',
      s1Title: 'מצלמה אל הלוח',
      s1Body: 'מכוונים רק אל הלוח ומסמנים מלבן סביב הכתוב.',
      s2Title: 'המחשב בוחר את הרגע',
      s2Body: 'הוא מצלם כשהכתוב משתנה ועוצר.',
      s3Title: 'ChatGPT מקליד',
      s3Body: 'המילים ושיעורי הבית חוזרים כטקסט.',
      s4Title: 'התלמידים קוראים',
      s4Body: 'זה נשלח ברשת הכיתה לכל מי שיש לו את הקוד בן 6 הספרות.',
      vidTitle: 'הדמיה תלת־ממדית בעברית',
      vidSub: 'סרטון הסבר קצר על המצלמה, הסיכום המוקלד ושיעורי הבית.',
      vidBtn: 'התקנה לכיתה',
      vidSoon: 'סרטון הסבר תלת-ממדי בעברית',
      joinTitle: 'תלמידים',
      joinDesc: 'מתחברים לאותה רשת Wi-Fi של המחשב המשתף ומקלידים את הכתובת שמוצגת בו.',
      addrLabel: 'כתובת המחשב בכיתה',
      watchBtn: 'צפייה בלוח',
      joinNote: 'אחר כך מקלידים את הקוד בן 6 הספרות שמוצג במחשב המשתף.',
      setupCardTitle: 'מורים ומנהלים',
      setupCardDesc: 'מריצים את עוזר הלוח על מחשב אחד, מכוונים מצלמה ללוח ומשתפים.',
      chk1: 'רץ על מחשב אחד עם Ruby, נבדק על Mac',
      chk2: 'משתמש בהתחברות ה־ChatGPT שלך',
      chk3: 'ההקלטות נשארות במחשב, בלי קול',
      openGuide: 'פתיחת מדריך ההתקנה',
      openAdmin: 'כבר רץ על המחשב הזה? פתחו ניהול (localhost:8770) →',
      meta1: 'צילום הלוח בלבד · ללא שמע',
      copyBtn: 'העתקה',
      copiedBtn: 'הועתק!',
      meta4: 'סימון אזור לפני קריאה אוטומטית',
      meta6: 'פורט 8771 · קוד בן 6 ספרות',
      privTitle: 'אישור ופרטיות',
      privBody: 'משתמשים במצלמה רק באישור המורה ובית הספר, מכוונת אל הלוח ולא אל אנשים. תמונות הלוח נשלחות ל־ChatGPT לקריאה. הדף הזה רק מפנה למחשב המשתף, ושום דבר מהלוח לא עולה ל־GitHub.',
      footSetup: 'התקנה לכיתה',
      footFeat: 'יכולות',
      footJoin: 'הצטרפות לכיתה',
      footHome: 'דף הבית',
      backHome: '← חזרה לדף הבית',
      setupTitle: 'התקנת עוזר הלוח לכיתה שלכם',
      setupSub: 'הכול רץ מקומית על המחשב בכיתה עם Ruby קל משקל. עקבו אחר השלבים לפני תחילת השיעור.',
      dlZip: 'הורדת עוזר הלוח (ZIP)',
      openAdminShort: 'פתיחת ניהול מקומי (localhost:8770)',
      st1Title: 'אישור ומיקום המצלמה',
      st1Body: 'מקבלים אישור מהמורה ומבית הספר. מחברים מצלמת USB או טלפון המכוונים אך ורק ללוח, לעולם לא לתלמידים או למורה.',
      st2Title: 'הפעלת השרת המקומי במחשב',
      st2Body: 'מחלצים את הקובץ, פותחים את התיקייה ולוחצים פעמיים על start.command (או מריצים ./start.command בטרמינל), ואז פותחים http://localhost:8770.',
      st3Title: 'פתיחת ניהול והתחברות ל-ChatGPT',
      st3Body: 'מקלידים את סיסמת הניהול (ברירת מחדל 123, ניתן לשנות ב-Application Support/BoardHelper/admin-password) ולוחצים Continue with ChatGPT.',
      st4Title: 'סימון אזור הלוח',
      st4Body: 'לוחצים על Start camera, מאשרים את תיבות ההסכמה וגוררים מלבן סביב הלוח עצמו. רק האזור המסומן מוצג ונשלח.',
      st5Title: 'התאמת מערכת השעות',
      st5Body: 'עורכים את public/js/schedule.js עם זמני השיעורים והמקצועות כדי שהאפליקציה תפריד שיעורים ותנחש תאריכי הגשה.',
      st6Title: 'שיתוף עם תלמידים ב-Wi-Fi',
      st6Body: 'לוחצים Share with watchers ומתחילים שיתוף. נותנים לתלמידים באותה רשת את הכתובת (פורט 8771) ואת הקוד בן 6 הספרות.',
      tryLocalTitle: 'כבר רץ על המחשב הזה?',
      tryLocalBody: 'אפשר לפתוח ישירות את מסך הניהול ב-localhost:8770, או לבדוק בלי מצלמה בעזרת לוח התרגול.',
      goJoin: 'למסך הצטרפות תלמידים →',
      safeTitle: 'כללי בטיחות בכיתה',
      safe1: 'מכוונים את המצלמה אל הלוח בלבד, לעולם לא אל אנשים',
      safe2: 'הקלטת קול כבויה כברירת מחדל וההקלטות נשארות במחשב',
      safe3: 'התלמידים רואים רק טקסט מהלוח, שיעורי בית ושיעורים, בלי גישה לחשבון שלך',
      badAddr: 'זו לא כתובת מחשב תקינה. העתיקו את המספרים מחלון השיתוף במחשב.'
    }
  };

  let lang = 'en';
  try {
    const qLang = new URLSearchParams(window.location.search).get('lang');
    lang = qLang || localStorage.getItem('bh-door-lang') || ((navigator.language || '').startsWith('he') ? 'he' : 'en');
  } catch (e) { /* storage blocked */ }
  if (!TEXT[lang]) lang = 'en';

  function applyLang() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
    const dict = TEXT[lang];
    for (const el of document.querySelectorAll('[data-t]')) {
      const val = dict[el.dataset.t];
      if (val !== undefined) el.textContent = val;
    }
  }

  const menuBtn = document.getElementById('menu-toggle');
  const navLinks = document.getElementById('nav-links');
  if (menuBtn && navLinks) {
    menuBtn.addEventListener('click', () => {
      const open = navLinks.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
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
  if (lang === 'he') applyLang();

  const input = document.getElementById('address');
  if (input) {
    const fill = () => { input.value = watchUrl(window.location.hash.slice(1)) ? window.location.hash.slice(1) : input.value; };
    input.addEventListener('input', () => { document.getElementById('error').textContent = ''; });
    window.addEventListener('hashchange', fill);
    fill();
    document.getElementById('watch').addEventListener('submit', (e) => {
      e.preventDefault();
      const url = watchUrl(input.value);
      if (url) window.location.assign(url);
      else document.getElementById('error').textContent = TEXT[lang].badAddr;
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
