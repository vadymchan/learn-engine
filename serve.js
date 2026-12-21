// Local server: http://localhost:4321 lists courses; /c/<slug>/ rebuilds and serves a course.
// Usage: node serve.js [port]. Day to day use tools/server.js (start | stop | status | restart).
const http = require('http'),
  fs = require('fs'),
  path = require('path');
// build.js is re-read on every request, so edits to the builder apply without a restart
const B = () => {
  delete require.cache[require.resolve('./tools/build.js')];
  return require('./tools/build.js');
};
const { favicon } = B();
const { ENGINE, CONTENT, COURSES } = require('./tools/paths.js');
const PORT = +process.argv[2] || 4321;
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
const AREA = { university: 'Університет', work: 'Робота', self: 'Для себе' };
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
    <span class="t"><b>${esc(c.title)}</b><small>${c.n} уроків <span class="pr"></span></small><i class="bar"><i></i></i></span>
    ${k <= 9 ? `<kbd title="Клавіша ${k}">${k}</kbd>` : ''}</a>`;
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
  return `<!DOCTYPE html><html lang="uk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Learn</title><link rel="icon" href="${favicon({ glyph: 'L', color: '#12795a' })}">
<style>
:root{--bg:#f4f3ef;--panel:#fff;--ink:#1b2430;--muted:#5b6676;--line:#d8dbe1;--accent:#1f5fbf;--par:#12795a}
@media(prefers-color-scheme:dark){:root{--bg:#12161c;--panel:#1a2029;--ink:#e6e9ee;--muted:#9aa5b5;--line:#2e3744;--accent:#6aa3ff;--par:#44c49b}}
body{font:16px/1.5 'IBM Plex Sans',system-ui,'Segoe UI',sans-serif;max-width:880px;margin:32px auto;padding:0 16px;color:var(--ink);background:var(--bg)}
header{display:flex;align-items:center;gap:10px}header .logo{display:inline-flex;width:30px;height:30px;border-radius:8px;background:#12795a;color:#fff;font-weight:700;align-items:center;justify-content:center}
h1{font-size:22px;margin:0}h2{font-size:14px;color:var(--muted);font-weight:600;margin:22px 0 8px;text-transform:uppercase;letter-spacing:.04em}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px}
.card{display:flex;gap:12px;align-items:center;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--panel);color:var(--ink);text-decoration:none;position:relative}
.card:hover,.card:focus-visible{border-color:var(--accent);outline:none}
.t{display:flex;flex-direction:column;gap:3px;min-width:0;flex:1;padding-right:22px}.t b{font-weight:600}.t small{color:var(--muted);font-size:13px}
.bar{display:block;height:4px;border-radius:3px;background:var(--line);overflow:hidden}.bar i{display:block;height:100%;width:0;background:var(--par)}
kbd{position:absolute;top:8px;right:10px;font:12px ui-monospace,Consolas,monospace;color:var(--muted);border:1px solid var(--line);border-bottom-width:2px;border-radius:5px;padding:0 5px}
.cont{color:var(--accent);margin-left:6px}.rst{margin-left:8px;font-size:12px;color:var(--muted)}.rst button{font:inherit;background:none;border:0;padding:0;color:var(--muted);cursor:pointer}.rst button:hover{color:var(--ink);text-decoration:underline}.rst .ry{color:#c0392b}.rst [hidden]{display:none}@media(hover:hover){.card .rst .r0{opacity:0}.card:hover .rst .r0,.card:focus-within .rst .r0{opacity:1}}.cont{margin-left:0}.hint{color:var(--muted);font-size:13px;margin-top:22px}
.card.sel{border-color:var(--accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 35%,transparent)}.card[hidden]{display:none}
.top{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.top input{margin-left:auto;font:inherit;font-size:14px;padding:6px 10px;border:1px solid var(--line);border-radius:8px;background:var(--panel);color:var(--ink);min-width:220px}
.top input{flex:1 1 160px;max-width:320px}@media(max-width:560px){.top input{min-width:0}}.top button{font:inherit;font-size:13px;font-family:ui-monospace,Consolas,monospace;width:30px;height:30px;border-radius:8px;border:1px solid var(--line);background:var(--panel);color:var(--muted);cursor:pointer}
.help{position:fixed;inset:0;background:rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;padding:16px}.help[hidden]{display:none}
.help>div{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:16px 20px;max-width:440px;width:100%}.help h3{margin:0 0 8px}
.help dl{display:grid;grid-template-columns:max-content 1fr;gap:6px 14px;margin:0;font-size:14px}.help dd{margin:0}.help kbd,.hint kbd{position:static;font:12px ui-monospace,Consolas,monospace}
.empty{color:var(--muted)}
.res{display:flex;flex-direction:column;gap:14px;margin-top:16px}.res[hidden],.groups[hidden]{display:none}
.grp{border:1px solid var(--line);border-left:4px solid var(--cc);border-radius:12px;background:var(--panel);overflow:hidden}
.gh{display:flex;align-items:center;gap:10px;padding:10px 12px;background:color-mix(in srgb,var(--cc) 10%,var(--panel));color:var(--ink);text-decoration:none;border-bottom:1px solid var(--line)}
.gh b{font-weight:600;flex:1}.gh small{color:var(--muted);font-size:13px}
.hit{display:block;padding:9px 12px 9px 14px;color:var(--ink);text-decoration:none;border-top:1px solid var(--line)}.gh+.hit{border-top:0}
.hit:hover{background:color-mix(in srgb,var(--accent) 6%,transparent)}
.hit.sel,.gh.sel{outline:2px solid var(--accent);outline-offset:-2px;background:color-mix(in srgb,var(--accent) 8%,var(--panel))}
.hit .n{display:inline-block;min-width:28px;font:12px ui-monospace,Consolas,monospace;color:#fff;background:var(--cc);border-radius:5px;padding:1px 5px;margin-right:8px;text-align:center}
.hit .h{font-weight:600}.hit .s{display:block;color:var(--muted);font-size:14px;margin-top:3px;overflow-wrap:anywhere}
.hit[hidden]{display:none}.more{display:block;width:100%;font:inherit;font-size:14px;padding:8px;border:0;border-top:1px solid var(--line);background:none;color:var(--accent);cursor:pointer}.more:hover{background:color-mix(in srgb,var(--accent) 6%,transparent)}
.hit mark{background:color-mix(in srgb,#f0a73a 40%,transparent);color:inherit;border-radius:3px;padding:0 1px}
</style></head>
<body><header class="top"><span class="logo">L</span><h1>Курси</h1><input id="q" type="search" placeholder="Пошук ( / )" aria-label="Пошук у курсах і уроках"><button id="keys" title="Гарячі клавіші (?)" aria-label="Гарячі клавіші">?</button></header><div class="groups" id="groups">${body || '<p>Курсів ще немає.</p>'}</div>
<div class="res" id="res" hidden></div>
<p class="empty" id="none" hidden>Нічого не знайдено.</p>
<p class="hint">Клавіші: <kbd>1</kbd>-<kbd>9</kbd> курс, <kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> вибір, <kbd>Enter</kbd> відкрити, <kbd>C</kbd> продовжити останній, <kbd>/</kbd> пошук по курсах і тексту уроків, <kbd>?</kbd> усі клавіші.</p>
<script src="/vendor/minisearch.js"></script>
<div class="help" id="help" hidden role="dialog" aria-label="Гарячі клавіші"><div><h3>Гарячі клавіші</h3><dl>
<dt><kbd>1</kbd>-<kbd>9</kbd></dt><dd>відкрити курс за номером</dd>
<dt><kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd>, <kbd>J</kbd> <kbd>K</kbd></dt><dd>вибрати курс</dd>
<dt><kbd>Enter</kbd></dt><dd>відкрити вибраний</dd>
<dt><kbd>C</kbd></dt><dd>продовжити курс, відкритий останнім</dd>
<dt><kbd>/</kbd>, <kbd>Ctrl</kbd>+<kbd>K</kbd></dt><dd>пошук: назви курсів і уроків, потім текст уроків; терпить помилки в словах</dd>
<dt><kbd>Esc</kbd></dt><dd>очистити пошук, закрити підказку</dd>
<dt><kbd>?</kbd></dt><dd>ця підказка</dd>
<dt>у курсі</dt><dd><kbd>←</kbd> <kbd>→</kbd> уроки, <kbd>Home</kbd> <kbd>End</kbd> перший і останній, <kbd>E</kbd> «Зрозумів», <kbd>g</kbd> <kbd>h</kbd> сюди</dd>
</dl></div></div>
<script src="/home.js"></script>
</body></html>`;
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
        JSON.stringify(require('./tools/search.js').docs()),
        'application/json; charset=utf-8',
      );
    } catch (e) {
      return send(res, 500, e.message);
    }
  }
  if (u === '/home.js') return file(res, path.join(ENGINE, 'tools', 'home-client.js'));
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
