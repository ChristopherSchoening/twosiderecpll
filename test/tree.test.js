import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLL, questionState, group } from '../public/js/pll.js';
import { COLOURS } from '../public/js/cube.js';
import { tree, view, explain } from '../public/js/tree.js';

// Follow the tree for one view, asserting exactly one option applies at every step.
function walk(v, used, merge, patterns) {
  let node = tree(merge, patterns);
  while (typeof node !== 'string') {
    const hits = node.options.filter((o) => o.when(v));
    assert.equal(hits.length, 1, `${node.q}: ${hits.length} options apply to ${v}`);
    used.add(hits[0]);
    node = hits[0].next;
  }
  return node;
}

for (const patterns of [false, true]) for (const merge of [false, true]) {
  const as = ` (${patterns ? 'pattern' : 'corner'}-first${merge ? ', mirrors merged' : ''})`;

  test(`decision tree identifies every case under every AUF, rotation and top colour, with no dead branches${as}`, () => {
    const used = new Set();
    for (const top of COLOURS) for (const p of PLL) for (let auf = 0; auf < 4; auf++) for (let yaw = 0; yaw < 4; yaw++) {
      assert.equal(walk(view(questionState(p, auf, yaw, top), top), used, merge, patterns), group(p.name, merge), `${top} ${p.name} auf ${auf} yaw ${yaw}`);
    }
    const all = [];
    (function collect(node) {
      if (typeof node === 'string') return;
      // a question must tell answers apart, also in shorthand
      assert.ok(node.options.some((o) => o.next !== node.options[0].next || typeof o.next !== 'string'), `pointless: ${node.q}`);
      const shorts = node.options.map((o) => o.short);
      assert.ok(shorts.every((s) => typeof s === 'string' && s), `no shorthand: ${node.q}`);
      assert.equal(new Set(shorts).size, shorts.length, `same shorthand twice: ${node.q}`);
      for (const o of node.options) { all.push([node.q, o]); collect(o.next); }
    })(tree(merge, patterns));
    for (const [q, o] of all) assert.ok(used.has(o), `never used: ${q} → ${o.label}`);
  });

  test(`explain: every step holds for the right answer; for any other, exactly one step fails, on the real path${as}`, () => {
    const answers = [...new Set(PLL.map((p) => group(p.name, merge)))];
    for (const p of PLL) for (let auf = 0; auf < 4; auf++) {
      const v = view(questionState(p, auf, 0, 'blue'), 'blue');
      const answer = group(p.name, merge);
      const right = explain(v, answer, merge, patterns);
      assert.ok(right.every((s) => s.holds === true), `${p.name} auf ${auf}`);
      for (const other of answers) {
        if (other === answer) continue;
        const steps = explain(v, other, merge, patterns);
        const at = steps.findIndex((s) => s.holds === false);
        assert.ok(at >= 0 && steps.filter((s) => s.holds === false).length === 1, `${p.name} vs ${other}`);
        // the failing question is the one the right path asks at that depth, and `here` is its answer
        assert.equal(steps[at].q, right[at].q);
        assert.equal(steps[at].here, right[at].option);
      }
    }
  });
}
