// Builds one course into courses/<slug>/dist/index.html.
// Usage: node tools/build.js <slug> [--cdn]   (--cdn: KaTeX from cdnjs, for an artifact export)
const fs = require('fs'),
  path = require('path'),
  cp = require('child_process');
const { ENGINE: ROOT, COURSES } = require('./paths.js');
const KATEX_LOCAL =
  '<link rel="stylesheet" href="/vendor/katex/katex.min.css">\n<script src="/vendor/katex/katex.min.js"></script>\n<script src="/vendor/katex/contrib/auto-render.min.js"></script>';
const MINISEARCH = path.join(ROOT, 'node_modules', 'minisearch', 'dist', 'umd', 'index.js'); // course search; inlined in an export, which has no server
const KATEX_CDN =
  '<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.css">\n<script src="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.js"></script>\n<script src="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/contrib/auto-render.min.js"></script>';

// tab icon: rounded square in the course colour with a short glyph; course.json icon = {glyph, color}
function favicon(icon = {}) {
  const g = String(icon.glyph || 'L').replace(
      /[&<>]/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c],
    ),
    fs2 = [...g].length > 2 ? 26 : [...g].length > 1 ? 32 : 50;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${icon.color || '#1f5fbf'}"/><text x="32" y="34" font-family="Segoe UI, Arial, sans-serif" font-weight="700" font-size="${fs2}" fill="#fff" text-anchor="middle" dominant-baseline="central">${g}</text></svg>`;

  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}

function build(slug, { cdn = false, quiet = false } = {}) {
  const dir = path.join(COURSES, slug),
    src = path.join(dir, 'src');
  const meta = JSON.parse(fs.readFileSync(path.join(dir, 'course.json'), 'utf8'));
  const fill = (s) =>
    s
      .replace(/\{\{TITLE\}\}/g, meta.title)
      .replace(/\{\{H1\}\}/g, meta.h1 || meta.title)
      .replace(/\{\{SLUG\}\}/g, slug)
      .replace(/\{\{FAVICON\}\}/g, favicon(meta.icon));
  const lessons = fs
    .readdirSync(src)
    .filter((f) => /^l\d+\.js$/.test(f))
    .sort();
  let js = (meta.pre || [])
    .map((f) => fs.readFileSync(path.join(dir, f), 'utf8').replace(/^if \(typeof module.*$/gm, ''))
    .join('\n');

  js += fs.readFileSync(path.join(ROOT, 'shell', 'common.js'), 'utf8');
  for (const f of fs
    .readdirSync(path.join(ROOT, 'shell'))
    .filter((f) => f.endsWith('.js') && f !== 'common.js' && f !== 'tail.js')
    .sort())
    js += fs.readFileSync(path.join(ROOT, 'shell', f), 'utf8');

  // each lesson file in its own block: its const/let names cannot clash with another lesson's
  // (course.json "shared": true keeps the old flat scope for courses whose lessons share helpers)
  for (const f of lessons) {
    const body = fs.readFileSync(path.join(src, f), 'utf8');

    js += meta.shared ? body : `{ // ${f}\n${body}\n}\n`;
  }

  js += fill(fs.readFileSync(path.join(ROOT, 'shell', 'tail.js'), 'utf8'));
  // page.html is a whole document with three markers; functions as replacements keep any $ in the code literal
  const css = fs.readFileSync(path.join(ROOT, 'shell', 'page.css'), 'utf8');
  const katex = (() =>
    cdn
      ? KATEX_CDN +
        '\n<script>' +
        fs
          .readFileSync(MINISEARCH, 'utf8')
          .replace(/\/\/# sourceMappingURL.*$/m, '')
          .replace(/<\/script/gi, '<\\/script') +
        '</script>'
      : KATEX_LOCAL + '\n<script src="/vendor/minisearch.js"></script>')();
  const html = fill(fs.readFileSync(path.join(ROOT, 'shell', 'page.html'), 'utf8'))
    .replace('<!-- STYLE -->', () => '<style>\n' + css + '</style>')
    .replace('<!-- KATEX -->', () => katex)
    .replace('<!-- SCRIPT -->', () => '<script>\n' + js + '\n</script>');
  const out = path.join(dir, 'dist');

  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'script.js'), js);
  fs.writeFileSync(path.join(out, 'index.html'), html);
  cp.execFileSync(process.execPath, ['--check', path.join(out, 'script.js')], { stdio: 'pipe' });
  if (!quiet)
    console.log(
      `${slug}: ${(html.length / 1024).toFixed(0)} KB, ${lessons.length} lesson files, KaTeX ${cdn ? 'CDN' : 'local'}`,
    );
  return path.join(out, 'index.html');
}

module.exports = { build, favicon, ROOT };

if (require.main === module) {
  const slug = process.argv[2];

  if (!slug) {
    console.log('Usage: node tools/build.js <slug> [--cdn]');
    process.exit(1);
  }

  try {
    build(slug, { cdn: process.argv.includes('--cdn') });
  } catch (e) {
    console.log('BUILD FAILED\n' + (e.stderr ? e.stderr.toString() : e.message));
    process.exit(1);
  }
}
