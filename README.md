# learn-engine

An engine for visual interactive courses that an AI coding agent writes for you. A course takes
the reader from zero to explaining a topic aloud: lessons with pictures, step-by-step
interactives, sliders, LaTeX, and a quiz at the end. Courses are plain JS files served on
localhost or built into one standalone HTML file.

The engine ships its own authoring rules ([AGENTS.md](AGENTS.md), [docs/](docs/)), so any coding
agent (Claude Code, Codex, Cursor and others) can write a course that follows them.

## Requirements

- Node.js 20 or newer.
- Google Chrome, for `shoot` (screenshots). Everything else runs without it.

## Quick start

```sh
mkdir my-courses && cd my-courses && git init
git submodule add https://github.com/vadymchan/learn-engine engine
git -C engine checkout v0.5.0      # pin a release; see Updating
npm --prefix engine install
node engine/cli/learn.js new hello "My first course"   # hello: any course name, a-z 0-9 -
node engine/cli/learn.js server    # prints the address; open /c/hello/ there
git add -A && git commit -m "first course"
```

`new` also writes a `.gitignore` for what the engine generates (`courses/*/dist/`, `shots/`,
`.server.log`, `.env`). Port taken by another course folder? See Settings.

Then ask your agent: "Read `engine/AGENTS.md` and write a course on <topic> in `courses/hello`."

## Updating and cloning

Releases: https://github.com/vadymchan/learn-engine/releases

```sh
git -C engine fetch --tags && git -C engine checkout <version> && npm --prefix engine install
git add engine && git commit -m "engine <version>"
```

A fresh clone of a course repo needs the engine too:
`git clone --recurse-submodules <repo>`, then `npm --prefix engine install`. In a clone made
without the flag: `git submodule update --init`.

## Commands

All commands go through one entry, `node engine/cli/learn.js <command>`:

| Command                                        | What it does                                                                                |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `new <slug> "<title>" [area]`                  | new course from the template                                                                |
| `server [start\|stop\|status\|restart] [port]` | one detached local server, port from Settings                                               |
| `build <slug> [--cdn]`                         | build `courses/<slug>/dist/index.html`; `--cdn` makes a standalone file                     |
| `test <slug> [1,3]`                            | jsdom check: every formula renders, every control is clicked and typed into                 |
| `shoot <slug> [1,3]`                           | real Chrome at 1280 and 390 px: screenshots plus a report of cut text and overflowing boxes |

Engine checks: `npm --prefix engine run lint` (ESLint), `run typecheck` (TypeScript over the JS),
`run format` (Prettier).

## Settings

Settings live in `.env` next to `courses/` (copy [`.env.example`](.env.example), keep `.env` out of
git):

| Variable        | Default                 | What                                                           |
| --------------- | ----------------------- | -------------------------------------------------------------- |
| `LEARN_PORT`    | `4321`                  | port of the local server; give each course folder its own      |
| `LEARN_CONTENT` | the parent of `engine/` | the folder with `courses/`; set it in the shell, not in `.env` |

A variable set in the shell wins over `.env`. A port on the command line wins over both:
`server start 4322`.

## A lesson

A lesson is an ES module that exports the lesson object. Blocks and helpers come from `learn`,
which the builder maps to this engine:

```js
import { stepperHTML, bindStepper, tape, $ } from 'learn';

const st = { s: 0 };

export default {
  title: 'First lesson',
  idea: 'One sentence: what the reader takes away.',
  html: `<div class="fig" id="l1-fig"></div>${stepperHTML('l1')}`,
  remember: ['The first thing to remember.'],
  init() {
    // step st.s from 0 to 8: the pattern slides along the text
    bindStepper(
      'l1',
      st,
      () => 8,
      () => {
        $('#l1-fig').innerHTML = tape('abracadabra', 'cad', st.s, []);
      },
    )(0);
  },
};
```

esbuild bundles the lessons, the course's own modules and the engine into one script.

## What a course page has

- Breadcrumbs, lesson row with progress, search over lessons, terms and questions (`/` or `Ctrl+K`).
- Keyboard: `←` `→` lessons, `E` mark a lesson understood, `?` all keys. Keys work on any layout.
- Light and dark theme, desktop and mobile layout.
- Progress stays in the browser (`localStorage`).

The interface is in English. Lessons can be written in any language.

## Layout

| Path        | What                                                                   |
| ----------- | ---------------------------------------------------------------------- |
| `blocks/`   | what lessons import from `learn`: helpers, charts, the plane, 3D scene |
| `runtime/`  | the page itself: router, progress, keys, search                        |
| `page/`     | `page.html` and `page.css`, the page every course shares               |
| `home/`     | the course list on `/`                                                 |
| `cli/`      | the `learn` command: server, builder, scaffolder, tests                |
| `template/` | the files a new course starts from                                     |
| `docs/`     | how to write a course                                                  |

## Contributing

`npm install` turns on the git hooks in `.githooks/`: every commit formats the staged files with
Prettier and lints them with ESLint. A clone that has its own hooks in `.git/hooks` keeps them:
the shared hooks call them after their own work.

CI scans the history for secrets (gitleaks), runs ESLint, the TypeScript check, the Prettier check and the tests on a course made from the template.

To work on the engine alone, keep test courses inside it: `LEARN_CONTENT=. node cli/learn.js new sample "Sample"` (`courses/` is ignored here).

## License

[MIT](LICENSE)
