// Render exact, evenly spaced frames in Node. No browser recording or dropped frames.
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';
import webAudio from 'web-audio-engine';
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const ffmpeg = process.env.FFMPEG || require.resolve('@ffmpeg-installer/darwin-arm64/ffmpeg');
const here = dirname(fileURLToPath(import.meta.url));
const [mode = 'frames', language = 'en'] = process.argv.slice(2);
if (!['en', 'he'].includes(language) || !['frames', 'video', 'preview'].includes(mode)) {
  throw new Error('Usage: node render.mjs frames|video|preview en|he');
}
const out = join(here, 'output');
mkdirSync(out, { recursive: true });
const cache = join(here, '.cache');
mkdirSync(cache, { recursive: true });
for (const [path, family] of [
  ['/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf', 'Board Rounded'],
  ['/System/Library/Fonts/Supplemental/Arial Bold.ttf', 'Board Hebrew'],
  ['/System/Library/Fonts/Supplemental/Bradley Hand Bold.ttf', 'Board Hand'],
]) if (existsSync(path)) GlobalFonts.registerFromPath(path, family);

const script = JSON.parse(readFileSync(join(here, 'script.json')));
const lines = script[language].map(line => {
  const path = join(here, `audio/${language}-${line.id}.mp3`);
  // A small tempo change preserves pitch. Both captions and censor cues follow it.
  const rate = ({ squint: 1.06, head: 1.04, erase: 1.04, home: 1.09, sick: 1.12, wish: 1.10, worry: 1.04, ad: 1.04 })[line.id];
  const decoded = spawnSync(ffmpeg, ['-v', 'error', '-i', path, '-af', `atempo=${rate}`, '-ar', '24000', '-ac', '1', '-f', 'wav', 'pipe:1'], { maxBuffer: 8 * 1024 * 1024 });
  if (decoded.status !== 0) throw new Error(decoded.stderr.toString());
  const meta = JSON.parse(readFileSync(path.replace('.mp3', '.json')));
  return { ...line, ...meta, seconds: meta.seconds / rate, beeps: meta.beeps.map(pair => pair.map(t => t / rate)), cues: (meta.cues || []).map(t => t / rate), audio: decoded.stdout.toString('base64') };
});
const canvas = createCanvas(1080, 1920);
const audio = new webAudio.RenderingAudioContext({ sampleRate: 24000, numberOfChannels: 2 });
const scope = {
  window: { SHORT: { lang: language, lines }, __OFFLINE_PLANET: await loadImage(join(here, `planet-${language}.jpg`)) },
  document: { getElementById: () => canvas },
  AudioContext: function () { return audio; }, console, Uint8Array, Float32Array, Math,
  atob: value => Buffer.from(value, 'base64').toString('binary'),
};
vm.runInNewContext(readFileSync(join(here, 'short.js'), 'utf8'), scope, { filename: 'short.js' });
const info = await scope.window.prepare();
writeFileSync(join(out, `${language}-timeline.json`), JSON.stringify(info, null, 2));
console.log(JSON.stringify(info));

if (mode === 'frames') {
  const moments = scope.window.moments();
  for (const time of [0, 0.1, 0.4, 0.7, 1.2, ...info.scenes.slice(1).map(scene => scene.from + 0.1)]) {
    scope.window.frame(time);
    writeFileSync(join(out, `${language}-check-${time.toFixed(2)}.jpg`), canvas.toBuffer('image/jpeg', 85));
  }
  for (const moment of moments) {
    scope.window.frame(moment.t);
    writeFileSync(join(out, `${language}-${moment.id}.png`), canvas.toBuffer('image/png'));
  }
  const sheet = createCanvas(360 * 4, 640 * 2);
  const ctx = sheet.getContext('2d');
  for (let i = 0; i < moments.length; i++) {
    const image = await loadImage(join(out, `${language}-${moments[i].id}.png`));
    ctx.drawImage(image, (i % 4) * 360, Math.floor(i / 4) * 640, 360, 640);
  }
  writeFileSync(join(out, `${language}-storyboard.jpg`), sheet.toBuffer('image/jpeg', 90));
} else {
  const duration = mode === 'preview' ? Math.min(5, info.seconds) : info.seconds;
  const fps = 30;
  // Schedule the original voices and original generated effects on the exact same timeline.
  scope.window.soundtrack();
  audio.processTo(duration + 0.1);
  const wav = await audio.encodeAudioData(audio.exportAsAudioData(), { type: 'wav', bitDepth: 16 });
  const soundtrack = join(cache, `${language}-mix.wav`);
  writeFileSync(soundtrack, Buffer.from(wav));
  const destination = join(out, `BoardHelper-${language}${mode === 'preview' ? '-preview' : ''}.mp4`);
  const encoder = spawn(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', '1080x1920', '-r', String(fps), '-i', 'pipe:0', '-i', soundtrack, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'libx264', '-preset', 'fast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-af', 'alimiter=limit=0.95', '-t', String(duration), '-movflags', '+faststart', destination], { stdio: ['pipe', 'ignore', 'pipe'] });
  let errors = '';
  encoder.stderr.on('data', chunk => { errors += chunk; });
  encoder.stdin.on('error', () => {});
  for (let frame = 0; frame < Math.ceil(duration * fps); frame++) {
    scope.window.frame(frame / fps);
    const raw = canvas.data();
    if (!encoder.stdin.write(raw)) await once(encoder.stdin, 'drain');
    if (frame % 150 === 0) console.log(`${language}: ${(frame / fps).toFixed(0)} / ${duration.toFixed(1)} seconds`);
  }
  encoder.stdin.end();
  const [code] = await once(encoder, 'close');
  if (code !== 0) throw new Error(errors);
  scope.window.frame(0.7);
  writeFileSync(join(out, `${language}-poster.jpg`), canvas.toBuffer('image/jpeg', 90));
  console.log(`Saved ${destination}`);
}
