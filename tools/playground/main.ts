/**
 * The playground's page (TOOLING.md §2).
 *
 * This file is glue: it finds elements, wires events, and puts the strings
 * `view.ts` produces into the page. Everything that decides *what* appears
 * lives in `view.ts`, `highlight.ts` and `strings.ts`, where it is tested
 * without a browser.
 *
 * Lexing and parsing run on every keystroke, debounced, so the editor can
 * colour itself and underline diagnostics while a program is still being
 * typed. Evaluation is the exception: it runs only on አሂድ, in a worker,
 * because the evaluator is synchronous and an endless loop would freeze the
 * tab.
 */

import { attachCompletion } from '../shared/completion.js';
import { setUpContact } from '../shared/contact-dialog.js';
import { setUpSearch } from '../shared/search.js';
import { setUpOffline } from '../shared/offline.js';
// The built worker's URL, so the same file can be run and kept for offline.
import WORKER_URL from './worker.ts?worker&url';
import { tokenize } from '../../src/lexer/index.js';
import { highlight } from './highlight.js';
import type { Region } from './highlight.js';
import {
  analyse,
  astRowsHtml,
  diagnosticsHtml,
  escapeHtml,
  exampleName,
  gutterHtml,
  positionLabel,
  reported,
  statusOf,
  tokenRowsHtml,
  transcriptHtml,
} from './view.js';
import type { Analysis, Reported } from './view.js';
import { diagnosticAt, positionAt } from './locate.js';
import type { EditorMetrics } from './locate.js';
import { otherLanguage, strings } from './strings.js';
import { reportIssueUrl } from '../site/build/contact.js';
import { strings as siteStrings } from '../site/build/strings.js';
import { decodeProgram } from '../shared/share.js';
import { setUpMenu } from '../shared/menu.js';
import { STORAGE, sectionUrl } from '../shared/nav.js';
import type { Section } from '../shared/nav.js';
import type { Language, Strings } from './strings.js';
import type { SessionReply, SessionRequest } from './session.js';
import { inspectEntry } from '../../src/entry.js';

/** How long after a keystroke the editor re-lexes (TOOLING.md §2.2). */
const DEBOUNCE_MS = 150;

/** Step budget for a run, beyond which `AH3018` stops the program. */
const MAX_STEPS = 5_000_000;

const STORAGE_SOURCE = 'ahadu.playground.source';
const STORAGE_DEBUG = 'ahadu.playground.debug';
const STORAGE_PANEL = 'ahadu.playground.panel';
/*
 * The theme and the language are the site's, not the playground's: arriving
 * here from a lesson should not change either. The site's pages write the
 * language they are being read in, which is how this page — the one URL that
 * serves both — knows which to open in.
 */
const STORAGE_LANGUAGE = STORAGE.language;
const STORAGE_THEME = STORAGE.theme;

type Theme = 'dark' | 'light';

const STARTER = `# አሃዱ 2.0 — ኮድ ጻፉ፣ ከዚያ "አሂድ" ይጫኑ
ዕድሜ = 20

ዕድሜ > 18 ከሆነ፦
    ጻፍ("ትልቅ ሰው")
አለበለዚያ፦
    ጻፍ("ልጅ")

ቆጣሪ = 0
ቆጣሪ < 3 እስከሆነ ድረስ፦
    ጻፍ("ቆጣሪ፦"፣ ቆጣሪ)
    ቆጣሪ = ቆጣሪ + 1
`;

// ---------------------------------------------------------------------------
// Elements
// ---------------------------------------------------------------------------

function need<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (element === null) throw new Error(`missing element: ${id}`);
  return element as T;
}

const editor = need<HTMLTextAreaElement>('editor');
const gutter = need<HTMLPreElement>('gutter');
const backdrop = need<HTMLPreElement>('backdrop');
const editorStatus = need<HTMLElement>('editor-status');
const tip = need<HTMLElement>('tip');
const brand = need<HTMLAnchorElement>('brand');
const consoleLog = need<HTMLPreElement>('console-log');
const splitter = need<HTMLElement>('splitter');
const consoleInput = need<HTMLTextAreaElement>('console-input');
const runButton = need<HTMLButtonElement>('run');
const stopButton = need<HTMLButtonElement>('stop');
const examplesSelect = need<HTMLSelectElement>('examples');
const languageButton = need<HTMLButtonElement>('language');
const themeButton = need<HTMLButtonElement>('theme');
const status = need<HTMLOutputElement>('status');
const errorCount = need<HTMLSpanElement>('error-count');

const panels = {
  output: need<HTMLElement>('panel-output'),
  tokens: need<HTMLElement>('panel-tokens'),
  ast: need<HTMLElement>('panel-ast'),
  errors: need<HTMLElement>('panel-errors'),
};

const tabs = [...document.querySelectorAll<HTMLButtonElement>('.tab')];

/**
 * The token and tree panels are for whoever is working on Ahadu, not for
 * learners: they show the lexer's and the parser's output, which is
 * invaluable when debugging the language and noise when learning it.
 *
 * So they are off unless the playground is opened once with `?debug=1`,
 * which is remembered in this browser until `?debug=0`. The query is taken
 * out of the address straight away, so it does not travel with a shared
 * link. Off, the tabs are not shown and their panels are not even built.
 */
const debug = ((): boolean => {
  const asked = new URLSearchParams(window.location.search).get('debug');
  if (asked !== null) {
    try {
      if (asked === '0') localStorage.removeItem(STORAGE_DEBUG);
      else localStorage.setItem(STORAGE_DEBUG, '1');
    } catch {
      // Storage refused: the flag lasts for this page only.
    }
    history.replaceState(history.state, '', window.location.pathname + window.location.hash);
    if (asked !== '0') return true;
  }
  try {
    return localStorage.getItem(STORAGE_DEBUG) === '1';
  } catch {
    return false;
  }
})();

for (const tab of tabs) {
  if (tab.dataset.panel === 'tokens' || tab.dataset.panel === 'ast') tab.hidden = !debug;
}

/** The tabs a reader can reach — the debug ones only when debugging. */
const shownTabs = tabs.filter((tab) => !tab.hidden);

let current: Analysis = { tokens: [], diagnostics: [], rows: [] };
/**
 * The source `current` was produced from.
 *
 * Lexing is debounced, so between a keystroke and the debounce the tokens
 * describe the program as it was. Anything that wants to repaint off-cycle —
 * the caret's bracket match — checks this first, rather than painting the old
 * token spans over the new text.
 */
let analysedSource = '';
/**
 * The runtime error from the last run, if any.
 *
 * Kept apart from the live analysis so it can be shown *after* it rather than
 * instead of it. Cleared when the source changes, since an error from a
 * program that no longer exists is worse than none.
 */
let runtimeError: Reported | null = null;
let hovered: Region | null = null;
/** Where the caret is, so the bracket beside it can light up its partner. */
let caret: number | null = null;
/** Whether the caret had a bracket on either side of it a moment ago. */
let caretWasOnBracket = false;
let worker: Worker | null = null;
/** The pending re-analysis, so a run can cancel it and do the work itself. */
let timer: number | undefined;
let language: Language = 'am';
let s: Strings = strings(language);

// ---------------------------------------------------------------------------
// Storage, which is a convenience and so tolerates being refused
// ---------------------------------------------------------------------------

function remember(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private windows and blocked site data both land here; nothing to do.
  }
}

function recall(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Language and theme
// ---------------------------------------------------------------------------

/** Fills every element carrying a data-i18n hook from the catalogue. */
function applyLanguage(): void {
  s = strings(language);
  document.documentElement.lang = language;
  document.title = `${s.navPlayground} — ${language === 'am' ? 'አሃዱ' : 'Ahadu'}`;

  for (const element of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
    const key = element.dataset.i18n as keyof Strings | undefined;
    if (key === undefined) continue;
    const value = s[key];
    if (typeof value === 'string') element.textContent = value;
  }

  // A few elements want the text as a label rather than as content.
  for (const element of document.querySelectorAll<HTMLElement>('[data-i18n-placeholder]')) {
    const key = element.dataset.i18nPlaceholder;
    if (key !== undefined && element instanceof HTMLInputElement) {
      element.placeholder = (s as unknown as Record<string, string>)[key] ?? '';
    }
  }

  // The dialog reads its own messages off `data-` attributes, which the site
  // writes at build time from the page's language. This page has one URL and
  // learns its language at runtime, so it writes them here instead.
  const offline = document.getElementById('offline-save');
  if (offline !== null) {
    offline.dataset.saving = s.offlineSaving;
    offline.dataset.saved = s.offlineSaved;
    offline.dataset.failed = s.offlineFailed;
  }

  // "Report a problem" arrives at GitHub already saying where it came from,
  // as on every other page — here in whichever language is chosen.
  const report = reportIssueUrl({ strings: siteStrings(language), url: '/playground/' });
  for (const link of document.querySelectorAll<HTMLAnchorElement>('a[data-i18n="reportProblem"]')) {
    link.href = report;
  }

  const modal = document.getElementById('contact');
  if (modal !== null) {
    modal.dataset.sending = s.contactSending;
    modal.dataset.sent = s.contactSent;
    modal.dataset.failed = s.contactFailed;
    modal.dataset.needMessage = s.contactNeedMessage;
    modal.dataset.tooLong = s.contactTooLong;
    modal.dataset.badEmail = s.contactBadEmail;
  }

  for (const element of document.querySelectorAll<HTMLElement>('[data-i18n-label]')) {
    const key = element.dataset.i18nLabel as keyof Strings | undefined;
    if (key === undefined) continue;
    const value = s[key];
    if (typeof value === 'string') element.setAttribute('aria-label', value);
  }

  languageButton.textContent = s.languageToggle;
  // Its text is in the other language ("English" on an Amharic page), and
  // a screen reader should pronounce it as that language (WCAG 3.1.2).
  languageButton.lang = otherLanguage(language);
  languageButton.setAttribute('aria-label', s.languageToggle);
  themeButton.setAttribute('aria-label', s.theme);
  themeButton.title = s.theme;

  // The header's links are the site's, and the site's URLs are per language.
  for (const link of document.querySelectorAll('[data-section]')) {
    const section = (link as HTMLElement).dataset.section;
    if (link instanceof HTMLAnchorElement && section !== undefined) {
      link.href = sectionUrl(language, section as Section);
    }
  }
  brand.href = sectionUrl(language, 'home');

  fillExamples();
  refresh();
  updatePosition();
}

function setLanguage(next: Language): void {
  language = next;
  remember(STORAGE_LANGUAGE, next);
  applyLanguage();
  // The console's own words are set as it changes state, not from the
  // catalogue hooks above, so they are redone here: its prompt, and the
  // "press Run" note while nothing has run.
  setWaiting(waiting);
  if (session === null) consoleLog.innerHTML = `<span class="empty">${s.emptyPressRun}</span>`;
}

/** The theme in force: an explicit choice, or whatever the system asks for. */
function systemTheme(): Theme {
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

function applyTheme(theme: Theme | null): void {
  if (theme === null) delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
  // The button is labelled "Dark theme"; this says whether it is on.
  const showing = (document.documentElement.dataset.theme as Theme | undefined) ?? systemTheme();
  themeButton.setAttribute('aria-pressed', String(showing === 'dark'));
}

function toggleTheme(): void {
  const showing = (document.documentElement.dataset.theme as Theme | undefined) ?? systemTheme();
  const next: Theme = showing === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  remember(STORAGE_THEME, next);
}

languageButton.addEventListener('click', () => {
  setLanguage(otherLanguage(language));
});

themeButton.addEventListener('click', toggleTheme);

// ---------------------------------------------------------------------------
// Painting
// ---------------------------------------------------------------------------

/*
 * Both painters end the copy with an extra line break. A `<pre>` drops a
 * final newline, so a program ending in one was a line shorter behind the
 * textarea than in it: at the bottom the numbers and the textarea scrolled
 * a line further than the coloured code could, and the two came apart.
 */
function paintEditor(): void {
  backdrop.innerHTML = `${highlight({
    source: editor.value,
    tokens: current.tokens,
    diagnostics: current.diagnostics,
    hovered,
    caret,
  })}\n`;
  syncScroll();
}

/** Colours the editor from a fresh lex, ahead of the debounced analysis. */
function paintNow(): void {
  const { tokens, diagnostics } = tokenize(editor.value);
  backdrop.innerHTML = `${highlight({ source: editor.value, tokens, diagnostics, hovered, caret })}\n`;
  syncScroll();
}

function syncScroll(): void {
  // Room under the gutter for the editor's horizontal scrollbar (styles.css).
  const bar = Math.max(0, editor.offsetHeight - editor.clientHeight - 2 * editor.clientTop);
  gutter.style.setProperty('--bar', `${bar}px`);
  backdrop.scrollTop = editor.scrollTop;
  backdrop.scrollLeft = editor.scrollLeft;
  gutter.scrollTop = editor.scrollTop;
}

/* ---- bracket matching under the caret ---- */

const BRACKET_CHARS = '()[]';

function besideBracket(value: string, at: number): boolean {
  return BRACKET_CHARS.includes(value[at - 1] ?? '') || BRACKET_CHARS.includes(value[at] ?? '');
}

/**
 * Keeps the matched pair in step with the caret.
 *
 * Repainting the backdrop is an `innerHTML` write over the whole program, so
 * it does not happen on every arrow key: only when a bracket is beside the
 * caret now, or was a moment ago — which are exactly the moves that can
 * change which pair is lit. Moving around inside a long body repaints
 * nothing.
 *
 * It also waits for the debounce. Painting mid-keystroke would lay the
 * previous program's token spans over the current text, which is worse than
 * a match that arrives 150 ms late.
 */
function trackCaret(): void {
  caret = editor.selectionStart;
  const now = besideBracket(editor.value, caret);
  if ((now || caretWasOnBracket) && editor.value === analysedSource) paintEditor();
  caretWasOnBracket = now;
}

function updatePosition(): void {
  editorStatus.textContent = positionLabel(
    editor.value,
    editor.selectionStart,
    editor.selectionEnd,
    s,
  );
  trackCaret();
}

/**
 * Paints the errors panel from the live analysis plus any runtime error.
 *
 * Everything the lexer and the parser found, in source order, and then the
 * runtime error after them with its traceback — never one in place of the
 * others.
 */
function paintErrors(): void {
  const entries = reported(current.diagnostics);
  if (runtimeError !== null) entries.push(runtimeError);

  panels.errors.innerHTML = diagnosticsHtml(
    { source: editor.value, strings: s, tokens: current.tokens },
    entries,
  );
  errorCount.textContent = entries.length === 0 ? '' : String(entries.length);
}

function refresh(): void {
  current = analyse(editor.value);
  analysedSource = editor.value;

  gutter.textContent = gutterHtml(editor.value);
  paintEditor();
  if (debug) {
    panels.tokens.innerHTML = tokenRowsHtml(current.tokens, s);
    panels.ast.innerHTML = astRowsHtml(current.rows, s);
  }
  paintErrors();

  const { text, state } = statusOf(current.diagnostics, s);
  status.textContent = text;
  status.dataset.state = state;
}

// ---------------------------------------------------------------------------
// Hover in the editor: the error under the pointer explains itself (§2.2)
// ---------------------------------------------------------------------------

/**
 * Measures text in the editor's font.
 *
 * A canvas rather than a hidden element, so measuring costs no layout. The
 * font is read from the editor itself, so a change to styles.css cannot put
 * the measurement out of step with what is drawn.
 */
const measure = ((): ((text: string) => number) => {
  const context = document.createElement('canvas').getContext('2d');
  let font = '';

  return (text: string): number => {
    if (context === null) return 0;
    const computed = getComputedStyle(editor);
    const wanted = `${computed.fontSize} ${computed.fontFamily}`;
    if (wanted !== font) {
      context.font = wanted;
      font = wanted;
    }
    return context.measureText(text).width;
  };
})();

function editorMetrics(): EditorMetrics {
  const computed = getComputedStyle(editor);
  return {
    lineHeight: Number.parseFloat(computed.lineHeight),
    paddingTop: Number.parseFloat(computed.paddingTop),
    paddingLeft: Number.parseFloat(computed.paddingLeft),
    scrollTop: editor.scrollTop,
    scrollLeft: editor.scrollLeft,
  };
}

function hideTip(): void {
  tip.hidden = true;
}

/**
 * Shows the error under the pointer, if there is one.
 *
 * The editor is a textarea with its text painted behind it, so there is no
 * element to hover — the position is worked out arithmetically (locate.ts).
 */
function showTipAt(event: MouseEvent): void {
  if (current.diagnostics.length === 0) {
    hideTip();
    return;
  }

  const box = editor.getBoundingClientRect();
  const at = positionAt(
    editor.value,
    event.clientX - box.left,
    event.clientY - box.top,
    editorMetrics(),
    measure,
  );

  const found = diagnosticAt(current.diagnostics, at);
  if (found === null) {
    hideTip();
    return;
  }

  tip.innerHTML =
    `<span class="code">${found.code}</span>${escapeHtml(found.message)}` +
    `<br /><span class="where">${escapeHtml(s.at(found.line, found.startCol))}</span>`;
  tip.hidden = false;

  // Below the pointer by default, above it when there is no room.
  const size = tip.getBoundingClientRect();
  const left = Math.min(event.clientX + 12, window.innerWidth - size.width - 8);
  const below = event.clientY + 18;
  const top = below + size.height > window.innerHeight ? event.clientY - size.height - 12 : below;
  tip.style.left = `${Math.max(8, left)}px`;
  tip.style.top = `${Math.max(8, top)}px`;
}

editor.addEventListener('mousemove', showTipAt);
editor.addEventListener('mouseleave', hideTip);
editor.addEventListener('scroll', hideTip);
editor.addEventListener('blur', hideTip);

// There is no caret when the editor does not have focus, so the matched pair
// goes out with it rather than being left lit over code nobody is editing.
editor.addEventListener('blur', () => {
  caret = null;
  if (caretWasOnBracket) paintEditor();
  caretWasOnBracket = false;
});

// ---------------------------------------------------------------------------
// Hover in a panel: a row lights up the source it covers (§2.1)
// ---------------------------------------------------------------------------

function regionOf(element: HTMLElement): Region | null {
  const line = Number(element.dataset.line);
  if (!Number.isFinite(line) || line === 0) return null;
  return {
    line,
    startCol: Number(element.dataset.start ?? '1'),
    endLine: Number(element.dataset.endLine ?? element.dataset.line),
    endCol: Number(element.dataset.end ?? element.dataset.start ?? '1'),
  };
}

for (const panel of [panels.tokens, panels.ast, panels.errors]) {
  panel.addEventListener('pointerover', (event) => {
    const row = (event.target as HTMLElement).closest<HTMLElement>('.row, .diag');
    hovered = row === null ? null : regionOf(row);
    paintEditor();
  });

  panel.addEventListener('pointerleave', () => {
    if (hovered === null) return;
    hovered = null;
    paintEditor();
  });
}

// ---------------------------------------------------------------------------
// Tabs
// ---------------------------------------------------------------------------

function showPanel(name: keyof typeof panels): void {
  for (const [key, element] of Object.entries(panels)) element.hidden = key !== name;
  for (const tab of tabs) {
    const on = tab.dataset.panel === name;
    tab.setAttribute('aria-selected', String(on));
    // One tab stop for the whole set, on the selected tab (WAI-ARIA tabs).
    tab.tabIndex = on ? 0 : -1;
  }
}

for (const tab of tabs) {
  tab.addEventListener('click', () => {
    showPanel((tab.dataset.panel ?? 'output') as keyof typeof panels);
  });

  // Arrows, Home and End move between tabs and open the one reached.
  tab.addEventListener('keydown', (event) => {
    const i = shownTabs.indexOf(tab);
    const n = shownTabs.length;
    const target =
      event.key === 'ArrowRight'
        ? shownTabs[(i + 1) % n]
        : event.key === 'ArrowLeft'
          ? shownTabs[(i - 1 + n) % n]
          : event.key === 'Home'
            ? shownTabs[0]
            : event.key === 'End'
              ? shownTabs[n - 1]
              : undefined;
    if (target === undefined) return;
    event.preventDefault();
    showPanel((target.dataset.panel ?? 'output') as keyof typeof panels);
    target.focus();
  });
}

// ---------------------------------------------------------------------------
// Running
// ---------------------------------------------------------------------------

function setRunning(running: boolean): void {
  runButton.hidden = running;
  stopButton.hidden = !running;
}

function dispose(): void {
  worker?.terminate();
  worker = null;
  setRunning(false);
}

// ---- the console (TOOLING.md §2.2) ----------------------------------------

/**
 * The session the console is showing: the program, the entries typed after
 * it, and the answers given to `አንብብ`. Every interaction replays it from
 * the start in a fresh worker (session.ts says why that is enough).
 */
interface Session {
  entries: string[];
  inputs: string[];
  /** Fixed for the session, so a replay draws the same numbers… */
  readonly seed: number;
  /** …and reads the same clock. */
  readonly now: number;
}

let session: Session | null = null;
/** The prompt the session is stopped at, or undefined when nothing waits. */
let waiting: string | null | undefined;
/** What was last added, so Stop can take back an entry or answer that never finished. */
let pendingUndo: (() => void) | null = null;
/** Console entries, for Up and Down. */
const entered: string[] = [];
let enteredAt = 0;

function newSession(program: string): Session {
  // A changing seed and the real clock, so a guessing game is a game and
  // `ዛሬ` is today here. The interpreter's defaults are fixed, which is what
  // the site's build-time checker wants.
  return { entries: [program], inputs: [], seed: Date.now(), now: Date.now() };
}

function scrollConsole(): void {
  panels.output.scrollTop = panels.output.scrollHeight;
}

function setWaiting(prompt: string | null | undefined): void {
  waiting = prompt;
  consoleInput.placeholder = prompt === undefined ? s.consoleCode : s.consoleAnswer;
  consoleInput.classList.toggle('answering', prompt !== undefined);
}

function stop(): void {
  dispose();
  // The entry or answer that was running never finished, so it is not part
  // of the session: replaying it next time would only run away again.
  pendingUndo?.();
  pendingUndo = null;
  status.textContent = s.statusStopped;
  status.dataset.state = 'bad';
  consoleLog.insertAdjacentHTML('beforeend', `<span class="value bad">${s.statusStopped}</span>\n`);
  scrollConsole();
}

/** Starts a session with the editor's program. */
function start(): void {
  // Re-analyse rather than just repaint, in case the run came within the
  // debounce of a keystroke and the live analysis is a moment behind.
  window.clearTimeout(timer);
  runtimeError = null;
  refresh();
  session = newSession(editor.value);
  // Stopped before it finished, the program itself is what ran away: drop
  // the session, or every console entry after it would replay it first.
  pendingUndo = (): void => {
    session = null;
  };
  send(true);
}

/** Replays the session in a fresh worker and shows where it ends up. */
function send(fromRun: boolean): void {
  if (session === null) return;
  dispose();

  showPanel('output');
  status.textContent = s.statusRunning;
  status.dataset.state = '';
  if (fromRun) consoleLog.innerHTML = `<span class="empty">${s.emptyRunning}</span>`;
  setRunning(true);

  worker = new Worker(WORKER_URL, { type: 'module' });

  worker.onmessage = (event: MessageEvent<SessionReply>): void => {
    const reply = event.data;
    pendingUndo = null;
    consoleLog.innerHTML = transcriptHtml(reply, s);
    setWaiting(reply.waiting === null ? undefined : reply.waiting.prompt);

    // The program's own errors are the editor's business; an error in a
    // console entry belongs to the console alone.
    const first = reply.programDiagnostics[0];
    runtimeError =
      first !== undefined && first.stage === 'runtime'
        ? { diagnostic: first, frames: reply.programFrames }
        : null;
    paintErrors();

    if (reply.waiting !== null) {
      status.textContent = s.statusWaiting;
      status.dataset.state = '';
      consoleInput.focus();
    } else if (first !== undefined && fromRun) {
      status.textContent = first.code;
      status.dataset.state = 'bad';
    } else {
      status.textContent = s.statusDone;
      status.dataset.state = 'good';
    }

    scrollConsole();
    dispose();
  };

  worker.onerror = (): void => {
    consoleLog.insertAdjacentHTML('beforeend', `<span class="value bad">${s.unexpected}</span>\n`);
    // Otherwise the status line says "Running…" for good — which is what a
    // reader saw when a deploy shipped without the worker's chunk.
    status.textContent = s.unexpected;
    status.dataset.state = 'bad';
    dispose();
  };

  const request: SessionRequest = { ...session, maxSteps: MAX_STEPS };
  worker.postMessage(request);
}

/** Sends what is in the console's line: an answer, or Ahadu to run. */
function submitConsole(): void {
  // An answer is sent exactly as typed. An entry loses the blank lines that
  // closed its block, which are not part of what the reader meant to echo.
  const text =
    waiting === undefined ? consoleInput.value.replace(/(\n[ \t]*)+$/, '') : consoleInput.value;
  if (waiting !== undefined) {
    // An answer to አንብብ — one line, sent as typed, empty included.
    session?.inputs.push(text);
    const answered = session;
    pendingUndo = (): void => {
      answered?.inputs.pop();
    };
  } else {
    if (text.trim() === '') return;
    // Ahadu, run in the session — a new one with no program if there is none.
    session ??= newSession('');
    session.entries.push(text);
    const into = session;
    pendingUndo = (): void => {
      into.entries.pop();
    };
    entered.push(text);
  }
  enteredAt = entered.length;
  consoleInput.value = '';
  fitConsole();
  send(false);
}

/** Grows the console's line with what is typed into it. */
function fitConsole(): void {
  consoleInput.rows = Math.min(8, Math.max(1, consoleInput.value.split('\n').length));
}

consoleInput.addEventListener('input', fitConsole);

consoleInput.addEventListener('keydown', (event) => {
  // Ctrl/Cmd+Enter runs the editor's program from here as anywhere.
  if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    start();
    return;
  }

  if (event.key === 'Enter' && !event.shiftKey) {
    // An answer is one line. Ahadu runs when it is finished — the same rule
    // as the CLI's REPL: an open bracket waits for its close, and a block
    // (a line ending in ፦) waits for an empty line.
    const text = consoleInput.value;
    if (waiting === undefined) {
      const { openBracket, opensBlock } = inspectEntry(text);
      const lastLine = text.slice(text.lastIndexOf('\n') + 1);
      const inBlock = opensBlock || (text.includes('\n') && lastLine.trim() !== '');
      if (openBracket || inBlock) {
        event.preventDefault();
        const indent = /^\s*/.exec(lastLine)?.[0] ?? '';
        const deeper = /[፦]\s*$|:-\s*$/.test(lastLine) ? `${indent}    ` : indent;
        document.execCommand('insertText', false, `\n${deeper}`);
        return;
      }
    }
    event.preventDefault();
    submitConsole();
    return;
  }

  // Up and Down recall earlier entries, when the line is a single line.
  if ((event.key === 'ArrowUp' || event.key === 'ArrowDown') && waiting === undefined) {
    if (consoleInput.value.includes('\n') || entered.length === 0) return;
    event.preventDefault();
    enteredAt = Math.max(
      0,
      Math.min(entered.length, enteredAt + (event.key === 'ArrowUp' ? -1 : 1)),
    );
    consoleInput.value = entered[enteredAt] ?? '';
    fitConsole();
  }
});

// ---- the splitter: the output panel is as tall as the reader wants ---------

const layout = splitter.parentElement as HTMLElement;
/** Neither side is squeezed below a few lines. */
const PANEL_MIN = 90;
const EDITOR_MIN = 120;

/** Sets the panels' height in pixels, within limits, and remembers it. */
function setPanelHeight(px: number, save = true): void {
  const total = layout.getBoundingClientRect().height - splitter.offsetHeight;
  const height = Math.round(Math.max(PANEL_MIN, Math.min(total - EDITOR_MIN, px)));
  layout.style.setProperty('--panel-h', `${height}px`);
  layout.classList.add('sized');
  splitter.setAttribute('aria-valuenow', String(Math.round((height / total) * 100)));
  if (save) remember(STORAGE_PANEL, String(height));
}

/** Back to the layout's own proportions. */
function resetPanelHeight(): void {
  layout.classList.remove('sized');
  layout.style.removeProperty('--panel-h');
  splitter.removeAttribute('aria-valuenow');
  try {
    localStorage.removeItem(STORAGE_PANEL);
  } catch {
    // Nothing to forget.
  }
}

splitter.setAttribute('aria-valuemin', '0');
splitter.setAttribute('aria-valuemax', '100');

splitter.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  splitter.setPointerCapture(event.pointerId);
  splitter.classList.add('dragging');
  const bottom = layout.getBoundingClientRect().bottom;
  const move = (e: PointerEvent): void => {
    setPanelHeight(bottom - e.clientY - splitter.offsetHeight / 2);
  };
  const end = (): void => {
    splitter.classList.remove('dragging');
    splitter.removeEventListener('pointermove', move);
    splitter.removeEventListener('pointerup', end);
    splitter.removeEventListener('pointercancel', end);
  };
  splitter.addEventListener('pointermove', move);
  splitter.addEventListener('pointerup', end);
  splitter.addEventListener('pointercancel', end);
});

splitter.addEventListener('dblclick', resetPanelHeight);

// A height chosen in a tall window must not squeeze the editor away in a
// shorter one: re-apply it, within the new limits.
window.addEventListener('resize', () => {
  if (!layout.classList.contains('sized')) return;
  const saved = Number.parseFloat(layout.style.getPropertyValue('--panel-h'));
  if (Number.isFinite(saved)) setPanelHeight(saved, false);
});

// The keyboard can do what the pointer does (WAI-ARIA window splitter).
splitter.addEventListener('keydown', (event) => {
  const current = document.getElementById('panel-output')?.parentElement?.parentElement;
  const now = current instanceof HTMLElement ? current.getBoundingClientRect().height : 0;
  const step = event.shiftKey ? 96 : 24;
  if (event.key === 'ArrowUp') setPanelHeight(now + step);
  else if (event.key === 'ArrowDown') setPanelHeight(now - step);
  else if (event.key === 'Home') setPanelHeight(Number.POSITIVE_INFINITY);
  else if (event.key === 'End') setPanelHeight(0);
  else if (event.key === 'Escape') resetPanelHeight();
  else return;
  event.preventDefault();
});

{
  const saved = Number(recall(STORAGE_PANEL));
  if (Number.isFinite(saved) && saved > 0) setPanelHeight(saved, false);
}

// The same suggestions as the editor, for Ahadu typed into the console.
attachCompletion(consoleInput, { language: () => language });

runButton.addEventListener('click', start);
stopButton.addEventListener('click', stop);

// ---------------------------------------------------------------------------
// Examples, loaded from the repository so they are the same programs the
// conformance suite runs (§2.2)
// ---------------------------------------------------------------------------

const programs = import.meta.glob<string>('../../examples/*.ahadu', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/**
 * Programs that are meant to fail, kept in their own directory.
 *
 * They cannot live beside the others: `tests/conformance/run.test.ts` asserts
 * that everything in `examples/` runs clean, which is exactly what these do
 * not do.
 */
const broken = import.meta.glob<string>('../../examples/errors/*.ahadu', {
  query: '?raw',
  import: 'default',
  eager: true,
});

function fillExamples(): void {
  const chosen = examplesSelect.value;
  examplesSelect.replaceChildren();
  examplesSelect.append(new Option(s.examplesNone, ''));

  for (const [label, group] of [
    [s.examplesPrograms, programs],
    [s.examplesErrors, broken],
  ] as const) {
    const paths = Object.keys(group).sort();
    if (paths.length === 0) continue;

    const optgroup = document.createElement('optgroup');
    optgroup.label = label;
    for (const path of paths) optgroup.append(new Option(exampleName(path), path));
    examplesSelect.append(optgroup);
  }

  examplesSelect.value = chosen;
}

/**
 * Puts a different program in the editor, and forgets the last one's run:
 * its output, its runtime error, and its console session. A session left
 * behind would take the next answer typed into the console as an answer to
 * the old program.
 */
function loadProgram(source: string): void {
  editor.value = source;
  remember(STORAGE_SOURCE, editor.value);
  dispose();
  runtimeError = null;
  session = null;
  pendingUndo = null;
  setWaiting(undefined);
  consoleLog.innerHTML = `<span class="empty">${s.emptyPressRun}</span>`;
  refresh();
  updatePosition();
}

examplesSelect.addEventListener('change', () => {
  const source = programs[examplesSelect.value] ?? broken[examplesSelect.value];
  if (source === undefined) return;
  loadProgram(source);
  forgetLink();
  editor.focus();
});

// ---------------------------------------------------------------------------
// Editing
// ---------------------------------------------------------------------------

/**
 * Drops a shared program's fragment from the address once the program on
 * screen is no longer that one, so a reload shows the reader's own draft.
 * `replaceState`, so it adds no history entry for Back to step through.
 */
function forgetLink(): void {
  if (window.location.hash === '') return;
  history.replaceState(history.state, '', window.location.pathname + window.location.search);
}

/*
 * Nothing re-lexes while an input method is composing.
 *
 * `input` fires on every keystroke of a composition, and this editor is for
 * Ge'ez — so on an Amharic keyboard the gutter, the readout and the painted
 * copy were all being rebuilt underneath a composition in progress. The work
 * happens once, when the composition finishes.
 */
let composing = false;

editor.addEventListener('compositionstart', () => {
  composing = true;
});

editor.addEventListener('compositionend', () => {
  composing = false;
  editor.dispatchEvent(new Event('input'));
});

editor.addEventListener('input', () => {
  if (composing) return;
  remember(STORAGE_SOURCE, editor.value);
  forgetLink();
  // The program has changed, so last run's error no longer describes it.
  runtimeError = null;
  // The gutter, the readout and the colours follow every keystroke; parsing
  // and the panels wait for the debounce. The colours used to wait too, and
  // since the textarea's own text is transparent, the newest characters were
  // invisible for up to 150 ms. Lexing alone is cheap — lesson snippets do it
  // on every keystroke — and it is all the colouring needs.
  gutter.textContent = gutterHtml(editor.value);
  paintNow();
  updatePosition();
  window.clearTimeout(timer);
  timer = window.setTimeout(refresh, DEBOUNCE_MS);
});

for (const event of ['click', 'keyup', 'select', 'focus'] as const) {
  editor.addEventListener(event, updatePosition);
}

// Suggestions under the caret (TOOLING.md §2.2.1). Its keydown listener is a
// capturing one, so while the list is open it takes Tab and Enter ahead of
// the indent and the run below.
attachCompletion(editor, { language: () => language });

editor.addEventListener('scroll', syncScroll);

/**
 * Escape was the last key pressed, so the next Tab leaves the editor.
 *
 * Tab indents (§3.7), which would make the editor a keyboard trap — WCAG
 * 2.1.2, Level A — if it were the whole story. Shift+Tab always moves focus
 * back, and Escape then Tab moves it forward, the convention code editors on
 * the web share. The editor's description says so to a screen reader.
 */
let tabLeaves = false;

editor.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    tabLeaves = true;
    return;
  }

  if (event.key === 'Tab') {
    if (event.shiftKey || tabLeaves || event.ctrlKey || event.metaKey || event.altKey) {
      tabLeaves = false;
      return;
    }
    event.preventDefault();
    // Through the browser's editing command, so Ctrl+Z takes back an indent
    // like any other typing, and so it goes down the ordinary `input` path:
    // the draft is saved, the shared link forgotten, the analysis re-run.
    if (!document.execCommand('insertText', false, '    ')) {
      editor.setRangeText('    ', editor.selectionStart, editor.selectionEnd, 'end');
      editor.dispatchEvent(new Event('input'));
    }
    return;
  }
  tabLeaves = false;

  // Ctrl/Cmd+Enter runs, the way a notebook cell does.
  if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    start();
  }
});

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------

const savedTheme = recall(STORAGE_THEME);
applyTheme(savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : null);

const savedLanguage = recall(STORAGE_LANGUAGE);
language = savedLanguage === 'en' ? 'en' : 'am';

/*
 * A program may arrive in the URL fragment, which is how a lesson's "open in
 * playground" link hands over the snippet the reader was looking at
 * (tools/shared/share.ts). It wins over the saved draft, because someone who
 * followed a link meant to see that program.
 *
 * The fragment stays in the address bar until the program changes — until
 * then the URL is a permalink to what is on screen. The first edit, or
 * picking an example, removes it (`forgetLink`): otherwise a reload, or a
 * phone discarding a background tab, would bring back the original snippet
 * over the reader's work, and their next keystroke would overwrite the
 * draft it had hidden.
 */
const shared = decodeProgram(window.location.hash);
editor.value = shared ?? recall(STORAGE_SOURCE) ?? STARTER;

// A different program pasted into the address bar of an open tab is a
// same-document navigation, which reloads nothing. Load it all the same.
window.addEventListener('hashchange', () => {
  const next = decodeProgram(window.location.hash);
  if (next === null || next === editor.value) return;
  loadProgram(next);
});
showPanel('output');
applyLanguage();
// After applyLanguage, which is what gives the hamburger its label.
setUpMenu();
// And the footer's contact button, which is inert until this runs.
setUpContact();
setUpSearch();
// Offline (SITE.md §6.2). The worker script is fetched only when a program
// first runs, so it is kept up front: without it the playground would open
// offline and then fail to run anything.
setUpOffline({ keep: [WORKER_URL] });
consoleLog.innerHTML = `<span class="empty">${s.emptyPressRun}</span>`;
setWaiting(undefined);
