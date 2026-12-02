// Sticker-level cube simulator.
// Coordinates: x = right, y = up, z = towards the viewer (front). Each cubie sits at
// pos in {-1,0,1}^3 and carries stickers {n: outward normal, color}.

export const FACES = {
  U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1], R: [1, 0, 0], L: [-1, 0, 0],
};

// Standard scheme seen with yellow on top: green front, orange right.
export const SCHEME = { U: 'yellow', D: 'white', F: 'green', B: 'blue', R: 'orange', L: 'red' };

export const COLOURS = Object.values(SCHEME);

export function solved(scheme = SCHEME) {
  const cubies = [];
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
    if (!x && !y && !z) continue;
    const pos = [x, y, z];
    const stickers = Object.entries(FACES)
      .filter(([, n]) => n[0] * x + n[1] * y + n[2] * z === 1)
      .map(([face, n]) => ({ n, color: scheme[face] }));
    cubies.push({ pos, stickers });
  }
  return cubies;
}

// One right-handed quarter turn (+90°) about each axis.
const QUARTER = {
  x: ([x, y, z]) => [x, -z, y],
  y: ([x, y, z]) => [z, y, -x],
  z: ([x, y, z]) => [-y, x, z],
};

function rotate(v, axis, turns) {
  let r = v;
  for (let i = ((turns % 4) + 4) % 4; i > 0; i--) r = QUARTER[axis](r);
  return r;
}

// name -> [axis, affected layers along that axis, right-handed quarter turns for a clockwise move]
const ALL = [-1, 0, 1];
const MOVES = {
  R: ['x', [1], -1], L: ['x', [-1], 1], M: ['x', [0], 1],
  r: ['x', [0, 1], -1], l: ['x', [-1, 0], 1], x: ['x', ALL, -1],
  U: ['y', [1], -1], D: ['y', [-1], 1], E: ['y', [0], 1],
  u: ['y', [0, 1], -1], d: ['y', [-1, 0], 1], y: ['y', ALL, -1],
  F: ['z', [1], -1], B: ['z', [-1], 1], S: ['z', [0], -1],
  f: ['z', [0, 1], -1], b: ['z', [-1, 0], 1], z: ['z', ALL, -1],
};

function parse(alg) {
  return alg.trim().split(/\s+/).filter(Boolean).map((tok) => {
    const m = /^([RLUDFBMESrludfbxyz])(2|')?$/.exec(tok);
    if (!m) throw new Error(`Bad move "${tok}"`);
    return { name: m[1], suffix: m[2] ?? '' };
  });
}

export function invert(alg) {
  return parse(alg).reverse()
    .map(({ name, suffix }) => name + (suffix === '2' ? '2' : suffix === "'" ? '' : "'"))
    .join(' ');
}

export function apply(cubies, alg) {
  return parse(alg).reduce((state, { name, suffix }) => {
    const [axis, layers, turns] = MOVES[name];
    const t = turns * (suffix === '2' ? 2 : suffix === "'" ? -1 : 1);
    const i = 'xyz'.indexOf(axis);
    return state.map((c) => layers.includes(c.pos[i])
      ? { pos: rotate(c.pos, axis, t), stickers: c.stickers.map((s) => ({ ...s, n: rotate(s.n, axis, t) })) }
      : c);
  }, cubies);
}

// The colour scheme of a real cube with `top` on top: the standard one turned as a whole
// (so front/right keep their handedness), read off the centres.
const TURNS = ['', 'x', "x'", 'x2', 'z', "z'"];
export function scheme(top = SCHEME.U) {
  for (const turn of TURNS) {
    const centres = stickers(apply(solved(), turn)).filter((s) => s.pos.filter(Boolean).length === 1);
    const found = Object.fromEntries(Object.entries(FACES).map(([face, n]) => [
      face, centres.find((s) => s.n.join() === n.join()).color,
    ]));
    if (found.U === top) return found;
  }
  throw new Error(`Unknown colour "${top}"`);
}

// Flat list of {pos, n, color}, one per visible sticker.
export function stickers(cubies) {
  return cubies.flatMap((c) => c.stickers.map((s) => ({ pos: c.pos, n: s.n, color: s.color })));
}
