// ESLint catches errors; formatting belongs to Prettier (eslint-config-prettier turns off rules that clash).
const js = require('@eslint/js');
const globals = require('globals');
const prettier = require('eslint-config-prettier');
const fs = require('fs'),
  path = require('path');

// shell/ files are joined into one <script>, so a name declared at the top of one file is a global
// for the others and for lessons. Collect those names, so no-undef still catches typos.
const SHELL = path.join(__dirname, 'shell');
const shared = {};

for (const f of fs.readdirSync(SHELL).filter((f) => f.endsWith('.js'))) {
  const src = fs.readFileSync(path.join(SHELL, f), 'utf8');

  for (const m of src.matchAll(
    /^(?:async\s+)?(?:function\s*\*?\s*([\w$]+)|(?:const|let|var|class)\s+([\w$]+))/gm,
  ))
    shared[m[1] || m[2]] = 'writable';
  for (const m of src.matchAll(
    /^(?:const|let|var)\s+([\w$]+\s*=[^;]*?(?:,\s*[\w$]+\s*=[^,;]*?)+);/gm,
  ))
    for (const n of m[1].matchAll(/(?:^|,)\s*([\w$]+)\s*=/g)) shared[n[1]] = 'writable';
}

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
    // server, builder, tests: Node, CommonJS
    files: ['serve.js', 'eslint.config.js', 'tools/**/*.js'],
    ignores: ['tools/home-client.js', 'tools/template/**'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'commonjs', globals: globals.node },
  },
  {
    // shoot.js passes functions to page.evaluate: they run in the browser, next to the course
    files: ['tools/shoot.js'],
    languageOptions: { globals: { ...globals.browser, L: 'readonly' } },
  },
  {
    // page scripts: shell/ files and lessons, joined into one <script>
    files: ['shell/**/*.js', 'tools/home-client.js', 'tools/template/**/*.js'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'script',
      globals: {
        ...globals.browser,
        ...shared,
        L: 'readonly',
        katex: 'readonly',
        renderMathInElement: 'readonly',
        MiniSearch: 'readonly',
      },
    },
    // names declared here are used by other files and lessons; redeclare would flag every shared name
    rules: { 'no-unused-vars': 'off', 'no-redeclare': 'off' },
  },
  prettier,
];
