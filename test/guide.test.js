import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tree } from '../public/js/tree.js';
import { examples } from '../public/js/guide.js';

test('every pattern and rule of the guide shows its strip on a real cube that takes it', () => {
  const found = examples();
  (function check(node) {
    if (typeof node === 'string') return;
    for (const o of node.options) {
      assert.match(o.strip, /^[gobr.]{6}$/, o.label);
      assert.ok(found.has(o), `no cube through "${o.label}" shows ${o.strip}`);
      check(o.next);
    }
  })(tree(true, true));
});
