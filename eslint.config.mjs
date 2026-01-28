// eslint.config.mjs
import pluginImport from 'eslint-plugin-import';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import { fileURLToPath } from 'url';

const tsconfigRootDir = fileURLToPath(new URL('.', import.meta.url)); // decodes spaces

export default [
  // --- Global ignores ---
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      '.husky/**',
      'commitlint.config.cjs',
      'vitest.config.ts',
      'vitest.e2e.config.ts',
      'prisma.config.ts',
    ],
  },

  // --- JS/CJS/MJS (no TS project parsing) ---
  {
    files: ['**/*.{js,cjs,mjs}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.node },
    },
    plugins: { 'simple-import-sort': simpleImportSort, import: pluginImport },
    rules: {
      'simple-import-sort/imports': 'warn',
      'simple-import-sort/exports': 'warn',
      'import/order': 'off',
    },
  },

  // --- TypeScript (type-aware) ---
  ...tseslint.config({
    files: ['**/*.ts'],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.json'],
        tsconfigRootDir, // <- critical for paths with spaces
      },
      globals: { ...globals.node },
    },
    plugins: { 'simple-import-sort': simpleImportSort, import: pluginImport },
    extends: [...tseslint.configs.recommendedTypeChecked, ...tseslint.configs.stylisticTypeChecked],
    rules: {
      'simple-import-sort/imports': 'warn',
      'simple-import-sort/exports': 'warn',
      'import/order': 'off',
      '@typescript-eslint/no-misused-promises': ['error', { checksVoidReturn: false }],
    },
  }),
];
