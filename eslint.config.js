// ESLint catches errors; formatting belongs to Prettier (eslint-config-prettier turns off rules that clash).
const js = require('@eslint/js');
const globals = require('globals');
const prettier = require('eslint-config-prettier');

module.exports = [
  { ignores: ['node_modules/', 'courses/', 'shots/', '**/dist/'] },
  js.configs.recommended,
  {
    // try { localStorage... } catch {} is deliberate: private mode or a full quota must not break the page
    rules: {
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-unused-vars': ['error', { caughtErrors: 'none' }],
      // a blank line around functions, classes and multi-line blocks, so the code reads in sections
      'padding-line-between-statements': [
        'error',
        { blankLine: 'always', prev: '*', next: ['function', 'class', 'multiline-block-like'] },
        { blankLine: 'always', prev: ['function', 'class', 'multiline-block-like'], next: '*' },
        { blankLine: 'always', prev: ['const', 'let', 'var'], next: '*' },
        { blankLine: 'any', prev: ['const', 'let', 'var'], next: ['const', 'let', 'var'] },
        { blankLine: 'always', prev: 'directive', next: '*' },
      ],
    },
  },
  {
    // command line: Node, CommonJS
    files: ['eslint.config.js', 'cli/**/*.js'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'commonjs', globals: globals.node },
  },
  {
    // shoot.js passes functions to page.evaluate: they run in the browser, next to the course
    files: ['cli/shoot.js'],
    languageOptions: { globals: { ...globals.browser } },
  },
  {
    // the page: ES modules bundled by esbuild; KaTeX and MiniSearch come as <script> tags
    files: ['blocks/**/*.js', 'runtime/**/*.js', 'template/**/*.js'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: {
        ...globals.browser,
        katex: 'readonly',
        renderMathInElement: 'readonly',
        MiniSearch: 'readonly',
      },
    },
  },
  {
    // the course list page: one plain script
    files: ['home/home-client.js'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'script',
      globals: { ...globals.browser, MiniSearch: 'readonly' },
    },
  },
  prettier,
];
