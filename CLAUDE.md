# Project instructions

## Respect removals

Never add back a feature, section, control, button, label, or explanatory text that the user has asked to remove, unless the user explicitly asks for it again. This applies to English and Hebrew, the homepage, setup guide, demo, and future redesigns. Do not replace a removal with a renamed equivalent.

The user has removed:
- FAQ / Questions.
- Permission and privacy footer block.
- Screenshot gallery / “See it working” / “ככה זה נראה”.
- Pricing, trials, subscription cards, and pricing links.
- Read-aloud / “Read it to me” / “להקריא לי”.
- “I didn’t get it” / “לא הבנתי” and its feedback counter.
- Extra feature cards for study AI, test preparation, whole-board view, and second-look AI.
- Hero “Watch the video” and blue “Try the demo” buttons.
- Sound-start text and the “Continue without sound” control below Begin.
- The setup page’s “Five steps before class” winding path and “Connect another camera” cards (removed 3 December 2026: the app has its own tutorial). The page now shows “Have these ready” instead.
- The six reason cards in a grid under “Why I made it” (3 December 2026): the reasons, and the six feature cards of the old features section (also removed), are boxes on a 3D tree under “Why I made it” (docs/why-tree.js). Apples were tried and replaced by boxes.
- Mac-specific marketing and setup wording. Use laptop, PC, or computer.
- On the website student page top bar (9 December 2026): the language toggle (English/עברית), the Live pill and the class name/code badge. The rest stays on one line at one height, and the board's top lines up with the side panel. A lost connection still shows.
- English, for now (9 December 2026): every page (homepage, setup, demo, student page, teacher app, student app) is Hebrew only and has no language button. The English text stays in the code for later.
- The owner's admin testing mode (🛠 button and password in "My classes") and the "Test with a photo" tool (9 December 2026, removed for release). The "new join code" link in "My classes": codes are made in the share window ("New code: everyone leaves") or on the class site.
- The "Pause my screen" / "עצירת המסך שלי" button in the student page's top bar (10 December 2026).
- The "Copy to my notebook" item in the student page's More menu (9 December 2026): the List view (רשימה) is now that notebook, in the board's place, tables drawn as tables.
- The setup steps keep the 3D land behind them (public/js/meadow3d.js: the camera climbs a step at a time, a sea of clouds and a rainbow at the top; the flat drawing is only the fallback). The website tree section keeps the same land behind it, turning from day to sunset as you scroll (asked for on 4 December 2026). The tree is planted on its own hill that runs into the meadow: the user said a tree on a floating disc made no sense.
- The camera restarts by itself and keeps the board box (4 December 2026), but a remembered box is never read until the teacher presses “Yes, start”: the camera may have moved. The class dialog and share dialog show a QR code made in the app (public/js/qr.js); never use an outside QR service.
- The teacher correcting the AI’s text was left out on purpose on 4 December 2026. A public download button needs the user’s yes first: it would publish the private code.
- Keep the website motion asked for on 4 December 2026: the tree grows out of the ground as the page scrolls, then the boxes grow on it (docs/why-tree.js), and mouse and trackpad scrolling glides slower (docs/world.js). Reduced motion, paused animations and touch screens keep normal behaviour.

- Keep the website ending asked for on 8 December 2026: no blank pale ground. The video part is an evening sky after the sunset meadow, both pages end on night hills (footer), and the setup page's cards sit on a grass meadow.

Keep the hero description and yellow Begin button. Keep the setup page’s illustrated hero, hill and four “Have these ready” cards. Keep scroll reveals one-time so content never disappears when scrolling back up. Keep anchor offsets and mobile menu dismissal fixes.

## Publishing

Fetch the current website repository before publishing. Preserve changes made by other tools and chats. A video update must preserve the website layout, copy, removed features, and instructions. Never upload an old whole-site copy just to replace a video. Do not force-push or bypass the removal check. If publishing fails the check, reconcile the current website changes first.

The local publisher defaults to video-only updates. Pass `--site-content` only for a website content change the user requested. Keep `.publish/check-site-removals.py` and `.publish/update-site.py` in the publishing path.

## Teacher app setup

The actual teacher app uses a sequential setup wizard: connect ChatGPT, share with class, choose a camera, mark the board. Show one task at a time with Back and Next. Keep the cloud moving gently side to side and typing short Hebrew messages with quiet synthesized computer blips. Keep the dashboard hidden until setup is finished. Do not restore the three-card setup dashboard or extra promotional text. This is separate from the public setup page.

## Joining and sound controls

Students join from any network with one class invite. Starting sharing creates the internet connection automatically; do not restore same-Wi-Fi instructions, a separate home mode, or manual approval for students with a valid invite. Keep the teacher app isolated from the student connection and keep the long invite secret. Camera setup comes last: connect ChatGPT, share, choose camera, mark board. Remove sound/mute/stop-sound buttons from the app and website. Keep the cloud and its Hebrew typing; do not add the sound controls back.

Present joining as a clickable class link with Copy link, never a long raw tunnel-address code. Accept full student links and older codes in the public join field. Keep compatibility with already-running teacher servers so valid invites never get stuck waiting for an approval control that no longer exists. Keep the `#sound-toggle` music button in the website header (restored at user request), while keeping stop-sound/read-aloud controls removed from the teacher and student apps.

Use the stable Board Helper class relay and short BH-prefixed codes for joining. Do not start temporary Cloudflare tunnels or require router/port-forwarding setup. Keep each class’s write key in the teacher browser only; never commit it or include it in a student link. Keep codes stable across reloads and preserve saved class notes for offline students.

## Setup world, class step and music (asked for by the user on 3 December 2026)

The teacher setup has five steps: connect ChatGPT, share, choose camera, mark the board, then **create the class** (the first visit starts with a draft class that this last step names). A flying cloud (public/js/cloud.js) guides each step and gives a tour afterwards. The world behind it (public/js/scene.js) has five places, side trees that grow, and a trunk that lifts the card on Next. Gentle code-made music (public/js/music.js) starts as early as the browser allows and stops during a lesson with the camera on. No mute or sound buttons.

Step one has a **Skip for now** button (asked for on 3 December 2026): the setup continues without ChatGPT, and the page must say the board is not read until sign-in.

Asked for on 3 December 2026: on **Start the lesson** the two giant trees catch the setup card and throw you into the class. The **class code box** on the teacher's "class can watch" panel was removed (Show to the class already shows the code); do not add it back.

The setup trees are real 3D (public/js/grove.js, drawn with public/js/toon.js, the website's renderer). The user called the earlier flat trees ugly and colliding: keep decorations out of the card, the top buttons and the cloud guide, and check several screen sizes.

The temporary Reset progress button was removed on 9 December 2026 (asked for). Settings rows all share one size and layout; keep it that way.

The camera page (public/dash.css) matches the setup: meadow behind, the 3D trees at the sides, the camera framed as a wooden board. After the tour the cloud waits as a small help button in the bottom corner on the page's end side (9 December 2026: the user said the cloud sitting on the right tree made no sense; do not put it back on the tree). It stays a one-column page with no homework, lessons, study or chat panels.

The land behind the camera page is real 3D (public/js/meadow3d.js, asked for on 3 December 2026 because the flat drawing looked ugly next to the 3D trees). The windmill and cottage sit between the side trees and the board; keep them from overlapping.

## Student page look (3 December 2026)

The website student page (docs/student.html) has the app's world: docs/student-world.css and .js, docs/grove.js (3D trees, drawn with docs/engine.js). It only dresses the page; docs/watch.js does the work. docs/meadow3d.js is the same file as public/js/meadow3d.js (the 3D land, added 3 December 2026); keep them identical. Keep read-aloud and sound controls off it.

On phones (up to 820px) the student board is exactly screen-wide and grows only downward (watch.js untangle); docs/ and server/watch/ copies of watch.js and watch.css stay identical.

The user found the camera page too cluttered (3 December 2026): only the live card, the board and Turn on/off camera and Choose the board stay on it. Everything else is behind the Settings button (public/js/tidy.js moves the buttons there). Put new extras in Settings.

Settings (redesigned 3 December 2026, the user called the loose wrapped buttons very ugly): status pills on top, then grouped rows with a tilted icon tile each (public/js/tidy.js `item()`). A new extra is a new row, never a loose button.

## Permission wording

The person setting up Board Helper is the teacher (said 3 December 2026). Teacher-facing text asks for the **school’s** permission only, never the teacher’s.

## Reading speed (8 December 2026)

Reading uses two speeds: a quick reading without thinking time, then a careful second reading after the board stops changing (`careful` in server/web.rb). On a board with placed writing, new writing is read as a full-width strip (Logic.stripPatch). Pictures get a contrast boost (Logic.boostContrast). An optional own GPU reader (server/own_reader.rb) is set only in `.env`; its address must be https (or local), and its key never goes in the repo or the browser.

## Progress log

Write everything you do into `PROGRESS.md`: features, fixes, removals, installs, settings and side work (asked for on 3 December 2026). For a feature, in the same commit.

## Version number (asked for on 9 December 2026)

Every page (website homepage, setup, demo, student page, teacher app, student app) shows a small version at the bottom centre (`<p class="bh-version">`), so the user can tell an old cached page from the latest. It started at v1. Raise it by 0.1 (v1.1, v1.2, ...) on every publish, the same number on every page.

## Teacher accounts, students and the AI tutor (9 December 2026, asked for by the user)

- **Teachers have accounts; students do not.** A teacher signs in with ChatGPT on the class relay's `/teacher` page (Sign in with ChatGPT is built into the relay's hosting). Classes are made only there: at most 10 per teacher and 20 new a day (relay `MAX_CLASSES`, `MAX_NEW_A_DAY`). `POST /api/rooms` without sign-in is closed. The teacher app's share button opens `/teacher` in a small window; the teacher picks or opens a class and the app gets the code and a fresh write key by `postMessage` (or `#bh-class=` in the address when the window cannot talk back). Connecting on another laptop retires the old key; the app then asks to choose the class again.
- **Students** join with the class link and a first name (no account, no password). They get a random browser id. The teacher's share window lists who is watching now and can remove one student; "New code: everyone leaves" makes a new class code. Keep both.
- **How old the board is:** when the teacher is not sharing, the student page says so above the board with the time the board was saved.
- **AI tutor:** the student page's Ask AI answers inside the page through the relay (`/api/tutor`), with quick questions and the drawing board (shown once something is drawn). The model is any OpenAI-style server set by relay secrets `TUTOR_URL` (ending in /v1), `TUTOR_MODEL`, `TUTOR_KEY`, optional `TUTOR_REASONING=none`: a model on the user's own GPU (vLLM/Ollama) or an API key. Limits: 40 questions per student a day, 600 per class. Without `TUTOR_URL` the page keeps the open-my-ChatGPT way. Answers are cleaned of LaTeX on the relay.
- **No notebook for PE:** the List (notebook) view is hidden for lessons like חינוך גופני/ספורט.
- **Student top bar:** one solid toolbar (name, board buttons, More). Switch class is inside More. Keep the Live pill, language toggle and class badge out of it.
- The relay lives in `~/Documents/Codex/2026-12-02/board-helper-relay` and is deployed by the user through Codex/Sites (not from here). Its tests: `python3 tests/teacher-accounts.py`, `python3 tests/relay-integration.py`, `node tests/plain-maths.mjs`.

## The game page (10 December 2026, asked for by the user)

`docs/game.html` (game.js, game.css) is a game, "השורה האחרונה": read the board from the back row before it is erased (blur, heads, the teacher, glare), with Squint and a few Board Helper phone looks. It is linked as "משחק" in the homepage menu and the homepage and setup footers. Keep it Hebrew, plain JS, in the site's cartoon style, and keep it free of the removed items above (no read-aloud, no "לא הבנתי").
