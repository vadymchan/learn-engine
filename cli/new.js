// Creates courses/<slug>/ from template/.
// Usage: node cli/learn.js new <slug> "<title>" [area: university|work|self]
const fs = require('fs'),
  path = require('path');
const { CONTENT: ROOT, COURSES, PORT } = require('./paths.js');
const [slug, title, area = 'self'] = process.argv.slice(2);

if (!slug || !title || !/^[a-z0-9-]+$/.test(slug)) {
  console.log(
    'Usage: node cli/learn.js new <slug> "<title>" [university|work|self]  (slug: a-z, 0-9, -)',
  );
  process.exit(1);
}

const dst = path.join(COURSES, slug);

if (fs.existsSync(dst)) {
  console.log('exists: ' + dst);
  process.exit(1);
}

const copy = (s, d) => {
  fs.mkdirSync(d, { recursive: true });

  for (const f of fs.readdirSync(s)) {
    const a = path.join(s, f),
      b = path.join(d, f);

    fs.statSync(a).isDirectory()
      ? copy(a, b)
      : fs.writeFileSync(
          b,
          fs
            .readFileSync(a, 'utf8')
            .replace(/\{\{TITLE\}\}/g, title.replace(/"/g, '\\"'))
            .replace(/\{\{AREA\}\}/g, area),
        );
  }
};

copy(path.join(__dirname, '..', 'template'), dst);

// a course repo ignores what the engine generates; an existing .gitignore only gets the missing lines
const IGNORE = ['courses/*/dist/', 'shots/', '.server.log', '.env'];
const gi = path.join(ROOT, '.gitignore');
const have = fs.existsSync(gi) ? fs.readFileSync(gi, 'utf8').split(/\r?\n/) : [];
const add = IGNORE.filter((l) => !have.includes(l));

if (add.length && ROOT !== path.resolve(__dirname, '..'))
  fs.appendFileSync(gi, (have.length && have.at(-1) !== '' ? '\n' : '') + add.join('\n') + '\n');
console.log(
  'created ' + path.relative(ROOT, dst) + '; open http://localhost:' + PORT + '/c/' + slug + '/',
);
