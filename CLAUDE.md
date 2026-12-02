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
- Mac-specific marketing and setup wording. Use laptop, PC, or computer.

Keep the hero description and yellow Begin button. The user explicitly restored the original camera/setup page: keep its illustrated hero, winding step layout and camera option cards. Do not replace it with the simplified four-card guide. Keep scroll reveals one-time so content never disappears when scrolling back up. Keep anchor offsets and mobile menu dismissal fixes.

## Publishing

Fetch the current website repository before publishing. Preserve changes made by other tools and chats. A video update must preserve the website layout, copy, removed features, and instructions. Never upload an old whole-site copy just to replace a video. Do not force-push or bypass the removal check. If publishing fails the check, reconcile the current website changes first.

The local publisher defaults to video-only updates. Pass `--site-content` only for a website content change the user requested. Keep `.publish/check-site-removals.py` and `.publish/update-site.py` in the publishing path.

## Teacher app setup

The actual teacher app uses a sequential setup wizard: connect ChatGPT, share with class, choose a camera, mark the board. Show one task at a time with Back and Next. Keep the cloud moving gently side to side and typing short Hebrew messages with quiet synthesized computer blips. Keep the dashboard hidden until setup is finished. Do not restore the three-card setup dashboard or extra promotional text. This is separate from the public camera guide, whose original illustrated layout must remain.

## Joining and sound controls

Students join from any network with one class invite. Starting sharing creates the internet connection automatically; do not restore same-Wi-Fi instructions, a separate home mode, or manual approval for students with a valid invite. Keep the teacher app isolated from the student connection and keep the long invite secret. Camera setup comes last: connect ChatGPT, share, choose camera, mark board. Remove sound/mute/stop-sound buttons from the app and website. Keep the cloud and its Hebrew typing; do not add the sound controls back.

Present joining as a clickable class link with Copy link, never a long raw tunnel-address code. Accept full student links and older codes in the public join field. Keep compatibility with already-running teacher servers so valid invites never get stuck waiting for an approval control that no longer exists. Keep the `#sound-toggle` music button in the website header (restored at user request), while keeping stop-sound/read-aloud controls removed from the teacher and student apps.

Use the stable Board Helper class relay and short BH-prefixed codes for joining. Do not start temporary Cloudflare tunnels or require router/port-forwarding setup. Keep each class’s write key in the teacher browser only; never commit it or include it in a student link. Keep codes stable across reloads and preserve saved class notes for offline students.
