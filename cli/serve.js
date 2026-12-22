// Local server: http://localhost:<port> (LEARN_PORT or 4321) lists courses; /c/<slug>/ rebuilds and serves a course.
// Usage: node cli/serve.js [port]. Day to day use node cli/learn.js server (start | stop | status | restart).
const http = require('http'),
  fs = require('fs'),
  path = require('path');
// build.js is re-read on every request, so edits to the builder apply without a restart
const B = () => {
  delete require.cache[require.resolve('./build.js')];
  return require('./build.js');
};
const { favicon } = B();
const { ENGINE, CONTENT, COURSES, PORT: DEFAULT_PORT } = require('./paths.js');
const PORT = +process.argv[2] || DEFAULT_PORT;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};
const esc = (s) =>
  String(s).replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
  );

function courses() {
  const d = COURSES;

  return fs
    .readdirSync(d)
    .filter((s) => fs.existsSync(path.join(d, s, 'course.json')))
    .map((s) => ({
      slug: s,
      ...JSON.parse(fs.readFileSync(path.join(d, s, 'course.json'), 'utf8')),
    }));
}

const AREA = { university: 'University', work: 'Work', self: 'Personal' };

function list() {
  const cs = courses().map((c) => ({
    ...c,
    n: fs.readdirSync(path.join(COURSES, c.slug, 'src')).filter((f) => /^l\d+\.js$/.test(f)).length,
  }));
  const areas = [...new Set(cs.map((c) => c.area || 'self'))].sort(
    (a, b) => Object.keys(AREA).indexOf(a) - Object.keys(AREA).indexOf(b),
  );
  let k = 0;
  const card = (c) => {
    k++;
    return `<a class="card" href="/c/${esc(c.slug)}/" data-slug="${esc(c.slug)}" data-color="${esc((c.icon && c.icon.color) || '#888')}" data-n="${c.n}" data-k="${k}">
    <img src="${favicon(c.icon)}" width="36" height="36" alt="">
    <span class="t"><b>${esc(c.title)}</b><small>${c.n} ${c.n === 1 ? 'lesson' : 'lessons'} <span class="pr"></span></small><i class="bar"><i></i></i></span>
    ${k <= 9 ? `<kbd title="Key ${k}">${k}</kbd>` : ''}</a>`;
  };
  const body = areas
    .map(
      (a) =>
        `<h2>${esc(AREA[a] || a)}</h2><div class="grid">${cs
          .filter((c) => (c.area || 'self') === a)
          .map(card)
          .join('')}</div>`,
    )
    .join('');
  // home/home.html and home.css are read on every request, so edits apply without a restart
  const T = (f) => fs.readFileSync(path.join(ENGINE, 'home', f), 'utf8');

  return T('home.html')
    .replace('{{ICON}}', () => favicon({ glyph: 'L', color: '#12795a' }))
    .replace('<!-- STYLE -->', () => '<style>\n' + T('home.css') + '</style>')
    .replace('<!-- COURSES -->', () => body || '<p>No courses yet.</p>');
}

function send(res, code, body, type) {
  res.writeHead(code, {
    'Content-Type': type || 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function file(res, f) {
  fs.readFile(f, (e, b) =>
    e
      ? send(res, 404, 'not found')
      : send(res, 200, b, TYPES[path.extname(f)] || 'application/octet-stream'),
  );
}

function handler(req, res) {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);

  if (u === '/__learn')
    return send(res, 200, JSON.stringify({ pid: process.pid, root: CONTENT }), 'application/json');

  if (u === '/favicon.ico') {
    res.writeHead(204);
    return res.end();
  }

  if (u === '/') return send(res, 200, list(), TYPES['.html']);

  if (u === '/search.json') {
    try {
      return send(
        res,
        200,
        JSON.stringify(require('./search.js').docs()),
        'application/json; charset=utf-8',
      );
    } catch (e) {
      return send(res, 500, e.message);
    }
  }

  if (u === '/home.js') return file(res, path.join(ENGINE, 'home', 'home-client.js'));
  if (u === '/vendor/minisearch.js')
    return file(res, path.join(ENGINE, 'node_modules', 'minisearch', 'dist', 'umd', 'index.js'));
  let m = /^\/vendor\/katex\/(.+)$/.exec(u);

  if (m && !m[1].includes('..'))
    return file(res, path.join(ENGINE, 'node_modules', 'katex', 'dist', m[1]));
  m = /^\/c\/([\w-]+)\/?$/.exec(u);

  if (m) {
    if (!u.endsWith('/')) {
      res.writeHead(301, { Location: u + '/' });
      return res.end();
    }

    try {
      return file(res, B().build(m[1], { quiet: true }));
    } catch (e) {
      return send(res, 500, 'Build failed:\n' + (e.stderr ? e.stderr.toString() : e.message));
    }
  }

  m = /^\/c\/([\w-]+)\/(.+)$/.exec(u);
  if (m && !m[2].includes('..')) return file(res, path.join(COURSES, m[1], 'assets', m[2]));
  send(res, 404, 'not found');
}

function start(port = PORT) {
  return new Promise((r) => {
    const srv = http.createServer(handler).listen(port, '127.0.0.1', () => r(srv));
  });
}

module.exports = { start };
if (require.main === module) start().then(() => console.log(`Learn: http://localhost:${PORT}`));
