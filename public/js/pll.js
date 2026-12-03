import { solved, apply, invert, scheme } from './cube.js';

// Algorithms are written so the net whole-cube rotation is the identity.
export const PLL = [
  { name: 'Aa', alg: "x R' U R' D2 R U' R' D2 R2 x'" },
  { name: 'Ab', alg: "x R2 D2 R U R' D2 R U' R x'" },
  { name: 'E', alg: "x' R U' R' D R U R' D' R U R' D R U' R' D' x" },
  { name: 'F', alg: "R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R" },
  { name: 'Ga', alg: "R2 U R' U R' U' R U' R2 D U' R' U R D'" },
  { name: 'Gb', alg: "R' U' R U D' R2 U R' U R U' R U' R2 D" },
  { name: 'Gc', alg: "R2 U' R U' R U R' U R2 D' U R U' R' D" },
  { name: 'Gd', alg: "R U R' U' D R2 U' R U' R' U R' U R2 D'" },
  { name: 'H', alg: 'M2 U M2 U2 M2 U M2' },
  { name: 'Ja', alg: "R' U L' U2 R U' R' U2 R L" },
  { name: 'Jb', alg: "R U R' F' R U R' U' R' F R2 U' R'" },
  { name: 'Na', alg: "R U R' U R U R' F' R U R' U' R' F R2 U' R' U2 R U' R'" },
  { name: 'Nb', alg: "R' U R U' R' F' U' F R U R' F R' F' R U' R" },
  { name: 'Ra', alg: "R U' R' U' R U R D R' U' R D' R' U2 R'" },
  { name: 'Rb', alg: "R' U2 R U2 R' F R U R' U' R' F' R2" },
  { name: 'T', alg: "R U R' U' R' F R2 U' R' U' R U R' F'" },
  { name: 'Ua', alg: "R U' R U R U R U' R' U' R2" },
  { name: 'Ub', alg: "R2 U R U R' U' R' U' R' U R'" },
  { name: 'V', alg: "R' U R' U' y R' F' R2 U' R' U R' F R F y'" },
  { name: 'Y', alg: "F R U' R' U' R U R' F' R U R' U' R' F R F'" },
  { name: 'Z', alg: "M' U M2 U M2 U M' U2 M2" },
];

// Mirror pairs: each case and its left-right reflection.
export const MIRROR = { Aa: 'Ab', Ga: 'Gc', Gb: 'Gd', Ja: 'Jb', Na: 'Nb', Ra: 'Rb', Ua: 'Ub' };
for (const [a, b] of Object.entries(MIRROR)) MIRROR[b] = a;

// How many different views a case has. Which two of its sides are visible turns with the AUF
// and with the cube, so a case can be seen from four angles; but H and the N perms look the
// same from every angle, and E and Z the same from opposite ones (views repeat every
// `views(name)` angles).
const VIEWS = { E: 2, H: 1, Na: 1, Nb: 1, Z: 2 };
export const views = (name) => VIEWS[name] ?? 4;

// The answer for case `name`. With `merge` (setting "Merge mirrors") a case and its mirror are
// one answer: named by their letter when they are its a and b (Aa, Ab → A); otherwise both
// names (the G perms: Ga, Gc → Ga/Gc and Gb, Gd → Gb/Gd, as Ga and Gb are not mirrors).
export function group(name, merge) {
  if (!merge || !MIRROR[name]) return name;
  const [a, b] = [name, MIRROR[name]].sort();
  return a.slice(0, -1) === b.slice(0, -1) && a.endsWith('a') && b.endsWith('b') ? a.slice(0, -1) : `${a}/${b}`;
}

// The cases an answer stands for.
export const members = (answer, merge) => PLL.filter((p) => group(p.name, merge) === answer);

// The cube state that `alg` solves, then an AUF (U turns) and a whole-cube y rotation
// so the same case shows different colours on the visible sides. `top` is the colour of
// the top face; the others follow from it (cube.js:scheme).
export function questionState({ alg }, auf, yaw, top) {
  let s = apply(solved(scheme(top)), invert(alg));
  if (auf) s = apply(s, 'U'.repeat(auf).split('').join(' '));
  if (yaw) s = apply(s, 'y'.repeat(yaw).split('').join(' '));
  return s;
}

// The top-down diagram of a case: where each top-layer piece goes, as arrows between cells
// of a 3×3 grid ([column, row], row 0 = back, row 2 = front). A swap is one two-headed
// arrow; each step of a 3-cycle is its own arrow.
// Some algs end with a U turn built in, so the diagram is of the alg plus the AUF that makes
// it a pure PLL: no 4-cycle (that is a U turn's), then the fewest pieces moved.
export function arrows({ alg }) {
  const start = solved();
  const cycles = (auf) => {
    const end = apply(start, [alg, ...Array(auf).fill('U')].join(' '));
    const to = new Map(start.map((c, i) => [c.pos.join(), end[i].pos]));
    const seen = new Set();
    const found = [];
    for (let { pos } of start) {
      const cycle = [];
      for (; !seen.has(pos.join()); pos = to.get(pos.join())) {
        seen.add(pos.join());
        cycle.push(pos);
      }
      if (cycle.length > 1) found.push(cycle);
    }
    return found;
  };
  const size = (cs) => cs.flat().length;
  const pure = [0, 1, 3, 2].map(cycles)
    .filter((cs) => cs.every((c) => c.length !== 4))
    .reduce((best, cs) => (size(cs) < size(best) ? cs : best));
  const cell = ([x, , z]) => [x + 1, z + 1];
  return pure.flatMap((c) => (c.length === 2
    ? [{ from: cell(c[0]), to: cell(c[1]), swap: true }]
    : c.map((p, i) => ({ from: cell(p), to: cell(c[(i + 1) % c.length]), swap: false }))));
}
