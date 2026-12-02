import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLL, questionState } from '../public/js/pll.js';
import { COLOURS } from '../public/js/cube.js';
import { TREE, view, explain } from '../public/js/tree.js';

// Follow the tree for one view, asserting exactly one option applies at every step.
function walk(v, used) {
  let node = TREE;
  while (typeof node !== 'string') {
    const hits = node.options.filter((o) => o.when(v));
    assert.equal(hits.length, 1, `${node.q}: ${hits.length} options apply to ${v}`);
    used.add(hits[0]);
    node = hits[0].next;
  }
  return node;
}

test('decision tree identifies every case under every AUF, rotation and top colour, with no dead branches', () => {
  const used = new Set();
  for (const top of COLOURS) for (const p of PLL) for (let auf = 0; auf < 4; auf++) for (let yaw = 0; yaw < 4; yaw++) {
    assert.equal(walk(view(questionState(p, auf, yaw, top), top), used), p.name, `${top} ${p.name} auf ${auf} yaw ${yaw}`);
  }
  const all = [];
  (function collect(node) {
    if (typeof node === 'string') return;
    for (const o of node.options) { all.push([node.q, o]); collect(o.next); }
  })(TREE);
  for (const [q, o] of all) assert.ok(used.has(o), `never used: ${q} → ${o.label}`);
});

test('explain: every step holds for the right case; for any other, exactly one step fails, on the real path', () => {
  for (const p of PLL) for (let auf = 0; auf < 4; auf++) {
    const v = view(questionState(p, auf, 0, 'blue'), 'blue');
    const right = explain(v, p.name);
    assert.ok(right.every((s) => s.holds === true), `${p.name} auf ${auf}`);
    for (const other of PLL) {
      if (other === p) continue;
      const steps = explain(v, other.name);
      const at = steps.findIndex((s) => s.holds === false);
      assert.ok(at >= 0 && steps.filter((s) => s.holds === false).length === 1, `${p.name} vs ${other.name}`);
      // the failing question is the one the right path asks at that depth, and `here` is its answer
      assert.equal(steps[at].q, right[at].q);
      assert.equal(steps[at].here, right[at].label);
    }
  }
});
