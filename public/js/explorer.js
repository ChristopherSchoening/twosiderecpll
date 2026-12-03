import { SCHEME } from './cube.js';
import { PLL, arrows } from './pll.js';
import { renderTopView } from './render.js';

// The algorithm explorer: every case with its top-down diagram (yellow on top) and algorithm.
export function renderExplorer(el) {
  el.replaceChildren(...PLL.map((p) => {
    const diagram = Object.assign(document.createElement('div'), { className: 'topview' });
    renderTopView(diagram, arrows(p), SCHEME.U);
    diagram.setAttribute('role', 'img');
    diagram.setAttribute('aria-label', `${p.name} from above: arrows show where the alg moves each piece`);
    const name = Object.assign(document.createElement('b'), { textContent: p.name });
    const alg = Object.assign(document.createElement('code'), { textContent: p.alg });
    const row = Object.assign(document.createElement('div'), { className: 'alg' });
    row.append(diagram, name, alg);
    return row;
  }));
}
