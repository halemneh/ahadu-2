/**
 * What the playground's panels show (TOOLING.md §2).
 *
 * The page's logic lives in `view.ts` precisely so it can be checked here,
 * without a browser: `main.ts` is left as glue that puts these strings into
 * elements.
 */

import { describe, expect, it } from 'vitest';
import {
  analyse,
  astRowsHtml,
  codeHtml,
  diagnosticHtml,
  diagnosticsHtml,
  escapeHtml,
  exampleName,
  outputHtml,
  snippetOutputHtml,
  statusOf,
  tokenRowsHtml,
  transcriptHtml,
} from '../../../tools/playground/view.js';
import { diagnostic } from '../../../src/diagnostics.js';
import { highlight, highlightLine } from '../../../tools/playground/highlight.js';
import { strings } from '../../../tools/playground/strings.js';
import type { RunReply } from '../../../tools/playground/evaluate.js';

const am = strings('am');

/** Extracts the data-* attributes of every row, which is what highlighting uses. */
function regions(html: string): string[] {
  return [
    ...html.matchAll(
      /data-line="(\d+)" data-start="(\d+)" data-end-line="(\d+)" data-end="(\d+)"/g,
    ),
  ].map((m) => `${m[1]}:${m[2]}-${m[3]}:${m[4]}`);
}

describe('analyse (§9.3)', () => {
  it('reports tokens, diagnostics and tree rows together', () => {
    const result = analyse('ሀ = 1');
    expect(result.tokens.length).toBeGreaterThan(0);
    expect(result.diagnostics).toEqual([]);
    expect(result.rows.length).toBeGreaterThan(0);
  });

  it('still produces a tree for a half-typed program', () => {
    // This is what the parser's error recovery is for: the panels stay useful.
    const result = analyse('ቆጣሪ = 0\nቆጣሪ < 5 እስከሆነ ድረስ፦\n    ጻፍ(ቆ');
    expect(result.diagnostics.length).toBeGreaterThan(0);
    expect(result.rows.length).toBeGreaterThan(1);
    expect(result.rows[0]?.text).toContain('Program');
  });

  it('collects lexer and parser diagnostics together', () => {
    // The panel shows everything each stage found, unlike a runner, which
    // stops at the first stage that reports (§9.3).
    //
    // The middle one is the cost of that: with the `$` skipped, the stream
    // reads `ሀ = 1 2`, so the leftover 2 is a real parse error — derived from
    // the lexical one rather than independent of it. An editor would rather
    // have it than nothing; a runner would rather stop.
    const result = analyse('ሀ = 1 $ 2\nለ < ሐ < መ');
    expect(result.diagnostics.map((d) => d.code)).toEqual(['AH1001', 'AH2001', 'AH2008']);
  });

  it('handles empty source', () => {
    const result = analyse('');
    expect(result.diagnostics).toEqual([]);
    expect(result.tokens.map((t) => t.type)).toEqual(['EOF']);
  });
});

describe('the tokens panel (§2.1)', () => {
  it('shows one row per token, with span, kind and value', () => {
    const html = tokenRowsHtml(analyse('ሀ = 1').tokens, am);
    expect(html).toContain('IDENTIFIER');
    expect(html).toContain('ASSIGN');
    expect(html).toContain('NUMBER');
    expect(html).toContain('>1<');
  });

  it('gives each row the span it covers, for highlighting', () => {
    expect(regions(tokenRowsHtml(analyse('ሀ = 1').tokens, am))[0]).toBe('1:1-1:1');
  });

  it('marks a የ-prefixed name with its stem', () => {
    expect(tokenRowsHtml(analyse('የአበበ ዕድሜ').tokens, am)).toContain('(የ + አበበ)');
  });

  it('says so when there is nothing to show', () => {
    expect(tokenRowsHtml([], am)).toContain('ምንም ቶከን የለም');
  });

  it('escapes a token value rather than letting it become markup', () => {
    const html = tokenRowsHtml(analyse('ሀ = "<b>"').tokens, am);
    expect(html).not.toContain('<b>');
    expect(html).toContain('&lt;b&gt;');
  });
});

describe('the AST panel (§2.1)', () => {
  it('shows the tree', () => {
    const html = astRowsHtml(analyse('1 + 2').rows, am);
    expect(html).toContain('Program');
    expect(html).toContain('BinaryExpression ADD');
  });

  it('gives each node row the span it covers', () => {
    const html = astRowsHtml(analyse('ሀ = 1').rows, am);
    expect(regions(html).length).toBeGreaterThan(1);
  });

  it('gives a group header no span, since it stands for no node', () => {
    const html = astRowsHtml(analyse('ጻፍ(1፣ 2)').rows, am);
    expect(html).toContain('args:');
    // The `args:` row itself carries no data-line.
    const headerRow = html.split('</span>').find((part) => part.includes('args:'));
    expect(headerRow).not.toContain('data-line');
  });

  it('spans several lines for a multi-line construct', () => {
    const html = astRowsHtml(analyse('ተግባር ሀ()፦\n    ተመላሽ 1').rows, am);
    expect(regions(html).some((r) => /^1:1-2:/.test(r))).toBe(true);
  });

  it('says so when there is nothing to show', () => {
    expect(astRowsHtml([], am)).toContain('ምንም ዛፍ የለም');
  });
});

describe('the errors panel (§1.3)', () => {
  const d = diagnostic('AH3003', 'runtime', 2, 5, 9, 'በዘሮ ማካፈል አይቻልም።');

  it('always carries the code, so it can be quoted', () => {
    // Shown as a badge rather than bracketed: the panel is styled, so the
    // brackets the CLI needs are decoration here (TOOLING.md §2.1).
    const html = diagnosticHtml({ source: 'ሀ = 1\nጻፍ(ሀ / 0)', strings: am }, { diagnostic: d });
    expect(html).toContain('class="code">AH3003<');
  });

  it('shows the message, the position and the source line', () => {
    const html = diagnosticHtml({ source: 'ሀ = 1\nጻፍ(ሀ / 0)', strings: am }, { diagnostic: d });
    expect(html).toContain('በዘሮ');
    expect(html).toContain('መስመር 2 ላይ');
    expect(html).toContain('ጻፍ(ሀ / 0)');
  });

  it('carries the span so hovering it highlights the source', () => {
    expect(
      regions(diagnosticHtml({ source: 'ሀ\nጻፍ(ሀ / 0)', strings: am }, { diagnostic: d })),
    ).toEqual(['2:5-2:9']);
  });

  it('includes a traceback when the error was inside a call', () => {
    const html = diagnosticHtml(
      { source: 'ሀ', strings: am },
      {
        diagnostic: d,
        frames: [
          { name: 'ዋና ፕሮግራም', line: 4 },
          { name: 'ሀ', line: 2 },
        ],
      },
    );
    expect(html).toContain('class="frames"');
    expect(html).toContain('ዋና ፕሮግራም');
    expect(html).toContain('↓');
  });

  it('leaves the traceback out otherwise', () => {
    expect(diagnosticHtml({ source: 'ሀ', strings: am }, { diagnostic: d })).not.toContain(
      'class="frames"',
    );
  });

  it('says so when a program is clean', () => {
    expect(diagnosticsHtml({ source: 'ሀ = 1', strings: am }, [])).toContain('ምንም ስተት አልተገኘም');
  });

  it('survives a line number past the end of the source', () => {
    const beyond = diagnostic('AH2001', 'parser', 99, 1, 1, 'x');
    expect(() =>
      diagnosticHtml({ source: 'ሀ', strings: am }, { diagnostic: beyond }),
    ).not.toThrow();
  });
});

describe('the output panel (§2.1)', () => {
  const clean: RunReply = {
    output: '',
    diagnostics: [],
    frames: [],
    value: null,
    stoppedAt: null,
  };

  it('shows what the program printed', () => {
    expect(outputHtml({ ...clean, output: 'ሰላም\n' }, am)).toBe('ሰላም');
  });

  it('shows the value of the last statement after the output', () => {
    const html = outputHtml({ ...clean, output: 'ሀ\n', value: '42' }, am);
    expect(html).toContain('ሀ');
    expect(html).toContain('ዋጋ፦ 42');
  });

  it('shows nothing extra when the last statement produced ምንም', () => {
    expect(outputHtml({ ...clean, output: 'ሀ\n' }, am)).not.toContain('ዋጋ፦');
  });

  it('says so when a program printed nothing at all', () => {
    expect(outputHtml(clean, am)).toContain('ምንም ውጤት የለም');
  });

  it('shows the error that stopped the program, after its output', () => {
    const html = outputHtml(
      {
        ...clean,
        output: 'አንድ\n',
        diagnostics: [diagnostic('AH3003', 'runtime', 2, 1, 5, 'በዘሮ ማካፈል አይቻልም።')],
        stoppedAt: 'runtime',
      },
      am,
    );
    expect(html).toContain('አንድ');
    // The code is a link to the reference, still inside its brackets.
    expect(html).toContain('[<a href="/am/ማጣቀሻ/#AH3003" class="code">AH3003</a>]');
  });

  it('escapes program output rather than letting it become markup', () => {
    const html = outputHtml({ ...clean, output: '<img onerror=x>\n' }, am);
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;img');
  });
});

describe('status and names', () => {
  it('is good when there is nothing wrong', () => {
    expect(statusOf([], am)).toEqual({ text: 'ምንም ስተት የለም', state: 'good' });
  });

  it('counts the problems otherwise', () => {
    const d = diagnostic('AH2001', 'parser', 1, 1, 1, 'x');
    expect(statusOf([d, d], am)).toEqual({ text: '2 ስተት', state: 'bad' });
  });

  it('names an example by its file name', () => {
    expect(exampleName('../../examples/03-ቤተሰብ.ahadu')).toBe('03-ቤተሰብ');
  });
});

describe('escapeHtml', () => {
  it('handles the three characters that matter', () => {
    expect(escapeHtml('<&>')).toBe('&lt;&amp;&gt;');
  });

  it('leaves Amharic alone', () => {
    expect(escapeHtml('ሰላም ዓለም')).toBe('ሰላም ዓለም');
  });
});

describe('a diagnostic card (§2.1)', () => {
  const source = 'ሀ = 1\nጻፍ(ሀ / 0)';
  const d = diagnostic('AH3003', 'runtime', 2, 5, 9, 'በዘሮ ማካፈል አይቻልም።');
  const tokens = analyse(source).tokens;
  const view = { source, strings: am, tokens };

  it('is one bordered block, so several read as several things', () => {
    const html = diagnosticsHtml(view, [{ diagnostic: d }, { diagnostic: d }]);
    expect(html.match(/class="diag"/g)).toHaveLength(2);
  });

  it('separates the code badge, the message and the position', () => {
    const html = diagnosticHtml(view, { diagnostic: d });
    expect(html).toContain('class="diag-head"');
    expect(html).toContain('class="code">AH3003<');
    expect(html).toContain('class="diag-message"');
    expect(html).toContain('class="diag-where"');
  });

  it('quotes the offending line as a snippet with its own gutter', () => {
    const html = diagnosticHtml(view, { diagnostic: d });
    expect(html).toContain('class="snippet"');
    expect(html).toContain('class="snippet-gutter" aria-hidden="true">2<');
    expect(html).toContain('class="snippet-code"');
  });

  it('numbers the snippet by the line the error is on, not by 1', () => {
    const html = diagnosticHtml(view, { diagnostic: d });
    expect(html).toContain('>2<');
    expect(html).not.toContain('class="snippet-gutter" aria-hidden="true">1<');
  });

  it('colours the snippet, and marks the span inside it', () => {
    const html = diagnosticHtml(view, { diagnostic: d });
    expect(html).toContain('tk-id'); // ጻፍ
    expect(html).toContain('tk-num'); // 0
    expect(html).toContain('tk-bad'); // the span the error covers
  });

  it('colours the snippet exactly as the editor colours that line', () => {
    // Same highlighter, same tokens: a snippet cannot disagree with the code
    // it was taken from.
    const fromEditor = highlight({ source, tokens }).split('\n')[1];
    const fromSnippet = highlightLine(source, tokens, 2);
    expect(fromSnippet).toBe(fromEditor);
  });

  it('falls back to plain text when no tokens are supplied', () => {
    const html = diagnosticHtml({ source, strings: am }, { diagnostic: d });
    expect(html).toContain('class="snippet-code"');
    expect(html).toContain('ጻፍ(ሀ / 0)');
    expect(html).not.toContain('tk-');
  });

  it('keeps a snippet for an empty line, so the card does not collapse', () => {
    const blank = diagnostic('AH2006', 'parser', 2, 1, 1, 'ብሎኩ ባዶ ነው።');
    const html = diagnosticHtml({ source: 'ሀ\n\nለ', strings: am }, { diagnostic: blank });
    expect(html).toContain('class="snippet-code"> <');
  });

  it('shows a traceback under a rule, one frame per row', () => {
    const html = diagnosticHtml(view, {
      diagnostic: d,
      frames: [
        { name: 'ዋና ፕሮግራም', line: 4 },
        { name: 'አካፍል', line: 2 },
      ],
    });
    expect(html).toContain('class="frames"');
    expect(html.match(/class="frame"/g)).toHaveLength(2);
    expect(html).toContain('↓');
  });

  it('indents each frame below the one that called it', () => {
    const html = diagnosticHtml(view, {
      diagnostic: d,
      frames: [
        { name: 'ሀ', line: 1 },
        { name: 'ለ', line: 2 },
        { name: 'ሐ', line: 3 },
      ],
    });
    expect(html).toContain('padding-left:0rem');
    expect(html).toContain('padding-left:2rem');
  });

  it('escapes the source it quotes', () => {
    const html = diagnosticHtml(
      { source: 'ሀ = "<img>"', strings: am },
      { diagnostic: diagnostic('AH2001', 'parser', 1, 1, 1, 'x') },
    );
    expect(html).not.toContain('<img>');
    expect(html).toContain('&lt;img&gt;');
  });
});

describe('a lesson snippet’s output box (SITE.md §4.2)', () => {
  it('shows what was printed, then the error on its own line', () => {
    expect(snippetOutputHtml('ሀ\nለ', '[AH3001] <x>')).toBe(
      '<code>ሀ\nለ\n<span class="snip-err">[AH3001] &lt;x&gt;</span></code>',
    );
  });

  it('shows the output alone when nothing failed', () => {
    expect(snippetOutputHtml('ሰላም\n', '')).toBe('<code>ሰላም\n</code>');
  });

  it('shows the error alone when nothing was printed first', () => {
    expect(snippetOutputHtml('', 'e')).toBe('<code><span class="snip-err">e</span></code>');
  });
});

describe('an error code links to its entry in the reference (SITE.md §5)', () => {
  const en = strings('en');

  it('in the reader’s language, at the Amharic path for Amharic', () => {
    expect(codeHtml('AH3001', 'am')).toBe('<a href="/am/ማጣቀሻ/#AH3001" class="code">AH3001</a>');
    expect(codeHtml('AH3001', 'en')).toBe(
      '<a href="/en/reference/#AH3001" class="code">AH3001</a>',
    );
  });

  it('leaves a code the reference does not know as plain, escaped text', () => {
    expect(codeHtml('AH0000', 'en')).toBe('<span class="code">AH0000</span>');
    expect(codeHtml('<b>', 'en')).toBe('<span class="code">&lt;b&gt;</span>');
  });

  it('in the errors panel', () => {
    const d = diagnostic('AH3003', 'runtime', 1, 1, 1, 'በዘሮ ማካፈል አይቻልም።');
    expect(diagnosticHtml({ source: 'ሀ', strings: am }, { diagnostic: d })).toContain(
      '<a href="/am/ማጣቀሻ/#AH3003" class="code">AH3003</a>',
    );
    expect(diagnosticHtml({ source: 'ሀ', strings: en }, { diagnostic: d })).toContain(
      '<a href="/en/reference/#AH3003" class="code">AH3003</a>',
    );
  });

  it('in the console, inside its brackets, with the message still escaped', () => {
    const html = transcriptHtml(
      {
        transcript: [
          {
            kind: 'error',
            diagnostic: diagnostic('AH3001', 'runtime', 1, 1, 1, '<ሀ>'),
            frames: [],
          },
        ],
        waiting: null,
        truncated: false,
        programDiagnostics: [],
        programFrames: [],
      },
      en,
    );
    expect(html).toContain('[<a href="/en/reference/#AH3001" class="code">AH3001</a>] &lt;ሀ&gt;');
  });

  it('in a lesson snippet’s output, when the page says which language it is in', () => {
    expect(snippetOutputHtml('', '[AH3001] <x>: መስመር 1 ላይ', 'am')).toBe(
      '<code><span class="snip-err">[<a href="/am/ማጣቀሻ/#AH3001" class="code">AH3001</a>] &lt;x&gt;: መስመር 1 ላይ</span></code>',
    );
  });

  it('on every line of a snippet’s error, not just the first', () => {
    const html = snippetOutputHtml('', '[AH1001] ሀ\n[AH1002] ለ', 'en');
    expect(html).toContain('#AH1001');
    expect(html).toContain('#AH1002');
  });

  it('but only for a known code at the start of a line', () => {
    // A code quoted inside a message is text, and so is one the reference
    // has no entry for.
    expect(snippetOutputHtml('', '[AH3001] "[AH3002]"', 'en')).not.toContain('#AH3002');
    expect(snippetOutputHtml('', '[AH0000] x', 'en')).toBe(
      '<code><span class="snip-err">[AH0000] x</span></code>',
    );
  });
});
