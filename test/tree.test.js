import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLL, questionState } from '../public/js/pll.js';
import { TREE, view } from '../public/js/tree.js';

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

test('decision tree identifies every case under every AUF and rotation, with no dead branches', () => {
  const used = new Set();
  for (const p of PLL) for (let auf = 0; auf < 4; auf++) for (let yaw = 0; yaw < 4; yaw++) {
    assert.equal(walk(view(questionState(p, auf, yaw)), used), p.name, `${p.name} auf ${auf} yaw ${yaw}`);
  }
  const all = [];
  (function collect(node) {
    if (typeof node === 'string') return;
    for (const o of node.options) { all.push([node.q, o]); collect(o.next); }
  })(TREE);
  for (const [q, o] of all) assert.ok(used.has(o), `never used: ${q} → ${o.label}`);
});
