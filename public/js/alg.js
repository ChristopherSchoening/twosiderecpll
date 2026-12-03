// Common patterns in an algorithm, shown the way cubers write them down: named triggers and
// repeated blocks in parentheses, each kind in its own colour, and set-up moves marked
// together with the later move that undoes them. Only grouping is added; the moves stay as
// written.

export const TRIGGERS = [
  { kind: 'sexy', name: 'Sexy move', moves: "R U R' U'" },
  { kind: 'reverse-sexy', name: 'Reverse sexy move', moves: "U R U' R'" },
  { kind: 'sledge', name: 'Sledgehammer', moves: "R' F R F'" },
];

// R, U and M are the turns the algorithms are made of, so an R undone by a later R' is no
// set-up; any other face or rotation undone later (x … x', D … D', F' … F) is one.
const WORKING = new Set(['R', 'U', 'M']);
const face = (m) => m.replace(/['2]/g, '');
const inverse = (m) => (m.endsWith('2') ? m : m.endsWith("'") ? m.slice(0, -1) : `${m}'`);

// The parts of `alg`, in order: a group { kind, name, moves } (a trigger, or one copy of a
// repeated block, kind 'repeat') or a single move { move }, which a set-up and its undo carry
// as { setup } and { undoes }, naming the other move of the pair. Triggers are found first,
// then repeats among the remaining moves, then set-up/undo pairs among the moves left over.
export function segment(alg) {
  const moves = alg.split(' ');
  const group = new Array(moves.length); // the group each move belongs to
  const free = (i, n) => moves.slice(i, i + n).length === n && group.slice(i, i + n).every((g) => !g);

  for (const t of TRIGGERS) {
    const seq = t.moves.split(' ');
    for (let i = 0; i <= moves.length - seq.length; i++) {
      if (free(i, seq.length) && seq.every((m, k) => moves[i + k] === m)) {
        const g = { kind: t.kind, name: t.name, moves: seq };
        group.fill(g, i, i + seq.length);
      }
    }
  }

  // A block of 2+ moves directly followed by copies of itself; the one covering the most
  // moves wins, the shorter block on a tie.
  for (let i = 0; i < moves.length; i++) {
    let best = null;
    for (let n = 2; free(i, 2 * n); n++) {
      const block = moves.slice(i, i + n);
      let copies = 1;
      while (free(i + copies * n, n) && block.every((m, k) => moves[i + copies * n + k] === m)) copies++;
      if (copies > 1 && (!best || copies * n > best.copies * best.n)) best = { n, copies };
    }
    if (!best) continue;
    for (let c = 0; c < best.copies; c++) {
      const start = i + c * best.n;
      group.fill({ kind: 'repeat', name: `Repeated ${best.copies}×`, moves: moves.slice(start, start + best.n) }, start, start + best.n);
    }
    i += best.n * best.copies - 1;
  }

  // A set-up is undone by the next turn of its face, if that is its inverse.
  const pair = [];
  moves.forEach((m, i) => {
    if (group[i] || pair[i] || WORKING.has(face(m))) return;
    const j = moves.findIndex((n, k) => k > i && face(n) === face(m));
    if (j > i + 1 && !group[j] && moves[j] === inverse(m)) {
      pair[i] = { move: m, setup: moves[j] };
      pair[j] = { move: moves[j], undoes: m };
    }
  });

  const parts = [];
  moves.forEach((m, i) => {
    if (!group[i]) parts.push(pair[i] ?? { move: m });
    else if (group[i] !== group[i - 1]) parts.push(group[i]);
  });
  return parts;
}

// `alg` as a <span>, with segment's groups and set-up/undo pairs styled (style.css .algtext).
export function algNode(alg) {
  const el = document.createElement('span');
  el.className = 'algtext';
  segment(alg).forEach((p, i) => {
    if (i) el.append(' ');
    if (!p.moves && !p.setup && !p.undoes) return el.append(p.move);
    const s = document.createElement('span');
    if (p.moves) {
      s.className = `trig t-${p.kind}`;
      s.textContent = `(${p.moves.join(' ')})`;
      s.title = p.name;
    } else {
      s.className = 'undo';
      s.textContent = p.move;
      s.title = p.setup ? `Set-up move, undone by ${p.setup}` : `Undoes ${p.undoes}`;
    }
    el.append(s);
  });
  return el;
}

// A key to the styles: one example of each.
export const LEGEND = [
  ...TRIGGERS.map((t) => ({ alg: t.moves, text: t.name })),
  { alg: 'M2 U M2 U', text: 'Repeated block' },
  { alg: "D R D'", text: 'Set-up move and its undo' },
];
