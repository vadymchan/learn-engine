# learn-engine

An engine for visual interactive courses that an AI coding agent writes for you. A course takes
the reader from zero to explaining a topic aloud: lessons with pictures, step-by-step
interactives, sliders, LaTeX, and a quiz at the end. Courses are plain JS files served on
localhost or built into one standalone HTML file.

The engine ships its own authoring rules ([AGENTS.md](AGENTS.md), [docs/](docs/)), so any coding
agent (Claude Code, Codex, Cursor and others) can write a course that follows them.

## Quick start

```sh
mkdir my-courses && cd my-courses && git init
git submodule add https://github.com/vadymchan/learn-engine engine
npm --prefix engine install
node engine/tools/new.js hello "My first course"
node engine/tools/server.js        # http://localhost:4321/c/hello/
```

Then ask your agent: "Read `engine/AGENTS.md` and write a course on <topic> in `courses/hello`."

Update the engine with `git submodule update --remote engine`.

## Commands

| Command                                                      | What it does                                                                                |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| `node engine/tools/new.js <slug> "<title>" [area]`           | new course from the template                                                                |
| `node engine/tools/server.js [start\|stop\|status\|restart]` | one detached local server on port 4321                                                      |
| `node engine/tools/build.js <slug> [--cdn]`                  | build `courses/<slug>/dist/index.html`; `--cdn` makes a standalone file                     |
| `node engine/tools/test_dom.js <slug> [1,3]`                 | jsdom check: every formula renders, every control is clicked and typed into                 |
| `npm --prefix engine run lint`                               | ESLint on the engine                                                                        |
| `npm --prefix engine run format`                             | Prettier: format the engine (`format:check` only reports)                                   |
| `node engine/tools/shoot.js <slug> [1,3]`                    | real Chrome at 1280 and 390 px: screenshots plus a report of cut text and overflowing boxes |

## What a course page has

- Breadcrumbs, lesson row with progress, search over lessons, terms and questions (`/` or `Ctrl+K`).
- Keyboard: `←` `→` lessons, `E` mark a lesson understood, `?` all keys. Keys work on any layout.
- Light and dark theme, desktop and mobile layout.
- Progress stays in the browser (`localStorage`).

The UI labels are in Ukrainian for now; English UI is on the [roadmap](ROADMAP.md).

## Layout

| Path     | What                                                                                                  |
| -------- | ----------------------------------------------------------------------------------------------------- |
| `shell/` | the page shared by every course: `page.html` and `page.css`, helpers and picture blocks, router, quiz |
| `tools/` | server, course list page (`home.html`, `home.css`, `home-client.js`), builder, scaffolder, tests      |
| `docs/`  | how to write a course                                                                                 |

`LEARN_CONTENT` points the engine at another content folder; by default it uses the parent of
`engine/`.

## Contributing

`npm install` turns on the git hooks in `.githooks/`: every commit formats the staged files with
Prettier and lints them with ESLint. A clone that has its own hooks in `.git/hooks` keeps them:
the shared hooks call them after their own work.

CI scans the history for secrets (gitleaks), runs ESLint, the Prettier check and the tests on a course made from the template.

To work on the engine alone, keep test courses inside it: `LEARN_CONTENT=. node tools/new.js sample "Sample"` (`courses/` is ignored here).

## License

[MIT](LICENSE)
