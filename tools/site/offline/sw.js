/**
 * The site's service worker: what lets ahaducode.com work with no connection
 * (SITE.md §6.2).
 *
 * This is a template. `tools/site/offline/build.mjs` copies it to the root of
 * the built site as `sw.js`, with the build's version in the `VERSION` slot
 * below, and writes beside it `offline-files.json`: every file
 * of that build, as the URL a reader would request it at.
 *
 * Two promises shape it, both from SITE.md §6.1:
 *
 * - **Nothing is downloaded that the reader did not ask for.** Whatever a
 *   reader opens is kept, so a lesson read once can be read again offline;
 *   the rest of the site is fetched only when they press "Save for offline".
 *   The one exception is a single small page, `offline.html`, kept when the
 *   worker installs so there is something to show for a page never saved.
 * - **Nothing leaves the site.** Only requests to the site's own origin are
 *   touched; the contact endpoint, and anything else, goes to the network
 *   exactly as it would without a worker.
 *
 * Pages try the network first, so a reader with a connection always gets
 * today's lesson, and fall back to the saved copy when the network fails or
 * is slow — restricted connectivity is ordinary for part of this audience.
 * Everything else comes from the saved copy if there is one: the site's
 * scripts and styles have content hashes in their names, so a saved one is
 * never stale.
 *
 * Plain JavaScript, no imports: a service worker is loaded by the browser on
 * its own, and must work in every browser that can run one.
 */

const VERSION = '__AHADU_VERSION__';
const CACHE = 'ahadu-site';
const OFFLINE_PAGE = '/offline.html';
const FILE_LIST = '/offline-files.json';
/** How long a page waits for the network before a saved copy is used instead. */
const PAGE_TIMEOUT_MS = 4000;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.add(new Request(OFFLINE_PAGE, { cache: 'reload' })))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(Promise.all([self.clients.claim(), prune()]));
});

/**
 * Drops scripts and styles that this build no longer uses.
 *
 * Their names carry content hashes, so every deploy that changes one leaves
 * the old file in the cache under a name nothing will ask for again. Without
 * this the cache only ever grew, by a few hundred kilobytes a deploy, on the
 * phones of exactly the readers short of space and data. Pages are kept:
 * they are what a reader saved, and a fresh copy replaces each one the next
 * time it is opened online.
 */
async function prune() {
  try {
    const keep = new Set(await fileList());
    const cache = await caches.open(CACHE);
    for (const request of await cache.keys()) {
      const path = new URL(request.url).pathname;
      if (path.includes('/assets/') && !keep.has(path)) await cache.delete(request);
    }
  } catch {
    // Offline, or no list: nothing is lost by pruning on the next update.
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // Only the site's own files. Everything else — the contact endpoint above
  // all — is none of this worker's business.
  if (url.origin !== self.location.origin) return;
  if (url.pathname === '/sw.js' || url.pathname === FILE_LIST) return;

  if (request.mode === 'navigate') {
    event.respondWith(page(request, url));
    return;
  }
  event.respondWith(file(request, url));
});

/** The cache key for a page: its path, without a query a reader added. */
function pageKey(url) {
  return new Request(url.origin + url.pathname);
}

/** Network first, then the saved copy, then the offline page. */
async function page(request, url) {
  const cache = await caches.open(CACHE);
  const key = pageKey(url);
  const network = fetch(request).then(async (response) => {
    if (response.ok && response.type === 'basic') await cache.put(key, response.clone());
    return response;
  });

  const saved = await cache.match(key);
  if (saved === undefined) {
    // Nothing saved: the network is the only hope, however long it takes.
    try {
      return await network;
    } catch {
      return (await cache.match(OFFLINE_PAGE)) ?? Response.error();
    }
  }

  // A saved copy exists, so a slow network need not keep the reader waiting.
  const late = new Promise((resolve) => setTimeout(() => resolve(saved), PAGE_TIMEOUT_MS));
  return Promise.race([network.catch(() => saved), late]);
}

/**
 * Saved copy first. Hashed assets never change, so that is always right for
 * them; anything else (the manifest, an icon) is refreshed in the background
 * so the next visit has the current one.
 */
async function file(request, url) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(request, { ignoreSearch: true });
  const hashed = url.pathname.includes('/assets/');

  // Started only when wanted. It used to start for every request, so even a
  // hashed file already saved was fetched again — and, offline, every such
  // fetch failed with an error nobody handled.
  const refresh = () =>
    fetch(request).then(async (response) => {
      if (response.ok && response.type === 'basic') await cache.put(request, response.clone());
      return response;
    });

  if (saved !== undefined) {
    if (!hashed) refresh().catch(() => undefined);
    return saved;
  }
  return refresh();
}

/*
 * Messages from the page:
 *
 * - `save-all` — the reader pressed "Save for offline": fetch every file of
 *   this build into the cache, reporting progress to the page that asked.
 * - `status` — is every file of this build saved?
 * - `cache` — keep these particular URLs (the playground's worker script,
 *   which is only fetched when a program runs).
 */
self.addEventListener('message', (event) => {
  const data = event.data ?? {};
  const reply = (message) => event.source?.postMessage({ ...message, version: VERSION });

  if (data.type === 'save-all') event.waitUntil(saveAll(reply));
  else if (data.type === 'status') event.waitUntil(status(reply));
  else if (data.type === 'cache' && Array.isArray(data.urls)) {
    event.waitUntil(
      caches.open(CACHE).then((cache) =>
        Promise.all(
          data.urls
            .filter((u) => typeof u === 'string' && new URL(u, self.location.href).origin === self.location.origin)
            .map((u) => cache.add(u).catch(() => undefined)),
        ),
      ),
    );
  }
});

async function fileList() {
  const response = await fetch(FILE_LIST, { cache: 'no-store' });
  if (!response.ok) throw new Error(`file list: ${response.status}`);
  const list = await response.json();
  return Array.isArray(list.files) ? list.files : [];
}

async function saveAll(reply) {
  try {
    const files = await fileList();
    const cache = await caches.open(CACHE);
    let done = 0;
    let failed = 0;
    reply({ type: 'progress', done, total: files.length });
    // A few at a time: gentle on a slow connection, and progress that moves.
    for (let i = 0; i < files.length; i += 4) {
      await Promise.all(
        files.slice(i, i + 4).map(async (path) => {
          try {
            await cache.add(new Request(path, { cache: 'reload' }));
          } catch {
            failed += 1;
          }
          done += 1;
        }),
      );
      reply({ type: 'progress', done, total: files.length });
    }
    reply(failed === 0 ? { type: 'saved', total: files.length } : { type: 'save-failed', failed });
  } catch {
    reply({ type: 'save-failed', failed: -1 });
  }
}

async function status(reply) {
  try {
    const files = await fileList();
    const cache = await caches.open(CACHE);
    const present = await Promise.all(files.map((path) => cache.match(path)));
    const missing = present.filter((hit) => hit === undefined).length;
    reply({ type: 'status', saved: missing === 0, missing, total: files.length });
  } catch {
    // Offline, or no list: say nothing rather than something wrong.
  }
}
