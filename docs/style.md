# Course style rules

The reader is a novice who must be able to retell the topic aloud after the course. When reader
feedback turns out to be a general rule, add it here so every next course gets it.

Box names below: "main idea" is `.idea`, "remember" is `.rem` (the shell labels them in the course
language).

## Picture first

- Picture first, like an assembly manual: understood without reading. Text only names things, so
  the reader can talk about them with others.
- One short sentence of explanation, the picture after it, terms under it one per line (`.lgd`).
- A new term is shown on a picture right away, with a number example.
- No sentence the reader has to picture in their head. If it needs thinking, make it a picture.
- A calculation is never retold in words ("multiplies each input by its weight, adds them up and
  keeps only the positive part"): the reader would have to rebuild the formula. Show it worked out
  with numbers, one operation per line like column addition, then the formula. This covers the
  main idea box too.
- Showing does not mean dropping the words: the picture says the same thing as the sentence, step
  by step. Every step gets a short caption ("multiply", "add", "keep only positive") over its own
  numbers, and a condition shows both outcomes side by side (passes / stopped). A bare formula
  with no captions loses the point.

## New terms

- Every new term is explained where it first appears. "Details in lesson 10" does not replace it:
  give the short version here, the details there.
- Size the explanation by importance and difficulty:

  | Term                                  | What it gets                                                   |
  | ------------------------------------- | -------------------------------------------------------------- |
  | passing name, not needed later        | drop it, or gloss it in 2-5 plain words                        |
  | needed, simple                        | one `.lgd` line with a concrete example                        |
  | the lesson rests on it, or it is hard | its own block: plain sentence, 3-4 captioned pictures, numbers |

- Start with what it is in everyday words ("an anchor is a box template"), then how it works, then
  the official name. An abbreviation is spelled out (FPN, Feature Pyramid Network).
- Say why it exists: which problem appears without it.
- Vague verbs (mixes, processes, takes into account) hide the operation. Show the operation on
  small numbers: 4 + 5 = 9, 8 / 32 = 0.25.
- One new idea per block, in order of dependency: IoU before NMS, the rule before its threshold.
- A process is a row of captioned pictures, one per step, on the same example all the way.
- A condition is two drawn rows: the condition, the same with numbers, the outcome
  (IoU > threshold, 0.67 > 0.5, drop). Never only a sentence.
- A parameter (threshold, size, count) is shown at a good, too high and too low value, with what
  goes wrong. Its slider shows the result at once, with the comparisons that led to it.
- Only established terms. An invented or rare word is replaced with a plain phrase.

## Words

- Plain words first, the symbol in parentheses: "up to two wrong letters (k = 2)", not "for k = 2".
- Say the concrete thing, not the category: "we only know «n»", not "we look at the letters
  compared so far". Generic wording comes after the example.
- Secondary details get one line or nothing. Pre-empt the obvious "why this number?" in one
  sentence, not a recipe.
- Every formula and every symbol in running text is LaTeX: `$...$` in static HTML, `tx(...)`
  (`plane.js`) in text that changes with a picture. Only canvas labels and lesson titles stay plain.
- Definition first, its formula right under it: P line, P formula, R line, R formula. One line
  each, no extra headings or notes around it.
- A request to reorder is only a reorder: do not add text or headings with it.
- Every formula: all symbols named, every number traceable. Derive in 2-3 lines when possible;
  otherwise a number example instead of a derivation.
- No long paragraphs. Calm, plain tone, no exclamations or praise. Write in the reader's language.

## Showing a rule

- A tricky rule is a right / wrong pair: what we do, and what goes wrong otherwise.
- A result comes with its reason in one picture: all trial steps plus a "false" row.
- Step-by-step explanation stays, then a bridge "what was on the picture -> what the code does".
- Interactive where it teaches: step button, slider, click a cell; state visible after every step.
- A control sits right under the picture it changes; one animation = its own picture. Play also
  scrolls the picture into view if it is off screen (`bindTimeline` does it).
- A small example with concrete numbers (a text of 10-15 symbols) before real sizes.

## Visual consistency

- Never name a meaning by colour alone ("the blue ones"): label it on the picture. One colour = one
  meaning across a course.
- Numbers on charts say what they mean ("jump of 3 <- we take it"). Every slider shows its current
  value next to it (`sliderHTML`).
- Text labels go next to data-sized bars, never inside: a short bar cuts the text.
- Bold in running text is highlighted (orange, `--seq`); plain bold is hard to see.
- Tables of raw numbers go into a collapsible; the visible part is a chart or bars.
- No autoplay (`AUTOPLAY = false` in `shell/common.js`).

## Lesson frame

- The main idea is understood at a glance, without rereading: one sentence with one idea. Several
  ideas become a row of pictures, one per idea: picture, name, calculation with numbers.
- Main idea, body, remember, link to the written source (`ref`).
- Code: real names from the source, a comment on every line explaining each variable.
- Last lesson: a quiz on applying the idea (not recall), verdict in words; a "tell it aloud" chain
  for exams.

## Shell UI (navigation, progress, anything around the lessons)

The shell is shared by every course, so it stays clean and quiet. Before adding an element:

- Put it into a row that already exists (breadcrumbs, lesson numbers, footer buttons). A new row
  needs a reason.
- Show a state, not an explanation. "3/17" or a green number beats "3 of 17 understood". No helper
  text on buttons; the tooltip and the `?` help carry it.
- Use the existing tokens and controls: `--par` for done, `--accent` for current, footer button
  styles, `kbd`. No new colours or button kinds.
- Rare or destructive actions hide: in the `?` help or on hover. They are confirmed inline
  ("reset? yes no"), never with `confirm()`.
- Every action has a key, listed in the `?` help. A new key goes into the help in the same change.
- Check desktop 1280 and mobile 390 screenshots: one line per row, no text cut, buttons do not wrap.
- Keys come from apps people know, never invented: `/` and `Ctrl+K` search (GitHub, Slack), `?`
  help, `J` `K` next/previous item (Gmail, GitHub), `g` then a letter to go somewhere, `E` done
  (GitHub notifications), `←` `→` and `Home` `End` for lessons (slides), `Esc` closes. One action,
  one key.
- Keys work on any keyboard layout: match letters, `/`, `?` and digits by the physical key
  (`e.code`: `KeyE`, `Slash`, `Digit1`), not by the typed character.
