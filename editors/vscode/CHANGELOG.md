# Changelog

## 0.2.2

- **Ahadu: Cli Path** can now be set only in your own settings, not by a
  workspace's `.vscode/settings.json`, and it is ignored in Restricted
  Mode. A folder you open can no longer choose which program ▶ runs.
- With a custom command, a file's path is quoted for your terminal's shell:
  PowerShell no longer expands `$(…)` in a file name.
- On Windows, a custom command that is not installed is reported as missing
  instead of failing in the terminal.

## 0.2.1

**Open REPL** and programs that ask for input (`አንብብ`) now wait for you to
type. Before, they ended at once in the terminal, as if nothing had been
typed. The built-in interpreter is Ahadu 2.0.1.

## 0.2.0

The Ahadu interpreter is now built into the extension and runs on VS Code's
own engine, so nothing else needs installing — no Node.js, no npm. Programs
run directly as the terminal's process. **Ahadu: Cli Path** is now optional:
set it only to use a separately installed `ahadu`.

## 0.1.0 (not published)

The first version, built but never released: colouring generated from the language's own keyword table,
editing support (comments, brackets, indentation after `፦`), and the
**Run File** and **Open REPL** commands using the `ahadu` CLI.
