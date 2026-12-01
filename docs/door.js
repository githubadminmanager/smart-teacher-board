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
    en: {
      probTitle: 'Why I made it',
      probIntro: 'Small problems in a lesson add up. I hate it when things are not all in one place, so I wanted one helper for all of them.',
      p4Title: 'Copying instead of listening',
      p4Body: 'While you rush to write everything down, it is easy to miss the explanation.',
      p5Title: 'What was the homework?',
      p5Body: 'It is on the board for a short time. Later, you are not sure which page or which questions.',
      p6Title: 'Everything is spread out',
      p6Body: 'Notes, books, links and homework live in different places.',
      probEnd: 'So the idea is simple: the board, the notes, the homework and the class books, together in one place.',
      heroSub: 'Every student gets the board: from the back row, after it’s erased, and when they missed class.',
      heroDemo: 'Try the demo',
      heroFilm: 'Watch the video',
      navDemo: 'Demo',
      p1Title: 'The back row can’t see',
      p1Body: 'Small writing, glare, or someone sitting in front.',
      p2Title: 'Erased too soon',
      p2Body: 'The board is wiped before everyone has copied it.',
      p3Title: 'Sick at home',
      p3Body: 'A missed lesson means asking around for notes and homework.',
      seeTitle: 'See it working',
      seeSub: 'Real screens from the app, showing a made-up lesson.',
      s1: 'The board on a student’s screen, with the class books one tap away.',
      s2: 'Copy to my notebook: the board fitted onto notebook pages.',
      s3: 'Lesson notes in a folder for each subject.',
      seeDemo: 'Try it yourself in the demo',
      m1Title: 'Missed class?',
      m1Body: 'The teacher saves a day’s board text and homework as one file and sends it. It opens at home. Drawings are not included.',
      m2Title: 'Read it to me',
      m2Body: 'Students can listen to the board, using the voices on their own device. Which languages work depends on the device.',
      m3Title: 'A second look',
      m3Body: 'When the writing stops, the AI checks the photo again with the lesson topic. Changes are shown to the teacher and can be undone.',
      faqTitle: 'Questions',
      q1: 'What does a classroom need?',
      a1: 'One Mac, a camera that can see the board, the teacher’s ChatGPT sign-in, and Wi-Fi that students share with that Mac.',
      q2: 'Can the AI make mistakes?',
      a2: 'Yes. It can misread handwriting and drawings. The teacher can fix any line, and students are told to check important things.',
      q3: 'What about privacy?',
      a3: 'Use it only with the teacher’s and school’s permission, pointed at the board and never at people. Pictures of the board area are sent to ChatGPT to be read. Live viewing stays on the class Wi-Fi unless the teacher turns on joining from home.',
      q4: 'Can a sick student watch live from home?',
      a4: 'It can, if the teacher turns on joining from home. The student pastes the home code or link, types a first name, and sees the board only after the teacher lets them in. This goes over the internet through Cloudflare and is an early feature for testing. Otherwise, live viewing stays on the class Wi-Fi.',
      q5: 'Is it on sale?',
      a5: 'Not yet. It is an early project, and nothing on this site takes a payment.',
      rights: 'All rights reserved.',
      footPricing: 'Pricing',
      getSoon: 'Board Helper is not ready to download yet.',
      priceNote: 'Board Helper is not on sale yet. Nothing on this page takes a payment.',
      soon: 'Coming soon',
      class3: 'Uses your own ChatGPT account, which is separate',
      class2: 'Students join for free',
      class1: 'Unlocked with a subscription key',
      classPlanLine: 'A subscription for a class that wants to keep going.',
      classPlanBig: 'Price coming soon',
      classPlanName: 'Classroom plan',
      trial3: 'Your saved lessons stay yours',
      trial2: 'No payment details asked',
      trial1: 'Every feature included',
      trialLine: 'It starts the first time you open Board Helper.',
      trialBig: '14 days',
      trialName: 'Free trial',
      priceSub: 'Try everything first. Students never need a key.',
      priceTitle: 'Simple pricing',
      navPricing: 'Pricing',
      stepsHead: 'Five steps before class',
      setupWord2: 'Setup',
      setupWord1: 'Class',
      c4Body: 'Students on the same Wi-Fi join with one class code. They can make the words bigger, pause their screen, copy and save notes.',
      c4Title: 'Everyone can read along',
      c3Body: 'The picture goes to ChatGPT, and the words and any homework come back as text. It can make mistakes, so check important things. After the writing stops, it takes a second look with the lesson topic in mind.',
      c3Title: 'ChatGPT types it up',
      c2Body: 'You draw a box around the writing. When the writing changes, the laptop takes a picture of what is inside the box.',
      c2Title: 'It sees only the board',
      c1Body: 'A camera on one laptop looks at the board. It needs the teacher’s and school’s permission, and it points at the board, never at people.',
      c1Title: 'The teacher writes',
      soundLabel: 'Music and sounds',
      soundNote: 'Music starts with your first click, tap or key.',
      beginQuiet: 'Explore without sound',
      begin: 'Begin',
      word2: 'Helper',
      word1: 'Board',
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
      navVideo: 'Video',
      navSetup: 'Set up for your class',
      navJoin: 'Join a class',
      heroTitle: 'The classroom board, on your own laptop',
      ctaSetup: 'Set up for your class',
      ctaJoin: 'Join a class',
      trustLine: 'Students join with one class code on the class Wi-Fi.',
      winTitle: 'Live Board',
      winSub: 'Hebrew + Maths',
      hwSample: 'Maths: page 42, questions 1-5',
      x1Title: 'I didn’t get it',
      x1Body: 'Students can say it without giving a name. The teacher sees only how many pressed it.',
      x2Title: 'Get ready for a test',
      x2Body: 'Search the notes, print a subject, or practise with questions in your own ChatGPT.',
      x3Title: 'See the whole board',
      x3Body: 'When the board fills up, one button shows all of it at once.',
      oneTitle: 'Everything in one place',
      oneSub: 'No more hunting for the right tab, book or page.',
      o1Title: 'Class books and tools',
      o1Body: 'The teacher adds them once: books, Google Docs, library sites and more. Students find them right next to the board. Sites may ask students to sign in.',
      o2Title: 'The right page, one tap',
      o2Body: 'When the board says “open page 48”, students get a button for the class book. If the book’s link allows it, it opens on that page.',
      o3Title: 'Copy to my notebook',
      o3Body: 'See how the board fits on a notebook page, with a title, then copy it line by line. Check it with the board.',
      featTitle: 'What students get from the board',
      featSub: 'Text they can make bigger, save and study from.',
      f1Title: 'Typed board notes',
      f1Body: 'ChatGPT types out Hebrew, English and maths. It can make mistakes, so check important things.',
      f2Title: 'Homework and lessons',
      f2Body: 'Finds homework on the board and keeps lesson notes in a folder for each subject. Due dates can be guesses.',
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
      vidTitle: 'Ever been this student?',
      vidLabel: 'Board Helper cartoon',
      vidSub: 'A short story. Turn your sound on.',
      vidBtn: 'Set up for your class',
      vidSoon: 'Interactive 3D Hebrew explainer video',
      joinTitle: 'Students',
      joinDesc: 'In class, join the same Wi-Fi as the teacher’s computer. At home, use the home code your teacher sends you. Then paste or type it here.',
      addrLabel: 'Class code or home code',
      watchBtn: 'Watch the board',
      joinNote: 'A class code, or a home code from your teacher.',
      setupCardTitle: 'Teachers and admins',
      setupCardDesc: 'Run Board Helper on one laptop, point a camera at the board and share it.',
      chk1: 'Runs on one Mac, with nothing else to install',
      chk2: 'Uses your own ChatGPT sign-in',
      chk3: 'Recordings stay on the laptop, with sound off',
      openGuide: 'Open the setup guide',
      openAdmin: 'Already running on this PC? Open Admin (localhost:8770) →',
      meta1: 'Only the board, and sound is off',
      copyBtn: 'Copy',
      copiedBtn: 'Copied!',
      meta4: 'Draw the box before reading starts',
      meta6: 'Students need only the class code',
      privTitle: 'Permission and privacy',
      privBody: 'Use the camera only with the teacher’s and school’s permission, pointed at the board and never at people. Board pictures are sent to ChatGPT for reading. This website only sends you to the sharing laptop, and nothing from the board is uploaded to it. If the teacher turns on joining from home, what students see also passes through Cloudflare.',
      footSetup: 'Class Setup',
      footFeat: 'Features',
      footJoin: 'Join a class',
      footHome: 'Home',
      backHome: '← Back to home',
      setupTitle: 'Set up Board Helper for your class',
      setupSub: 'Board Helper runs on one Mac in the classroom. Five short steps, and your class can read along.',
      dlZip: 'Download coming soon',
      openAdminShort: 'Open Board Helper on this Mac',
      camHead: 'Connect another camera',
      camSub: 'The laptop’s own camera usually faces you. Inside Board Helper, press “Connect another camera” to see these steps and the cameras it finds.',
      camI: 'iPhone',
      camI1: 'Needs an iPhone XR or newer (iOS 16 or newer), macOS Ventura or newer, and the same Apple Account on both.',
      camI2: 'Turn on Wi-Fi and Bluetooth on both, or use a cable and tap Trust.',
      camI3: 'Stand it sideways, back camera facing the board, and lock it.',
      camI4: 'Choose it in Board Helper. If the picture moves by itself, turn off Center Stage in the Mac’s green video menu.',
      camA: 'Android phone',
      camA1: 'Many phones with Android 14 or newer can be a webcam by cable. Not all can.',
      camA2: 'Plug in a USB data cable.',
      camA3: 'On the phone, tap the USB notice and choose Webcam.',
      camA4: 'Point the back camera at the board and choose it in Board Helper.',
      camU: 'USB webcam',
      camU1: 'The simplest for a classroom. It can stay mounted.',
      camU2: 'Plug it into the Mac. Some Macs need an adapter.',
      camU3: 'Point it only at the board.',
      camU4: 'Choose it in Board Helper.',
      camNote: 'Bluetooth alone does not send the picture. Use a camera only with permission, never pointed at people.',
      st1Title: 'Get permission and place the camera',
      st1Body: 'Ask the teacher and the school first. Point a USB webcam or a phone webcam only at the board, never at students or the teacher.',
      st2Title: 'Open Board Helper',
      st2Body: 'The download is coming soon. Once you have Board Helper, double-click the file called start.command. It opens in your web browser by itself. Keep the small window that appears open while you use it.',
      st3Title: 'Connect ChatGPT',
      st3Body: 'Type the password, which is 123 unless someone changed it. A short tour shows you around. Then press Sign in and use your own ChatGPT account. Then make your class. Each class gets its own join code, and the board grows when it fills up.',
      st4Title: 'Show it the board',
      st4Body: 'Press Turn on camera, answer the permission window and drag a box tightly around the board. Only what is inside the box is shown, saved or sent to ChatGPT.',
      st5Title: 'Add your timetable',
      st5Body: 'Put your lesson times and subjects in this file. Board Helper uses them to keep lessons apart and to guess when homework is due.',
      st6Title: 'Share with your class',
      st6Body: 'Press Share and start sharing. Then press Show to the class. It shows your students exactly what to type.',
      tryLocalTitle: 'Already set up on this Mac?',
      tryLocalBody: 'Double-click start.command to open Board Helper. No camera yet? Press Try it with a practice board.',
      goJoin: 'Student? Join a class',
      safeTitle: 'Classroom safety rules',
      safe1: 'Point the camera only at the board, never at people',
      safe2: 'Sound recording is off unless you turn it on, and recordings stay on your Mac',
      safe3: 'Students get the board, homework and lessons, never your ChatGPT account or the camera video',
      badAddr: 'That code is not right. Check every letter and number.',
    },
    he: {
      probTitle: 'למה עשיתי את זה',
      probIntro: 'בעיות קטנות בשיעור מצטברות. מציק לי כשדברים לא נמצאים במקום אחד, אז רציתי עוזר אחד לכולן.',
      p4Title: 'מעתיקים במקום להקשיב',
      p4Body: 'כשממהרים לכתוב הכול, קל לפספס את ההסבר.',
      p5Title: 'מה היו שיעורי הבית?',
      p5Body: 'הם על הלוח לזמן קצר. אחר כך לא בטוחים איזה עמוד ואילו שאלות.',
      p6Title: 'הכול מפוזר',
      p6Body: 'סיכומים, ספרים, קישורים ושיעורי בית נמצאים במקומות שונים.',
      probEnd: 'אז הרעיון פשוט: הלוח, הסיכומים, שיעורי הבית וספרי הכיתה, יחד במקום אחד.',
      heroSub: 'הלוח מגיע לכל תלמיד: מהשורה האחורית, אחרי שמחקו אותו, וגם כשהחסירו שיעור.',
      heroDemo: 'לנסות הדגמה',
      heroFilm: 'לצפות בסרטון',
      navDemo: 'הדגמה',
      p1Title: 'מהשורה האחורית לא רואים',
      p1Body: 'כתב קטן, סנוור, או מישהו שיושב לפניכם.',
      p2Title: 'מחקו מוקדם מדי',
      p2Body: 'הלוח נמחק לפני שכולם הספיקו להעתיק.',
      p3Title: 'חולים בבית',
      p3Body: 'שיעור שהחסרתם אומר לחפש סיכום ושיעורי בית.',
      seeTitle: 'ככה זה נראה',
      seeSub: 'מסכים אמיתיים מהאפליקציה, עם שיעור מומצא.',
      s1: 'הלוח על המסך של התלמידים, וספרי הכיתה בלחיצה.',
      s2: 'להעתיק למחברת: הלוח מסודר בעמודי מחברת.',
      s3: 'סיכומי שיעור בתיקייה לכל מקצוע.',
      seeDemo: 'מנסים לבד בהדגמה',
      m1Title: 'החסרתם שיעור?',
      m1Body: 'המורה שומרים את טקסט הלוח ושיעורי הבית של יום כקובץ אחד ושולחים. הוא נפתח בבית. ציורים לא כלולים.',
      m2Title: 'להקריא לי',
      m2Body: 'אפשר להקשיב ללוח, עם הקולות שבמכשיר של התלמידים. השפות שעובדות תלויות במכשיר.',
      m3Title: 'מבט שני',
      m3Body: 'כשהכתיבה נעצרת, ה-AI בודק שוב את התמונה לפי נושא השיעור. המורה רואים את השינויים ויכולים לבטל.',
      faqTitle: 'שאלות',
      q1: 'מה צריך בכיתה?',
      a1: 'Mac אחד, מצלמה שרואה את הלוח, התחברות ל-ChatGPT של המורה, ו-Wi-Fi משותף לתלמידים ול-Mac.',
      q2: 'ה-AI יכול לטעות?',
      a2: 'כן. הוא יכול לקרוא לא נכון כתב יד וציורים. המורה יכולים לתקן כל שורה, והתלמידים מתבקשים לבדוק דברים חשובים.',
      q3: 'ומה עם פרטיות?',
      a3: 'משתמשים רק באישור המורה ובית הספר, כשהמצלמה על הלוח ואף פעם לא על אנשים. תמונות של אזור הלוח נשלחות ל-ChatGPT כדי לקרוא אותן. הצפייה החיה נשארת ב-Wi-Fi של הכיתה, אלא אם המורה מפעילים הצטרפות מהבית.',
      q4: 'תלמידים חולים יכולים לצפות בשידור חי מהבית?',
      a4: 'כן, אם המורה מפעילים הצטרפות מהבית. מדביקים את קוד הבית או את הקישור, כותבים שם פרטי, ורואים את הלוח רק אחרי שהמורה מאשרים. זה עובר באינטרנט דרך Cloudflare, וזו אפשרות מוקדמת לניסיון. אחרת הצפייה החיה נשארת ב-Wi-Fi של הכיתה.',
      q5: 'זה למכירה?',
      a5: 'עדיין לא. זה פרויקט בתחילת הדרך, ושום דבר באתר לא גובה תשלום.',
      rights: 'כל הזכויות שמורות.',
      footPricing: 'מחירים',
      getSoon: 'עוזר הלוח עדיין לא מוכן להורדה.',
      priceNote: 'עוזר הלוח עדיין לא נמכר. שום דבר בדף הזה לא גובה תשלום.',
      soon: 'בקרוב',
      class3: 'משתמש בחשבון ChatGPT שלכם, שהוא נפרד',
      class2: 'תלמידים מצטרפים בחינם',
      class1: 'נפתח עם מפתח מנוי',
      classPlanLine: 'מנוי לכיתה שרוצה להמשיך.',
      classPlanBig: 'המחיר בקרוב',
      classPlanName: 'תוכנית כיתתית',
      trial3: 'השיעורים ששמרתם נשארים שלכם',
      trial2: 'לא מבקשים פרטי תשלום',
      trial1: 'כל היכולות כלולות',
      trialLine: 'מתחיל בפעם הראשונה שפותחים את עוזר הלוח.',
      trialBig: '14 ימים',
      trialName: 'ניסיון חינם',
      priceSub: 'קודם מנסים את הכול. תלמידים לא צריכים מפתח אף פעם.',
      priceTitle: 'מחירים פשוטים',
      navPricing: 'מחירים',
      stepsHead: 'חמישה צעדים לפני השיעור',
      setupWord2: 'לכיתה',
      setupWord1: 'התקנה',
      c4Body: 'תלמידים באותה רשת Wi-Fi מצטרפים עם קוד כיתה אחד. אפשר להגדיל את הכתב, לעצור את המסך, להעתיק ולשמור סיכום.',
      c4Title: 'כולם קוראים יחד',
      c3Body: 'התמונה נשלחת ל־ChatGPT, והמילים ושיעורי הבית חוזרים כטקסט. יכולות להיות טעויות, ולכן כדאי לבדוק דברים חשובים. כשהכתיבה נעצרת, הוא מסתכל שוב לפי נושא השיעור.',
      c3Title: 'ChatGPT מקליד',
      c2Body: 'מסמנים תיבה סביב הכתוב. כשהכתוב משתנה, המחשב מצלם את מה שבתוך התיבה.',
      c2Title: 'המצלמה רואה רק את הלוח',
      c1Body: 'מצלמה במחשב אחד מסתכלת על הלוח. צריך אישור מהמורה ומבית הספר, והמצלמה פונה ללוח ולעולם לא לאנשים.',
      c1Title: 'המורה כותבים',
      soundLabel: 'מוזיקה וצלילים',
      soundNote: 'המוזיקה מתחילה בלחיצה או בהקשה הראשונה.',
      beginQuiet: 'להמשיך בלי קול',
      begin: 'מתחילים',
      word2: 'הלוח',
      word1: 'עוזר',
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
      navVideo: 'סרטון',
      navSetup: 'התקנה לכיתה',
      navJoin: 'הצטרפות לכיתה',
      heroTitle: 'הלוח מהכיתה, על המחשב שלך',
      ctaSetup: 'התקנה לכיתה',
      ctaJoin: 'הצטרפות לכיתה',
      trustLine: 'התלמידים מצטרפים עם קוד כיתה אחד ברשת ה-Wi-Fi של הכיתה.',
      winTitle: 'לוח חי',
      hwSample: 'מתמטיקה: עמוד 42, שאלות 1-5',
      x1Title: 'לא הבנתי',
      x1Body: 'התלמידים יכולים לומר את זה בלי שם. המורה רואים רק כמה לחצו.',
      x2Title: 'מתכוננים למבחן',
      x2Body: 'מחפשים בסיכומים, מדפיסים מקצוע, או מתרגלים עם שאלות ב-ChatGPT שלכם.',
      x3Title: 'רואים את כל הלוח',
      x3Body: 'כשהלוח מתמלא, כפתור אחד מראה את כולו.',
      oneTitle: 'הכול במקום אחד',
      oneSub: 'בלי לחפש את הלשונית, הספר או העמוד.',
      o1Title: 'ספרים וכלים של הכיתה',
      o1Body: 'המורה מוסיפים אותם פעם אחת: ספרים, Google Docs, אתרי ספרייה ועוד. התלמידים מוצאים אותם ממש ליד הלוח. אתרים יכולים לבקש מהתלמידים להתחבר.',
      o2Title: 'העמוד הנכון בלחיצה',
      o2Body: 'כשכתוב על הלוח ״לפתוח עמוד 48״, התלמידים מקבלים כפתור לספר של הכיתה. אם הקישור לספר מאפשר, הוא נפתח בעמוד הזה.',
      o3Title: 'להעתיק למחברת',
      o3Body: 'רואים איך הלוח נכנס לעמוד במחברת, עם כותרת, ומעתיקים שורה אחר שורה. בודקים מול הלוח.',
      featTitle: 'מה התלמידים מקבלים מהלוח',
      featSub: 'טקסט שאפשר להגדיל, לשמור וללמוד ממנו.',
      f1Title: 'סיכום מוקלד מהלוח',
      f1Body: 'ChatGPT מקליד עברית, אנגלית ומתמטיקה. הוא יכול לטעות, ולכן כדאי לבדוק דברים חשובים.',
      f2Title: 'שיעורי בית ושיעורים',
      f2Body: 'מוצא שיעורי בית על הלוח ושומר את סיכומי השיעורים בתיקייה לכל מקצוע. תאריכי הגשה יכולים להיות ניחוש.',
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
      vidTitle: 'קרה לכם פעם?',
      vidLabel: 'סרטון האנימציה של עוזר הלוח',
      vidSub: 'סיפור קצר. להפעיל קול.',
      vidBtn: 'התקנה לכיתה',
      vidSoon: 'סרטון הסבר תלת-ממדי בעברית',
      joinTitle: 'תלמידים',
      joinDesc: 'בכיתה מתחברים לאותו Wi-Fi כמו המחשב של המורה. בבית משתמשים בקוד הבית שהמורה שולחים. מדביקים או מקלידים אותו כאן.',
      addrLabel: 'קוד כיתה או קוד בית',
      watchBtn: 'צפייה בלוח',
      joinNote: 'קוד כיתה, או קוד בית מהמורה.',
      setupCardTitle: 'מורים ומנהלים',
      setupCardDesc: 'מריצים את עוזר הלוח על מחשב אחד, מכוונים מצלמה ללוח ומשתפים.',
      chk1: 'רץ על מחשב Mac אחד, בלי להתקין שום דבר נוסף',
      chk2: 'משתמש בהתחברות ה־ChatGPT שלך',
      chk3: 'ההקלטות נשארות במחשב, בלי קול',
      openGuide: 'פתיחת מדריך ההתקנה',
      openAdmin: 'כבר רץ על המחשב הזה? פתחו ניהול (localhost:8770) →',
      meta1: 'רק הלוח, והקול כבוי',
      copyBtn: 'העתקה',
      copiedBtn: 'הועתק!',
      meta4: 'מסמנים תיבה לפני שהקריאה מתחילה',
      meta6: 'התלמידים צריכים רק את קוד הכיתה',
      privTitle: 'אישור ופרטיות',
      privBody: 'משתמשים במצלמה רק באישור המורה ובית הספר, מכוונים אותה אל הלוח ולעולם לא אל אנשים. תמונות הלוח נשלחות ל-ChatGPT לקריאה. האתר הזה רק מעביר אתכם למחשב שמשתף, ושום דבר מהלוח לא עולה אליו. אם המורה מפעילים הצטרפות מהבית, מה שהתלמידים רואים עובר גם דרך Cloudflare.',
      footSetup: 'התקנה לכיתה',
      footFeat: 'יכולות',
      footJoin: 'הצטרפות לכיתה',
      footHome: 'דף הבית',
      backHome: '← חזרה לדף הבית',
      setupTitle: 'התקנת עוזר הלוח לכיתה',
      setupSub: 'עוזר הלוח רץ על מחשב Mac אחד בכיתה. חמישה צעדים קצרים, והכיתה יכולה לקרוא יחד.',
      dlZip: 'ההורדה בקרוב',
      openAdminShort: 'פתיחת עוזר הלוח ב-Mac',
      camHead: 'חיבור מצלמה אחרת',
      camSub: 'המצלמה של המחשב הנייד בדרך כלל מופנית אליכם. בתוך עוזר הלוח לוחצים ״חיבור מצלמה אחרת״ ורואים את השלבים ואת המצלמות שנמצאו.',
      camI: 'אייפון',
      camI1: 'צריך iPhone XR ומעלה (iOS 16 ומעלה), macOS Ventura ומעלה, ואותו חשבון Apple בשניהם.',
      camI2: 'מפעילים Wi-Fi ו-Bluetooth בשניהם, או מחברים בכבל ולוחצים ״אמון״.',
      camI3: 'מעמידים לרוחב, המצלמה האחורית מול הלוח, ונועלים.',
      camI4: 'בוחרים אותו בעוזר הלוח. אם התמונה זזה מעצמה, מכבים Center Stage בתפריט הווידאו הירוק של ה-Mac.',
      camA: 'טלפון אנדרואיד',
      camA1: 'הרבה טלפונים עם Android 14 ומעלה יכולים לשמש מצלמה בכבל. לא כולם.',
      camA2: 'מחברים כבל USB שמעביר נתונים.',
      camA3: 'בטלפון לוחצים על הודעת ה-USB ובוחרים Webcam.',
      camA4: 'מכוונים את המצלמה האחורית ללוח ובוחרים אותה בעוזר הלוח.',
      camU: 'מצלמת USB',
      camU1: 'הכי פשוט לכיתה. אפשר להשאיר אותה מותקנת.',
      camU2: 'מחברים ל-Mac. יש Mac שצריך מתאם.',
      camU3: 'מכוונים רק ללוח.',
      camU4: 'בוחרים אותה בעוזר הלוח.',
      camNote: 'התמונה לא נשלחת ב-Bluetooth לבדו. משתמשים במצלמה רק באישור, ואף פעם לא מול אנשים.',
      st1Title: 'אישור ומיקום המצלמה',
      st1Body: 'קודם מבקשים אישור מהמורה ומבית הספר. מכוונים מצלמת USB או טלפון רק אל הלוח, ולעולם לא אל תלמידים או מורים.',
      st2Title: 'פותחים את עוזר הלוח',
      st2Body: 'ההורדה תגיע בקרוב. כשעוזר הלוח אצלכם, לוחצים פעמיים על הקובץ start.command. הוא נפתח לבד בדפדפן. משאירים פתוח את החלון הקטן שמופיע כל זמן השימוש.',
      st3Title: 'מחברים את ChatGPT',
      st3Body: 'מקלידים את הסיסמה, שהיא 123 אם אף אחד לא שינה אותה. סיור קצר מראה מה יש בדף. אחר כך לוחצים על התחברות ומשתמשים בחשבון ChatGPT שלכם. אחר כך יוצרים כיתה. לכל כיתה יש קוד הצטרפות משלה, והלוח גדל כשהוא מתמלא.',
      st4Title: 'מראים לו את הלוח',
      st4Body: 'לוחצים על הפעלת מצלמה, עונים על חלון ההרשאה וגוררים תיבה צמודה סביב הלוח. רק מה שבתוך התיבה מוצג, נשמר או נשלח ל-ChatGPT.',
      st5Title: 'מוסיפים מערכת שעות',
      st5Body: 'רושמים בקובץ הזה את שעות השיעורים והמקצועות. כך עוזר הלוח מפריד בין שיעורים ומנחש מתי מגישים שיעורי בית.',
      st6Title: 'משתפים עם הכיתה',
      st6Body: 'לוחצים על שיתוף ומתחילים לשתף. אחר כך לוחצים על להציג לכיתה, והתלמידים רואים בדיוק מה להקליד.',
      tryLocalTitle: 'כבר מותקן על ה-Mac הזה?',
      tryLocalBody: 'לוחצים פעמיים על start.command כדי לפתוח את עוזר הלוח. עוד אין מצלמה? מנסים עם לוח לתרגול.',
      goJoin: 'תלמידים? הצטרפות לכיתה',
      safeTitle: 'כללי בטיחות בכיתה',
      safe1: 'מכוונים את המצלמה אל הלוח בלבד, לעולם לא אל אנשים',
      safe2: 'הקלטת קול כבויה אלא אם מפעילים אותה, וההקלטות נשארות ב-Mac',
      safe3: 'התלמידים מקבלים את הלוח, שיעורי הבית והשיעורים, ואף פעם לא את חשבון ה-ChatGPT או את הווידאו מהמצלמה',
      badAddr: 'הקוד לא נכון. בודקים כל אות ומספר.',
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
