/**
 * The Ahadu extension's commands (TOOLING.md §4).
 *
 * Colouring and editing support are declarative — the grammar and the
 * language configuration beside this file — so all the code here does is
 * run programs: **Ahadu: Run File** (also ▶ in the editor's title bar, and
 * Ctrl/Cmd+Enter, as in the playground) and **Ahadu: Open REPL**. Both use
 * the `ahadu` command from the npm package `@halemneh/ahadu`, in a terminal,
 * so a program that reads input with `አንብብ` can be answered there.
 *
 * Plain CommonJS with no dependencies and no build step, so the extension is
 * exactly the files in this folder.
 */

const vscode = require('vscode');
const { execFile } = require('node:child_process');

const INSTALL = 'npm install -g @halemneh/ahadu';
const TERMINAL = 'Ahadu';

/** The configured `ahadu` command. */
function cli() {
  return vscode.workspace.getConfiguration('ahadu').get('cliPath') || 'ahadu';
}

/**
 * Whether the command exists, checked by asking it for its usage. A missing
 * command is the most likely reason Run does nothing, and a terminal saying
 * "command not found" does not say what to install.
 */
function cliWorks(command) {
  return new Promise((resolve) => {
    execFile(command, ['--help'], { timeout: 5000, shell: process.platform === 'win32' }, (error) => {
      resolve(error === null || error.code !== 'ENOENT');
    });
  });
}

async function explainMissing(command) {
  const copy = 'Copy install command';
  const choice = await vscode.window.showErrorMessage(
    `Ahadu: "${command}" was not found. Install the Ahadu command with: ${INSTALL}`,
    copy,
  );
  if (choice === copy) await vscode.env.clipboard.writeText(INSTALL);
}

/** The Ahadu terminal, reused between runs so they do not pile up. */
function terminal() {
  const open = vscode.window.terminals.find((t) => t.name === TERMINAL && t.exitStatus === undefined);
  return open ?? vscode.window.createTerminal({ name: TERMINAL });
}

/** A path quoted for the shell the terminal runs. */
function quote(path) {
  return process.platform === 'win32' ? `"${path}"` : `'${path.replace(/'/g, "'\\''")}'`;
}

async function runFile(uri) {
  const editor = vscode.window.activeTextEditor;
  const document = uri instanceof vscode.Uri
    ? await vscode.workspace.openTextDocument(uri)
    : editor?.document;
  if (document === undefined || document.languageId !== 'ahadu') {
    void vscode.window.showWarningMessage('Ahadu: open a .ahadu file to run it.');
    return;
  }
  if (document.isUntitled) {
    void vscode.window.showWarningMessage('Ahadu: save the file first, then run it.');
    return;
  }
  if (document.isDirty) await document.save();

  const command = cli();
  if (!(await cliWorks(command))) {
    await explainMissing(command);
    return;
  }

  const term = terminal();
  term.show(true);
  term.sendText(`${command} ${quote(document.uri.fsPath)}`);
}

async function openRepl() {
  const command = cli();
  if (!(await cliWorks(command))) {
    await explainMissing(command);
    return;
  }
  const term = vscode.window.createTerminal({ name: `${TERMINAL} REPL` });
  term.show();
  term.sendText(command);
}

function activate(context) {
  context.subscriptions.push(
    vscode.commands.registerCommand('ahadu.runFile', runFile),
    vscode.commands.registerCommand('ahadu.openRepl', openRepl),
  );
}

function deactivate() {}

module.exports = { activate, deactivate };
