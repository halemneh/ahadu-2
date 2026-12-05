/**
 * Finishes the built site for offline use (SITE.md §6.2).
 *
 * Runs after both Vite builds — the site's and the playground's — because it
 * has to see every file they wrote. It writes two files into the root of the
 * build:
 *
 * - `offline-files.json` — every file the site serves, as the URL a reader's
 *   browser requests it at, which is what "Save for offline" fetches.
 *   A page `en/learn/index.html` is requested as `/en/learn/`, so that is how
 *   it is listed; Ge'ez path segments are percent-encoded, as browsers send
 *   them.
 * - `sw.js` — the service worker template with this build's version in it.
 *   The version is a hash of every file's contents, so it changes exactly
 *   when the site does.
 *
 * Usage: node tools/site/offline/build.mjs [dist directory]
 */

import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dist = resolve(process.argv[2] ?? join(here, '..', 'dist'));

/** Files a reader never requests, or that must not be cached as content. */
const SKIP = new Set([
  'sw.js',
  'offline-files.json',
  'CNAME',
  '_headers',
  '_redirects',
  '.nojekyll',
  'robots.txt',
  'sitemap.xml',
]);

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

/** The URL a file is requested at: `/en/learn/` for `en/learn/index.html`. */
export function urlOf(relativePath) {
  // Either separator: the path comes from the file system, and on Windows
  // that writes `en\\index.html`, while a URL is always `/`.
  const segments = relativePath.split(/[\\/]/).filter((s) => s !== '');
  const last = segments[segments.length - 1];
  const encoded = segments.map((s) => encodeURIComponent(s));
  if (last === 'index.html') return `/${encoded.slice(0, -1).join('/')}${segments.length > 1 ? '/' : ''}`;
  return `/${encoded.join('/')}`;
}

export function finish(distDir) {
  const files = walk(distDir)
    // As `/`-separated paths on every system, so the list and the version
    // hash are the same whichever machine built the site.
    .map((path) => relative(distDir, path).split(sep).join('/'))
    .filter((path) => !SKIP.has(path))
    .sort();

  const hash = createHash('sha256');
  for (const path of files) {
    hash.update(path);
    hash.update(readFileSync(join(distDir, path)));
  }
  const version = hash.digest('hex').slice(0, 12);

  const urls = files.map(urlOf);
  writeFileSync(
    join(distDir, 'offline-files.json'),
    `${JSON.stringify({ version, files: urls }, null, 2)}\n`,
  );

  const template = readFileSync(join(here, 'sw.js'), 'utf8');
  // Exactly one slot, so the version cannot land in a comment instead.
  if (template.split('__AHADU_VERSION__').length !== 2) {
    throw new Error('sw.js template must contain the version slot exactly once');
  }
  writeFileSync(join(distDir, 'sw.js'), template.replace('__AHADU_VERSION__', version));

  return { version, files: urls };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { version, files } = finish(dist);
  console.log(`offline: ${files.length} files, version ${version}`);
}
