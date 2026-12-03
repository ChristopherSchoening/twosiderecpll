import { SCHEME, stickers } from './cube.js';
import { PLL, questionState } from './pll.js';
import { renderCube } from './render.js';
import { tree, view } from './tree.js';

// The recognition guide: the pattern-first decision tree (mirrors merged) on one page, as in
// Mark49152's chart and KianOladive's PLL Recognition Trainer. A card per pattern, a row per
// rule, each drawn as its strip (tree.js) and shown on a real cube.

const STRIP = { g: 'green', o: 'orange', b: 'blue', r: 'red' };
const FACE = Object.fromEntries(Object.entries(SCHEME).map(([face, colour]) => [colour, face]));
// The side `k` quarter turns on around the vertical axis.
const RING = ['F', 'R', 'B', 'L'];
const turn = (face, k) => (RING.includes(face) ? RING[(RING.indexOf(face) + k) % 4] : face);
// Does view `v` show the strip, with the strip's colours turned `k` quarter turns?
const fits = (strip, v, k) => [...strip].every((c, i) => c === '.' || turn(FACE[STRIP[c]], k) === v[i]);

// For every pattern and rule, a cube that the tree sends through it and that shows its strip
// (yellow on top): {name, state, k}, where the state's colours are to be turned back `k`
// quarter turns. Turning a case's colours around the vertical axis is the same case set up
// from another side, so the cube stays a real one.
export function examples() {
  const found = new Map();
  for (const p of PLL) for (let auf = 0; auf < 4; auf++) {
    const state = questionState(p, auf, 0, SCHEME.U);
    const v = view(state, SCHEME.U);
    for (let node = tree(true, true); typeof node !== 'string';) {
      const option = node.options.find((o) => o.when(v));
      const k = [0, 1, 2, 3].find((t) => fits(option.strip, v, t));
      if (!found.has(option) && k !== undefined) found.set(option, { name: p.name, state, k });
      node = option.next;
    }
  }
  return found;
}

const make = (tag, props = {}, ...children) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children);
  return el;
};

// Six stickers, left side then right side; a blank one doesn't matter.
const strip = (code) => make('span', { className: 'strip', ariaHidden: 'true' },
  ...[...code].map((c) => make('i', { className: c === '.' ? 'any' : `c-${STRIP[c]}` })));

function cube({ name, state, k }) {
  const el = make('div', { className: 'cube' });
  renderCube(el, stickers(state).map((s) => ({ ...s, color: SCHEME[turn(FACE[s.color], 4 - k)] })), true);
  const box = make('div', { className: 'mini' }, el);
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', `Example: ${name}`);
  return box;
}

// The guide's cards; with `only` (a set of rules, the options of the tree's second level) just
// those rules, on their own cards.
export function renderGuide(el, only) {
  const found = examples();
  el.replaceChildren(...tree(true, true).options.flatMap((pattern, i) => {
    const rules = pattern.next.options.filter((rule) => !only || only.has(rule));
    return rules.length ? [make('section', { className: 'card' },
      make('h3', {}, make('span', { className: 'num', textContent: i + 1 }), make('span', { textContent: pattern.label }), strip(pattern.strip)),
      make('p', { textContent: pattern.next.q }),
      make('ul', {}, ...rules.map((rule) => make('li', {},
        make('div', { className: 'rule' }, strip(rule.strip), make('span', { textContent: rule.label })),
        make('b', { textContent: rule.next }),
        cube(found.get(rule)),
      ))),
    )] : [];
  }));
}
