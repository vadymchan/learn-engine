// Search documents for the course list: one per course and one per lesson (title, main idea, text, "Remember" box).
// Lesson text is taken from the built page: the course script runs in jsdom and L[] is read, so ${...} parts are real text.
// Cached per course by the newest mtime of its files and shell/; serve.js answers /search.json with docs().
const fs = require('fs'),
  path = require('path');
const { ENGINE: ROOT, COURSES } = require('./paths.js');
const cache = {};

function newest(dir) {
  let t = 0;

  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'dist' || e.name.startsWith('.')) continue;
    const p = path.join(dir, e.name);

    t = Math.max(t, e.isDirectory() ? newest(p) : fs.statSync(p).mtimeMs);
  }

  return t;
}

function lessons(slug) {
  const { JSDOM, VirtualConsole } = require('jsdom');

  require('./build.js').build(slug, { quiet: true });
  const dir = path.join(COURSES, slug, 'dist');
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8'),
    script = fs.readFileSync(path.join(dir, 'script.js'), 'utf8');
  const dom = new JSDOM(
    '<!DOCTYPE html><html><head></head><body>' +
      html.split('<body>')[1].split('<script>')[0] +
      '</body></html>',
    {
      runScripts: 'outside-only',
      pretendToBeVisual: true,
      virtualConsole: new VirtualConsole(),
      url: 'https://x.test/c/' + slug + '/',
    },
  );
  const w = dom.window;

  w.matchMedia = () => ({ addEventListener() {}, matches: false });
  w.scrollTo = () => {};
  // run only the lesson definitions: cut the shell router off so nothing renders
  w.eval(
    script.split(
      '/* =====================================================================\n   shell',
    )[0] + '\n;window.__L = L; window.__clean = CourseSearch.clean;',
  ); // LaTeX to text: shell/search.js
  const clean = w.__clean;
  const div = w.document.createElement('div');
  const out = w.__L.map((l, i) => {
    div.innerHTML = l.html || '';
    div.querySelectorAll('script, style').forEach((e) => e.remove());
    div.querySelectorAll('*').forEach((e) => e.insertAdjacentText('afterend', ' ')); // block elements must not glue words
    return {
      i,
      title: clean(l.title),
      idea: clean(String(l.idea || '').replace(/<[^>]+>/g, ' ')),
      text:
        clean(div.textContent) + ' ' + clean((l.remember || []).join(' ').replace(/<[^>]+>/g, ' ')),
    };
  });

  w.close();
  return out;
}

function docs() {
  const dir = COURSES,
    shell = newest(path.join(ROOT, 'shell')),
    all = [];

  for (const slug of fs.readdirSync(dir)) {
    const cdir = path.join(dir, slug);

    if (!fs.existsSync(path.join(cdir, 'course.json'))) continue;
    const meta = JSON.parse(fs.readFileSync(path.join(cdir, 'course.json'), 'utf8')),
      t = Math.max(newest(cdir), shell);

    if (!cache[slug] || cache[slug].t !== t) {
      let ls;

      try {
        ls = lessons(slug);
      } catch (e) {
        ls = [];
        console.error('search: ' + slug + ': ' + e.message);
      }

      cache[slug] = { t, ls };
    }

    all.push({
      id: slug,
      kind: 'course',
      slug,
      course: meta.title,
      title: meta.title,
      idea: '',
      text: '',
    });
    cache[slug].ls.forEach((l) =>
      all.push({
        id: slug + ':' + l.i,
        kind: 'lesson',
        slug,
        lesson: l.i,
        course: meta.title,
        title: l.title,
        idea: l.idea,
        text: l.text,
      }),
    );
  }

  return all;
}

module.exports = { docs };

if (require.main === module) {
  const d = docs();

  console.log(
    d.length +
      ' docs; ' +
      d
        .filter((x) => x.kind === 'lesson')
        .map((x) => x.text.length)
        .reduce((a, b) => a + b, 0) +
      ' chars of lesson text',
  );
}
