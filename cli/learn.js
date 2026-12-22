#!/usr/bin/env node
// One entry for every command: node engine/cli/learn.js <command> [args]
const path = require('path');
const { PORT } = require('./paths.js');
const { spawnSync } = require('child_process');

const COMMANDS = {
  new: ['new.js', '<slug> "<title>" [area]', 'new course from the template'],
  server: [
    'server.js',
    '[start|stop|status|restart] [port]',
    `one detached local server, here on port ${PORT}`,
  ],
  build: [
    'build.js',
    '<slug> [--cdn]',
    'build courses/<slug>/dist/index.html; --cdn: standalone file',
  ],
  test: [
    'test.js',
    '<slug> [1,3]',
    'jsdom: every formula renders, every control is clicked and typed into',
  ],
  shoot: [
    'shoot.js',
    '<slug> [1,3] [--no-png]',
    'real Chrome at 1280 and 390 px: screenshots and a layout report',
  ],
  serve: ['serve.js', '[port]', 'run the server in this terminal (server starts it detached)'],
};
const [cmd, ...args] = process.argv.slice(2);

if (!COMMANDS[cmd]) {
  console.log('Usage: node engine/cli/learn.js <command> [args]\n');
  for (const [name, [, a, d]] of Object.entries(COMMANDS))
    console.log(`  ${(name + ' ' + a).padEnd(46)} ${d}`);
  process.exit(cmd && !['help', '--help', '-h'].includes(cmd) ? 1 : 0);
}

const r = spawnSync(process.execPath, [path.join(__dirname, COMMANDS[cmd][0]), ...args], {
  stdio: 'inherit',
});

process.exit(r.status ?? 1);
