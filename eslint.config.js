import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  {
    // Build output, including the site's generated pages and the snapshot of
    // the playground its dev server serves.
    ignores: [
      '**/dist/',
      '**/coverage/',
      '**/node_modules/',
      '**/.generated/',
      '**/.playground/',
      '**/shots/',
      // Claude Code keeps parallel sessions' git worktrees here: whole copies of
      // the repository, each linted from its own checkout.
      '.claude/',
    ],
  },
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.eslint.json'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/explicit-function-return-type': 'warn',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    // Config files are plain ESM with no type information worth checking.
    files: ['*.js', '*.config.ts'],
    ...tseslint.configs.disableTypeChecked,
  },
  {
    // The contact Worker: plain ESM, deployed by wrangler rather than built
    // here, and written against Cloudflare's runtime. `cloudflare:email` is
    // not a module this project has types for, and acquiring them would mean
    // a dependency for a file tsc never compiles.
    files: ['tools/contact-worker/**/*.js'],
    ...tseslint.configs.disableTypeChecked,
    languageOptions: {
      parserOptions: { project: false, projectService: false },
    },
    rules: {
      ...tseslint.configs.disableTypeChecked.rules,
      '@typescript-eslint/explicit-function-return-type': 'off',
    },
  },
  {
    // The VS Code extension's runtime: CommonJS, as VS Code loads it, with no
    // build step and no dependencies, so the extension is exactly the files
    // in editors/vscode/. Outside the TypeScript project.
    files: ['editors/vscode/**/*.js'],
    ...tseslint.configs.disableTypeChecked,
    languageOptions: {
      sourceType: 'commonjs',
      parserOptions: { project: false, projectService: false },
    },
    rules: {
      ...tseslint.configs.disableTypeChecked.rules,
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/no-require-imports': 'off',
      '@typescript-eslint/no-empty-function': 'off',
    },
  },
  {
    // The site's service worker: plain JavaScript the browser loads on its
    // own (it cannot import the project's modules), copied into the build by
    // tools/site/offline/build.mjs. Outside the TypeScript project, like the
    // contact Worker.
    files: ['tools/site/offline/**/*.js'],
    ...tseslint.configs.disableTypeChecked,
    languageOptions: {
      parserOptions: { project: false, projectService: false },
    },
    rules: {
      ...tseslint.configs.disableTypeChecked.rules,
      '@typescript-eslint/explicit-function-return-type': 'off',
    },
  },
  {
    // Development scripts: plain ESM, outside the TypeScript project, and not
    // shipped. Typing Playwright's page objects here would buy nothing.
    files: ['**/*.mjs'],
    ...tseslint.configs.disableTypeChecked,
    languageOptions: {
      parserOptions: { project: false, projectService: false },
    },
    rules: {
      ...tseslint.configs.disableTypeChecked.rules,
      // Annotating a script that is never imported adds noise, not safety.
      '@typescript-eslint/explicit-function-return-type': 'off',
    },
  },
  prettier,
);
