# Instructions for coding agents

This repo is the engine. Courses live in a separate content repo that has this engine as a
submodule at `engine/`:

```
my-courses/
├── engine/      this repo
├── courses/     one folder per course
└── shots/       screenshots from tools/shoot.js (ignored)
```

To write or change a course, read in this order:

1. [docs/authoring.md](docs/authoring.md): the workflow, from sources to hand-over.
2. [docs/style.md](docs/style.md): how a lesson explains things.
3. [docs/blocks.md](docs/blocks.md): the picture blocks and helpers you build lessons from.

Rules for changes to the engine itself:

- The engine knows nothing about a person: no names, emails, local paths, employers, course names.
- Commits format and lint the staged files on their own (`.githooks/`, turned on by `npm install`);
  never bypass them with `--no-verify`.
- `npm run lint` and `npm run format:check` pass (`npm run format` fixes formatting). A name declared at the top of a `shell/` file is a global for lessons;
  `eslint.config.js` collects those names, so a typo is still an error.
- Run `node tools/test_dom.js <slug>` and `node tools/shoot.js <slug>` on at least one course
  after any change to `shell/` or `tools/`.
- A new key or UI element follows the "Shell UI" section of `docs/style.md`.
