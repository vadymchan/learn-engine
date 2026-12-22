// One Learn server per machine, started detached so it outlives the shell that started it.
// Usage: node cli/learn.js server [start | stop | status | restart] [port]   (default: start; port: LEARN_PORT or 4321)
// start   - does nothing if a Learn server already answers on the port, else starts one
// stop    - stops the Learn server on the port (asks it for its pid first)
// status  - prints whether it runs, its pid and URL
const http = require('http'),
  fs = require('fs'),
  path = require('path'),
  { spawn } = require('child_process');
const { ENGINE: ROOT, CONTENT, PORT: DEFAULT_PORT } = require('./paths.js');
const cmd = process.argv[2] || 'start';
const PORT = +process.argv[3] || DEFAULT_PORT;
const URL = `http://localhost:${PORT}/`;
const LOG = path.join(CONTENT, '.server.log');

// asks the port who is there: {pid} for a Learn server, 'other' for anything else, null for nobody
function probe() {
  return new Promise((done) => {
    const req = http.get(`${URL}__learn`, { timeout: 1500 }, (res) => {
      let b = '';

      res.on('data', (c) => (b += c));
      res.on('end', () => {
        try {
          const j = JSON.parse(b);

          done(j.pid ? j : 'other');
        } catch (e) {
          done('other');
        }
      });
    });

    req.on('timeout', () => {
      req.destroy();
      done(null);
    });
    req.on('error', () => done(null));
  });
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// a Learn server of another course folder on this port: never reuse or stop it
const foreign = (p) =>
  p && p !== 'other' && p.root && path.resolve(p.root).toLowerCase() !== CONTENT.toLowerCase();

function refuse(p) {
  console.log(
    `port ${PORT} is used by the Learn server of another folder: ${p.root} (pid ${p.pid}).\n` +
      'Give this folder its own port: LEARN_PORT=<port> in .env next to courses/, or server start <port>.',
  );
  process.exit(1);
}

async function start() {
  const p = await probe();

  if (foreign(p)) refuse(p);
  if (p && p !== 'other') return console.log(`already running: ${URL} (pid ${p.pid})`);

  if (p === 'other') {
    console.log(`port ${PORT} is taken by another program`);
    process.exit(1);
  }

  const out = fs.openSync(LOG, 'a');
  const child = spawn(process.execPath, [path.join(ROOT, 'cli', 'serve.js'), String(PORT)], {
    cwd: ROOT,
    detached: true,
    stdio: ['ignore', out, out],
    windowsHide: true,
  });

  child.unref();

  for (let i = 0; i < 20; i++) {
    await wait(250);
    const q = await probe();

    if (q && q !== 'other') return console.log(`started: ${URL} (pid ${q.pid}, log .server.log)`);
  }

  console.log('did not answer in 5 s, see .server.log');
  process.exit(1);
}

async function stop() {
  const p = await probe();

  if (!p) return console.log('not running');
  if (foreign(p)) refuse(p);

  if (p === 'other') {
    console.log(`port ${PORT} is taken by another program, not touching it`);
    process.exit(1);
  }

  process.kill(p.pid);

  for (let i = 0; i < 20; i++) {
    await wait(150);
    if (!(await probe())) return console.log(`stopped (pid ${p.pid})`);
  }

  console.log(`pid ${p.pid} still answers`);
  process.exit(1);
}

async function status() {
  const p = await probe();

  console.log(
    !p
      ? 'not running'
      : p === 'other'
        ? `port ${PORT} is taken by another program`
        : foreign(p)
          ? `port ${PORT} is used by the Learn server of another folder: ${p.root} (pid ${p.pid})`
          : `running: ${URL} (pid ${p.pid})`,
  );
}

(
  ({
    start,
    stop,
    status,
    restart: async () => {
      await stop();
      await start();
    },
  })[cmd] ||
  (() => {
    console.log('usage: node cli/learn.js server [start|stop|status|restart] [port]');
    process.exit(1);
  })
)();
