// Where the engine lives and where the courses live.
// ENGINE: this repo (blocks/, runtime/, cli/, node_modules/).
// CONTENT: the folder with courses/ and shots/. LEARN_CONTENT overrides it; otherwise the engine
// folder itself when it has courses/, else its parent (engine used as a submodule at <content>/engine).
const fs = require('fs'),
  path = require('path');
const ENGINE = path.resolve(__dirname, '..');
const CONTENT = process.env.LEARN_CONTENT
  ? path.resolve(process.env.LEARN_CONTENT)
  : fs.existsSync(path.join(ENGINE, 'courses'))
    ? ENGINE
    : path.dirname(ENGINE);

module.exports = { ENGINE, CONTENT, COURSES: path.join(CONTENT, 'courses') };
