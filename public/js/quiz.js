import { PLL, group, views } from './pll.js';
import { COLOURS } from './cube.js';

const rand = (n) => Math.floor(Math.random() * n);

// How much the user struggles with each of `items`, saved stats (a case's, or a case's from
// one angle; none if unseen): the miss rate, smoothed so an unseen item counts as 50% and a
// few answers don't swing it far, times how slow the item is against the average over
// `items` (clamped to 0.5–2× so speed only nudges). Never zero, so every item keeps a chance
// of coming up.
function struggle(items) {
  const seen = items.filter((s) => s?.seen);
  const answers = seen.reduce((n, s) => n + s.seen, 0);
  const avgMs = answers && seen.reduce((n, s) => n + s.ms, 0) / answers;
  return items.map((s) => {
    if (!s?.seen) return 0.5;
    const miss = (s.seen - s.correct + 1) / (s.seen + 2);
    const slow = avgMs ? Math.min(2, Math.max(0.5, s.ms / s.seen / avgMs)) : 1;
    return miss * slow;
  });
}

// Spaced repetition, Leitner style: each case sits in a box; a correct answer moves it up a
// box, a wrong answer sends it back to box 0. The box sets how long until
// the case is due again. Unseen cases are due.
const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;
const INTERVALS = [0, 2 * MIN, 10 * MIN, DAY, 3 * DAY, 7 * DAY, 21 * DAY];

// Record an answer in `stat` (a case's saved stats): its new box and when it is due.
export function review(stat, ok, now = Date.now()) {
  stat.box = ok ? Math.min((stat.box ?? 0) + 1, INTERVALS.length - 1) : 0;
  stat.due = now + INTERVALS[stat.box];
}

// Record the answer to question `q` (from newQuestion) in `stats`, which are kept per case:
// how often it was asked, answered right and how long that took, in all and per angle
// (`angles`); which answers it was mistaken for (`confused`: answer → count, counted down
// again each time the case is told apart from that answer among the buttons); its Leitner
// box. `picked` is the answer chosen, or null for none (a skip); `ms` the time taken.
// Returns whether the answer was right.
export function recordAnswer(stats, q, picked, ms, now = Date.now()) {
  const ok = picked === q.answer;
  const stat = (stats[q.target.name] ??= { seen: 0, correct: 0, ms: 0 });
  const angle = ((stat.angles ??= [])[q.angle] ??= { seen: 0, correct: 0, ms: 0 });
  for (const s of [stat, angle]) {
    s.seen++;
    s.ms += ms;
    if (ok) s.correct++;
  }
  const confused = (stat.confused ??= {});
  if (picked && !ok) confused[picked] = (confused[picked] ?? 0) + 1;
  if (ok) for (const o of q.options) if (confused[o] && !--confused[o]) delete confused[o];
  review(stat, ok, now);
  return ok;
}

// How often `answer` and each other answer were mistaken for each other, either way round.
function mixups(answer, stats, merge) {
  const n = {};
  for (const [name, s] of Object.entries(stats)) {
    const own = group(name, merge);
    for (const [picked, k] of Object.entries(s.confused ?? {})) {
      const other = own === answer ? picked : picked === answer ? own : null;
      if (other) n[other] = (n[other] ?? 0) + k;
    }
  }
  return n;
}

// An answer mixed up once with the target is offered as a wrong button as readily as
// 1 + MIXUP answers never mixed up with it.
const MIXUP = 4;

// Random item, each with probability proportional to its weight.
function pick(items, weights) {
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  return items.find((_, i) => (r -= weights[i]) < 0) ?? items.at(-1);
}

// Choose the case to show and the angle to show it from, from `cases` (at least 2), and ask
// it (question()).
// The target is drawn at random, weighted towards the cases the user struggles with, from
// the cases that are due. When none is due the user is just practising, so any case may come.
// Its angle (which two of its sides are visible, one of pll.js:views) is drawn the same way,
// weighted towards the angles the user struggles with on this case.
export function newQuestion({ choices, last, cases = PLL, stats = {}, top = 'yellow', merge = false, now = Date.now() }) {
  const candidates = cases.filter((p) => p.name !== last);
  const due = candidates.filter((p) => (stats[p.name]?.due ?? 0) <= now);
  const pool = due.length ? due : candidates;
  const target = pick(pool, struggle(pool.map((p) => stats[p.name])));

  const angles = [...Array(views(target.name)).keys()];
  const angle = pick(angles, struggle(angles.map((a) => stats[target.name]?.angles?.[a])));
  return question({ target, angle, choices, cases, stats, top, merge });
}

// The question showing case `target` from `angle`, with answer buttons from `cases`.
// The buttons are answers (pll.js:group): case names, or with `merge` one per case and its
// mirror; `answer` is the target's. `choices` = how many buttons (answer included), capped
// by the number of answers. The wrong ones are drawn at random, weighted towards the answers
// the target's has been mixed up with; options keep canonical order so button positions stay
// stable.
// `top` is the top colour, or 'random' for a different one each question.
export function question({ target, angle, choices, cases = PLL, stats = {}, top = 'yellow', merge = false }) {
  // The visible sides turn with the AUF and with the cube alike: the view is (auf + yaw) mod 4,
  // the same every n. Which of those, and the colour in front, stay random.
  const n = views(target.name);
  const yaw = rand(4);
  const auf = (angle + n * rand(4 / n) - yaw + 4) % 4;

  const answer = group(target.name, merge);
  const answers = [...new Set(cases.map((p) => group(p.name, merge)))];
  const mixed = mixups(answer, stats, merge);
  const distractors = [];
  let rest = answers.filter((a) => a !== answer);
  while (rest.length && distractors.length < Math.max(1, choices - 1)) {
    const d = pick(rest, rest.map((a) => 1 + MIXUP * (mixed[a] ?? 0)));
    distractors.push(d);
    rest = rest.filter((a) => a !== d);
  }
  const options = answers.filter((a) => a === answer || distractors.includes(a));
  return { target, angle, answer, options, auf, yaw, top: top === 'random' ? COLOURS[rand(6)] : top };
}
