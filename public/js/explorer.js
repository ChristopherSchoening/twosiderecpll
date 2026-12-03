import { SCHEME } from './cube.js';
import { PLL, arrows } from './pll.js';
import { renderTopView } from './render.js';
import { algNode, LEGEND } from './alg.js';

// The algorithm explorer: a key to how algorithms are marked up (alg.js), then every case with
// its top-down diagram (yellow on top) and algorithm.
export function renderExplorer(legend, el) {
  legend.replaceChildren(...LEGEND.map(({ alg, text }) => {
    const code = Object.assign(document.createElement('code'), { className: 'alg-code' });
    code.append(algNode(alg));
    const li = document.createElement('li');
    li.append(code, ` ${text}`);
    return li;
  }));
  el.replaceChildren(...PLL.map((p) => {
    const diagram = Object.assign(document.createElement('div'), { className: 'topview' });
    renderTopView(diagram, arrows(p), SCHEME.U);
    diagram.setAttribute('role', 'img');
    diagram.setAttribute('aria-label', `${p.name} from above: arrows show where the alg moves each piece`);
    const name = Object.assign(document.createElement('b'), { textContent: p.name });
    const alg = Object.assign(document.createElement('code'), { className: 'alg-code' });
    alg.append(algNode(p.alg));
    const row = Object.assign(document.createElement('div'), { className: 'alg' });
    row.append(diagram, name, alg);
    return row;
  }));
}
