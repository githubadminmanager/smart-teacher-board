import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = new URL('./', import.meta.url);
const docs = new URL('../../docs/', import.meta.url);
const index = new URL('index.html', docs);
let html = readFileSync(index, 'utf8');
// Check all render outputs before touching the page.
const assets = ['en', 'he'].flatMap(lang => [
  [`output/BoardHelper-${lang}.mp4`, `short-${lang}.mp4`],
  [`output/${lang}-poster.jpg`, `short-${lang}.jpg`],
]);
for (const [source] of assets) readFileSync(new URL(source, here));
for (const [source, target] of assets) {
  copyFileSync(new URL(source, here), new URL(target, docs));
  const hash = createHash('sha256').update(readFileSync(new URL(target, docs))).digest('hex').slice(0, 10);
  const escaped = target.replaceAll('.', '\\.');
  html = html.replace(new RegExp(`${escaped}(?:\\?v=[a-z0-9]+)?`, 'g'), `${target}?v=${hash}`);
}
writeFileSync(index, html);
console.log(`Updated the video assets in ${fileURLToPath(docs)}`);
