/**
 * The examples gallery (SITE.md §5).
 *
 * The programs are the repository's own `examples/*.ahadu` — the same files
 * the conformance suite runs and the playground's menu loads. A gallery with
 * its own copies would be a third version to keep in step, and the one most
 * likely to rot.
 *
 * Each is rendered as a runnable snippet, so it is executed at build time like
 * every other sample on the site.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** `01-ሰላም.ahadu` → `ሰላም`. */
export function exampleName(file: string): string {
  return file
    .replace(/\.ahadu$/, '')
    .replace(/^\d+-/, '')
    .replace(/-/g, ' ');
}

/** The lines a program's `# input:` headers serve to `አንብብ`, in order (TOOLING.md §3). */
export function exampleInput(code: string): string[] {
  // Read exactly as tests/conformance/harness.ts reads them.
  return code
    .split('\n')
    .map((line) => /^#\s*input:\s?(.*)$/.exec(line.trim())?.[1])
    .filter((answer): answer is string => answer !== undefined);
}

export function examplesBody(repoDir: string): string {
  const dir = join(repoDir, 'examples');
  const files = readdirSync(dir)
    .filter((name) => name.endsWith('.ahadu'))
    .sort();

  const parts = files.map((file) => {
    const code = readFileSync(join(dir, file), 'utf8').replace(/\n+$/, '');
    const answers = exampleInput(code);
    if (code.includes('አንብብ') && answers.length === 0) {
      throw new Error(`examples/${file} reads input but has no "# input:" lines to answer it`);
    }
    // A program that asks questions is answered with the lines its own
    // `# input:` headers give — the ones the conformance suite answers it
    // with. One stock answer for every program made the calculator and the
    // guessing game print nothing but complaints about it.
    const input = answers.length > 0 ? `\n\`\`\`ግቤት\n${answers.join('\n')}\n\`\`\`\n` : '';
    return `\n## ${exampleName(file)}\n\n\`\`\`ahadu\n${code}\n\`\`\`\n${input}`;
  });

  return `\n${parts.join('\n')}`;
}
