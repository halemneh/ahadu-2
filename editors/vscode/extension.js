/**
 * The Ahadu extension's commands (TOOLING.md §4).
 *
 * Colouring and editing support are declarative — the grammar and the
 * language configuration beside this file — so all the code here does is
 * run programs: **Ahadu: Run File** (also ▶ in the editor's title bar, and
 * Ctrl/Cmd+Enter, as in the playground) and **Ahadu: Open REPL**.
 *
 * **Nothing needs installing.** The interpreter and CLI are bundled in
 * `runtime/` (copied from the build by `npm run vscode:runtime`), and they
 * run on VS Code's own executable in Node mode — `ELECTRON_RUN_AS_NODE`,
 * which is how VS Code starts its own language servers. A learner installs
 * the extension and ▶ works: no Node.js, no npm. The program runs as the
 * terminal's own process, so `አንብብ` is answered right there, and no shell
 * ever sees the file's path to misquote it.
 *
 * Setting `ahadu.cliPath` runs a separately installed `ahadu` instead
 * (`npm install -g @halemneh/ahadu`) — a newer one, say — through a shell.
 *
 * Plain CommonJS with no dependencies and no build step of its own.
 */

const vscode = require('vscode');
const { execFile } = require('node:child_process');
const { existsSync } = require('node:fs');
const { isAbsolute, join } = require('node:path');

const INSTALL = 'npm install -g @halemneh/ahadu';
const TERMINAL = 'Ahadu';
/** The bundled CLI. */
const RUNTIME = join(__dirname, 'runtime', 'cli', 'main.js');

/** A separately installed `ahadu` to use instead of the bundled one, if set. */
function customCli() {
  const value = vscode.workspace.getConfiguration('ahadu').get('cliPath');
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null;
}

/**
 * Whether a command exists.
 *
 * A path is looked for on disk. A bare name is looked up the way the
 * terminal will find it: with `where` on Windows, because asking the
 * command itself needs a shell there, and through a shell a missing command
 * never reports ENOENT, so the "not found" message could not appear.
 * Elsewhere the command is asked for its usage.
 */
function cliWorks(command) {
  if (isAbsolute(command)) return Promise.resolve(existsSync(command));
  return new Promise((resolve) => {
    if (process.platform === 'win32') {
      execFile('where', [command], { timeout: 5000 }, (error) => resolve(error === null));
      return;
    }
    execFile(command, ['--help'], { timeout: 5000 }, (error) => {
      resolve(error === null || error.code !== 'ENOENT');
    });
  });
}

/**
 * A path quoted for the shell the terminal will run. This is only for a
 * custom command: the built-in interpreter gets the path as an argument,
 * and no shell sees it.
 *
 * Quoted for that shell in particular. PowerShell, Windows' default,
 * expands `$(…)` inside double quotes, so a file with one in its name would
 * have run it; PowerShell's single quotes are literal. cmd.exe has only
 * double quotes.
 */
function quote(path) {
  const shell = (vscode.env.shell || '').toLowerCase();
  if (/(pwsh|powershell)(\.exe)?$/.test(shell)) return `'${path.replace(/'/g, "''")}'`;
  if (process.platform === 'win32' && /cmd(\.exe)?$/.test(shell)) return `"${path}"`;
  return `'${path.replace(/'/g, "'\\''")}'`;
}

/**
 * Starts `args` — a file to run, or nothing for the REPL — in a fresh
 * terminal named `name`, replacing the last one of that name so runs do not
 * pile up. Resolves to false, having told the reader why, if nothing could
 * be started.
 */
async function start(name, args) {
  for (const old of vscode.window.terminals.filter((t) => t.name === name)) old.dispose();

  const custom = customCli();
  if (custom !== null) {
    if (!(await cliWorks(custom))) {
      const copy = 'Copy install command';
      const choice = await vscode.window.showErrorMessage(
        `Ahadu: "${custom}" (the ahadu.cliPath setting) was not found. Clear the setting to use the Ahadu built into this extension, or install it with: ${INSTALL}`,
        copy,
      );
      if (choice === copy) await vscode.env.clipboard.writeText(INSTALL);
      return false;
    }
    const terminal = vscode.window.createTerminal({ name });
    terminal.show(true);
    terminal.sendText([custom, ...args.map(quote)].join(' '));
    return true;
  }

  if (!existsSync(RUNTIME)) {
    // Only a checkout that was never packaged; a published extension has it.
    void vscode.window.showErrorMessage(
      'Ahadu: the built-in interpreter is missing from this copy of the extension. Run npm run vscode:runtime in the Ahadu repository.',
    );
    return false;
  }

  const terminal = vscode.window.createTerminal({
    name,
    shellPath: process.execPath,
    shellArgs: [RUNTIME, ...args],
    env: { ELECTRON_RUN_AS_NODE: '1' },
  });
  terminal.show(true);
  return true;
}

async function runFile(uri) {
  const editor = vscode.window.activeTextEditor;
  const document =
    uri instanceof vscode.Uri ? await vscode.workspace.openTextDocument(uri) : editor?.document;
  if (document === undefined || document.languageId !== 'ahadu') {
    void vscode.window.showWarningMessage('Ahadu: open a .ahadu file to run it.');
    return;
  }
  if (document.isUntitled) {
    void vscode.window.showWarningMessage('Ahadu: save the file first, then run it.');
    return;
  }
  if (document.isDirty) await document.save();
  await start(TERMINAL, [document.uri.fsPath]);
}

async function openRepl() {
  await start(`${TERMINAL} REPL`, []);
}

function activate(context) {
  context.subscriptions.push(
    vscode.commands.registerCommand('ahadu.runFile', runFile),
    vscode.commands.registerCommand('ahadu.openRepl', openRepl),
  );
}

function deactivate() {}

module.exports = { activate, deactivate };
