/**
 * The grammar, run by VS Code's own tokenizer (TOOLING.md §4).
 *
 * `grammar.test.ts` checks the patterns as JavaScript regular expressions;
 * this loads the committed grammar into `vscode-textmate` with Oniguruma —
 * what the editor actually runs — and checks what real lines turn into,
 * including the cases a pattern alone cannot show: a `#` inside a string,
 * and `:-` inside brackets, which is a slice and a minus, not a block.
 */

import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import * as onig from 'vscode-oniguruma';
import * as tm from 'vscode-textmate';

const root = resolve(import.meta.dirname, '../../..');
const require = createRequire(import.meta.url);
let grammar: tm.IGrammar;

beforeAll(async () => {
  const wasm = readFileSync(require.resolve('vscode-oniguruma/release/onig.wasm'));
  await onig.loadWASM(wasm.buffer.slice(wasm.byteOffset, wasm.byteOffset + wasm.byteLength));
  const path = resolve(root, 'editors/vscode/syntaxes/ahadu.tmLanguage.json');
  const registry = new tm.Registry({
    onigLib: Promise.resolve({
      createOnigScanner: (sources: string[]) => new onig.OnigScanner(sources),
      createOnigString: (text: string) => new onig.OnigString(text),
    }),
    loadGrammar: (): Promise<tm.IRawGrammar> =>
      Promise.resolve(tm.parseRawGrammar(readFileSync(path, 'utf8'), path)),
  });
  const loaded = await registry.loadGrammar('source.ahadu');
  if (loaded === null) throw new Error('the grammar did not load');
  grammar = loaded;
});

/** Each non-blank piece of `line`, with its innermost scope (suffix dropped). */
function tokens(line: string): [string, string][] {
  const { tokens: found } = grammar.tokenizeLine(line, tm.INITIAL);
  return found
    .map((t): [string, string] => [
      line.slice(t.startIndex, t.endIndex),
      (t.scopes[t.scopes.length - 1] ?? '').replace(/\.ahadu$/, ''),
    ])
    .filter(([text]) => text.trim() !== '');
}

/** The scope of the first piece of `line` that is exactly `text`. */
function scopeOf(line: string, text: string): string | undefined {
  return tokens(line).find(([piece]) => piece === text)?.[1];
}

describe('VS Code’s tokenizer, on real lines', () => {
  it('colours a condition-first loop, keyword and ፦', () => {
    const line = 'ቆጣሪ < 3 እስከሆነ ድረስ፦';
    expect(scopeOf(line, 'እስከሆነ')).toBe('keyword.control.loop');
    expect(scopeOf(line, 'ድረስ')).toBe('keyword.control.loop');
    expect(scopeOf(line, '፦')).toBe('punctuation.section.block.begin');
    expect(scopeOf(line, '3')).toBe('constant.numeric');
  });

  it('keeps a # inside a string out of the comment that follows', () => {
    const line = 'ጻፍ("ሀ # ለ"፣ 1)  # አስተያየት';
    expect(scopeOf(line, 'ሀ # ለ')).toBe('string.quoted.double');
    expect(scopeOf(line, ' አስተያየት')).toBe('comment.line.number-sign');
    expect(scopeOf(line, 'ጻፍ')).toBe('support.function.builtin');
  });

  it('names what a definition defines', () => {
    expect(scopeOf('ተግባር ትልቁ(ሀ፣ ለ)፦', 'ትልቁ')).toBe('entity.name.function');
    expect(scopeOf('ክላስ ተማሪ(ሰው)፦', 'ተማሪ')).toBe('entity.name.type.class');
  });

  it('reads :- inside brackets as a slice and a minus, as the lexer does', () => {
    expect(tokens('ዝ[1:-1]')).toEqual(
      expect.arrayContaining([
        [':', 'punctuation.separator.slice'],
        ['-', 'keyword.operator'],
      ]),
    );
    expect(scopeOf('ሀ > 1 ከሆነ:-', ':-')).toBe('punctuation.section.block.begin');
  });

  it('does not see a keyword inside a longer name', () => {
    expect(tokens('ከሆነነገር = 1').map(([, scope]) => scope)).not.toContain(
      'keyword.control.conditional',
    );
  });

  it('colours Ge’ez numerals, literals, reserved words and an unclosed string', () => {
    expect(scopeOf('ሀ = ፳፩', '፳፩')).toBe('constant.numeric.geez');
    expect(scopeOf('ሀ = ሐሰት', 'ሐሰት')).toBe('constant.language.boolean');
    expect(scopeOf('አቁም', 'አቁም')).toBe('invalid.deprecated.reserved');
    expect(scopeOf('ሀ = "ያልተዘጋ', 'ያልተዘጋ')).toBe('string.quoted.double');
  });
});
