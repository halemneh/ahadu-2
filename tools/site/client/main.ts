/**
 * What the site needs a browser for (SITE.md §4.2).
 *
 * Everything a reader reads is in the HTML already: the prose, the samples,
 * their highlighting, and the output the build verified. This script adds the
 * part that cannot be static — editing a sample and running it — plus the
 * theme toggle.
 *
 * Snippets run **inline**, not in a worker. The playground uses one because a
 * program there may be anything and an endless loop would freeze the tab; here
 * the step budget turns that same loop into `AH3018`, which is a better lesson
 * than a hung page, and it arrives in milliseconds. It also means a lesson
 * page bundles no worker.
 *
 * The contact dialog is the one thing here that can reach the network, and it
 * does so only when the reader presses Send (SITE.md §6). Nothing in this file
 * makes a request on load.
 */

import { tokenize } from '../../../src/lexer/index.js';
import { highlight } from '../../playground/highlight.js';
import { evaluate } from '../../playground/evaluate.js';
import { snippetOutputHtml } from '../../playground/view.js';
import { formatDiagnostic } from '../../../src/diagnostics.js';
import { encodeProgram } from '../../shared/share.js';
import { setUpMenu } from '../../shared/menu.js';
import { setUpSearch } from '../../shared/search.js';
import { setUpContact } from '../../shared/contact-dialog.js';
import { setUpOffline } from '../../shared/offline.js';
import { attachCompletion } from '../../shared/completion.js';

/** Smaller than the playground's: a lesson's program should be quick. */
const MAX_STEPS = 500_000;

const THEME_KEY = 'ahadu.theme';

function setUpTheme(): void {
  const button = document.getElementById('theme');
  if (!(button instanceof HTMLButtonElement)) return;

  // A toggle named for its "on" state ("Dark theme") that says whether it
  // is on: a bare ◐ told a screen reader nothing about which theme it had.
  const reflect = (): void => {
    const root = document.documentElement;
    const dark =
      root.dataset.theme === undefined
        ? window.matchMedia('(prefers-color-scheme: dark)').matches
        : root.dataset.theme === 'dark';
    button.setAttribute('aria-pressed', String(dark));
  };
  reflect();

  button.addEventListener('click', () => {
    const root = document.documentElement;
    const dark =
      root.dataset.theme === undefined
        ? window.matchMedia('(prefers-color-scheme: dark)').matches
        : root.dataset.theme === 'dark';
    const next = dark ? 'light' : 'dark';
    root.dataset.theme = next;
    // After the switch, not before: reflecting first announced the theme
    // being left, so a screen reader heard "on" for light and "off" for dark.
    reflect();
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // A reader with storage blocked still gets the theme for this page.
    }
  });
}

/**
 * The banner's close button. It is hidden in the HTML — without scripting
 * there is nothing to remember the choice — and shown here.
 */
function setUpAnnouncement(): void {
  const banner = document.getElementById('announce');
  const close = document.getElementById('announce-close');
  if (banner === null || !(close instanceof HTMLButtonElement)) return;
  close.hidden = false;
  close.addEventListener('click', () => {
    document.documentElement.classList.add('announce-off');
    try {
      localStorage.setItem('ahadu.announce', banner.dataset.id ?? '');
    } catch {
      // Storage blocked: the banner is gone for this page only.
    }
    // The button is gone; leave focus at the start of the header, not lost.
    document.querySelector<HTMLElement>('.sitebar .brand')?.focus();
  });
}

/** Re-paints the backdrop under a snippet's textarea. */
function repaint(snippet: HTMLElement, source: string, caret: number | null = null): void {
  const backdrop = snippet.querySelector('.snip-backdrop code');
  if (!(backdrop instanceof HTMLElement)) return;
  const { tokens, diagnostics } = tokenize(source);
  // The extra line break is for a `<pre>`, which drops a final one: without
  // it a snippet ending in a newline lost its last, empty line, so the box
  // was one line short of the textarea over it and the caret fell out of it.
  backdrop.innerHTML = `${highlight({ source, tokens, diagnostics, caret })}\n`;

  // The line numbers follow the program as it is edited.
  const gutter = snippet.querySelector('.snip-gutter');
  if (gutter instanceof HTMLElement) {
    const count = source.split('\n').length;
    if (gutter.childNodes.length === 0 || gutter.textContent?.split('\n').length !== count) {
      gutter.textContent = Array.from({ length: count }, (_, i) => String(i + 1)).join('\n');
    }
  }
}

/** Brackets, whose pairs light up when the caret is beside one. */
const BRACKET_CHARS = '()[]';

function besideBracket(value: string, at: number): boolean {
  return BRACKET_CHARS.includes(value[at - 1] ?? '') || BRACKET_CHARS.includes(value[at] ?? '');
}

function runSnippet(snippet: HTMLElement, source: string): void {
  const out = snippet.querySelector('.snip-out');
  if (!(out instanceof HTMLElement)) return;

  // Every line, blank ones included: the build serves them all, and an
  // empty answer is an answer (pressing Enter at a prompt).
  const input = snippet.dataset.input === undefined ? [] : snippet.dataset.input.split('\n');
  // The clock, as the playground does. `evaluate` defaults both to fixed
  // values so the build can verify a snippet's output (SITE.md §2) — but a
  // reader pressing Run on the chance lesson should get different dice, and
  // on the calendar lesson today's date rather than 1962.
  // A snippet that comes with typed answers keeps the build's fixed seed:
  // its answers were written for the numbers that seed draws, and new
  // numbers with the same answers make nonsense — a guessing game guessing
  // 10, 15 and 13 at a number it never chose.
  const reply = evaluate({
    source,
    input,
    maxSteps: MAX_STEPS,
    ...(input.length > 0 ? {} : { seed: Date.now() }),
    now: Date.now(),
  });

  const error =
    reply.stoppedAt === null ? '' : reply.diagnostics.map((d) => formatDiagnostic(d)).join('\n');
  const printed =
    reply.output.trim() === '' && error === '' ? (snippet.dataset.empty ?? '') : reply.output;

  out.hidden = false;
  // No longer the build's verified output, so the page stops claiming it is.
  snippet.classList.add('snip-ran');
  // The code in the error links to the reference, in the page's language.
  out.innerHTML = snippetOutputHtml(
    printed,
    error,
    document.documentElement.lang === 'en' ? 'en' : 'am',
  );
}

function setUpSnippet(snippet: HTMLElement): void {
  const area = snippet.querySelector('.snip-input');
  const run = snippet.querySelector('.snip-run');
  if (!(area instanceof HTMLTextAreaElement)) return;

  /*
   * The matched bracket pair, kept in step with the caret.
   *
   * Unlike the playground this is not debounced — a lesson's snippet is a few
   * lines, so re-lexing it costs nothing — but it still repaints only when a
   * bracket is beside the caret now or was a moment ago, so arrowing through
   * prose-shaped code does no work.
   */
  /*
   * Nothing is repainted while an input method is composing.
   *
   * `input` fires on every keystroke of a composition, and this code is
   * typed in Ge'ez — so on an Amharic keyboard the overlay was being redrawn
   * underneath a composition in progress, and characters landed away from
   * the caret. The repaint happens once, when the composition finishes.
   */
  let composing = false;
  let wasOnBracket = false;
  const track = (): void => {
    if (composing) return;
    const caret = area.selectionStart;
    const now = besideBracket(area.value, caret);
    if (now || wasOnBracket) repaint(snippet, area.value, caret);
    wasOnBracket = now;
  };

  const afterEdit = (): void => {
    repaint(snippet, area.value, area.selectionStart);
    wasOnBracket = besideBracket(area.value, area.selectionStart);
  };

  area.addEventListener('compositionstart', () => {
    composing = true;
  });

  area.addEventListener('compositionend', () => {
    composing = false;
    afterEdit();
  });

  area.addEventListener('input', () => {
    if (composing) return;
    afterEdit();
  });

  for (const event of ['click', 'keyup', 'select', 'focus'] as const) {
    area.addEventListener(event, track);
  }

  area.addEventListener('blur', () => {
    if (wasOnBracket) repaint(snippet, area.value, null);
    wasOnBracket = false;
  });

  // Keep the two layers aligned when a long line scrolls sideways.
  area.addEventListener('scroll', () => {
    const backdrop = snippet.querySelector('.snip-backdrop');
    if (backdrop instanceof HTMLElement) backdrop.scrollLeft = area.scrollLeft;
  });

  // The same suggestions as the playground's editor (TOOLING.md §2.2.1), in
  // the language the page is being read in.
  attachCompletion(area, {
    language: () => (document.documentElement.lang === 'en' ? 'en' : 'am'),
  });

  area.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      runSnippet(snippet, area.value);
    }
  });

  if (run instanceof HTMLButtonElement) {
    run.addEventListener('click', () => {
      runSnippet(snippet, area.value);
    });
  }

  /*
   * A `varies` snippet's output depends on when it runs (SITE.md §4.1), so
   * the build cannot show it — but the reader's own browser can, the moment
   * the page opens. It runs here, on this device, and requests nothing: the
   * home page shows today's date rather than an empty box.
   */
  if (snippet.dataset.varies !== undefined) runSnippet(snippet, area.value);

  /*
   * The link already carries the original code from the build. Keep it in
   * step as the reader edits, so what opens in the playground is what they
   * are looking at — updated on input rather than on click, because a click
   * handler that rewrites its own href is racing the navigation.
   */
  const open = snippet.querySelector('[data-open-playground]');
  if (open instanceof HTMLAnchorElement) {
    area.addEventListener('input', () => {
      open.href = `/playground/#${encodeProgram(area.value)}`;
    });
  }
}

/**
 * Keeps the reader's place when they switch language (SITE.md §3).
 *
 * The other language's page is a fixed URL, but the anchors that matter
 * most — an error code, a function card — have the same id in both
 * languages, so carrying the fragment across lands on the same entry. One
 * that does not exist there simply leaves the reader at the top, as before.
 * Updated on load and on every fragment change, rather than in a click
 * handler, so the link is already right when it is followed.
 */
function setUpLanguageSwitch(): void {
  const link = document.querySelector('a.chip[rel="alternate"]');
  if (!(link instanceof HTMLAnchorElement)) return;
  const base = link.href.split('#')[0] ?? link.href;
  const sync = (): void => {
    link.href = base + window.location.hash;
  };
  sync();
  window.addEventListener('hashchange', sync);
}

setUpTheme();
setUpAnnouncement();
setUpLanguageSwitch();
setUpOffline();
setUpMenu();
setUpContact();
setUpSearch();
for (const snippet of document.querySelectorAll('.snip')) {
  if (snippet instanceof HTMLElement) setUpSnippet(snippet);
}
