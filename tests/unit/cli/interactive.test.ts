/**
 * The `ahadu` command with a person at the other end (TOOLING.md §1).
 *
 * The other CLI tests hand the program all its input up front and wait for
 * it to finish. A person does neither: they type after the prompt appears,
 * and they read output as it comes. Both used to fail — the REPL exited at
 * its first prompt and `አንብብ` read nothing, because standard input had been
 * made non-blocking and "nothing typed yet" was taken for "no more input";
 * and output still on its way into a slow pipe was dropped at exit — while
 * every test passed. These tests type late and read late.
 *
 * They run the built CLI, so they skip when `dist/` is absent.
 */

import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const cli = resolve(root, 'dist/cli/main.js');
const built = existsSync(cli);

const scratch = mkdtempSync(join(tmpdir(), 'ahadu-cli-'));
afterAll(() => {
  rmSync(scratch, { recursive: true, force: true });
});

interface Finished {
  readonly output: string;
  readonly status: number | null;
}

/**
 * Starts the CLI and answers it like a person: each time `waitFor` appears
 * in what it has printed, the matching `type` is sent — only then.
 */
function converse(
  args: readonly string[],
  turns: readonly { readonly waitFor: string; readonly type: string }[],
): Promise<Finished> {
  return new Promise((done, fail) => {
    const child = spawn(process.execPath, [cli, ...args], { cwd: root });
    let output = '';
    let next = 0;
    const timer = setTimeout(() => {
      child.kill();
      fail(new Error(`no "${turns[next]?.waitFor ?? 'exit'}" in time; got:\n${output}`));
    }, 10_000);

    child.stdout.on('data', (chunk: Buffer) => {
      output += chunk.toString('utf8');
      const turn = turns[next];
      if (turn !== undefined && output.includes(turn.waitFor)) {
        next += 1;
        // A pause, so the program is certainly waiting when the answer comes.
        setTimeout(() => {
          child.stdin.write(turn.type);
          if (next === turns.length) child.stdin.end();
        }, 150);
      }
    });
    child.on('close', (status) => {
      clearTimeout(timer);
      done({ output, status });
    });
  });
}

describe.skipIf(!built)('a program that asks a question', () => {
  it('waits for the answer, however late it is typed', async () => {
    const { output, status } = await converse(
      ['examples/08-ግቤት.ahadu'],
      [{ waitFor: 'ስም፦', type: 'አበበ\n' }],
    );
    expect(output).toContain('እንደምን አለህ አበበ!');
    expect(status).toBe(0);
  });
});

describe.skipIf(!built)('the REPL', () => {
  it('waits at its prompt and answers each line', async () => {
    const { output, status } = await converse(
      [],
      [
        { waitFor: 'አሃዱ>', type: 'ሀ = 20\n' },
        { waitFor: 'አሃዱ> አሃዱ>', type: 'ጻፍ(ሀ + 1)\n' },
      ],
    );
    expect(output).toContain('21');
    expect(status).toBe(0);
  });
});

describe.skipIf(!built)('output into a pipe', () => {
  it('all arrives, even when the reader is slow to start reading', async () => {
    const program = join(scratch, 'many.ahadu');
    writeFileSync(program, 'ቆ = 0\nቆ < 50000 እስከሆነ ድረስ፦\n    ጻፍ(ቆ)\n    ቆ = ቆ + 1\n');

    const lines = await new Promise<number>((done) => {
      const child = spawn(process.execPath, [cli, program], { cwd: root });
      let text = '';
      child.stdout.pause();
      setTimeout(() => child.stdout.resume(), 500);
      child.stdout.on('data', (chunk: Buffer) => {
        text += chunk.toString('utf8');
      });
      child.on('close', () => done(text.split('\n').filter((l) => l !== '').length));
    });

    expect(lines).toBe(50_000);
  });
});

/*
 * The same, through a real terminal. A pipe and a terminal are different
 * kinds of standard input, and it was at a terminal that the REPL failed for
 * every reader. Python's `pty` module provides one; where there is no Python
 * (or no ptys, as on Windows) this is skipped and the pipe tests above still
 * cover the mechanism.
 */
const python = process.platform === 'win32' ? null : findPython();

function findPython(): string | null {
  const probe = spawnSync('python3', ['-c', 'import pty'], { encoding: 'utf8' });
  return probe.status === 0 ? 'python3' : null;
}

const AT_A_TERMINAL = `
import os, pty, select, sys, time
pid, fd = pty.fork()
if pid == 0:
    os.execv(sys.argv[1], sys.argv[1:])
seen = b''
def read_until(text, limit=10):
    global seen
    end = time.time() + limit
    while text.encode() not in seen and time.time() < end:
        if select.select([fd], [], [], 0.1)[0]:
            try:
                seen += os.read(fd, 4096)
            except OSError:
                break
read_until('ስም፦')
time.sleep(0.3)
os.write(fd, 'አበበ\\n'.encode())
read_until('ርዝመት')
sys.stdout.write(seen.decode('utf8', 'replace'))
`;

describe.skipIf(!built || python === null)('at a real terminal', () => {
  it('a program waits for the reader to type', () => {
    const result = spawnSync(
      python ?? 'python3',
      ['-I', '-c', AT_A_TERMINAL, process.execPath, cli, 'examples/08-ግቤት.ahadu'],
      { cwd: root, encoding: 'utf8', timeout: 20_000 },
    );
    expect(result.stdout).toContain('እንደምን አለህ አበበ!');
  });
});
