/**
 * Working offline (SITE.md §6.2): the file list the service worker saves
 * from, and the footer button that asks it to.
 *
 * "Save for offline" fetches exactly the URLs in `offline-files.json`, and a
 * page is only found offline if it was saved under the URL a browser
 * requests. So the list must name pages as directories (`/en/learn/`, not
 * `/en/learn/index.html`), percent-encode Ge'ez as browsers send it, and
 * leave out what a reader never requests.
 */

import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
// @ts-expect-error — a plain build script, run by node, with no declarations.
import { finish, urlOf } from '../../../tools/site/offline/build.mjs';
import { footerActions } from '../../../tools/site/build/contact.js';
import { strings } from '../../../tools/site/build/strings.js';

const url = urlOf as (path: string) => string;
const build = finish as (dir: string) => { version: string; files: string[] };

let dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
  dirs = [];
});

function site(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'ahadu-offline-'));
  dirs.push(dir);
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
  return dir;
}

describe('the URL a file is saved under', () => {
  it('is the directory for a page, as a browser requests it', () => {
    expect(url('index.html')).toBe('/');
    expect(url('en/index.html')).toBe('/en/');
    expect(url('en/learn/03-conditions/index.html')).toBe('/en/learn/03-conditions/');
  });

  it('is percent-encoded for Ge’ez, as a browser sends it', () => {
    expect(url('am/ተማር/index.html')).toBe(`/am/${encodeURIComponent('ተማር')}/`);
  });

  it('is the file itself for anything else', () => {
    expect(url('assets/main-abc123.js')).toBe('/assets/main-abc123.js');
    expect(url('404.html')).toBe('/404.html');
  });
});

describe('the offline build', () => {
  const files = {
    'index.html': 'root',
    'en/index.html': 'home',
    'assets/main-abc.js': 'code',
    'playground/index.html': 'play',
    'offline.html': 'offline',
    CNAME: 'ahaducode.com',
    _headers: '',
    'robots.txt': '',
    'sitemap.xml': '',
  };

  it('lists what a reader requests, and nothing they never do', () => {
    const { files: listed } = build(site(files));
    expect(listed).toEqual(
      expect.arrayContaining(['/', '/en/', '/assets/main-abc.js', '/playground/', '/offline.html']),
    );
    for (const never of ['/CNAME', '/_headers', '/robots.txt', '/sitemap.xml', '/sw.js']) {
      expect(listed).not.toContain(never);
    }
  });

  it('writes the list and the worker, with the version in both', () => {
    const dir = site(files);
    const { version } = build(dir);
    const list = JSON.parse(readFileSync(join(dir, 'offline-files.json'), 'utf8')) as {
      version: string;
    };
    expect(list.version).toBe(version);
    const worker = readFileSync(join(dir, 'sw.js'), 'utf8');
    expect(worker).toContain(`'${version}'`);
    expect(worker).not.toContain('__AHADU_VERSION__');
  });

  it('changes its version exactly when the site does', () => {
    const a = build(site(files)).version;
    const same = build(site(files)).version;
    const changed = build(site({ ...files, 'en/index.html': 'home, edited' })).version;
    expect(same).toBe(a);
    expect(changed).not.toBe(a);
  });
});

describe('the footer’s button', () => {
  it('is there, hidden until a service worker can run, with its messages', () => {
    const s = strings('en');
    const html = footerActions({ strings: s, path: '/en/' } as Parameters<typeof footerActions>[0]);
    expect(html).toMatch(/<button class="foot-act" type="button" id="offline-save" hidden/);
    expect(html).toContain(`data-saved="${s.offlineSaved}"`);
    expect(html).toContain(`data-saving="${s.offlineSaving}"`);
    expect(html).toContain(s.offlineSave);
  });
});
