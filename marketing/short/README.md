# Board Helper cartoon

The English and Hebrew cartoons share the same original character artwork and
voice recordings. The edit uses shorter pauses, pitch-preserving tempo changes,
animated gestures and blinks, and captions below the character's face.

## Render on an Apple Silicon Mac

Use a standard Node installation (Node 20 or later):

```sh
cd marketing/short
npm ci
node render.mjs frames en
node render.mjs frames he
node render.mjs video en
node render.mjs video he
node install.mjs
```

`frames` writes a storyboard and opening/cut checks to `output/`.
`preview` renders the first five seconds. `video` writes the complete H.264/AAC
MP4 at 1080 × 1920 and exactly 30 fps, with the MP4 index at the front for streaming.
Set `FFMPEG` to use another compatible FFmpeg binary.

`install.mjs` copies the finished films and posters into `docs/` and updates
their content hashes in the page. It does not commit, push, or publish.

## Source

- `short.js`: deterministic canvas artwork and the shared audio schedule.
- `script.json`: the original bilingual dialogue and displayed captions.
- `audio/`: existing voices and their censor/feature timing metadata.
- `render.mjs`: offline canvas/audio renderer; it does not record a browser.
- `planet-*.jpg`: the original illustrated backgrounds.

Voice timing, censor intervals and feature cues are adjusted together when the
voice tempo changes. The original recordings are reused; no new voice was
generated or cloned for this edit.
