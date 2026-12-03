import { PLL, questionState, views, group } from './pll.js';
import { tree, view } from './tree.js';

const rand = (n) => Math.floor(Math.random() * n);

// Game mode: the cases learnt a few at a time, in stages built on the recognition guide (the
// pattern-first tree with mirrors merged, as guide.js shows it). What you learn to recognise is
// a case from one angle (a look), and the guide files looks under its nine pattern cards: U
// shows a bar of 3 (card 1) from two angles and headlights on both sides (card 2) from the
// other two. So each stage brings in new cases and may reach further cards, in the guide's
// order, and a look comes up from the first stage that has both its case and its card. Every
// stage brings in a case: V and Y, first seen on card 5 (two bars of 2), wait for cards 6 and 7
// (one bar of 2), and cards 8 and 9 come together.
// `cards`: how many of the guide's cards are in play; `answers`: the cases brought in, named
// as in the guide.
export const STAGES = [
  { cards: 1, answers: ['U', 'J', 'F'] },
  { cards: 2, answers: ['Z', 'H'] },
  { cards: 3, answers: ['T', 'R'] },
  { cards: 3, answers: ['A', 'Ga/Gc'] },
  { cards: 4, answers: ['Gb/Gd'] },
  { cards: 5, answers: ['N'] },
  { cards: 6, answers: ['V'] },
  { cards: 7, answers: ['Y'] },
  { cards: 9, answers: ['E'] },
];

const GUIDE = tree(true, true);
const brought = (p) => STAGES.findIndex((s) => s.answers.includes(group(p.name, true)));

// Every look: `case` from `angle` (one of pll.js:views), named `id`, with the guide's `rule` it
// falls under and the `stage` it comes up from.
export const LOOKS = PLL.flatMap((p) => [...Array(views(p.name)).keys()].map((angle) => {
  const v = view(questionState(p, angle, 0, 'yellow'), 'yellow');
  const card = GUIDE.options.findIndex((o) => o.when(v));
  const rule = GUIDE.options[card].next.options.find((o) => o.when(v));
  const stage = Math.max(brought(p), STAGES.findIndex((s) => s.cards > card));
  return { id: `${p.name}@${angle}`, case: p, angle, rule, stage };
}));
const BY_ID = new Map(LOOKS.map((l) => [l.id, l]));

// The cases stage k brings in, and all it asks (those of the stages up to it).
export const newCases = (k) => PLL.filter((p) => brought(p) === k);
export const stageCases = (k) => PLL.filter((p) => brought(p) <= k);
// The looks that come up from stage k on.
export const newLooks = (k) => LOOKS.filter((l) => l.stage === k);

// The questions to clear in stage k, as look ids: each new look twice, and as many looks from
// earlier stages, drawn at random, to review.
export function deck(k) {
  const fresh = newLooks(k).map((l) => l.id);
  const earlier = LOOKS.filter((l) => l.stage < k).map((l) => l.id);
  const review = [];
  while (review.length < fresh.length && earlier.length) review.push(...earlier.splice(rand(earlier.length), 1));
  return [...fresh, ...fresh, ...review];
}

// The next look to ask from `left` (a deck, not empty): any, but not of case `last` (the one
// just asked) while another case is left.
export function draw(left, last) {
  const others = left.filter((id) => BY_ID.get(id).case.name !== last);
  const from = others.length ? others : left;
  return BY_ID.get(from[rand(from.length)]);
}

// After an answer about look `id`: right takes one copy of it off the deck `left`, a wrong guess
// puts MISS more on, a skip (`picked` null) one more, so a miss has to be made up for.
export const MISS = 3;
export function settle(left, id, ok, picked) {
  if (ok) left.splice(left.indexOf(id), 1);
  else left.push(...Array(picked ? MISS : 1).fill(id));
}

// A saved game {stage, left, done, unlocked}: the stage played, its deck (null until the stage
// starts), the answers right so far in it, and the last stage unlocked (the ones after it are
// locked). Fitted to the stages and looks there are now; the stage played is always unlocked.
export function restore({ stage = 0, left = null, done = 0, unlocked = 0 } = {}) {
  const last = STAGES.length - 1;
  if (!STAGES[stage]) return { stage: 0, left: null, done: 0, unlocked: Math.min(unlocked, last) };
  const known = left?.filter((id) => BY_ID.has(id));
  const deckLeft = known?.length ? { left: known, done } : { left: null, done: 0 };
  return { stage, ...deckLeft, unlocked: Math.min(Math.max(unlocked, stage), last) };
}

// The game once its stage is cleared: the next stage is up, not started yet, and unlocked
// (after the last stage, the first is up again).
export function cleared({ stage, unlocked }) {
  const next = (stage + 1) % STAGES.length;
  return { stage: next, left: null, done: 0, unlocked: Math.max(unlocked, next) };
}
