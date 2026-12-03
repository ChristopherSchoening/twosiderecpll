// Only the faces the camera sees (front, right, top) are drawn.
const VISIBLE = { '0,0,1': 'front', '1,0,0': 'right', '0,1,0': 'top' };

// `grayF2L` draws the first two layers (everything below the top layer) gray, so only the
// last layer shows colours.
export function renderCube(el, stickers, grayF2L = false) {
  el.replaceChildren(...stickers.filter((s) => VISIBLE[s.n.join()]).map((s) => {
    const d = document.createElement('div');
    d.className = `st f-${VISIBLE[s.n.join()]} c-${grayF2L && s.pos[1] < 1 ? 'gray' : s.color}`;
    d.style.cssText = `--x:${s.pos[0]};--y:${s.pos[1]};--z:${s.pos[2]}`;
    return d;
  }));
}

let diagrams = 0;

// Top-down view of the last layer (back at the top) with the case's arrows from
// pll.js:arrows, in the colour of the top face. One grid cell is 10 units; arrowheads sit
// beyond the line ends.
export function renderTopView(el, arrows, top) {
  const head = `tv-head-${diagrams++}`; // ids are per document, and the explorer shows many diagrams
  const cells = [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => `<rect x="${10 * c}" y="${10 * r}" width="10" height="10"/>`));
  const lines = arrows.map(({ from, to, swap }) => {
    const [x1, y1, x2, y2] = [...from, ...to].map((v) => 10 * v + 5);
    const len = Math.hypot(x2 - x1, y2 - y1);
    // Keep the tips 2.5 short of the cell centres, and leave room for the 2.4-long heads.
    const at = (d) => [x1 + ((x2 - x1) * d) / len, y1 + ((y2 - y1) * d) / len].map((v) => v.toFixed(2));
    const [ax, ay] = at(swap ? 4.9 : 2.5);
    const [bx, by] = at(len - 4.9);
    return `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" marker-end="url(#${head})"${swap ? ` marker-start="url(#${head})"` : ''}/>`;
  });
  el.innerHTML = `<svg viewBox="-1 -1 32 32" class="c-${top}">
    <defs><marker id="${head}" class="tv-head" viewBox="0 0 10 10" refX="0" refY="5" markerWidth="3" markerHeight="3" orient="auto-start-reverse">
      <path d="M0 0L10 5L0 10z"/></marker></defs>
    <g class="tv-cells">${cells.join('')}</g><g class="tv-arrows">${lines.join('')}</g></svg>`;
}
