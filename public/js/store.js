import { PLL } from './pll.js';

// Everything lives in localStorage on this device.
const KEY = 'twosidepll.v1';

// `mode`: 'quiz' (Practice), 'tree' (Learn) or 'game'; `game`: the game's progress (game.js:restore).
const defaults = () => ({ theme: null, mode: 'quiz', choices: 6, top: 'yellow', timer: false, gray: false, merge: true, patterns: true, cases: PLL.map((p) => p.name), stats: {}, game: { stage: 0, left: null, done: 0 } });

export function load() {
  try {
    return { ...defaults(), ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return defaults();
  }
}

export function save(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // storage unavailable (private mode / quota): the session still works
  }
}
