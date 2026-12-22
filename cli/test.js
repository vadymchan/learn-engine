// Usage: node cli/learn.js test <slug> [lessons]. Builds the course, then loads the built page in jsdom (local KaTeX instead of CDN), renders every lesson, runs interactions, reports errors
const fs = require('fs'),
  { JSDOM, VirtualConsole } = require('jsdom');
const path = require('path'),
  { ENGINE: ROOT, COURSES } = require('./paths.js'),
  slug = process.argv[2],
  dir = path.join(COURSES, slug || '');

if (!slug) {
  console.log('Usage: node cli/learn.js test <slug> [lessons, e.g. 1,3]');
  process.exit(1);
}

require('./build.js').build(slug, { quiet: true });
const html = fs.readFileSync(dir + '/dist/index.html', 'utf8');
const script = fs.readFileSync(dir + '/dist/script.js', 'utf8');
const errors = [];
const vc = new VirtualConsole();

vc.on('jsdomError', (e) => {
  if (!/Not implemented: HTMLCanvasElement|scrollTo/.test(String(e.message)))
    errors.push('jsdom: ' + e.message);
});
vc.on('error', (e) => errors.push('console.error: ' + e));
const dom = new JSDOM(
  '<!DOCTYPE html><html><head></head><body>' +
    html.split('<body>')[1].split('<script>')[0] +
    '</body></html>',
  {
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    virtualConsole: vc,
    url: 'https://x.test/#l1',
  },
);
const w = dom.window;

w.matchMedia = () => ({ addEventListener() {}, matches: false });
w.scrollTo = () => {};
w.eval(fs.readFileSync(ROOT + '/node_modules/katex/dist/katex.min.js', 'utf8'));
w.eval(fs.readFileSync(ROOT + '/node_modules/katex/dist/contrib/auto-render.min.js', 'utf8'));
w.eval(script);
const { L: lessons, render, typeset } = w.Learn;
const only = process.argv[3] ? process.argv[3].split(',').map(Number) : null;
const N = lessons.length;
const hooks = fs.existsSync(dir + '/interact.js')
  ? require(dir + '/interact.js')
  : new Proxy({}, { get: () => require('./fuzz.js') });
const rep = [];

for (let i = 1; i <= N; i++) {
  if (only && !only.includes(i)) continue;
  const before = errors.length;

  try {
    w.location.hash = 'l' + i;
    render();
    typeset();
    const d = w.document;
    const bad = d.querySelectorAll('.katex-error').length,
      ok = d.querySelectorAll('.katex').length;
    // a picture still empty after init(): the lesson draws only on the first click
    const empty = [...d.querySelectorAll('#lesson .fig')].filter(
      (e) => !e.children.length && !e.textContent.trim(),
    );

    if (empty.length)
      errors.push(
        `L${i} empty picture before any click: ` +
          empty.map((e) => (e.id ? '#' + e.id : '.fig')).join(', ') +
          ' (draw the first state in init(), e.g. bindStepper(...)(0))',
      );
    let extra = '';

    if (hooks[i]) extra = hooks[i](w, d) || '';
    typeset();
    const bad2 = d.querySelectorAll('.katex-error').length;

    if (bad || bad2)
      errors.push(
        `L${i} KaTeX: ` +
          [...d.querySelectorAll('.katex-error')]
            .slice(0, 3)
            .map(
              (e) =>
                (e.getAttribute('title') || '').slice(0, 90) + ' <- ' + e.textContent.slice(0, 60),
            )
            .join(' || '),
      );
    const txt = d.querySelector('#lesson').textContent;
    const mm = txt.match(/.{0,30}(undefined|NaN|\[object).{0,30}/);
    const undef = mm ? ' TEXT-HAS-undefined/NaN: ' + mm[0] : '';

    rep.push(`L${i} ${lessons[i - 1].title}: katex ${ok}, errors ${bad}/${bad2}${undef} ${extra}`);
  } catch (e) {
    errors.push(`L${i} exception: ${e.stack.split('\n').slice(0, 3).join(' | ')}`);
  }

  if (errors.length > before) rep.push('   ^ errors in L' + i);
}

console.log(rep.join('\n'));
if (errors.length) {
  console.log('ERRORS:\n' + [...new Set(errors)].join('\n'));
  process.exitCode = 1;
} else console.log('no errors');
