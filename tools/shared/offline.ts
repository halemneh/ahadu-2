/**
 * Working offline (SITE.md §6.2): registers the service worker and drives
 * the footer's "Save for offline" button.
 *
 * The worker keeps every page and file a reader opens, so what they have read
 * works without a connection. Pressing the button saves the rest of the site
 * too — the one time this site downloads more than the page being read, and
 * only because the reader asked (§6.1).
 *
 * The button is in the HTML of every page but hidden: it appears only where
 * a service worker can actually run, so nobody is offered a promise their
 * browser cannot keep. Its messages are carried as `data-` attributes, like
 * the contact dialog's, so the script speaks the page's language without a
 * second copy of the catalogue.
 *
 * Nothing is registered under the dev server: a worker caching files that
 * Vite rewrites on every save would serve stale code to whoever is working
 * on the site.
 */

export interface OfflineOptions {
  /**
   * Same-origin URLs to keep as soon as the worker is ready, beyond the page
   * itself — the playground's worker script, which is otherwise fetched only
   * when a program first runs, and so would be missing offline.
   */
  readonly keep?: readonly string[];
}

type FromWorker =
  | { type: 'progress'; done: number; total: number }
  | { type: 'saved'; total: number }
  | { type: 'save-failed'; failed: number }
  | { type: 'status'; saved: boolean; missing: number; total: number };

/** How long a save may go without news before the button stops waiting. */
const SAVE_SILENCE_MS = 20_000;

export function setUpOffline(options: OfflineOptions = {}): void {
  if (import.meta.env.DEV) return;
  let workers: ServiceWorkerContainer;
  try {
    // Some browsers refuse even to look when site data is blocked.
    if (!('serviceWorker' in navigator)) return;
    workers = navigator.serviceWorker;
  } catch {
    return;
  }

  const button = document.getElementById('offline-save');
  const label = (key: string): string =>
    (button instanceof HTMLElement ? button.dataset[key] : undefined) ?? '';

  /** Shows a state on the button: its text, and whether it can be pressed. */
  const show = (text: string, busy: boolean): void => {
    if (!(button instanceof HTMLButtonElement)) return;
    button.textContent = text;
    button.disabled = busy;
  };

  /*
   * A save that goes quiet — its worker replaced mid-way, say — would leave
   * the button disabled on "saving…" for good. After a long enough silence
   * it is offered again.
   */
  let silence: ReturnType<typeof setTimeout> | undefined;
  const waitForNews = (): void => {
    clearTimeout(silence);
    silence = setTimeout(() => show(label('failed'), false), SAVE_SILENCE_MS);
  };
  const stopWaiting = (): void => clearTimeout(silence);

  workers.addEventListener('message', (event: MessageEvent<FromWorker>) => {
    const message = event.data;
    if (message.type === 'progress') {
      waitForNews();
      show(
        label('saving')
          .replace('{done}', String(message.done))
          .replace('{total}', String(message.total)),
        true,
      );
    } else if (message.type === 'saved') {
      stopWaiting();
      show(label('saved'), false);
    } else if (message.type === 'save-failed') {
      stopWaiting();
      show(label('failed'), false);
    } else if (message.type === 'status' && message.saved) {
      show(label('saved'), false);
    }
  });

  void workers
    .register('/sw.js')
    .then(() => workers.ready)
    .then((registration) => {
      const worker = registration.active;
      if (worker === null) return;
      if (options.keep !== undefined && options.keep.length > 0) {
        worker.postMessage({ type: 'cache', urls: options.keep });
      }
      if (!(button instanceof HTMLButtonElement)) return;
      button.hidden = false;
      // Already saved in full? Then say so rather than offering it again.
      worker.postMessage({ type: 'status' });
      button.addEventListener('click', () => {
        show(label('saving').replace('{done}', '0').replace('{total}', '…'), true);
        waitForNews();
        /*
         * The worker in charge *now*, not the one there when the page
         * loaded. Every deploy brings a new worker that takes over open
         * pages; a message to the one it replaced goes nowhere, and the
         * button used to sit on "saving 0/…" until the page was reloaded.
         */
        void workers.ready.then((current) => {
          current.active?.postMessage({ type: 'save-all' });
        });
      });
    })
    .catch(() => {
      // No worker — the site works exactly as it did, online.
    });
}
