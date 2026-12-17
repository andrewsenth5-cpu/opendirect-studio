import css from '@eslint/css';
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';
import project from './eslint-rules/index.js';

const SCRIPTS = ['**/*.{js,mjs,cjs,ts,tsx}'];

const forbidImports = (...patterns) => ({
  'no-restricted-imports': ['error', { patterns: patterns.map((regex) => ({ regex })) }],
});

export default defineConfig([
  globalIgnores(['out/', 'dist/', 'test-results/', 'playwright-report/']),
  {
    files: SCRIPTS,
    extends: [js.configs.recommended, tseslint.configs.recommended],
    plugins: { project },
    rules: {
      // TypeScript checks this itself.
      'no-undef': 'off',
      'project/no-network': 'error',
    },
  },
  {
    files: ['packages/core/net/**'],
    rules: { 'project/no-network': 'off' },
  },
  {
    // The core must also run without Electron (SPEC 4.1).
    files: ['packages/core/**/*.ts'],
    rules: forbidImports('^electron(/|$)'),
  },
  {
    files: ['packages/ui/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended],
    rules: { 'project/no-literal-text': 'error' },
  },
  {
    // The window has no access to the system, only to the bridge (SPEC 4.1).
    files: ['packages/ui/src/**/*.{ts,tsx}'],
    rules: forbidImports('^electron(/|$)', '^node:'),
  },
  {
    files: ['packages/ui/**/*.{ts,tsx}', 'electron/**/*.ts'],
    rules: { 'project/no-raw-colors': 'error' },
  },
  {
    files: ['**/*.css'],
    ignores: ['packages/ui/src/tokens.css'],
    language: 'css/css',
    languageOptions: { tolerant: true },
    plugins: { css, project },
    rules: { 'project/no-raw-colors-css': 'error' },
  },
]);
