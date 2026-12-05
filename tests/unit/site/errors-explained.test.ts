/**
 * The reference's error entries (SITE.md §5).
 *
 * Each entry shows a program that raises its code and a program that fixes
 * it. Both are run here, the way the function cards' examples are: an
 * example that raised a different code, or a second one beside its own,
 * would teach the wrong error; a fix that failed would teach nothing.
 */

import { describe, expect, it } from 'vitest';
import { ERROR_ENTRIES, NO_EXAMPLE } from '../../../tools/site/build/errors-explained.js';
import { errorTable } from '../../../tools/site/build/reference.js';
import { render } from '../../../tools/site/build/markdown.js';
import { strings } from '../../../tools/site/build/strings.js';
import { MAX_STEPS } from '../../../tools/site/build/snippet.js';
import { evaluate } from '../../../tools/playground/evaluate.js';
import { MESSAGES } from '../../../src/diagnostics.js';

const run = (source: string): ReturnType<typeof evaluate> =>
  evaluate({ source, input: [], maxSteps: MAX_STEPS });

describe('which codes are explained', () => {
  it('has exactly one entry for every code the language has, and no others', () => {
    const explained = ERROR_ENTRIES.map((entry) => entry.code);
    expect([...explained].sort()).toEqual(Object.keys(MESSAGES).sort());
    expect(new Set(explained).size).toBe(explained.length);
  });

  it('goes without an example only for the codes listed as having none', () => {
    const without = ERROR_ENTRIES.filter((entry) => entry.eg === null).map((entry) => entry.code);
    expect(without.sort()).toEqual([...NO_EXAMPLE].sort());
  });

  it('lists as having no example only codes that exist', () => {
    for (const code of NO_EXAMPLE) expect(Object.hasOwn(MESSAGES, code), code).toBe(true);
  });
});

describe('what each entry says', () => {
  for (const entry of ERROR_ENTRIES) {
    it(`${entry.code} says what it means and how to fix it, in both languages`, () => {
      for (const text of [entry.am, entry.en, entry.fixAm, entry.fixEn]) {
        expect(text.trim()).not.toBe('');
        // An odd backtick would set the rest of the sentence as code.
        expect((text.match(/`/g) ?? []).length % 2, text).toBe(0);
      }
    });
  }

  it('sends an internal error to the footer’s own link, by the name it has there', () => {
    const internal = ERROR_ENTRIES.find((entry) => entry.code === 'AH9001');
    expect(internal?.fixAm).toContain(strings('am').reportProblem);
    expect(internal?.fixEn).toContain(strings('en').reportProblem);
  });
});

describe('the examples', () => {
  for (const entry of ERROR_ENTRIES) {
    const { eg } = entry;
    if (eg === null) continue;

    it(`${entry.code}: the example raises ${entry.code} and nothing else`, () => {
      const reply = run(eg);
      expect(reply.stoppedAt).not.toBeNull();
      expect(reply.diagnostics.length).toBeGreaterThan(0);
      expect(reply.diagnostics.map((d) => d.code)).toEqual(reply.diagnostics.map(() => entry.code));
    });
  }

  for (const entry of ERROR_ENTRIES) {
    const { fixed } = entry;
    if (fixed === undefined) continue;

    it(`${entry.code}: the corrected program runs cleanly`, () => {
      const reply = run(fixed);
      expect(reply.diagnostics).toEqual([]);
      expect(reply.stoppedAt).toBeNull();
    });
  }
});

describe('the rendered entries', () => {
  const page = (language: 'am' | 'en'): ReturnType<typeof render> =>
    render({
      markdown: errorTable(strings(language)),
      where: 'reference',
      strings: strings(language),
      base: `/${language}`,
    });
  const en = page('en');

  it('anchors each entry by its code, once', () => {
    for (const code of Object.keys(MESSAGES)) {
      expect(en.html.split(`id="${code}"`).length - 1, code).toBe(1);
      expect(en.html).toContain(`<section class="err" id="${code}">`);
    }
  });

  it('links each row of the tables to its entry', () => {
    for (const code of Object.keys(MESSAGES)) {
      expect(en.html).toContain(`<a href="#${code}"><code>${code}</code></a>`);
    }
  });

  it('turns every example and every fix into a live snippet, run by the build', () => {
    const programs = ERROR_ENTRIES.reduce(
      (count, entry) => count + (entry.eg === null ? 0 : 1) + (entry.fixed === undefined ? 0 : 1),
      0,
    );
    expect(en.snippets).toBe(programs);
    expect(en.html.match(/<div class="snip" data-kind="error"/g)).toHaveLength(
      ERROR_ENTRIES.length - NO_EXAMPLE.length,
    );
  });

  it('shows the example’s real diagnostic, its code a link to the entry', () => {
    expect(en.html).toContain(
      '<span class="snip-err">[<a href="/en/reference/#AH3001" class="code">AH3001</a>]',
    );
    expect(page('am').html).toContain(
      '<span class="snip-err">[<a href="/am/ማጣቀሻ/#AH3001" class="code">AH3001</a>]',
    );
  });

  it('marks the Amharic message as Amharic on the English page only', () => {
    expect(en.html).toContain('<span class="err-msg" lang="am">');
    expect(page('am').html).not.toContain('<span class="err-msg" lang="am">');
  });

  it('sets code quoted in the prose as code, and escapes the rest', () => {
    // AH1003's prose quotes a `"`, which must arrive escaped inside <code>.
    expect(en.html).toContain('<code>&quot;</code>');
  });
});
