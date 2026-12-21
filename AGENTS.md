# Instructions for coding agents

This repo is the engine. Courses live in a separate content repo that has this engine as a
submodule at `engine/`:

```
my-courses/
├── engine/      this repo
├── courses/     one folder per course
└── shots/       screenshots from `learn shoot` (ignored)
```

To write or change a course, read in this order:

1. [docs/authoring.md](docs/authoring.md): the workflow, from sources to hand-over.
2. [docs/style.md](docs/style.md): how a lesson explains things.
3. [docs/blocks.md](docs/blocks.md): the picture blocks and helpers you build lessons from.

Rules for changes to the engine itself:

- The engine knows nothing about a person: no names, emails, local paths, employers, course names.
- Commits format and lint the staged files on their own (`.githooks/`, turned on by `npm install`);
  never bypass them with `--no-verify`.
- `npm run lint`, `npm run typecheck` and `npm run format:check` pass (`npm run format` fixes
  formatting).
- Everything a lesson may use is exported from `blocks/index.js` (the `learn` import). A new block
  is exported there and documented in `docs/blocks.md`.
- Run `node cli/learn.js test <slug>` and `node cli/learn.js shoot <slug>` on at least one course
  after any change to `blocks/`, `runtime/`, `page/` or `cli/`.
- A new key or UI element follows the "Shell UI" section of `docs/style.md`.
