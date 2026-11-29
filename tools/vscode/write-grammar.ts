/**
 * Writes the VS Code extension's generated files from `grammar.ts`:
 * `editors/vscode/syntaxes/ahadu.tmLanguage.json` and
 * `editors/vscode/language-configuration.json`. Run with
 * `npm run vscode:grammar` after a keyword or built-in changes; the test in
 * `tests/unit/vscode/` fails until it has been.
 */

import { writeFileSync } from 'node:fs';
import { buildGrammar, buildLanguageConfiguration } from './grammar.js';

const files: [string, Record<string, unknown>][] = [
  ['syntaxes/ahadu.tmLanguage.json', buildGrammar()],
  ['language-configuration.json', buildLanguageConfiguration()],
];
for (const [path, content] of files) {
  const out = new URL(`../../editors/vscode/${path}`, import.meta.url);
  writeFileSync(out, `${JSON.stringify(content, null, 2)}\n`);
  console.log(`wrote editors/vscode/${path}`);
}
