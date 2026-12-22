// Builds one course into courses/<slug>/dist/index.html: one page with the lessons, the runtime
// and the CSS inside, so the file works on its own.
// Usage: node cli/learn.js build <slug> [--cdn]   (--cdn: KaTeX and MiniSearch from a CDN)
const fs = require('fs'),
  path = require('path');
const esbuild = require('esbuild');
const { ENGINE, COURSES } = require('./paths.js');

const KATEX_LOCAL =
  '<link rel="stylesheet" href="/vendor/katex/katex.min.css">\n<script src="/vendor/katex/katex.min.js"></script>\n<script src="/vendor/katex/contrib/auto-render.min.js"></script>';
// the CDN copy matches the installed version, so the standalone file renders like localhost
const KATEX_VER = require('katex/package.json').version;
const KATEX_CDN = ['katex.min.css', 'katex.min.js', 'contrib/auto-render.min.js']
  .map((f) => `https://cdn.jsdelivr.net/npm/katex@${KATEX_VER}/dist/${f}`)
  .map((u) =>
    u.endsWith('.css') ? `<link rel="stylesheet" href="${u}">` : `<script src="${u}"></script>`,
  )
  .join('\n');
// course search; inlined in a standalone file, which has no server
const MINISEARCH = path.join(ENGINE, 'node_modules', 'minisearch', 'dist', 'umd', 'index.js');

// tab icon: rounded square in the course colour with a short glyph; course.json icon = {glyph, color}
function favicon(icon = {}) {
  const g = String(icon.glyph || 'L').replace(
      /[&<>]/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c],
    ),
    size = [...g].length > 2 ? 26 : [...g].length > 1 ? 32 : 50;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${icon.color || '#1f5fbf'}"/><text x="32" y="34" font-family="Segoe UI, Arial, sans-serif" font-weight="700" font-size="${size}" fill="#fff" text-anchor="middle" dominant-baseline="central">${g}</text></svg>`;

  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}

const lessonFiles = (dir) =>
  fs
    .readdirSync(path.join(dir, 'src'))
    .filter((f) => /^l\d+\.js$/.test(f))
    .sort();

// The page script: the course module first (it fills runtime/state.js with the lessons), then the
// runtime, which renders. With index: true only the lessons and the LaTeX cleaner, for search.
// 'learn' is the engine itself: the bare name is the lesson API (package.json "main"),
// 'learn/runtime/...' its own files.
function bundle(slug, { index = false } = {}) {
  const dir = path.join(COURSES, slug),
    out = path.join(dir, 'dist');
  const files = lessonFiles(dir);
  const imports = files.map((f, i) => `import l${i} from '../src/${f}';`).join('\n');
  const list = files.map((f, i) => `l${i}`).join(', ');

  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(
    path.join(out, 'course.js'),
    `${imports}\nimport { init } from 'learn/runtime/state.js';\n\ninit(${JSON.stringify(slug)}, [${list}]);\n`,
  );
  const entry = index
    ? "import './course.js';\nimport { L } from 'learn/runtime/state.js';\nimport { CourseSearch } from 'learn/runtime/search.js';\n\nwindow.Learn = { L, clean: CourseSearch.clean };\n"
    : "import './course.js';\nimport 'learn/runtime/app.js';\n";
  const res = esbuild.buildSync({
    stdin: { contents: entry, resolveDir: out, sourcefile: slug + '.js' },
    bundle: true,
    format: 'iife',
    target: 'es2022',
    write: false,
    logLevel: 'silent',
    alias: { learn: ENGINE },
  });

  return { js: res.outputFiles[0].text, lessons: files.length };
}

function build(slug, { cdn = false, quiet = false } = {}) {
  const dir = path.join(COURSES, slug);
  const meta = JSON.parse(fs.readFileSync(path.join(dir, 'course.json'), 'utf8'));
  const { js, lessons } = bundle(slug);
  const css = fs.readFileSync(path.join(ENGINE, 'page', 'page.css'), 'utf8');
  const katex = cdn
    ? KATEX_CDN +
      '\n<script>' +
      fs
        .readFileSync(MINISEARCH, 'utf8')
        .replace(/\/\/# sourceMappingURL.*$/m, '')
        .replace(/<\/script/gi, '<\\/script') +
      '</script>'
    : KATEX_LOCAL + '\n<script src="/vendor/minisearch.js"></script>';
  // page.html is a whole document with markers; functions as replacements keep any $ in the code literal
  const html = fs
    .readFileSync(path.join(ENGINE, 'page', 'page.html'), 'utf8')
    .replace(/\{\{TITLE\}\}/g, () => meta.title)
    .replace(/\{\{H1\}\}/g, () => meta.h1 || meta.title)
    .replace(/\{\{FAVICON\}\}/g, () => favicon(meta.icon))
    .replace('<!-- STYLE -->', () => '<style>\n' + css + '</style>')
    .replace('<!-- KATEX -->', () => katex)
    .replace(
      '<!-- SCRIPT -->',
      () => '<script>\n' + js.replace(/<\/script/gi, '<\\/script') + '</script>',
    );
  const out = path.join(dir, 'dist');

  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'script.js'), js);
  fs.writeFileSync(path.join(out, 'index.html'), html);
  if (!quiet)
    console.log(
      `${slug}: ${(html.length / 1024).toFixed(0)} KB, ${lessons} lesson files, KaTeX ${cdn ? 'CDN' : 'local'}`,
    );

  return path.join(out, 'index.html');
}

module.exports = { build, bundle, favicon };

if (require.main === module) {
  const slug = process.argv[2];

  if (!slug) {
    console.log('Usage: node cli/learn.js build <slug> [--cdn]');
    process.exit(1);
  }

  try {
    build(slug, { cdn: process.argv.includes('--cdn') });
  } catch (e) {
    console.log('BUILD FAILED\n' + e.message);
    process.exit(1);
  }
}
