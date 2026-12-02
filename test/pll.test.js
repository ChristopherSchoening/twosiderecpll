import { test } from 'node:test';
import assert from 'node:assert/strict';
import { solved, apply, invert, stickers, scheme, COLOURS, SCHEME, FACES } from '../public/js/cube.js';
import { PLL, questionState, arrows, group, members } from '../public/js/pll.js';
import { newQuestion, review } from '../public/js/quiz.js';

const key = (s) => `${s.pos}|${s.n}|${s.color}`;
const fingerprint = (state) => stickers(state).map(key).sort().join(';');
const faceOf = (n) => Object.keys(FACES).find((f) => FACES[f].join() === n.join());

// Bottom two layers and the whole top face are solved; only the top layer's side stickers may differ.
function isPllCase(state) {
  return stickers(state).every((s) => (s.pos[1] === 1 && s.n[1] === 0) || s.color === SCHEME[faceOf(s.n)]);
}

// Side stickers of the top layer, in ring order, as (home side of colour - side of position) mod 4,
// canonicalised over AUF / whole-cube y rotation.
const HOME = { green: 0, orange: 1, blue: 2, red: 3 };
function signature(state) {
  const at = new Map(stickers(state).map((s) => [`${s.pos}|${s.n}`, s.color]));
  const ring = [];
  for (const x of [-1, 0, 1]) ring.push(at.get(`${x},1,1|0,0,1`));
  for (const z of [1, 0, -1]) ring.push(at.get(`1,1,${z}|1,0,0`));
  for (const x of [1, 0, -1]) ring.push(at.get(`${x},1,-1|0,0,-1`));
  for (const z of [-1, 0, 1]) ring.push(at.get(`-1,1,${z}|-1,0,0`));
  const delta = ring.map((c, i) => (HOME[c] - Math.floor(i / 3) + 4) % 4);
  const forms = [];
  for (let s = 0; s < 4; s++) for (let c = 0; c < 4; c++) {
    forms.push(delta.map((_, i) => (delta[(i + 3 * s) % 12] + c) % 4).join(''));
  }
  return forms.sort()[0];
}

test('invert undoes an algorithm', () => {
  const alg = "R U2 M' x y' D2 r";
  assert.equal(fingerprint(apply(apply(solved(), alg), invert(alg))), fingerprint(solved()));
});

for (const p of PLL) {
  test(`${p.name}: alg yields a valid PLL case and the question state is solved by it`, () => {
    assert.ok(isPllCase(apply(solved(), p.alg)), 'bottom layers / top face broken by alg');
    assert.equal(fingerprint(apply(questionState(p, 0, 0), p.alg)), fingerprint(solved()));
  });
}

test('every top colour gives a scheme of a real cube: same opposite pairs as the standard one', () => {
  const pairs = (s) => ['UD', 'FB', 'RL'].map(([a, b]) => [s[a], s[b]].sort().join('/')).sort();
  for (const top of COLOURS) {
    const s = scheme(top);
    assert.equal(s.U, top);
    assert.deepEqual(pairs(s), pairs(SCHEME));
  }
});

test('questionState works in every colour scheme: the alg solves it and the top face has the top colour', () => {
  for (const top of COLOURS) for (const p of PLL) {
    const state = questionState(p, 1, 2, top);
    assert.ok(stickers(state).filter((st) => st.n[1] === 1).every((st) => st.color === top), `${top} ${p.name} top face`);
    assert.equal(fingerprint(apply(questionState(p, 0, 0, top), p.alg)), fingerprint(solved(scheme(top))));
  }
});

test('all 21 cases are distinct', () => {
  assert.equal(PLL.length, 21);
  assert.equal(new Set(PLL.map((p) => signature(apply(solved(), p.alg)))).size, 21);
});

test('question state stays recognisable under AUF and yaw', () => {
  for (const p of PLL) {
    const base = signature(questionState(p, 0, 0));
    for (let auf = 0; auf < 4; auf++) for (let yaw = 0; yaw < 4; yaw++) {
      assert.equal(signature(questionState(p, auf, yaw)), base);
    }
  }
});

test('newQuestion offers the answer exactly once, never repeats last', () => {
  for (const choices of [4, 6, 9, 21]) for (let i = 0; i < 50; i++) {
    const q = newQuestion({ choices, last: 'T' });
    assert.notEqual(q.target.name, 'T');
    assert.equal(q.answer, q.target.name);
    assert.equal(q.options.filter((o) => o === q.answer).length, 1);
    assert.equal(q.options.length, choices);
  }
});

test('newQuestion draws target and options only from the chosen cases, capped by their number', () => {
  const cases = PLL.filter((p) => ['Aa', 'T', 'Z'].includes(p.name));
  for (let i = 0; i < 50; i++) {
    const q = newQuestion({ choices: 6, last: 'T', cases });
    assert.notEqual(q.target.name, 'T');
    assert.deepEqual(q.options, ['Aa', 'T', 'Z']);
  }
  const pair = PLL.filter((p) => ['H', 'Ua'].includes(p.name));
  assert.equal(newQuestion({ choices: 4, last: 'H', cases: pair }).target.name, 'Ua');
});

test('newQuestion favours struggling cases more the worse they go, without always picking the worst', () => {
  const cases = PLL.filter((p) => ['Aa', 'T', 'Z', 'H'].includes(p.name));
  const stats = {
    Aa: { seen: 20, correct: 20, ms: 20000 },
    T: { seen: 20, correct: 15, ms: 20000 },
    Z: { seen: 20, correct: 5, ms: 20000 },
    H: { seen: 20, correct: 20, ms: 20000 },
  };
  const count = { Aa: 0, T: 0, Z: 0, H: 0 };
  for (let i = 0; i < 4000; i++) count[newQuestion({ choices: 4, cases, stats }).target.name]++;
  assert.ok(count.Z > count.T && count.T > count.Aa && count.T > count.H, JSON.stringify(count));
  assert.ok(count.Z < 4000 && count.Aa > 0 && count.H > 0, JSON.stringify(count));
});

test('top-down diagrams have each case\'s standard arrows', () => {
  // C / E: corner / edge swap (two-headed arrow), c / e: one step of a corner / edge cycle.
  const expected = {
    Aa: 'ccc', Ab: 'ccc', E: 'CC', F: 'CE', Ga: 'ccceee', Gb: 'ccceee', Gc: 'ccceee', Gd: 'ccceee',
    H: 'EE', Ja: 'CE', Jb: 'CE', Na: 'CE', Nb: 'CE', Ra: 'CE', Rb: 'CE', T: 'CE',
    Ua: 'eee', Ub: 'eee', V: 'CE', Y: 'CE', Z: 'EE',
  };
  const corner = ([c, r]) => c !== 1 && r !== 1;
  for (const p of PLL) {
    const kinds = arrows(p).map((a) => {
      assert.equal(corner(a.from), corner(a.to), `${p.name} mixes a corner and an edge`);
      assert.ok([...a.from, ...a.to].every((v) => v >= 0 && v <= 2) && a.from.join() !== '1,1');
      const k = corner(a.from) ? 'c' : 'e';
      return a.swap ? k.toUpperCase() : k;
    });
    assert.equal(kinds.sort().join(''), expected[p.name], p.name);
  }
  // Orientation: T swaps the right corners and the left/right edges; Jb the right corners
  // and the right/front edges.
  const swaps = (name) => arrows(PLL.find((p) => p.name === name)).map((a) => [a.from, a.to].sort().join(' ')).sort();
  assert.deepEqual(swaps('T'), ['0,1 2,1', '2,0 2,2']);
  assert.deepEqual(swaps('Jb'), ['1,2 2,1', '2,0 2,2']);
});

test('newQuestion uses the chosen top colour, or any colour when random', () => {
  assert.equal(newQuestion({ choices: 4, top: 'red' }).top, 'red');
  const seen = new Set();
  for (let i = 0; i < 300; i++) seen.add(newQuestion({ choices: 4, top: 'random' }).top);
  assert.deepEqual([...seen].sort(), [...COLOURS].sort());
});

test('review moves a case up a box when right and back to the start when missed, with growing delays', () => {
  const stat = {};
  const dues = [];
  for (let i = 0; i < 8; i++) { review(stat, true, 1000); dues.push(stat.due - 1000); }
  assert.deepEqual(dues.slice(0, 3), [2 * 60e3, 10 * 60e3, 24 * 3600e3]);
  assert.ok(dues.every((d, i) => i === 0 || d >= dues[i - 1]));
  assert.equal(dues[7], dues[6], 'the last box repeats');
  review(stat, false, 1000);
  assert.deepEqual(stat, { box: 0, due: 1000 });
});

test('newQuestion only asks cases that are due, and any case when none is', () => {
  const cases = PLL.filter((p) => ['Aa', 'T', 'Z'].includes(p.name));
  const now = 1e6;
  const stats = { Aa: { due: now + 1 }, T: { due: now }, Z: { due: now + 5 } };
  for (let i = 0; i < 50; i++) assert.equal(newQuestion({ choices: 4, cases, stats, now }).target.name, 'T');
  // nothing due (except the case just asked): still asks something, never the last
  const later = { Aa: { due: now + 1 }, T: { due: now + 2 }, Z: { due: now + 5 } };
  const seen = new Set();
  for (let i = 0; i < 100; i++) seen.add(newQuestion({ choices: 4, cases, stats: later, now, last: 'Z' }).target.name);
  assert.deepEqual([...seen].sort(), ['Aa', 'T']);
});

test('merging mirrors: one answer per mirror pair, G split into its two pairs, others unchanged', () => {
  const answers = [...new Set(PLL.map((p) => group(p.name, true)))];
  assert.deepEqual(answers, ['A', 'E', 'F', 'Ga/Gc', 'Gb/Gd', 'H', 'J', 'N', 'R', 'T', 'U', 'V', 'Y', 'Z']);
  assert.deepEqual(members('U', true).map((p) => p.name), ['Ua', 'Ub']);
  assert.deepEqual(members('Gb/Gd', true).map((p) => p.name), ['Gb', 'Gd']);
  for (const p of PLL) assert.equal(group(p.name, false), p.name);
});

test('newQuestion with merged mirrors offers answers, not cases, capped by their number', () => {
  for (let i = 0; i < 100; i++) {
    const q = newQuestion({ choices: 21, merge: true });
    assert.equal(q.answer, group(q.target.name, true));
    assert.equal(q.options.length, 14);
    assert.equal(q.options.filter((o) => o === q.answer).length, 1);
  }
  const cases = PLL.filter((p) => ['Ra', 'Rb', 'T'].includes(p.name));
  for (let i = 0; i < 20; i++) assert.deepEqual(newQuestion({ choices: 6, cases, merge: true }).options, ['R', 'T']);
});
