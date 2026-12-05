/**
 * The extension's commands (`editors/vscode/extension.js`, TOOLING.md §4).
 *
 * VS Code is not available to a test, so the extension is loaded against a
 * stand-in `vscode` module that records what it is asked to do: which
 * terminal it opens and how, what it types there, and what it tells the
 * reader. The bundled runtime is then run for real, the way the extension
 * starts it, to show it works with nothing else installed.
 */

import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { bundleRuntime } from '../../../tools/vscode/bundle-runtime.mjs';

const require = createRequire(import.meta.url);
const root = resolve(import.meta.dirname, '../../..');
const RUNTIME = join(root, 'editors/vscode/runtime/cli/main.js');
const built = existsSync(join(root, 'dist/cli/main.js'));

interface TerminalOptions {
  name: string;
  shellPath?: string;
  shellArgs?: string[];
  env?: Record<string, string>;
}

interface FakeTerminal {
  name: string;
  options: TerminalOptions;
  sent: string[];
  disposed: boolean;
  sendText(text: string): void;
  show(): void;
  dispose(): void;
}

const state = {
  cliPath: '',
  /** The terminal's default shell, as `vscode.env.shell` reports it. */
  shell: '',
  editor: null as null | { document: Record<string, unknown> },
  terminals: [] as FakeTerminal[],
  errors: [] as string[],
  warnings: [] as string[],
  commands: new Map<string, (...args: unknown[]) => Promise<void>>(),
};

function makeTerminal(options: TerminalOptions): FakeTerminal {
  const terminal: FakeTerminal = {
    name: options.name,
    options,
    sent: [],
    disposed: false,
    sendText(text): void {
      this.sent.push(text);
    },
    show(): void {},
    dispose(): void {
      this.disposed = true;
      state.terminals = state.terminals.filter((t) => t !== this);
    },
  };
  state.terminals.push(terminal);
  return terminal;
}

const fakeVscode = {
  Uri: class {},
  workspace: {
    getConfiguration: (): { get: () => string } => ({ get: (): string => state.cliPath }),
    openTextDocument: (): Promise<Record<string, unknown> | undefined> =>
      Promise.resolve(state.editor?.document),
  },
  window: {
    get activeTextEditor(): typeof state.editor {
      return state.editor;
    },
    get terminals(): FakeTerminal[] {
      return state.terminals;
    },
    createTerminal: (options: TerminalOptions): FakeTerminal => makeTerminal(options),
    showErrorMessage: (message: string): Promise<undefined> => {
      state.errors.push(message);
      return Promise.resolve(undefined);
    },
    showWarningMessage: (message: string): Promise<undefined> => {
      state.warnings.push(message);
      return Promise.resolve(undefined);
    },
  },
  env: {
    get shell(): string {
      return state.shell;
    },
    clipboard: { writeText: (): Promise<void> => Promise.resolve() },
  },
  commands: {
    registerCommand: (
      id: string,
      handler: (...args: unknown[]) => Promise<void>,
    ): { dispose: () => void } => {
      state.commands.set(id, handler);
      return { dispose(): void {} };
    },
  },
};

// `vscode` exists only inside the editor; hand the extension the stand-in.
const Module = require('node:module') as {
  _load: (request: string, ...rest: unknown[]) => unknown;
};
const originalLoad = Module._load;
Module._load = function (request: string, ...rest: unknown[]): unknown {
  return request === 'vscode' ? fakeVscode : originalLoad.call(this, request, ...rest);
};
const extension = require('../../../editors/vscode/extension.js') as {
  activate: (context: { subscriptions: unknown[] }) => void;
};
extension.activate({ subscriptions: [] });

const FILE = "/home/ሰው/my program's/ሰላም.ahadu";

function document(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    languageId: 'ahadu',
    isUntitled: false,
    isDirty: false,
    uri: { fsPath: FILE },
    save: () => Promise.resolve(true),
    ...overrides,
  };
}

beforeAll(() => {
  // The runtime is copied in when the extension is packaged; do it here too.
  if (built) bundleRuntime();
});

afterAll(() => {
  Module._load = originalLoad;
});

beforeEach(() => {
  state.cliPath = '';
  state.shell = '/bin/zsh';
  state.terminals = [];
  state.errors = [];
  state.warnings = [];
  state.editor = { document: document() };
});

const run = (id: string): Promise<void> => (state.commands.get(id) as () => Promise<void>)();

describe.skipIf(!built)('Ahadu: Run File, with the built-in interpreter', () => {
  it('runs the file on VS Code’s own executable, in Node mode, with no shell', async () => {
    await run('ahadu.runFile');
    const options = state.terminals[0]?.options;
    expect(options?.name).toBe('Ahadu');
    expect(options?.shellPath).toBe(process.execPath);
    // The path is an argument, not shell text: nothing to misquote.
    expect(options?.shellArgs).toEqual([RUNTIME, FILE]);
    expect(options?.env).toEqual({ ELECTRON_RUN_AS_NODE: '1' });
    expect(state.errors).toEqual([]);
  });

  it('replaces the last run’s terminal rather than piling them up', async () => {
    await run('ahadu.runFile');
    await run('ahadu.runFile');
    expect(state.terminals.filter((t) => t.name === 'Ahadu')).toHaveLength(1);
  });

  it('saves the file first', async () => {
    let saved = false;
    state.editor = {
      document: document({
        isDirty: true,
        save: () => {
          saved = true;
          return Promise.resolve(true);
        },
      }),
    };
    await run('ahadu.runFile');
    expect(saved).toBe(true);
  });

  it('opens the REPL the same way, with no file', async () => {
    await run('ahadu.openRepl');
    expect(state.terminals[0]?.options.shellArgs).toEqual([RUNTIME]);
  });
});

describe('Ahadu: Run File, with ahadu.cliPath set', () => {
  it('runs that command through a shell, the path quoted', async () => {
    state.cliPath = 'node';
    await run('ahadu.runFile');
    expect(state.terminals[0]?.sent).toEqual([`node '/home/ሰው/my program'\\''s/ሰላም.ahadu'`]);
  });

  it('quotes the path for PowerShell, whose double quotes would run $(…)', async () => {
    state.cliPath = 'node';
    state.shell = 'C:\\Program Files\\PowerShell\\7\\pwsh.exe';
    state.editor = { document: document({ uri: { fsPath: "C:\\ሰው\\$(evil) it's.ahadu" } }) };
    await run('ahadu.runFile');
    expect(state.terminals[0]?.sent).toEqual([`node 'C:\\ሰው\\$(evil) it''s.ahadu'`]);
  });

  it('says what is wrong, and runs nothing, when that command is missing', async () => {
    state.cliPath = 'ahadu-definitely-not-installed';
    await run('ahadu.runFile');
    expect(state.errors[0]).toContain('Clear the setting');
    expect(state.terminals).toHaveLength(0);
  });
});

describe('the ahadu.cliPath setting', () => {
  const manifest = JSON.parse(readFileSync(join(root, 'editors/vscode/package.json'), 'utf8')) as {
    contributes: { configuration: { properties: Record<string, { scope?: string }> } };
    capabilities?: { untrustedWorkspaces?: { restrictedConfigurations?: string[] } };
  };

  it('can be set only in the user’s own settings, never by a repository', () => {
    // A workspace's .vscode/settings.json naming a program would make ▶ run it.
    expect(manifest.contributes.configuration.properties['ahadu.cliPath']?.scope).toBe('machine');
  });

  it('is ignored in Restricted Mode, where the built-in interpreter runs', () => {
    expect(manifest.capabilities?.untrustedWorkspaces?.restrictedConfigurations).toEqual([
      'ahadu.cliPath',
    ]);
  });
});

it('asks for a saved .ahadu file rather than running something else', async () => {
  state.editor = { document: document({ languageId: 'python' }) };
  await run('ahadu.runFile');
  state.editor = { document: document({ isUntitled: true }) };
  await run('ahadu.runFile');
  expect(state.warnings).toHaveLength(2);
  expect(state.terminals).toHaveLength(0);
});

describe.skipIf(!built)('the built-in runtime itself', () => {
  it('runs a program as the extension starts it, input included', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ahadu-vscode-'));
    try {
      const program = join(dir, 'ሰላም.ahadu');
      writeFileSync(program, 'ስም = አንብብ("ስም፦ ")\nጻፍ("ሰላም " + ስም፣ ወደ_ግዕዝ(21))\n');
      // `node` here; VS Code's executable with ELECTRON_RUN_AS_NODE there.
      const result = spawnSync(process.execPath, [RUNTIME, program], {
        input: 'አበበ\n',
        encoding: 'utf8',
        env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
      });
      expect(result.status).toBe(0);
      expect(result.stdout).toContain('ሰላም አበበ ፳፩');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
