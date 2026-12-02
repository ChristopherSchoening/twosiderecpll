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

// Choose the case to show and the answer buttons offered.
// `choices` = how many buttons (target included); options keep canonical order so
// button positions stay stable. Target selection is uniform for now — this is the
// seam for weighting by weak spots later.
export function newQuestion({ choices, last }) {
  const candidates = PLL.filter((p) => p.name !== last);
  const target = candidates[rand(candidates.length)];
  const distractors = shuffle(PLL.filter((p) => p !== target)).slice(0, Math.max(1, choices - 1));
  const options = PLL.filter((p) => p === target || distractors.includes(p));
  return { target, options, auf: rand(4), yaw: rand(4) };
}
