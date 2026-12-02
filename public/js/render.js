// Only the faces the camera sees (front, right, top) are drawn.
const VISIBLE = { '0,0,1': 'front', '1,0,0': 'right', '0,1,0': 'top' };

export function renderCube(el, stickers) {
  el.replaceChildren(...stickers.filter((s) => VISIBLE[s.n.join()]).map((s) => {
    const d = document.createElement('div');
    d.className = `st f-${VISIBLE[s.n.join()]} c-${s.color}`;
    d.style.cssText = `--x:${s.pos[0]};--y:${s.pos[1]};--z:${s.pos[2]}`;
    return d;
  }));
}
