/**
 * The examples gallery (SITE.md §5) answers each program's questions with
 * that program's own `# input:` lines.
 *
 * It once answered every one of them with the same word, so the calculator
 * and the guessing game, shown to every visitor, printed nothing but
 * complaints that the answer was not a number.
 */

import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { exampleInput, examplesBody } from '../../../tools/site/build/examples.js';
import { evaluate } from '../../../tools/playground/evaluate.js';
import { parseCase } from '../../conformance/harness.js';

const root = resolve(import.meta.dirname, '../../..');
const dir = join(root, 'examples');
const examples = readdirSync(dir)
  .filter((name) => name.endsWith('.ahadu'))
  .map((name) => ({ name, code: readFileSync(join(dir, name), 'utf8') }));

describe('the examples gallery', () => {
  it('reads # input: lines exactly as the conformance suite does', () => {
    for (const { name, code } of examples) {
      expect(exampleInput(code), name).toEqual(parseCase(name, name, code).input);
    }
  });

  it('answers each program that asks with its own lines', () => {
    const body = examplesBody(root);
    expect(body).toContain('```ግቤት\n12\n30\n```');
    expect(body).toContain('```ግቤት\n50\n75\n62\n63\n```');
  });

  it('shows every asking program working, not complaining', () => {
    for (const { name, code } of examples.filter((e) => e.code.includes('አንብብ'))) {
      const reply = evaluate({ source: code, input: exampleInput(code), maxSteps: 2_000_000 });
      expect(reply.stoppedAt, name).toBeNull();
      expect(reply.output, name).not.toContain('ቁጥር መሆን አለባቸው');
      expect(reply.output, name).not.toContain('ቁጥር መጻፍ አለብህ');
    }
  });

  it('refuses to build a program that asks but gives no answers', () => {
    const repo = mkdtempSync(join(tmpdir(), 'ahadu-examples-'));
    try {
      mkdirSync(join(repo, 'examples'));
      writeFileSync(join(repo, 'examples', '01-ጥያቄ.ahadu'), 'ስም = አንብብ()\nጻፍ(ስም)\n');
      expect(() => examplesBody(repo)).toThrow(/no "# input:" lines/);
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });
});
