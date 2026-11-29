/**
 * The VS Code extension's grammar and language configuration (TOOLING.md §4).
 *
 * Both are generated from the lexer's `KEYWORDS` and the reference's built-in
 * names, so the editor cannot quietly disagree with the language: if the
 * committed files are not what the generator produces — a keyword added to
 * the lexer, say — this fails until `npm run vscode:grammar` is run.
 *
 * The patterns are then exercised as JavaScript regular expressions. They
 * are written to mean the same there as in Oniguruma, which VS Code uses.
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { KEYWORDS } from '../../../src/lexer/constants.js';
import {
  KEYWORD_SCOPES,
  buildGrammar,
  buildLanguageConfiguration,
  builtinNames,
} from '../../../tools/vscode/grammar.js';

const root = resolve(import.meta.dirname, '../../..');
const committed = (path: string): unknown =>
  JSON.parse(readFileSync(resolve(root, 'editors/vscode', path), 'utf8'));

interface Grammar {
  repository: Record<string, { match?: string; patterns?: { name: string; match: string }[] }>;
}
interface Config {
  indentationRules: { increaseIndentPattern: string; decreaseIndentPattern: string };
  wordPattern: string;
}

const grammar = buildGrammar() as unknown as Grammar;
const config = buildLanguageConfiguration() as unknown as Config;

/** The whole of `text` matched by `pattern`, from its start. */
function matchesWhole(pattern: string, text: string): boolean {
  const found = new RegExp(pattern, 'u').exec(text);
  return found !== null && found.index === 0 && found[0] === text;
}

describe('the extension’s identity', () => {
  it('names the Marketplace publisher that exists — its ID cannot be changed', () => {
    const pkg = committed('package.json') as { publisher: string; name: string };
    expect(`${pkg.publisher}.${pkg.name}`).toBe('ahadu.ahaducode');
  });
});

describe('the committed files', () => {
  it('are exactly what the generator makes — run `npm run vscode:grammar` if not', () => {
    expect(committed('syntaxes/ahadu.tmLanguage.json')).toEqual(buildGrammar());
    expect(committed('language-configuration.json')).toEqual(buildLanguageConfiguration());
  });
});

describe('keywords', () => {
  const keywordPatterns = grammar.repository.keywords?.patterns ?? [];

  it('give every spelling the lexer accepts its group’s scope', () => {
    for (const [word, type] of Object.entries(KEYWORDS)) {
      const group = KEYWORD_SCOPES.find((g) => g.types.includes(type));
      const pattern = keywordPatterns.find((p) => p.name === group?.scope);
      expect(pattern, `${word} (${type})`).toBeDefined();
      expect(matchesWhole(pattern?.match ?? '', word), word).toBe(true);
    }
  });

  it('match whole words only, so ከሆነነገር is a name', () => {
    const conditional = keywordPatterns.find((p) => p.name.includes('conditional'))?.match ?? '';
    expect(new RegExp(conditional, 'u').test('ከሆነነገር')).toBe(false);
    expect(new RegExp(conditional, 'u').test('ሀ > 1 ከሆነ፦')).toBe(true);
  });

  it('treat እስከሆነ ድረስ as the one keyword it is', () => {
    const loop = new RegExp(grammar.repository.while?.match ?? '', 'u');
    expect(loop.exec('ቆ < 5 እስከሆነ ድረስ፦')?.[2]).toBe('ድረስ');
  });
});

describe('built-ins', () => {
  it('cover every pre-bound name in the reference, as whole words', () => {
    const pattern = grammar.repository.builtins?.match ?? '';
    for (const name of builtinNames()) expect(matchesWhole(pattern, name), name).toBe(true);
    expect(new RegExp(pattern, 'u').test('ጻፍነገር')).toBe(false);
  });
});

describe('editing', () => {
  const opens = new RegExp(config.indentationRules.increaseIndentPattern, 'u');
  const closes = new RegExp(config.indentationRules.decreaseIndentPattern, 'u');

  it('indents after a line that opens a block, comment or not', () => {
    expect(opens.test('ሀ > 1 ከሆነ፦')).toBe(true);
    expect(opens.test('ተግባር ሰላም()፦  # ሰላምታ')).toBe(true);
    expect(opens.test('ሀ > 1 ከሆነ:-')).toBe(true);
    expect(opens.test('ጻፍ("፦")x')).toBe(false);
  });

  it('steps ግን and አለበለዚያ back to their ከሆነ', () => {
    expect(closes.test('    አለበለዚያ፦')).toBe(true);
    expect(closes.test('    ግን ሀ > 2 ከሆነ፦')).toBe(true);
    expect(closes.test('    አለበለዚያነገር = 1')).toBe(false);
  });

  it('selects a whole Ge’ez word on a double-click', () => {
    expect(new RegExp(config.wordPattern, 'u').exec('ቆጣሪ_ሁለት = 1')?.[0]).toBe('ቆጣሪ_ሁለት');
  });
});
