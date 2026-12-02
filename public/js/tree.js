import { scheme, stickers } from './cube.js';
import { MIRROR, group } from './pll.js';

// Decision tree for two-side recognition. It only uses what is visible on the top layer's
// two side faces, and only colour relations (same / opposite), so it works for any AUF, any
// colour in front and any colour on top. The view names each colour by the side it belongs
// to (F, R, B, L), which is what makes "opposite" the same for every colour scheme.
// test/tree.test.js checks every case under every AUF, rotation and top colour.

const OPPOSITE = { F: 'B', B: 'F', R: 'L', L: 'R' };
const opp = (x, y) => OPPOSITE[x] === y;
const colours = (v) => new Set(v).size;
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// The six top-layer side stickers: left face from left to right, then right face from
// front to back, each as its home side. Index 2 and 3 are the two stickers of the shared
// front corner. `top` is the colour on top of the cube.
export function view(state, top) {
  const home = Object.fromEntries(Object.entries(scheme(top)).map(([face, colour]) => [colour, face]));
  const at = new Map(stickers(state).map((s) => [`${s.pos}|${s.n}`, home[s.color]]));
  return [
    ...[-1, 0, 1].map((x) => at.get(`${x},1,1|0,0,1`)),
    ...[1, 0, -1].map((z) => at.get(`1,1,${z}|1,0,0`)),
  ];
}

// A side as indices into the view: outer corner, middle (edge), front corner.
const LEFT = { name: 'left', outer: 0, mid: 1, front: 2 };
const RIGHT = { name: 'right', outer: 5, mid: 4, front: 3 };

const lights = (v, s) => v[s.outer] === v[s.front];
const oppCorners = (v, s) => opp(v[s.outer], v[s.front]);
const barFront = (v, s) => v[s.mid] === v[s.front];
const barOuter = (v, s) => v[s.mid] === v[s.outer];
const full = (v, s) => barFront(v, s) && barOuter(v, s);
const barCount = (v) => [LEFT, RIGHT].reduce((n, s) => n + barFront(v, s) + barOuter(v, s), 0);

// Mirror cases, for subtrees written once for "side P" and reused with P = right.
const mirrorOf = (P) => (name) => (P === RIGHT ? MIRROR[name] ?? name : name);

const yesNo = (q, test, yes, no) => ({
  q,
  options: [
    { label: 'Yes', when: test, next: yes },
    { label: 'No', when: (v) => !test(v), next: no },
  ],
});
const byColours = (three, four) => ({
  q: 'How many different colours do the six stickers show?',
  options: [
    { label: '3', when: (v) => colours(v) === 3, next: three },
    { label: '4', when: (v) => colours(v) === 4, next: four },
  ],
});

// Headlights on side P only; Q is the other side.
function oneLights(P, Q) {
  const m = mirrorOf(P);
  const midOpp = (v) => opp(v[P.mid], v[P.outer]);
  const qMidMatches = (v) => v[Q.mid] === v[P.outer];
  return {
    q: 'Bars? (2 or 3 neighbouring stickers of one colour)',
    options: [
      {
        label: `The whole ${P.name} side is one colour`,
        when: (v) => full(v, P),
        next: {
          q: `Is there a bar on the ${Q.name} side?`,
          options: [
            { label: 'Yes, at the front corner', when: (v) => barFront(v, Q), next: m('Ja') },
            { label: 'Yes, at the outer corner', when: (v) => barOuter(v, Q), next: m('Jb') },
            { label: 'No', when: (v) => !barFront(v, Q) && !barOuter(v, Q), next: 'F' },
          ],
        },
      },
      {
        label: `A bar of 2 on the ${Q.name} side, at the front corner`,
        when: (v) => !full(v, P) && barFront(v, Q),
        next: yesNo('Is the sticker between the headlights the opposite colour of them?', midOpp, 'T', m('Ra')),
      },
      {
        label: `A bar of 2 on the ${Q.name} side, at the outer corner`,
        when: (v) => !full(v, P) && barOuter(v, Q),
        next: byColours(m('Aa'), m('Ga')),
      },
      {
        label: 'No bars',
        when: (v) => barCount(v) === 0,
        next: yesNo(
          'Is the sticker between the headlights the opposite colour of them?',
          midOpp,
          yesNo(`Does the middle sticker of the ${Q.name} side match the headlights?`, qMidMatches, m('Gd'), m('Gb')),
          yesNo(`Does the middle sticker of the ${Q.name} side match the headlights?`, qMidMatches, byColours(m('Rb'), m('Ab')), m('Gc')),
        ),
      },
    ],
  };
}

const bothLights = {
  q: 'Is one side a solid bar of 3?',
  options: [
    ...[[LEFT, RIGHT], [RIGHT, LEFT]].map(([P, Q]) => ({
      label: `Yes, the ${P.name} side`,
      when: (v) => full(v, P),
      next: yesNo(
        `Is the middle sticker of the ${Q.name} side the opposite colour of the bar?`,
        (v) => opp(v[Q.mid], v[P.mid]),
        mirrorOf(P)('Ua'),
        mirrorOf(P)('Ub'),
      ),
    })),
    {
      label: 'No',
      when: (v) => !full(v, LEFT) && !full(v, RIGHT),
      next: (() => {
        const checker = (v, P, Q) => v[P.mid] === v[Q.outer];
        return {
          q: "Does a side's middle sticker match the other side's headlights?",
          options: [
            { label: 'Both sides (checkerboard)', when: (v) => checker(v, LEFT, RIGHT) && checker(v, RIGHT, LEFT), next: 'Z' },
            { label: 'Only on the left side', when: (v) => checker(v, LEFT, RIGHT) && !checker(v, RIGHT, LEFT), next: 'Ua' },
            { label: 'Only on the right side', when: (v) => !checker(v, LEFT, RIGHT) && checker(v, RIGHT, LEFT), next: 'Ub' },
            {
              label: 'Neither',
              when: (v) => !checker(v, LEFT, RIGHT) && !checker(v, RIGHT, LEFT),
              next: yesNo(
                'Is each middle sticker the opposite colour of its own headlights?',
                (v) => opp(v[LEFT.mid], v[LEFT.outer]),
                'H',
                'Z',
              ),
            },
          ],
        };
      })(),
    },
  ],
};

// No headlights; only side P has opposite-coloured corners.
function oneOppCorners(P, Q) {
  const m = mirrorOf(P);
  return {
    q: 'How many bars of 2 (two neighbouring stickers of one colour)?',
    options: [
      {
        label: 'None',
        when: (v) => barCount(v) === 0,
        next: byColours('F', yesNo('Are the two middle stickers opposite colours?', (v) => opp(v[1], v[4]), m('Ra'), m('Ga'))),
      },
      {
        label: 'One',
        when: (v) => barCount(v) === 1,
        next: {
          q: 'Where is the bar?',
          options: [
            { label: `${cap(P.name)} side, at the front corner`, when: (v) => barFront(v, P), next: m('Gb') },
            { label: `${cap(P.name)} side, at the outer corner`, when: (v) => barOuter(v, P), next: byColours(m('Gd'), m('Aa')) },
            { label: `${cap(Q.name)} side, at the front corner`, when: (v) => barFront(v, Q), next: m('Gc') },
            { label: `${cap(Q.name)} side, at the outer corner`, when: (v) => barOuter(v, Q), next: byColours(m('Rb'), 'T') },
          ],
        },
      },
      {
        label: 'Two',
        when: (v) => barCount(v) === 2,
        next: {
          q: 'Where are the bars?',
          options: [
            { label: 'Both at the front corner', when: (v) => barFront(v, P) && barFront(v, Q), next: m('Ab') },
            { label: `${cap(P.name)} one at the front corner, ${Q.name} one at the outer corner`, when: (v) => barFront(v, P) && barOuter(v, Q), next: m('Jb') },
            { label: `${cap(P.name)} one at the outer corner, ${Q.name} one at the front corner`, when: (v) => barOuter(v, P) && barFront(v, Q), next: m('Ja') },
          ],
        },
      },
    ],
  };
}

// No headlights; both sides have opposite-coloured corners.
const bothOppCorners = {
  q: 'How many bars of 2 (two neighbouring stickers of one colour)?',
  options: [
    {
      label: 'None',
      when: (v) => barCount(v) === 0,
      next: (() => {
        // Each middle sticker's colour also shows up on a corner of the other side.
        const leftAtFront = (v) => v[LEFT.mid] === v[RIGHT.front];
        const rightAtFront = (v) => v[RIGHT.mid] === v[LEFT.front];
        return {
          q: "Find each middle sticker's colour on the other side. Is it on the front corner or the outer corner?",
          options: [
            { label: 'Both on the front corner', when: (v) => leftAtFront(v) && rightAtFront(v), next: 'V' },
            { label: 'Both on the outer corners', when: (v) => v[LEFT.mid] === v[RIGHT.outer] && v[RIGHT.mid] === v[LEFT.outer], next: 'Y' },
            { label: 'One of each', when: (v) => leftAtFront(v) !== rightAtFront(v), next: 'E' },
          ],
        };
      })(),
    },
    {
      label: 'One',
      when: (v) => barCount(v) === 1,
      next: {
        q: 'Where is the bar?',
        options: [
          { label: 'At the front corner', when: (v) => barFront(v, LEFT) || barFront(v, RIGHT), next: 'Y' },
          { label: 'At an outer corner', when: (v) => barOuter(v, LEFT) || barOuter(v, RIGHT), next: 'V' },
        ],
      },
    },
    {
      label: 'Two',
      when: (v) => barCount(v) === 2,
      next: {
        q: 'Where are the bars?',
        options: [
          { label: 'Both at the front corner', when: (v) => barFront(v, LEFT) && barFront(v, RIGHT), next: 'V' },
          { label: 'Both at the outer corners', when: (v) => barOuter(v, LEFT) && barOuter(v, RIGHT), next: 'Y' },
          { label: 'Left one at the front corner, right one at the outer corner', when: (v) => barFront(v, LEFT) && barOuter(v, RIGHT), next: 'Na' },
          { label: 'Left one at the outer corner, right one at the front corner', when: (v) => barOuter(v, LEFT) && barFront(v, RIGHT), next: 'Nb' },
        ],
      },
    },
  ],
};

// A node is {q, options: [{label, when(view) -> bool, next: node | case name}]}; for every
// view exactly one option of each node on its path applies.
export const TREE = {
  q: 'Headlights? (both corners of a side the same colour)',
  options: [
    { label: 'Left side only', when: (v) => lights(v, LEFT) && !lights(v, RIGHT), next: oneLights(LEFT, RIGHT) },
    { label: 'Right side only', when: (v) => !lights(v, LEFT) && lights(v, RIGHT), next: oneLights(RIGHT, LEFT) },
    { label: 'Both sides', when: (v) => lights(v, LEFT) && lights(v, RIGHT), next: bothLights },
    {
      label: 'None',
      when: (v) => !lights(v, LEFT) && !lights(v, RIGHT),
      next: {
        q: 'Which side has corners of opposite colours?',
        options: [
          { label: 'Left side only', when: (v) => oppCorners(v, LEFT) && !oppCorners(v, RIGHT), next: oneOppCorners(LEFT, RIGHT) },
          { label: 'Right side only', when: (v) => !oppCorners(v, LEFT) && oppCorners(v, RIGHT), next: oneOppCorners(RIGHT, LEFT) },
          { label: 'Both sides', when: (v) => oppCorners(v, LEFT) && oppCorners(v, RIGHT), next: bothOppCorners },
        ],
      },
    },
  ],
};

// The same tree when a case and its mirror are one answer (setting "Merge mirrors"): leaves
// name the answer (pll.js:group), and a question whose answers all lead to the same one is
// left out.
function merged(node) {
  if (typeof node === 'string') return group(node, true);
  const options = node.options.map((o) => ({ ...o, next: merged(o.next) }));
  const leaf = options[0].next;
  return typeof leaf === 'string' && options.every((o) => o.next === leaf) ? leaf : { q: node.q, options };
}
const MERGED = merged(TREE);

// The tree to use: leaves are case names, or with `merge` answers that count mirrors as one.
export const tree = (merge) => (merge ? MERGED : TREE);

// Every root-to-leaf path, by leaf. A leaf has several (one per way its AUFs look).
function paths(root) {
  const found = new Map();
  (function collect(node, steps) {
    for (const option of node.options) {
      const path = [...steps, { node, option }];
      if (typeof option.next !== 'string') collect(option.next, path);
      else found.set(option.next, [...(found.get(option.next) ?? []), path]);
    }
  })(root, []);
  return found;
}
const PATHS = { false: paths(TREE), true: paths(MERGED) };

// The tree's reasoning for "is this view `name`?" (a leaf of tree(merge)), along the path to
// `name` that follows the view furthest. Steps up to the split hold (`holds: true`). The
// step where the path leaves the view's own path fails (`holds: false`, `here` = the answer
// that applies). Later steps belong to a branch this view isn't in, so they aren't judged
// (`holds: null`). For the right answer every step holds.
export function explain(v, name, merge = false) {
  const split = (path) => {
    const i = path.findIndex(({ option }) => !option.when(v));
    return i === -1 ? Infinity : i;
  };
  const path = PATHS[merge].get(name).reduce((best, p) => (split(p) > split(best) ? p : best));
  const at = split(path);
  return path.map(({ node, option }, i) => ({
    q: node.q,
    label: option.label,
    holds: i < at ? true : i === at ? false : null,
    here: i === at ? node.options.find((o) => o.when(v)).label : null,
  }));
}
