import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      // esbuild's scratch output from the corpus build script. Generated, transient, and not
      // ours to lint.
      '**/.tmp/**',
      '**/node_modules/**',
      '**/.venv/**',
      'packages/shared/src/generated/**',
      'apps/api/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        // Config files at the repo root are not in any package's tsconfig; lint them without
        // type information rather than inventing a project just to satisfy the rule engine.
        projectService: { allowDefaultProject: ['*.ts', '*.js'] },
        tsconfigRootDir: import.meta.dirname,
      },
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      // Panels are rendered from data whose optional fields are meaningfully absent, so
      // distinguishing undefined from null is load-bearing rather than pedantic.
      '@typescript-eslint/no-unnecessary-condition': 'off',
      // Paired with noUncheckedIndexedAccess in tsconfig.base.json: every array access is
      // typed as possibly-undefined, and `!` is the intended escape after an explicit bounds
      // check. Banning it here would mean either turning that flag off or scattering runtime
      // throws through hot loops, both of which are worse.
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/restrict-template-expressions': [
        'error',
        { allowNumber: true, allowBoolean: true },
      ],
    },
  },
  {
    // The result contract is the one place where a runtime shape check has to happen, and
    // Zod's parse output is deliberately wider than the compiler can prove.
    files: ['apps/extension/src/fixtures/**'],
    rules: { '@typescript-eslint/no-unnecessary-type-assertion': 'off' },
  },
  {
    files: ['**/*.mjs', '**/*.js'],
    extends: [tseslint.configs.disableTypeChecked],
  }
);
