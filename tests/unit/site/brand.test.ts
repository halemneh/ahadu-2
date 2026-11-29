/**
 * The logo (tools/brand/README.md): one source, used everywhere it appears.
 *
 * The mark ፩ is drawn from `tools/brand/mark.svg`; the site's header reads it
 * at build time, but the playground's header is static HTML with its own
 * copy, and every icon a browser, phone or VS Code asks for is a PNG
 * rendered from the logo. These check that the copies have not drifted and
 * that everything the manifest and the extension name exists.
 */

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BRAND_MARK } from '../../../tools/site/build/layout.js';

const root = resolve(import.meta.dirname, '../../..');
const read = (path: string): string => readFileSync(resolve(root, path), 'utf8');
const pathData = (svg: string): string | undefined => /\sd="([^"]+)"/.exec(svg)?.[1];

describe('the mark', () => {
  const mark = pathData(read('tools/brand/mark.svg'));

  it('is the same outline in the site header and the playground header', () => {
    expect(mark).toBeDefined();
    expect(pathData(BRAND_MARK)).toBe(mark);
    expect(read('tools/playground/index.html')).toContain(`d="${mark ?? ''}"`);
  });

  it('is decoration beside the name, not a second name for a screen reader', () => {
    expect(BRAND_MARK).toContain('aria-hidden="true"');
  });
});

describe('the icons', () => {
  it('exist for everything the manifest names', () => {
    const manifest = JSON.parse(read('tools/site/public/manifest.webmanifest')) as {
      icons: { src: string }[];
    };
    for (const { src } of manifest.icons) {
      expect(existsSync(resolve(root, 'tools/site/public', src.slice(1))), src).toBe(true);
    }
  });

  it('exist for the VS Code extension', () => {
    const pkg = JSON.parse(read('editors/vscode/package.json')) as { icon: string };
    expect(existsSync(resolve(root, 'editors/vscode', pkg.icon))).toBe(true);
    expect(existsSync(resolve(root, 'editors/vscode/images/file-icon.png'))).toBe(true);
  });

  it('include the logo itself as a vector favicon', () => {
    expect(read('tools/site/public/icons/logo.svg')).toBe(read('tools/brand/logo.svg'));
  });
});
