import js from '@eslint/js';
import ts from 'typescript-eslint';
export default [
  {
    ignores: ['dist/**', 'dist-preview/**', 'test-results/**', 'playwright-report/**', '.cache/**'],
  },
  js.configs.recommended,
  ...ts.configs.recommended,
  {
    files: ['**/*.mjs'],
    languageOptions: { globals: { console: 'readonly', process: 'readonly', URL: 'readonly' } },
  },
];
