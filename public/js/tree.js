import { scheme, stickers } from './cube.js';
import { MIRROR, group } from './pll.js';

// Decision trees for two-side recognition: the corner-first one (headlights and opposite
// corners first) and the pattern-first one (Mark49152's guide; setting "Pattern-first
// decision tree"). They only use what is visible on the top layer's two side faces, and only
// colour relations (same / opposite / adjacent), so they work for any AUF, any colour in
// front and any colour on top. The view names each colour by the side it belongs to
// (F, R, B, L), which is what makes "opposite" the same for every colour scheme.
// test/tree.test.js checks every case under every AUF, rotation and top colour.

const OPPOSITE = { F: 'B', B: 'F', R: 'L', L: 'R' };
const opp = (x, y) => OPPOSITE[x] === y;
const adj = (x, y) => x !== y && !opp(x, y);
const colours = (v) => new Set(v).size;
const count = (v, colour) => v.filter((c) => c === colour).length;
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
const other = (s) => (s === LEFT ? RIGHT : LEFT);

const lights = (v, s) => v[s.outer] === v[s.front];
const oppCorners = (v, s) => opp(v[s.outer], v[s.front]);
const barFront = (v, s) => v[s.mid] === v[s.front];
const barOuter = (v, s) => v[s.mid] === v[s.outer];
const bar = (v, s) => barFront(v, s) || barOuter(v, s);
const full = (v, s) => barFront(v, s) && barOuter(v, s);
const barCount = (v) => [LEFT, RIGHT].reduce((n, s) => n + barFront(v, s) + barOuter(v, s), 0);
// The far left and far right stickers match.
const bookends = (v) => v[0] === v[5];
// `n` stickers in a row alternating between two colours.
const checker = (v, n) => [...Array(7 - n).keys()]
  .some((i) => v[i] !== v[i + 1] && v.slice(i + 2, i + n).every((c, k) => c === v[i + k]));

// Mirror cases, for subtrees written once for "side P" and reused with P = right.
const mirrorOf = (P) => (name) => (P === RIGHT ? MIRROR[name] ?? name : name);

// `short` is each answer in the guide's shorthand, for the feedback after a quiz answer.
const yesNo = (q, [ifYes, ifNo], test, yes, no) => ({
  q,
  options: [
    { label: 'Yes', short: ifYes, when: test, next: yes },
    { label: 'No', short: ifNo, when: (v) => !test(v), next: no },
  ],
});
const byColours = (three, four) => ({
  q: 'How many different colours do the six stickers show?',
  options: [
    { label: '3', short: '3 colours', when: (v) => colours(v) === 3, next: three },
    { label: '4', short: '4 colours', when: (v) => colours(v) === 4, next: four },
  ],
});
const enclose = ['lights enclose opp', 'lights enclose adj'];
const edgeMatches = (s) => [`${s.name} edge matches lights`, `${s.name} edge doesn't match lights`];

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
        short: '3-bar',
        when: (v) => full(v, P),
        next: {
          q: `Is there a bar on the ${Q.name} side?`,
          options: [
            { label: 'Yes, at the front corner', short: 'inside 2-bar', when: (v) => barFront(v, Q), next: m('Ja') },
            { label: 'Yes, at the outer corner', short: 'outside 2-bar', when: (v) => barOuter(v, Q), next: m('Jb') },
            { label: 'No', short: 'no 2-bar', when: (v) => !barFront(v, Q) && !barOuter(v, Q), next: 'F' },
          ],
        },
      },
      {
        label: `A bar of 2 on the ${Q.name} side, at the front corner`,
        short: 'inside 2-bar',
        when: (v) => !full(v, P) && barFront(v, Q),
        next: yesNo('Is the sticker between the headlights the opposite colour of them?', enclose, midOpp, 'T', m('Ra')),
      },
      {
        label: `A bar of 2 on the ${Q.name} side, at the outer corner`,
        short: 'outside 2-bar',
        when: (v) => !full(v, P) && barOuter(v, Q),
        next: byColours(m('Aa'), m('Ga')),
      },
      {
        label: 'No bars',
        short: 'no bars',
        when: (v) => barCount(v) === 0,
        next: yesNo(
          'Is the sticker between the headlights the opposite colour of them?',
          enclose,
          midOpp,
          yesNo(`Does the middle sticker of the ${Q.name} side match the headlights?`, edgeMatches(Q), qMidMatches, m('Gd'), m('Gb')),
          yesNo(`Does the middle sticker of the ${Q.name} side match the headlights?`, edgeMatches(Q), qMidMatches, byColours(m('Rb'), m('Ab')), m('Gc')),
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
      short: `3-bar on the ${P.name}`,
      when: (v) => full(v, P),
      next: yesNo(
        `Is the middle sticker of the ${Q.name} side the opposite colour of the bar?`,
        [`${Q.name} edge opp to bar`, `${Q.name} edge adj to bar`],
        (v) => opp(v[Q.mid], v[P.mid]),
        mirrorOf(P)('Ua'),
        mirrorOf(P)('Ub'),
      ),
    })),
    {
      label: 'No',
      short: 'no 3-bar',
      when: (v) => !full(v, LEFT) && !full(v, RIGHT),
      next: (() => {
        const checker = (v, P, Q) => v[P.mid] === v[Q.outer];
        return {
          q: "Does a side's middle sticker match the other side's headlights?",
          options: [
            { label: 'Both sides (checkerboard)', short: '6-checker', when: (v) => checker(v, LEFT, RIGHT) && checker(v, RIGHT, LEFT), next: 'Z' },
            { label: 'Only on the left side', short: 'left edge matches right lights', when: (v) => checker(v, LEFT, RIGHT) && !checker(v, RIGHT, LEFT), next: 'Ua' },
            { label: 'Only on the right side', short: 'right edge matches left lights', when: (v) => !checker(v, LEFT, RIGHT) && checker(v, RIGHT, LEFT), next: 'Ub' },
            {
              label: 'Neither',
              short: 'no edge matches other lights',
              when: (v) => !checker(v, LEFT, RIGHT) && !checker(v, RIGHT, LEFT),
              next: yesNo(
                'Is each middle sticker the opposite colour of its own headlights?',
                ['opp edges', 'adj edges'],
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
        short: 'no bars',
        when: (v) => barCount(v) === 0,
        next: byColours('F', yesNo('Are the two middle stickers opposite colours?', ['edges opp each other', 'edges not opp'], (v) => opp(v[1], v[4]), m('Ra'), m('Ga'))),
      },
      {
        label: 'One',
        short: 'one 2-bar',
        when: (v) => barCount(v) === 1,
        next: {
          q: 'Where is the bar?',
          options: [
            { label: `${cap(P.name)} side, at the front corner`, short: `inside 2-bar on the ${P.name}`, when: (v) => barFront(v, P), next: m('Gb') },
            { label: `${cap(P.name)} side, at the outer corner`, short: `outside 2-bar on the ${P.name}`, when: (v) => barOuter(v, P), next: byColours(m('Gd'), m('Aa')) },
            { label: `${cap(Q.name)} side, at the front corner`, short: `inside 2-bar on the ${Q.name}`, when: (v) => barFront(v, Q), next: m('Gc') },
            { label: `${cap(Q.name)} side, at the outer corner`, short: `outside 2-bar on the ${Q.name}`, when: (v) => barOuter(v, Q), next: byColours(m('Rb'), 'T') },
          ],
        },
      },
      {
        label: 'Two',
        short: 'two 2-bars',
        when: (v) => barCount(v) === 2,
        next: {
          q: 'Where are the bars?',
          options: [
            { label: 'Both at the front corner', short: 'both inside', when: (v) => barFront(v, P) && barFront(v, Q), next: m('Ab') },
            { label: `${cap(P.name)} one at the front corner, ${Q.name} one at the outer corner`, short: `${P.name} inside, ${Q.name} outside`, when: (v) => barFront(v, P) && barOuter(v, Q), next: m('Jb') },
            { label: `${cap(P.name)} one at the outer corner, ${Q.name} one at the front corner`, short: `${P.name} outside, ${Q.name} inside`, when: (v) => barOuter(v, P) && barFront(v, Q), next: m('Ja') },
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
      short: 'no bars',
      when: (v) => barCount(v) === 0,
      next: (() => {
        // Each middle sticker's colour also shows up on a corner of the other side.
        const leftAtFront = (v) => v[LEFT.mid] === v[RIGHT.front];
        const rightAtFront = (v) => v[RIGHT.mid] === v[LEFT.front];
        return {
          q: "Find each middle sticker's colour on the other side. Is it on the front corner or the outer corner?",
          options: [
            { label: 'Both on the front corner', short: 'edges at front corners', when: (v) => leftAtFront(v) && rightAtFront(v), next: 'V' },
            { label: 'Both on the outer corners', short: 'edges at outer corners', when: (v) => v[LEFT.mid] === v[RIGHT.outer] && v[RIGHT.mid] === v[LEFT.outer], next: 'Y' },
            { label: 'One of each', short: 'edges at one of each', when: (v) => leftAtFront(v) !== rightAtFront(v), next: 'E' },
          ],
        };
      })(),
    },
    {
      label: 'One',
      short: 'one 2-bar',
      when: (v) => barCount(v) === 1,
      next: {
        q: 'Where is the bar?',
        options: [
          { label: 'At the front corner', short: 'inside 2-bar', when: (v) => barFront(v, LEFT) || barFront(v, RIGHT), next: 'Y' },
          { label: 'At an outer corner', short: 'outside 2-bar', when: (v) => barOuter(v, LEFT) || barOuter(v, RIGHT), next: 'V' },
        ],
      },
    },
    {
      label: 'Two',
      short: 'two 2-bars',
      when: (v) => barCount(v) === 2,
      next: {
        q: 'Where are the bars?',
        options: [
          { label: 'Both at the front corner', short: 'both inside', when: (v) => barFront(v, LEFT) && barFront(v, RIGHT), next: 'V' },
          { label: 'Both at the outer corners', short: 'both outside', when: (v) => barOuter(v, LEFT) && barOuter(v, RIGHT), next: 'Y' },
          { label: 'Left one at the front corner, right one at the outer corner', short: 'left inside, right outside', when: (v) => barFront(v, LEFT) && barOuter(v, RIGHT), next: 'Na' },
          { label: 'Left one at the outer corner, right one at the front corner', short: 'left outside, right inside', when: (v) => barOuter(v, LEFT) && barFront(v, RIGHT), next: 'Nb' },
        ],
      },
    },
  ],
};

// The corner-first tree. A node is {q, options: [{label, when(view) -> bool, next: node |
// case name}]}; for every view exactly one option of each node on its path applies.
const CORNERS = {
  q: 'Headlights? (both corners of a side the same colour)',
  options: [
    { label: 'Left side only', short: 'lights on the left', when: (v) => lights(v, LEFT) && !lights(v, RIGHT), next: oneLights(LEFT, RIGHT) },
    { label: 'Right side only', short: 'lights on the right', when: (v) => !lights(v, LEFT) && lights(v, RIGHT), next: oneLights(RIGHT, LEFT) },
    { label: 'Both sides', short: 'double lights', when: (v) => lights(v, LEFT) && lights(v, RIGHT), next: bothLights },
    {
      label: 'None',
      short: 'no lights',
      when: (v) => !lights(v, LEFT) && !lights(v, RIGHT),
      next: {
        q: 'Which side has corners of opposite colours?',
        options: [
          { label: 'Left side only', short: 'opp corners on the left', when: (v) => oppCorners(v, LEFT) && !oppCorners(v, RIGHT), next: oneOppCorners(LEFT, RIGHT) },
          { label: 'Right side only', short: 'opp corners on the right', when: (v) => !oppCorners(v, LEFT) && oppCorners(v, RIGHT), next: oneOppCorners(RIGHT, LEFT) },
          { label: 'Both sides', short: 'opp corners on both sides', when: (v) => oppCorners(v, LEFT) && oppCorners(v, RIGHT), next: bothOppCorners },
        ],
      },
    },
  ],
};

// The pattern-first tree, after Mark49152's two-sided PLL recognition guide
// (https://cubing.pt/wp-content/uploads/2017/03/pll2side-20140531.pdf). The first question
// names one of nine patterns, looked for in order of precedence (bar of 3, headlights, bars
// of 2, bookends); the second finds the case within it. The guide doesn't tell a case from
// its mirror, so without "Merge mirrors" a last question does (merged() drops it).
// Each pattern and rule also carries the guide's picture of it, for the recognition guide
// (guide.js): `strip`, the six stickers from left to right as g o b r (green orange blue red,
// seen with yellow on top) or . for "doesn't matter".

// A question whose options are checked in order: the first that fits applies, as in the guide.
const FIRST = '(the first that fits, top to bottom)';
const firstFit = (q, options) => ({
  q,
  options: options.map((o, i) => ({ ...o, when: (v) => o.when(v) && !options.slice(0, i).some((e) => e.when(v)) })),
});

// Tells a case from its mirror by the side with a feature, test(view, side); short(side) is
// the answer in shorthand. `then` is the case when it's the left side (its mirror for the
// right), or (P, m) => the next question for side P, written for the left with case names
// passed through m.
const side = (q, short, test, then) => ({
  q,
  options: [LEFT, RIGHT].map((P) => ({
    label: cap(P.name),
    short: short(P),
    when: (v) => test(v, P) && !test(v, other(P)),
    next: typeof then === 'string' ? mirrorOf(P)(then) : then(P, mirrorOf(P)),
  })),
});

// The side with a feature, in the patterns where only one side has it.
const sideWith = (test) => (v) => [LEFT, RIGHT].find((s) => test(v, s));
const bar3Side = sideWith(full);
const lightsSide = sideWith(lights);
const barSide = sideWith(bar);
const barColour = (v) => v[barSide(v).mid];
// Side s's headlights enclose their opposite colour / an adjacent colour.
const enclosesOpp = (v, s) => opp(v[s.mid], v[s.outer]);
const enclosesAdj = (v, s) => adj(v[s.mid], v[s.outer]);
const onThe = (what) => (s) => `${what} on the ${s.name}`;
const byLights = (then) => side('Which side are the headlights on?', onThe('lights'), lights, then);
const byBar = (then) => side('Which side is the bar of 2 on?', onThe('2-bar'), bar, then);
const by3Bar = (then) => side('Which side is the bar of 3 on?', onThe('3-bar'), full, then);

const bar3 = {
  q: 'What does the other side show?',
  options: [
    {
      label: 'Headlights',
      short: 'headlights',
      strip: 'gggo.o',
      when: (v) => lights(v, other(bar3Side(v))),
      next: by3Bar((P, m) => yesNo(
        'Is the sticker between the headlights the opposite colour of them?',
        enclose,
        (v) => enclosesOpp(v, other(P)),
        m('Ub'),
        m('Ua'),
      )),
    },
    {
      label: 'A bar of 2',
      short: '2-bar',
      strip: 'gggoo.',
      when: (v) => bar(v, other(bar3Side(v))),
      next: by3Bar((P, m) => yesNo(
        'Is the bar of 2 at the front corner, next to the bar of 3?',
        ['inside 2-bar', 'outside 2-bar'],
        (v) => barFront(v, other(P)),
        m('Ja'),
        m('Jb'),
      )),
    },
    { label: 'Neither (4 colours in all)', short: '4 colours', strip: 'gggorb', when: (v) => colours(v) === 4, next: 'F' },
  ],
};

const doubleLights = {
  q: 'What are the two middle stickers?',
  options: [
    { label: "Each the colour of the other side's headlights (2 colours in all)", short: '2-colour 6-checker', strip: 'gogogo', when: (v) => colours(v) === 2, next: 'Z' },
    {
      label: 'Adjacent colours to their headlights, 4 colours in all',
      short: 'adj edges & 4 colours',
      strip: 'grgobo',
      when: (v) => colours(v) === 4 && enclosesAdj(v, LEFT) && enclosesAdj(v, RIGHT),
      next: 'Z',
    },
    { label: 'The opposite colours of their headlights', short: 'opp edges', strip: 'gbgoro', when: (v) => enclosesOpp(v, LEFT) && enclosesOpp(v, RIGHT), next: 'H' },
    {
      label: "One is the colour of the other side's headlights, 3 colours in all",
      short: '2:1 pattern & 3 colours',
      strip: 'g.gogo',
      when: (v) => colours(v) === 3,
      next: side(
        "Which side's middle sticker has the colour of the other side's headlights?",
        (P) => `${P.name} edge matches ${other(P).name} lights`,
        (v, P) => v[P.mid] === v[other(P).outer],
        'Ua',
      ),
    },
  ],
};

const lightsBar = {
  q: 'Where is the bar of 2, and how many colours are there?',
  options: [
    ['At the front corner, 3 colours', 'inside bar & 3 colours', 'gbgoob', barFront, 3, 'T'],
    ['At the front corner, 4 colours', 'inside bar & 4 colours', 'grgoob', barFront, 4, byLights('Ra')],
    ['At the outer corner, 3 colours', 'outer bar & 3 colours', 'gogobb', barOuter, 3, byLights('Aa')],
    ['At the outer corner, 4 colours', 'outer bar & 4 colours', 'grgobb', barOuter, 4, byLights('Ga')],
  ].map(([label, short, strip, at, n, next]) => ({ label, short, strip, when: (v) => at(v, other(lightsSide(v))) && colours(v) === n, next })),
};

const loneLights = firstFit(`What about the headlights? ${FIRST}`, [
  { label: 'They start a checkerboard of 5 stickers', short: '5-checker', strip: 'gogog.', when: (v) => checker(v, 5), next: byLights('Rb') },
  { label: 'They start a checkerboard of 4 stickers', short: '4-checker', strip: 'gogo..', when: (v) => checker(v, 4), next: byLights('Gc') },
  {
    label: 'They enclose their opposite colour',
    short: enclose[0],
    strip: 'gbg...',
    when: (v) => enclosesOpp(v, lightsSide(v)),
    next: byLights((P, m) => yesNo(
      "Does the other side's middle sticker match the headlights?",
      edgeMatches(other(P)),
      (v) => v[other(P).mid] === v[P.outer],
      m('Gd'),
      m('Gb'),
    )),
  },
  { label: 'They enclose an adjacent colour', short: enclose[1], strip: 'grg...', when: (v) => enclosesAdj(v, lightsSide(v)), next: byLights('Ab') },
]);

const bothFront = (v) => barFront(v, LEFT) && barFront(v, RIGHT);
const oneFront = (v) => barFront(v, LEFT) !== barFront(v, RIGHT);
const outerBarSide = "Which side's bar is at the outer corner?";
const doubleBar = {
  q: 'Where are the bars?',
  options: [
    { label: 'Both at the outer corners', short: 'both outside', strip: 'gg..oo', when: (v) => barOuter(v, LEFT) && barOuter(v, RIGHT), next: 'Y' },
    {
      label: 'Both at the front corner, with bookends',
      short: 'both inside & bookends',
      strip: 'bggoob',
      when: (v) => bothFront(v) && bookends(v),
      next: side('Which bar is the opposite colour of the bookends?', (P) => `${P.name} bar opp to bookends`, (v, P) => opp(v[P.mid], v[0]), 'Ab'),
    },
    { label: 'Both at the front corner, no bookends', short: 'both inside & no bookends', strip: 'bggoor', when: (v) => bothFront(v) && !bookends(v), next: 'V' },
    {
      label: 'One at the front corner, one at an outer corner, with bookends',
      short: 'same side & bookends',
      strip: 'gg.rrg',
      when: (v) => oneFront(v) && bookends(v),
      next: side(outerBarSide, onThe('outer bar'), barOuter, 'Ja'),
    },
    {
      label: 'One at the front corner, one at an outer corner, no bookends',
      short: 'same side & no bookends',
      strip: 'gg.rro',
      when: (v) => oneFront(v) && !bookends(v),
      next: side(outerBarSide, onThe('outer bar'), barOuter, 'Nb'),
    },
  ],
};

const outsideBar = firstFit(`What else? ${FIRST}`, [
  { label: 'No bookends', short: 'no bookends', strip: 'gg...o', when: (v) => !bookends(v), next: 'V' },
  {
    label: "A colour adjacent to the bar's appears twice",
    short: 'adj appears twice',
    strip: 'ggo.og',
    when: (v) => v.some((c) => adj(c, barColour(v)) && count(v, c) === 2),
    next: byBar('Ra'),
  },
  { label: "The bar's opposite colour appears twice", short: 'opp appears twice', strip: 'ggb.bg', when: (v) => count(v, OPPOSITE[barColour(v)]) === 2, next: byBar('Gd') },
  {
    label: 'The sticker next to the bar is an adjacent colour, 4 colours in all',
    short: 'adj by bar & 4 colours',
    strip: 'ggo..g',
    when: (v) => adj(v[barSide(v).front], barColour(v)) && colours(v) === 4,
    next: 'T',
  },
  {
    label: 'The sticker next to the bar is its opposite colour, 4 colours in all',
    short: 'opp by bar & 4 colours',
    strip: 'ggb..g',
    when: (v) => opp(v[barSide(v).front], barColour(v)) && colours(v) === 4,
    next: byBar('Aa'),
  },
]);

const insideBar = {
  q: 'Bookends?',
  options: [
    { label: "Yes, a colour adjacent to the bar's", short: 'bookends adj colour', strip: 'rgg..r', when: (v) => bookends(v) && adj(v[0], barColour(v)), next: byBar('Ga') },
    { label: "Yes, the bar's opposite colour", short: 'bookends opp colour', strip: 'bgg..b', when: (v) => bookends(v) && opp(v[0], barColour(v)), next: byBar('Gb') },
    { label: 'No', short: 'no bookends', strip: 'bgg..r', when: (v) => !bookends(v), next: 'Y' },
  ],
};

const twiceSide = "Which side's middle sticker has the colour that appears twice?";
const twiceMid = (v, s) => count(v, v[s.mid]) === 2;
const twiceShort = (s) => `${s.name} edge appears twice`;
const bookendsNoBar = firstFit(`What's between the bookends? ${FIRST}`, [
  { label: 'A checkerboard of 4 stickers', short: 'enclosed 4-checker', strip: 'grbrbg', when: (v) => checker(v, 4), next: 'F' },
  {
    label: "A colour adjacent to the bookends' colour, twice",
    short: 'adj appears twice',
    strip: 'gr.r.g',
    when: (v) => v.some((c) => adj(c, v[0]) && count(v, c) === 2),
    next: side(twiceSide, twiceShort, twiceMid, 'Ra'),
  },
  {
    label: "The bookends' opposite colour, twice",
    short: 'opp appears twice',
    strip: 'gb.b.g',
    when: (v) => count(v, OPPOSITE[v[0]]) === 2,
    next: side(twiceSide, twiceShort, twiceMid, 'Gc'),
  },
]);

// Five stickers in a row like a checkerboard, except that the middle one is the opposite
// colour of the ends.
const checkerOppMiddle = (v) => [0, 1].some((i) => v[i] === v[i + 4] && v[i + 1] === v[i + 3] && opp(v[i + 2], v[i]));
const noBookends = {
  q: 'Which of these do you see?',
  options: [
    { label: 'A checkerboard of the 4 inner stickers', short: 'inner 4-checker', strip: 'grbrbo', when: (v) => checker(v, 4), next: 'V' },
    { label: 'The far left pair of stickers repeats at the far right', short: 'outer 4-checker', strip: 'go..go', when: (v) => v[0] === v[4] && v[1] === v[5], next: 'Y' },
    { label: 'A checkerboard of 5 stickers, except the middle one is the opposite colour', short: '5-checker with opp middle', strip: 'grbrgo', when: checkerOppMiddle, next: 'E' },
  ],
};

const PATTERNS = firstFit(`What do you see? ${FIRST}`, [
  { label: 'A bar of 3: a whole side one colour', short: '3-bar', strip: 'ggg...', when: (v) => full(v, LEFT) || full(v, RIGHT), next: bar3 },
  {
    label: 'Headlights on both sides: both corners of a side the same colour',
    short: 'double lights',
    strip: 'g.go.o',
    when: (v) => lights(v, LEFT) && lights(v, RIGHT),
    next: doubleLights,
  },
  {
    label: 'Headlights on one side, a bar of 2 (two neighbouring stickers of one colour) on the other',
    short: 'lights + 2-bar',
    strip: 'g.goo.',
    when: (v) => [LEFT, RIGHT].some((s) => lights(v, s) && bar(v, other(s))),
    next: lightsBar,
  },
  { label: 'Headlights on one side, no bar', short: 'lone lights', strip: 'g.g...', when: (v) => lights(v, LEFT) || lights(v, RIGHT), next: loneLights },
  { label: 'Two bars of 2', short: 'double 2-bar', strip: 'gg.rr.', when: (v) => bar(v, LEFT) && bar(v, RIGHT), next: doubleBar },
  { label: 'One bar of 2, at an outer corner', short: 'outside 2-bar', strip: 'gg....', when: (v) => barOuter(v, LEFT) || barOuter(v, RIGHT), next: outsideBar },
  { label: 'One bar of 2, at the front corner', short: 'inside 2-bar', strip: '.gg...', when: (v) => barFront(v, LEFT) || barFront(v, RIGHT), next: insideBar },
  { label: 'Bookends: the far left and far right stickers match', short: 'bookends, no bar', strip: 'g....g', when: bookends, next: bookendsNoBar },
  { label: 'None of these', short: 'no bookends', strip: 'g....o', when: () => true, next: noBookends },
]);

// The same tree when a case and its mirror are one answer (setting "Merge mirrors"): leaves
// name the answer (pll.js:group), and a question whose answers all lead to the same one is
// left out.
function merged(node) {
  if (typeof node === 'string') return group(node, true);
  const options = node.options.map((o) => ({ ...o, next: merged(o.next) }));
  const leaf = options[0].next;
  return typeof leaf === 'string' && options.every((o) => o.next === leaf) ? leaf : { q: node.q, options };
}
const TREES = [CORNERS, PATTERNS].map((t) => [t, merged(t)]);

// The tree to use: corner-first, or with `patterns` pattern-first. Leaves are case names, or
// with `merge` answers that count mirrors as one.
export const tree = (merge, patterns = false) => TREES[+patterns][+merge];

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
const PATHS = new Map(TREES.flat().map((t) => [t, paths(t)]));

// The tree's reasoning for "is this view `name`?" (a leaf of tree(merge, patterns)), along
// the path to `name` that follows the view furthest: a step per question, with the `option`
// the path takes. Steps up to the split hold (`holds: true`). The step where the path leaves
// the view's own path fails (`holds: false`, `here` = the option that applies). Later steps
// belong to a branch this view isn't in, so they aren't judged (`holds: null`). For the right
// answer every step holds.
export function explain(v, name, merge = false, patterns = false) {
  const split = (path) => {
    const i = path.findIndex(({ option }) => !option.when(v));
    return i === -1 ? Infinity : i;
  };
  const path = PATHS.get(tree(merge, patterns)).get(name).reduce((best, p) => (split(p) > split(best) ? p : best));
  const at = split(path);
  return path.map(({ node, option }, i) => ({
    q: node.q,
    option,
    holds: i < at ? true : i === at ? false : null,
    here: i === at ? node.options.find((o) => o.when(v)) : null,
  }));
}
