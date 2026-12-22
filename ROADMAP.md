# Roadmap

## 0.1

- Engine split from a private course repo, used as a submodule.
- Authoring docs and agent instructions.
- CI: secret scan (gitleaks), ESLint, Prettier check, tests on a course from the template.

## 0.2

- Folders by role: `blocks/`, `runtime/`, `page/`, `home/`, `cli/`, `template/`.
- One entry for every command: `node engine/cli/learn.js <command>`.
- TypeScript checks the JS (`checkJs`), in CI.

## 0.3

- Lessons and the engine are ES modules; esbuild bundles a course into one script.
- A lesson imports what it uses from `learn`; shared course data is a module, not a global.
- Tests and the search index read the course through `window.Learn`.

## 0.4

- Settings in `.env` next to `courses/`: `LEARN_PORT` for the server port (`.env.example`).
- LF line endings in every clone (`.gitattributes`).

## 0.5 (now)

- The first picture of a stepper is drawn on open (template, README); `test` reports a picture still empty before any click.
- `server` never reuses or stops the server of another course folder on the same port.
- `new` writes the course repo's `.gitignore`.
- KaTeX 0.19, jsdom 29, no audit warnings; the standalone file loads the installed KaTeX version from a CDN.
- README: requirements, pinning a release, updating, cloning.

## Next

- Screenshots and a short GIF in the README.
- A demo course on a neutral topic, published on GitHub Pages.
- Start a course repo with one command (template repo or `npx`).
- Polished docs: a full example lesson for every block.
- GitHub Releases, semantic versions, CHANGELOG.
