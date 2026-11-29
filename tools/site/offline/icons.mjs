/**
 * Renders the site's icons (SITE.md §6.2): the letter አ, the first of the
 * fidel and of the name, on the site's own dark ground.
 *
 * Run once, by hand, when the icon changes; the PNGs it writes are committed
 * to `tools/site/public/icons/`. Uses the system Chrome through
 * playwright-core, as the screenshot scripts do, so nothing is downloaded.
 *
 * Usage: node tools/site/offline/icons.mjs
 */

import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', 'public', 'icons');
mkdirSync(out, { recursive: true });

/** `maskable` icons keep the letter inside the safe zone a launcher may crop to. */
const icons = [
  { name: 'favicon-32.png', size: 32, maskable: false },
  { name: 'apple-touch-icon.png', size: 180, maskable: true },
  { name: 'icon-192.png', size: 192, maskable: false },
  { name: 'icon-512.png', size: 512, maskable: false },
  { name: 'icon-maskable-512.png', size: 512, maskable: true },
];

const browser = await chromium.launch({ channel: 'chrome' });
for (const { name, size, maskable } of icons) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  const radius = maskable ? 0 : Math.round(size * 0.22);
  const glyph = Math.round(size * (maskable ? 0.5 : 0.68));
  await page.setContent(`<!doctype html><html><body style="margin:0;background:transparent">
    <div style="width:${size}px;height:${size}px;border-radius:${radius}px;background:#15161a;
      display:grid;place-items:center;color:#f06449;
      font:700 ${glyph}px/1 'Kefa','Noto Sans Ethiopic','Nyala',sans-serif;">አ</div></body></html>`);
  await page.screenshot({ path: join(out, name), omitBackground: true });
  await page.close();
  console.log(`  ${name}`);
}
await browser.close();
