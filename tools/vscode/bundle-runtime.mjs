/**
 * Copies the compiled interpreter and CLI into the VS Code extension
 * (TOOLING.md §4), so the extension can run programs with nothing else
 * installed — no Node.js, no npm package.
 *
 * Writes `editors/vscode/runtime/`: the `.js` that `tsc` makes from every
 * module in `src/`, and a `package.json` marking them as ES modules (the
 * extension's own code is CommonJS, so without it these would not load).
 * The extension starts `runtime/cli/main.js` with VS Code's own executable
 * in Node mode.
 *
 * The file list comes from `src/`, not from whatever is in `dist/`: a stale
 * file in `dist/`, or a copy a sync service made beside one, is never
 * shipped. Run `npm run build` first; `npm run vscode:runtime` does both.
 *
 * Usage: node tools/vscode/bundle-runtime.mjs [out directory]
 */

import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '..', '..');

function sources(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    return name.endsWith('.ts') && !name.endsWith('.d.ts') ? [path] : [];
  });
}

/** Copies the runtime into `out`, replacing whatever was there. Returns the files written. */
export function bundleRuntime(out = join(repo, 'editors', 'vscode', 'runtime')) {
  const src = join(repo, 'src');
  const dist = join(repo, 'dist');

  const files = sources(src).map((path) => relative(src, path).replace(/\.ts$/, '.js'));
  const missing = files.filter((file) => !existsSync(join(dist, file)));
  if (missing.length > 0) {
    throw new Error(`not built yet (run npm run build): ${missing.slice(0, 3).join(', ')}`);
  }

  rmSync(out, { recursive: true, force: true });
  for (const file of files) {
    mkdirSync(dirname(join(out, file)), { recursive: true });
    copyFileSync(join(dist, file), join(out, file));
  }
  // The extension is CommonJS; these are ES modules.
  writeFileSync(
    join(out, 'package.json'),
    `${JSON.stringify({ name: 'ahadu-runtime', private: true, type: 'module' }, null, 2)}\n`,
  );
  return files;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = bundleRuntime(process.argv[2] ? resolve(process.argv[2]) : undefined);
  console.log(`runtime: ${files.length} files into editors/vscode/runtime/`);
}
