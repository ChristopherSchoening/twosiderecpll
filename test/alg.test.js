import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLL } from '../public/js/pll.js';
import { segment, TRIGGERS } from '../public/js/alg.js';

const moves = (parts) => parts.flatMap((p) => p.moves ?? [p.move]).join(' ');

test('marking up an algorithm keeps its moves and their order', () => {
  for (const p of PLL) assert.equal(moves(segment(p.alg)), p.alg, p.name);
});

test('every trigger occurs in some algorithm', () => {
  const kinds = new Set(PLL.flatMap((p) => segment(p.alg).map((s) => s.kind)));
  for (const t of TRIGGERS) assert.ok(kinds.has(t.kind), t.name);
});

test('triggers, repeats and set-up/undo pairs are found', () => {
  const show = (alg) => segment(alg).map((s) => (s.moves ? `${s.kind}(${s.moves.join(' ')})`
    : s.setup ? `<${s.move}` : s.undoes ? `${s.move}>` : s.move)).join(' ');
  assert.equal(show("F R U' R' U' R U R' F' R U R' U' R' F R F'"),
    "<F R U' R' U' R U R' F'> sexy(R U R' U') sledge(R' F R F')");
  assert.equal(show("M' U M2 U M2 U M' U2 M2"), "M' repeat(U M2) repeat(U M2) U M' U2 M2");
  assert.equal(show("x R' U R' D2 R U' R' D2 R2 x'"), "<x R' U R' <D2 R U' R' D2> R2 x'>");
  // R, U and M are working turns, not set-ups.
  assert.equal(show("R U R' U2 R U' R'"), "R U R' U2 R U' R'");
});
