// Where the engine lives, where the courses live, and the port.
// ENGINE: this repo (blocks/, runtime/, cli/, node_modules/).
// CONTENT: the folder with courses/ and shots/. LEARN_CONTENT overrides it; otherwise the engine
// folder itself when it has courses/, else its parent (engine used as a submodule at <content>/engine).
// <content>/.env sets LEARN_* variables (see .env.example); a variable already set in the shell wins.
const fs = require('fs'),
  path = require('path');
const ENGINE = path.resolve(__dirname, '..');
const CONTENT = process.env.LEARN_CONTENT
  ? path.resolve(process.env.LEARN_CONTENT)
  : fs.existsSync(path.join(ENGINE, 'courses'))
    ? ENGINE
    : path.dirname(ENGINE);

// KEY=value lines; # comments, blank lines and optional quotes; only LEARN_* names are read
function loadEnv(file) {
  if (!fs.existsSync(file)) return;

  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = /^\s*(LEARN_[A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);

    if (m && process.env[m[1]] === undefined)
      process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
}

loadEnv(path.join(CONTENT, '.env'));
// the one place the default port is written; docs point to README "Settings"
const DEFAULT_PORT = 4321;
const PORT = +process.env.LEARN_PORT || DEFAULT_PORT;

module.exports = { ENGINE, CONTENT, COURSES: path.join(CONTENT, 'courses'), PORT };
