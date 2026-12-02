import { PLL } from './pll.js';

const rand = (n) => Math.floor(Math.random() * n);

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Choose the case to show and the answer buttons offered, both from `cases` (at least 2).
// `choices` = how many buttons (target included), capped by the number of cases; options
// keep canonical order so button positions stay stable. Target selection is uniform for
// now — this is the seam for weighting by weak spots later.
export function newQuestion({ choices, last, cases = PLL }) {
  const candidates = cases.filter((p) => p.name !== last);
  const target = candidates[rand(candidates.length)];
  const distractors = shuffle(cases.filter((p) => p !== target)).slice(0, Math.max(1, choices - 1));
  const options = cases.filter((p) => p === target || distractors.includes(p));
  return { target, options, auf: rand(4), yaw: rand(4) };
}
