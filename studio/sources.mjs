import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const root = new URL('../', import.meta.url);
export const posters = ['thaman', 'mogyo', 'rahu', 'thuriya'];

/** One fingerprint for everything the artwork is made from. */
export function fingerprint() {
  const hash = createHash('sha256');
  for (const file of ['assets/logo.jpg', 'studio/base.css', 'studio/banner.html', 'studio/posters.html', 'studio/build.mjs', 'studio/package-lock.json']) {
    hash.update(file).update(readFileSync(new URL(file, root)));
  }
  return hash.digest('hex');
}
