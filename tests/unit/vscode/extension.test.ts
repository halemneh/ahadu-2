/**
 * The extension's commands (`editors/vscode/extension.js`, TOOLING.md §4).
 *
 * VS Code is not available to a test, so the extension is loaded against a
 * stand-in `vscode` module that records what it is asked to do: which
 * terminal it opens, what it types there, and what it tells the reader.
 */

import { createRequire } from 'node:module';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);

interface FakeTerminal {
  name: string;
  exitStatus: undefined;
  sent: string[];
  sendText(text: string): void;
  show(): void;
}

const state = {
  cliPath: 'node',
  editor: null as null | { document: Record<string, unknown> },
  terminals: [] as FakeTerminal[],
  errors: [] as string[],
  warnings: [] as string[],
  commands: new Map<string, (...args: unknown[]) => Promise<void>>(),
};

function makeTerminal(name: string): FakeTerminal {
  const terminal: FakeTerminal = {
    name,
    exitStatus: undefined,
    sent: [],
    sendText(text) {
      this.sent.push(text);
    },
    show() {},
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
    createTerminal: ({ name }: { name: string }): FakeTerminal => makeTerminal(name),
    showErrorMessage: (message: string): Promise<undefined> => {
      state.errors.push(message);
      return Promise.resolve(undefined);
    },
    showWarningMessage: (message: string): Promise<undefined> => {
      state.warnings.push(message);
      return Promise.resolve(undefined);
    },
  },
  env: { clipboard: { writeText: (): Promise<void> => Promise.resolve() } },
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

afterAll(() => {
  Module._load = originalLoad;
});

function document(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    languageId: 'ahadu',
    isUntitled: false,
    isDirty: false,
    uri: { fsPath: "/home/ሰው/my program's/ሰላም.ahadu" },
    save: () => Promise.resolve(true),
    ...overrides,
  };
}

beforeEach(() => {
  state.cliPath = 'node';
  state.terminals = [];
  state.errors = [];
  state.warnings = [];
  state.editor = { document: document() };
});

const run = (id: string): Promise<void> => (state.commands.get(id) as () => Promise<void>)();

describe('Ahadu: Run File', () => {
  it('runs the file with the configured command, quoted for the shell', async () => {
    await run('ahadu.runFile');
    const terminal = state.terminals.find((t) => t.name === 'Ahadu');
    // `node` stands in for `ahadu`; the path keeps its Ge'ez and its quote.
    expect(terminal?.sent).toEqual([`node '/home/ሰው/my program'\\''s/ሰላም.ahadu'`]);
  });

  it('reuses its terminal rather than opening one per run', async () => {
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

  it('says how to install the command when it is missing, and runs nothing', async () => {
    state.cliPath = 'ahadu-definitely-not-installed';
    await run('ahadu.runFile');
    expect(state.errors[0]).toContain('npm install -g @halemneh/ahadu');
    expect(state.terminals).toHaveLength(0);
  });

  it('asks for a saved .ahadu file rather than running something else', async () => {
    state.editor = { document: document({ languageId: 'python' }) };
    await run('ahadu.runFile');
    state.editor = { document: document({ isUntitled: true }) };
    await run('ahadu.runFile');
    expect(state.warnings).toHaveLength(2);
    expect(state.terminals).toHaveLength(0);
  });
});

describe('Ahadu: Open REPL', () => {
  it('starts the command with no file', async () => {
    await run('ahadu.openRepl');
    expect(state.terminals[0]?.sent).toEqual(['node']);
  });
});
