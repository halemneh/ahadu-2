/**
 * Renders every PNG icon from the logo's SVGs (tools/brand/README.md).
 *
 * The SVGs are the source; the PNGs are what browsers, phones and VS Code
 * ask for. Run by hand after the logo changes, and commit what it writes:
 *
 *   node tools/brand/icons.mjs
 *
 * Uses the system Chrome through playwright-core, as the screenshot scripts
 * do, so nothing is downloaded. The SVGs are outlines, not text, so the
 * result does not depend on what fonts this computer has.
 */

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..', '..');
const site = join(repo, 'tools', 'site', 'public', 'icons');
const vscode = join(repo, 'editors', 'vscode', 'images');
mkdirSync(site, { recursive: true });

const svg = (name) =>
  name === 'mark-orange.svg'
    ? // The mark alone, transparent around it, in the logo's orange.
      readFileSync(join(here, 'mark.svg'), 'utf8').replace('currentColor', '#f06449')
    : readFileSync(join(here, name), 'utf8');

/** [svg source, output file, size]. Launchers that crop get the full-bleed one. */
const renders = [
  ['logo.svg', join(site, 'favicon-32.png'), 32],
  ['logo.svg', join(site, 'icon-192.png'), 192],
  ['logo.svg', join(site, 'icon-512.png'), 512],
  ['logo-maskable.svg', join(site, 'icon-maskable-512.png'), 512],
  // iOS rounds the corners itself, so it gets the square, full-bleed tile.
  ['logo-maskable.svg', join(site, 'apple-touch-icon.png'), 180],
  ['logo.svg', join(vscode, 'icon.png'), 256],
  ['logo.svg', join(vscode, 'file-icon.png'), 64],
  // Standalone images of the logo, for anywhere outside the site: slides, a
  // README, social media. Large enough to scale down cleanly.
  ['logo.svg', join(here, 'logo.png'), 1024],
  ['mark-orange.svg', join(here, 'mark.png'), 1024],
];

const browser = await chromium.launch({ channel: 'chrome' });
for (const [source, out, size] of renders) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(
    `<!doctype html><body style="margin:0;background:transparent">${svg(source).replace(
      '<svg ',
      `<svg width="${size}" height="${size}" `,
    )}</body>`,
  );
  await page.screenshot({ path: out, omitBackground: true });
  await page.close();
  console.log(`  ${out.slice(repo.length + 1)}`);
}
await browser.close();

// The SVG itself, for browsers that take a vector favicon.
copyFileSync(join(here, 'logo.svg'), join(site, 'logo.svg'));
console.log('  tools/site/public/icons/logo.svg');
