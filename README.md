# Two-Side PLL Trainer

Practise **two-side recognition** of the PLL step in CFOP. You see a 3D cube with the
bottom two layers solved and the top face yellow, from the front-right, so only two side
faces of the last layer are visible. Pick the PLL case you think it is.

Plain HTML/CSS/JS, no runtime dependencies, no build step. The cube is drawn with CSS 3D
transforms from a small sticker-level cube simulator.

## How to use

The switch at the top has three modes: **Practice** (the quiz below), **Learn** (the decision
tree) and **Game** (all the cases, a few at a time).

1. Look at the cube and pick the matching case from the buttons.
2. Correct: it turns green. Wrong: your pick turns red and the right answer green. Either
   way you see the algorithm, a top-down diagram of the case with arrows showing where the
   algorithm moves each piece, and the decision tree's reasoning in the guide's shorthand,
   one line each: the steps that lead to the right case (*Why it's R: lights + 2-bar ›
   inside bar & 4 colours*), and for a wrong pick the path towards your pick, with ✗ at the
   step that rules it out (and what this cube shows instead), then the rest of your pick's
   path greyed out. Press **Next** for the next case. Don't know it? **Skip** counts
   as wrong and shows the answer the same way.
3. **☰** opens the stats (per-case count, accuracy, average time) and the number of answer
   choices (4 / 6 / 9 / all 21). Fewer choices makes it easier; "All 21" is the real thing.
   The top colour can be fixed (yellow, white, …; the bottom is its opposite) or random per
   question.

**Learn** is for learning how to recognise each case. You answer questions about what you
see (headlights, bars, opposite colours, …) one step at a time. Switching to it keeps the
cube on screen, so it also helps you identify a Practice or Game case you're stuck on (an
unanswered question then counts as wrong, like **Skip**); switching back starts a new
question.
A wrong answer turns red and you try again. The steps you got right are listed above the
current question. The last step names the case and shows its algorithm. This mode doesn't
change the stats. Below the cube, **The whole decision tree** opens the full tree for
browsing (expand branches one by one, or all at once). The steps you've taken in the
current round are highlighted in it. Its cases are underlined: hover one (or tap it on a
touch screen) to see its algorithm.
4. **◐** toggles light/dark. By default it follows the system setting.

**Game** teaches all the cases a few at a time, in nine stages built on the recognition guide
(below). What you learn to recognise is a case from one angle, and the guide files those under
its nine patterns: U shows a bar of 3 from two angles and headlights on both sides from the
other two. So each stage brings in new cases and usually the guide's next pattern, in the
guide's order, and a case comes up from every angle whose pattern has been reached:

| Stage | New cases | New patterns (the guide's cards) |
| --- | --- | --- |
| 1 | U, J, F | 1: bar of 3 |
| 2 | H, Z (and U from new angles) | 2: headlights on both sides |
| 3 | T, R | 3: headlights and a bar of 2 |
| 4 | A, Ga/Gc | – |
| 5 | Gb/Gd | 4: headlights, no bar |
| 6 | N | 5: two bars of 2 |
| 7 | V | 6: one bar of 2, at an outer corner |
| 8 | Y | 7: one bar of 2, at the front corner |
| 9 | E | 8: bookends; 9: none of these |

Every stage has a new case: V and Y also show two bars of 2, but wait for the single bar, and
the last two patterns come together. Each stage starts with its new rules, as the guide's
cards with an example cube each; **Start** begins it. Each case and angle that is new comes up
twice, mixed with as many from earlier stages, in random order; a wrong guess comes up three more times, a skip once more (the
count of questions left goes up). Answer them all to clear the stage, which unlocks the next
one: until then the later stages are locked (🔒). The stage list lets you replay any stage
you've unlocked, **Reset game progress** in **☰** starts the game over (after a confirmation), and **Unlock all stages** in **☰** unlocks the rest at once (after a
confirmation, as they can't be locked again). After the last stage the game starts over.
Progress is saved, also within a stage. The game asks its own cases (not the **Quizzed
cases**) and doesn't change the stats or the score; the other settings apply as in Practice.

Every question is randomised: the case, the AUF (the U-turn offset of the top layer) and
which colour sits in front (and the top colour, if set to random). The same case therefore
shows different colours each time.

**Merge mirrors** (on by default) treats a case and its mirror image as one answer:
Aa/Ab → A, Ja/Jb → J, Na/Nb → N, Ra/Rb → R, Ua/Ub → U. The G perms are the exception, since
Ga and Gb are not mirrors of each other: they become Ga/Gc and Gb/Gd. This changes the
answer buttons and the decision tree: its leaves name the merged answers, and questions that
only told a case from its mirror are left out. Feedback still names the exact case and its
algorithm, and stats stay per case. Switching it resets the stats and selects all cases
again (after a confirmation).

**Pattern-first decision tree** (on by default) follows
[Mark49152's two-sided PLL recognition guide](https://cubing.pt/wp-content/uploads/2017/03/pll2side-20140531.pdf).
The first question asks which of nine patterns you see first, looking for them in this
order: a bar of 3 (a whole side one colour), headlights (both corners of a side the same
colour), bars of 2 (two neighbouring stickers of one colour), bookends (the far left and far
right stickers match). The second question names the case, so with **Merge mirrors** every
case takes exactly two questions. Without it, a last question tells a case from its mirror,
mostly by which side the headlights or a bar are on. Colours are compared as on a solved cube:
*opposite* colours sit on opposite faces (white/yellow, red/orange, green/blue), *adjacent*
colours are any other two different ones. Turned off, the tree starts from the corners
instead (headlights, then corners of opposite colours) and takes up to five questions.
The answers and stats don't depend on the tree.

**Recognition guide** (at the bottom of the page, in every mode) lays the pattern-first tree
out on one page, in the style of
[KianOladive's PLL Recognition Trainer](https://kianoladive.github.io/pll-recognition/):
the terms, then a card per pattern with a row per rule. Patterns and rules are drawn as a
strip of the six stickers you see, and every rule shows its case on a cube that fits it.
Closing the guide on an unanswered Practice or Game question starts a new one.

**Algorithm explorer** (at the bottom of the page, in every mode) lists all 21 cases, each
with a top-down diagram and its algorithm. Closing it on an unanswered Practice or Game
question starts a new one.

Wherever an algorithm is shown (feedback, the tree's tooltips, the explorer) its common
patterns are marked, the way they are usually written down: the named triggers — sexy move
`(R U R' U')`, reverse sexy move `(U R U' R')` and sledgehammer `(R' F R F')` — and repeated
blocks such as `(U M2) (U M2)` are put in parentheses, each kind tinted in its own colour, and
a set-up move is underlined together with the later move that undoes it (`x … x'`,
`D … D'`, `F' … F`). R, U and M turns are the algorithms' working turns and never count as
set-ups. The moves themselves are unchanged. The explorer starts with a key to the colours.

**Gray first two layers** (off by default) draws everything below the top layer gray, so
only the last layer shows colours.

The answer time is always tracked per case in the stats; **Show timer** (off by default) also
shows a clock under the cube that counts up during each Practice or Game question.

Practice questions are scheduled with spaced repetition (Leitner boxes): a correct answer moves
a case up a box (due again after 2 min, 10 min, 1 day, 3 days, 7 days, 21 days), a wrong answer sends
it back to the start. Cases that are due come first, weighted towards the ones you struggle
with; when none is due, any case may come up.

Misses are also tracked per **angle**: which two of the case's sides you see (set by the AUF
together with the colour in front). A case comes up more often from the angles you miss or
are slow on. H and the N perms look the same from every angle, and E and Z look the same from
opposite angles, so those angles count as one.

**Mix-ups** shape the buttons when fewer than all answers are shown: each time you pick T for
an R, R and T are more likely to be offered together, whichever of the two is on screen. Each
time you then answer the case right while that answer is among the buttons, the mix-up counts
back down, so pairs you have learnt to tell apart stop being forced together.

It is an installable web app (PWA): once loaded it works offline, and "Add to Home screen" /
"Install" puts it on a phone or desktop. Online, the latest version is always used.

Everything (settings, stats) is stored in your browser's `localStorage`; nothing leaves the
device.

## Develop

```sh
npm start        # serves ./public on http://localhost:8000 (needs python3)
npm test         # node's built-in test runner, Node 20+
```

Any static file server works, e.g. `npx serve public`.

Layout:

| Path | Purpose |
| --- | --- |
| `public/js/cube.js` | cube simulator: moves, slices, rotations, colour scheme |
| `public/js/pll.js` | the 21 cases as algorithms + question state generation |
| `public/js/quiz.js` | picks the case, its angle and which answer buttons to offer; records answers in the stats (per case, per angle, mix-ups, Leitner box) |
| `public/js/tree.js` | the two recognition decision trees (pattern-first, corner-first), as questions with predicates on the visible stickers; the pattern-first one also carries the guide's sticker strips |
| `public/js/guide.js` | the recognition guide: the pattern-first tree as cards, with an example cube found for every rule (also a game stage's new rules) |
| `public/js/game.js` | Game mode: the stages, the looks (case and angle) each brings in with their rules from the guide, and a stage's deck of questions |
| `public/js/alg.js` | finds triggers, repeats and set-up/undo pairs in an algorithm and renders it marked up |
| `public/js/explorer.js` | the algorithm explorer: every case with its diagram and algorithm |
| `public/js/tip.js` | tooltips for `data-tip` elements (hover, focus, tap) |
| `public/js/render.js` | draws stickers as CSS 3D elements |
| `public/js/store.js` | `localStorage` persistence |
| `public/js/app.js` | UI wiring |
| `public/sw.js`, `public/manifest.webmanifest` | offline cache and install metadata (add new files to `SHELL` in `sw.js`; a test checks) |
| `scripts/icons.mjs` | regenerates `public/icons/` (`node scripts/icons.mjs`) |
| `test/` | checks every algorithm produces a valid, distinct PLL case, and that marking it up keeps its moves |

Each case is generated by applying the *inverse* of its algorithm to a solved cube, so the
algorithm shown always solves what you see. The tests verify that the bottom two layers and
top face stay solved for every algorithm, that all 21 cases are distinct, and that AUF/colour
rotation never changes which case a state is. Both decision trees are tested the same way: for
every case, AUF and rotation, exactly one answer applies at each step and the path ends at
the right case. The test also checks that every branch is reached by some case. The game's
stages are checked too: each brings in a new case, every case comes up from every angle by the
last one, and the guide's rule given for a case from an angle holds for every AUF, rotation and
top colour at that angle.

## Deploy (GitHub Pages)

`.github/workflows/pages.yml` runs the tests and publishes `public/` on every push to `main`.
One-time setup: in the repository go to **Settings → Pages → Build and deployment → Source**
and select **GitHub Actions**.
