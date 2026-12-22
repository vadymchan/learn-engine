# Writing a course

The goal of a course: the reader goes from zero to explaining the topic aloud. It complements
written theory, never replaces it.

## 1. Sources

Read what the topic rests on: docs, code, papers, lecture notes. Numbers in a course come only from
these sources, or are computed by code and checked by hand.

## 2. Plan

One line per lesson, linear from zero. Cover the topic fully. When a canonical source exists (a
video series, a textbook, a syllabus), map it chapter by chapter and show a coverage table
(source chapter -> lesson), plus the extras the reader needs. Nothing is skipped silently: cut
items are listed as out of scope. Show the plan to the reader and wait for confirmation.

## 3. Scaffold

```
node engine/cli/learn.js new <slug> "<title>" [area]
```

creates `courses/<slug>/` from `template/`. Fill `course.json`:

| Field         | Meaning                                                                                |
| ------------- | -------------------------------------------------------------------------------------- |
| `title`, `h1` | tab title and page heading                                                             |
| `area`        | group on the course list (any word; `university`, `work`, `self` have built-in labels) |
| `source`      | link or path to the main source                                                        |
| `icon`        | `{ glyph, color }` for the tab: 1-2 symbols, a colour no other course uses             |

Lessons are `src/lNN.js`, in file order. Each is an ES module whose default export is the lesson
`{ title, idea, html, remember, ref, init, redraw }` (or an array of lessons). Blocks come from
`import { ... } from 'learn'`; data and code the lessons share are modules in the course folder,
imported by relative path (`import { D } from '../data.js'`). `redraw()` runs on resize and theme
change; a lesson that sets it later calls `setRedraw(fn)`. The last lesson is the quiz (`quizBind`).

## 4. Write lessons

Follow [style.md](style.md), build from the blocks in [blocks.md](blocks.md). LaTeX goes through
`String.raw`, KaTeX delimiters are `$...$` and `$$...$$`. A block that two courses need goes into
`blocks/` and is exported from `blocks/index.js`, not copied.

## 5. Check, in this order, and fix before showing

1. Novice pass: list every term, symbol, condition and parameter of the lesson. Each one must be
   explained at or before its first use (style.md, "New terms").
2. `node engine/cli/learn.js test <slug> [1,3]`: syntax, every formula, every control clicked and
   typed into. Add hooks in `courses/<slug>/interact.js` for lesson-specific controls.
3. `node engine/cli/learn.js shoot <slug> [1,3]`: real Chrome via localhost, desktop 1280 and mobile 390. Reports text cut by its box, boxes out of the page, JS and KaTeX errors; saves
   `shots/<slug>/`.
4. Look at the screenshots of every new or changed lesson. Never claim a look that was not taken.

## 6. Hand over

```
node engine/cli/learn.js server            # one detached server per port, no-op if this folder's runs
node engine/cli/learn.js server restart    # after editing the engine's cli/
```

The course is at `http://localhost:<port>/c/<slug>/`: `LEARN_PORT` from `.env`, or 4321.

## Feedback loop

The reader names a lesson and a step, or pastes a sentence. Rework only that place, run both checks
on that lesson, look at the shot. A sentence quoted as unclear is a defect of the lesson: fix it
and look for the same defect in the rest of the lesson. A general rule goes into `style.md` in the
same change.

## Standalone file

`node engine/cli/learn.js build <slug> --cdn` builds `courses/<slug>/dist/index.html` with KaTeX from a
CDN, one file you can host anywhere. Rebuild without `--cdn` afterwards for localhost.
