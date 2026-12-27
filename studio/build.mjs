// Renders the banner and posters from assets/logo.jpg. With --if-stale, does nothing when they are up to date.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { fingerprint, posters, root } from './sources.mjs';

const FRAMES = 64;
const FRAME_MS = 80;
const STILL = 28;
const PAGES = 4;
const out = (name) => fileURLToPath(new URL(`assets/${name}`, root));
const stamp = out('.fingerprint');

if (process.argv.includes('--if-stale') && existsSync(stamp) && readFileSync(stamp, 'utf8').trim() === fingerprint()) {
  console.log('Artwork is up to date.');
  process.exit();
}

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined });
async function open(file, width, height) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(new URL(file, import.meta.url).href);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

const frames = [];
await Promise.all([
  ...Array.from({ length: PAGES }, async (_, first) => {
    const page = await open('banner.html', 1280, 720);
    for (let i = first; i < FRAMES; i += PAGES) {
      await page.evaluate((t) => window.render(t), i / FRAMES);
      frames[i] = await page.screenshot();
    }
  }),
  (async () => {
    const page = await open('posters.html', 1640, 800);
    for (const name of posters) {
      await sharp(await page.locator(`#${name}`).screenshot()).webp({ quality: 84 }).toFile(out(`${name}.webp`));
    }
  })(),
]);
await browser.close();

await Promise.all([
  sharp(frames, { join: { animated: true } })
    .webp({ quality: 78, effort: 4, loop: 0, delay: Array(FRAMES).fill(FRAME_MS) })
    .toFile(out('banner.webp')),
  sharp(frames[STILL]).webp({ quality: 88 }).toFile(out('banner-still.webp')),
]);
writeFileSync(stamp, `${fingerprint()}\n`);
console.log('Artwork rendered.');
