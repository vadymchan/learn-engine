# Picture blocks

Lessons import everything below from `learn`: `import { plane, sliderHTML } from 'learn'`. Helpers
live in `blocks/common.js`, their CSS in `page/page.css`. A block written inside one course and
needed by a second one moves to `blocks/` and is exported from `blocks/index.js`, never copied.

## Helpers in `blocks/common.js`

| Helper                                                | What it draws                                                                                                                      |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `tape(text, pat, i, st, o)`                           | index row, text row, marker at offset `i`; `st[q]` = `ok`/`bad`/`todo`; `o.hit`, `o.rd`, `o.cur`, `o.ghost` (dashed next position) |
| `bitsHTML(v, m, o)`                                   | row of bits with their numbers, `o.top`, `o.car`                                                                                   |
| `stepperHTML(id)` + `bindStepper(id, st, max, draw)`  | Back / Step / Reset / range; `draw()` after every step; returns `set`, call `bindStepper(...)(0)` to draw the first state          |
| `chipsBind(sel, onPick)`                              | preset buttons (`.chips`), one active                                                                                              |
| `lineChart(cv, o)`, `barChart(cv, o)`, `swatches(ss)` | canvas charts, redrawn on theme change via `redraw`                                                                                |
| `quizBind(sel, scoreSel, items)`                      | quiz `{q, o, a, e}`, verdict in words, progress dots (see `template/src/l99.js`)                                                   |
| `fmt`, `mm`, `sp`, `esc`, `vis`, `clean`              | rounded numbers with a real minus sign, LaTeX numbers, thousand spaces, HTML escape, visible space `·`, input cleanup              |
| `$`, `$$`, `css(name)`                                | query, query all, CSS variable                                                                                                     |

## CSS blocks in `page/page.css` (markup in lesson HTML)

| Class                                          | Meaning                                                        |
| ---------------------------------------------- | -------------------------------------------------------------- |
| `.idea`, `.rem`, `.ref`                        | main idea, remember, link to source (made by the shell)        |
| `.fig`                                         | framed picture area                                            |
| `.lgd`                                         | terms under a picture: pairs `<b>term</b><span>meaning</span>` |
| `.say`                                         | text state after a step                                        |
| `.verdict`, `.why`, `.dot`                     | yes/no badge, reason with counted dots                         |
| `.kinds` / `.kind` / `.card`, `.two`           | cards side by side; right/wrong pair                           |
| `.pm`                                          | pros / cons columns                                            |
| `.ladder`, `.lrow`                             | trial steps one per row with ✓ / ✗ verdict                     |
| `.shbars`, `.shb`                              | labelled bars, label next to the bar, winner marked            |
| `.szrow`, `.szbar`, `.stack`, `.amd`           | size comparison bars, 100% stacked bar, Amdahl bars            |
| `.flow`, `.chain`, `.pool`, `.tasks`, `.lanes` | process flow, queue -> threads, task grid, thread lanes        |
| `.cmap`                                        | clickable map of functions opening code                        |
| `pre.code` with `codeLines(lines)`             | code; text after ` #` is a muted comment                       |
| `.tl`, `.tblwrap`, `details`                   | table (collapsible for raw numbers)                            |
| `.prog`                                        | progress dots                                                  |
| `.tag.req`, `.tag.own`                         | given requirement vs own decision                              |

## Plane and animation (`blocks/plane.js`, 3Blue1Brown style)

| Helper                                                                               | What it does                                                                                                                                                                                         |
| ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `plane(canvas, {h, unit, center, snap, magnet, grid, ghost})` -> `P`                 | coordinate plane; `P.M` is a 2x2 matrix (columns `[ix, iy, jx, jy]`) that carries the grid, faint plain grid behind it                                                                               |
| `P.scene = () => [...]`                                                              | items in world units: `arrow` (`a`, `b`, `lab`, `mid`), `line`, `poly`, `dot`, `circle`, `text`; `c` colour, `o` opacity, `dash`                                                                     |
| `P.handles`, `P.onDrag(id, [x, y])`                                                  | draggable rings; moves freely, sticks to a grid line of step `snap` (0.5) within `magnet` px (9) per coordinate; `magnet: 1e9` gives a hard snap                                                     |
| `timelineHTML(id, label)` + `bindTimeline(id, (eased, raw) => ..., {ms, start})`     | Play / Pause and a scrubber for one transition; never starts by itself                                                                                                                               |
| `tween(ms, onT, done)`                                                               | smooth step for a step button                                                                                                                                                                        |
| `sliderHTML(id, label, min, max, step, value)` + `bindSlider(id, label, fn)`         | slider with its value shown next to it                                                                                                                                                               |
| `matHTML(M)`, `vecHTML(v, cls)`, `pt(v)`, `nf`, `np`                                 | 2x2 matrix with green î and red ĵ columns, column vector, "(x; y)", number, number in parentheses if negative                                                                                        |
| `tx(tex)`, `tn`, `tnp`, `tpt`, `tc(cls, tex)`, `tmat(M)`, `tvec(v, cls)`, `TI`, `TJ` | inline KaTeX for changing text: number, negative in parentheses, point, coloured part, matrix and vector with coloured columns, î and ĵ. Write TeX in `String.raw` or with `\\` in template literals |
| `mul2`, `mm2`, `det2`, `rot2`, `vlerp`, `vadd`, `vsc`, `vdot`, `vlen`, `ease`        | 2D maths                                                                                                                                                                                             |

Colours: `--ivec` (î, green), `--jvec` (ĵ, red), `--vvec` (the vector, purple); classes `ci`, `cj`,
`cv` colour text the same way. Draw with `PC()` colours so both themes work; give the lesson a
`redraw` that calls `P.draw()`.

`blocks/space3d.js` is a small 3D scene on a 2D canvas: y up, right-handed, drag to turn the view, 3x3 matrices as columns `[î, ĵ, k̂]`.
