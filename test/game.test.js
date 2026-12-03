import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLL, questionState, group, views } from '../public/js/pll.js';
import { COLOURS } from '../public/js/cube.js';
import { tree, view } from '../public/js/tree.js';
import { STAGES, LOOKS, newCases, stageCases, newLooks, deck, draw, settle, restore, cleared } from '../public/js/game.js';

const guide = tree(true, true);
const cardOf = (look) => guide.options.findIndex((o) => o.next.options.includes(look.rule));

test('every stage brings in new cases, and each case comes in once', () => {
  const answers = STAGES.flatMap((s) => s.answers);
  assert.deepEqual([...answers].sort(), [...new Set(PLL.map((p) => group(p.name, true)))].sort());
  STAGES.forEach((_, k) => assert.ok(newCases(k).length, `stage ${k + 1}`));
  assert.deepEqual(stageCases(STAGES.length - 1), PLL);
});

test("stages reach the guide's cards in order, and a look comes up once both its case and its card are in", () => {
  const cards = STAGES.map((s) => s.cards);
  assert.deepEqual(cards, [...cards].sort((a, b) => a - b));
  assert.equal(cards.at(-1), guide.options.length);
  assert.equal(LOOKS.length, PLL.reduce((n, p) => n + views(p.name), 0));
  for (const look of LOOKS) {
    const ready = (k) => STAGES[k].cards > cardOf(look) && stageCases(k).includes(look.case);
    assert.ok(ready(look.stage) && (look.stage === 0 || !ready(look.stage - 1)), look.id);
  }
  // so each stage asks each case it brings in, and the last one every look there is
  STAGES.forEach((_, k) => {
    for (const p of newCases(k)) assert.ok(newLooks(k).some((l) => l.case === p), `stage ${k + 1}: ${p.name}`);
  });
});

test("a look's rule is the guide's for that case from that angle, whatever the AUF, cube rotation and colours", () => {
  for (const look of LOOKS) {
    const n = views(look.case.name);
    for (const top of COLOURS) for (let auf = 0; auf < 4; auf++) for (let yaw = 0; yaw < 4; yaw++) {
      if ((auf + yaw) % n !== look.angle) continue;
      const v = view(questionState(look.case, auf, yaw, top), top);
      const pattern = guide.options.find((o) => o.when(v));
      assert.equal(pattern.next.options.find((o) => o.when(v)), look.rule, `${look.id} ${top} ${auf} ${yaw}`);
    }
  }
});

test("a stage's deck asks each new look twice and as many different looks of earlier stages", () => {
  STAGES.forEach((_, k) => {
    const fresh = newLooks(k).map((l) => l.id);
    const ids = deck(k);
    const count = (id) => ids.filter((x) => x === id).length;
    for (const id of fresh) assert.equal(count(id), 2, id);
    const review = ids.filter((id) => !fresh.includes(id));
    const earlier = LOOKS.filter((l) => l.stage < k).map((l) => l.id);
    assert.equal(review.length, Math.min(fresh.length, earlier.length), `stage ${k + 1}`);
    assert.ok(review.every((id) => earlier.includes(id) && count(id) === 1), `stage ${k + 1}`);
  });
});

test('draw avoids the case just asked while another is left; right takes a copy off the deck, wrong adds one', () => {
  for (let i = 0; i < 50; i++) assert.equal(draw(['Ua@0', 'T@2', 'Ua@1'], 'Ua').id, 'T@2');
  assert.equal(draw(['Ua@1'], 'Ua').id, 'Ua@1');
  const left = ['T@2', 'T@2', 'Ua@1'];
  settle(left, 'T@2', true);
  assert.deepEqual(left, ['T@2', 'Ua@1']);
  settle(left, 'Ua@1', false, null);
  assert.deepEqual(left, ['T@2', 'Ua@1', 'Ua@1']);
  settle(left, 'T@2', false, 'Ua');
  assert.deepEqual(left, ['T@2', 'Ua@1', 'Ua@1', 'T@2', 'T@2', 'T@2']);
});

test('a saved game is kept as far as it fits the stages and looks there are, with the stage played unlocked', () => {
  const last = STAGES.length - 1;
  assert.deepEqual(restore(undefined), { stage: 0, left: null, done: 0, unlocked: 0 });
  assert.deepEqual(restore({ stage: 2, left: ['T@2', 'X@9'], done: 3, unlocked: 4 }), { stage: 2, left: ['T@2'], done: 3, unlocked: 4 });
  assert.deepEqual(restore({ stage: 2, left: ['X@9'], done: 3 }), { stage: 2, left: null, done: 0, unlocked: 2 });
  assert.deepEqual(restore({ stage: STAGES.length, left: ['T@2'], done: 1, unlocked: 99 }), { stage: 0, left: null, done: 0, unlocked: last });
});

test('clearing a stage unlocks the next one and puts it up; after the last, the first is up and all stay unlocked', () => {
  const last = STAGES.length - 1;
  assert.deepEqual(cleared({ stage: 0, left: [], done: 20, unlocked: 0 }), { stage: 1, left: null, done: 0, unlocked: 1 });
  assert.deepEqual(cleared({ stage: 1, left: [], done: 21, unlocked: 5 }), { stage: 2, left: null, done: 0, unlocked: 5 });
  assert.deepEqual(cleared({ stage: last, left: [], done: 30, unlocked: last }), { stage: 0, left: null, done: 0, unlocked: last });
});
