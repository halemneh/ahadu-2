/**
 * A file server for the built site, for the local scripts that drive a
 * browser against it: shot.mjs, cvd.mjs and audit.mjs. Development only.
 *
 * It serves only the files that are under the site when it starts, looked
 * up by URL in a list made then. A request names an entry in that list,
 * never a path on disk, so no URL — `..`, encoded or not — can reach a file
 * outside the site. And it listens on this machine only. Each script used to
 * carry its own copy of a server that checked paths instead, and one copy
 * had lost the check.
 */

import { createServer } from 'node:http';
import { createReadStream, readdirSync, statSync } from 'node:fs';
import { extname, join, relative, sep } from 'node:path';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
};

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

/**
 * Serves `root` on 127.0.0.1:`port`. Resolves to the server, to close.
 *
 * @param {string} root
 * @param {number} port
 * @returns {Promise<import('node:http').Server>}
 */
export function serveBuilt(root, port) {
  /** URL path, as a browser asks for it once decoded → file on disk. */
  const byUrl = new Map();
  for (const path of files(root)) {
    const url = `/${relative(root, path).split(sep).join('/')}`;
    byUrl.set(url, path);
    if (url.endsWith('/index.html')) {
      const directory = url.slice(0, -'index.html'.length);
      byUrl.set(directory, path);
      if (directory !== '/') byUrl.set(directory.slice(0, -1), path);
    }
  }

  const server = createServer((req, res) => {
    let url = '';
    try {
      url = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
    } catch {
      // Not a URL that names anything here.
    }
    const path = byUrl.get(url);
    if (path === undefined) {
      res.writeHead(404).end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' });
    createReadStream(path).pipe(res);
  });

  return new Promise((done) => server.listen(port, '127.0.0.1', () => done(server)));
}
