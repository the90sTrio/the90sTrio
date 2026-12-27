// Checks the artwork, the README's pictures and its links. Exits with an error if anything is wrong.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { fingerprint, posters, root } from './sources.mjs';

const problems = [];
const expect = (ok, message) => ok || problems.push(message);
const path = (name) => fileURLToPath(new URL(name, root));
const readme = readFileSync(path('README.md'), 'utf8');

expect(readFileSync(path('assets/.fingerprint'), 'utf8').trim() === fingerprint(), 'The artwork is out of date: run npm run build in studio/');

const banner = await sharp(path('assets/banner.webp'), { animated: true }).metadata();
expect(banner.pages > 1 && banner.loop === 0, 'The banner does not loop');
expect(statSync(path('assets/banner.webp')).size < 4_000_000, 'The banner is over 4 MB');

const pictures = new Set([...readme.matchAll(/(?:src|srcset)="([^"]+)"/g)].map((match) => match[1]));
for (const picture of pictures) expect(picture.startsWith('https://') || existsSync(path(picture)), `Missing picture: ${picture}`);
for (const name of posters) expect(pictures.has(`assets/${name}.webp`), `The README does not show ${name}`);
for (const [tag] of readme.matchAll(/<img [^>]*>/g)) expect(/alt="[^"]+"/.test(tag), `No alt text: ${tag}`);

const links = new Set([...readme.matchAll(/(?:href="|\]\()(https:\/\/[^")]+)/g)].map((match) => match[1]));
await Promise.all([...links].map(async (link) => {
  let result;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await new Promise((resolve) => setTimeout(resolve, 3000));
    result = await fetch(link, { signal: AbortSignal.timeout(15_000) }).then((response) => response.status, (error) => error.message);
    if (result === 200) return;
  }
  problems.push(`Broken link (${result}): ${link}`);
}));

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`Passed: ${pictures.size} pictures, ${links.size} links.`);
