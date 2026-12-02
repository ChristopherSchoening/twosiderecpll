import { PLL } from './pll.js';
import { COLOURS } from './cube.js';

const rand = (n) => Math.floor(Math.random() * n);

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// How much the user struggles with each case, from its saved stats: the miss rate, smoothed
// so an unseen case counts as 50% and a few answers don't swing it far, times how slow the
// case is against the average over `cases` (clamped to 0.5–2× so speed only nudges). Never
// zero, so every case keeps a chance of coming up.
function struggle(cases, stats) {
  const seen = cases.map((p) => stats[p.name]).filter((s) => s?.seen);
  const answers = seen.reduce((n, s) => n + s.seen, 0);
  const avgMs = answers && seen.reduce((n, s) => n + s.ms, 0) / answers;
  return cases.map((p) => {
    const s = stats[p.name];
    if (!s?.seen) return 0.5;
    const miss = (s.seen - s.correct + 1) / (s.seen + 2);
    const slow = avgMs ? Math.min(2, Math.max(0.5, s.ms / s.seen / avgMs)) : 1;
    return miss * slow;
  });
}

// Spaced repetition, Leitner style: each case sits in a box; a correct answer moves it up a
// box, a miss (wrong, or out of time) sends it back to box 0. The box sets how long until
// the case is due again. Unseen cases are due.
const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;
const INTERVALS = [0, 2 * MIN, 10 * MIN, DAY, 3 * DAY, 7 * DAY, 21 * DAY];

// Record an answer in `stat` (a case's saved stats): its new box and when it is due.
export function review(stat, ok, now = Date.now()) {
  stat.box = ok ? Math.min((stat.box ?? 0) + 1, INTERVALS.length - 1) : 0;
  stat.due = now + INTERVALS[stat.box];
}

// Random item, each with probability proportional to its weight.
function pick(items, weights) {
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  return items.find((_, i) => (r -= weights[i]) < 0) ?? items.at(-1);
}

// Choose the case to show and the answer buttons offered, both from `cases` (at least 2).
// The target is drawn at random, weighted towards the cases the user struggles with, from
// the cases that are due. When none is due the user is just practising, so any case may come.
// `choices` = how many buttons (target included), capped by the number of cases; options
// keep canonical order so button positions stay stable. `top` is the top colour, or
// 'random' for a different one each question.
export function newQuestion({ choices, last, cases = PLL, stats = {}, top = 'yellow', now = Date.now() }) {
  const candidates = cases.filter((p) => p.name !== last);
  const due = candidates.filter((p) => (stats[p.name]?.due ?? 0) <= now);
  const pool = due.length ? due : candidates;
  const target = pick(pool, struggle(pool, stats));
  const distractors = shuffle(cases.filter((p) => p !== target)).slice(0, Math.max(1, choices - 1));
  const options = cases.filter((p) => p === target || distractors.includes(p));
  return { target, options, auf: rand(4), yaw: rand(4), top: top === 'random' ? COLOURS[rand(6)] : top };
}
