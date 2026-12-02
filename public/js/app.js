import { PLL, questionState } from './pll.js';
import { stickers } from './cube.js';
import { renderCube } from './render.js';
import { newQuestion } from './quiz.js';
import { load, save } from './store.js';

const $ = (id) => document.getElementById(id);
const data = load();
const session = { right: 0, total: 0, streak: 0 };
let q = null;
let answered = false;
let shownAt = 0;
let timer = 0;

function applyTheme() {
  document.documentElement.style.colorScheme = data.theme ?? '';
}

function showQuestion() {
  clearTimeout(timer);
  q = newQuestion({ choices: data.choices, last: q?.target.name });
  answered = false;
  renderCube($('cube'), stickers(questionState(q.target, q.auf, q.yaw)));
  $('choices').replaceChildren(...q.options.map((p) => {
    const b = document.createElement('button');
    b.textContent = p.name;
    b.dataset.name = p.name;
    b.addEventListener('click', () => answer(p));
    return b;
  }));
  $('feedback').textContent = 'Which PLL is this?';
  $('feedback').className = 'feedback';
  $('next').hidden = true;
  shownAt = performance.now();
}

function answer(picked) {
  if (answered) return;
  answered = true;
  const ok = picked === q.target;
  const ms = performance.now() - shownAt;

  const stat = (data.stats[q.target.name] ??= { seen: 0, correct: 0, ms: 0 });
  stat.seen++;
  stat.ms += ms;
  if (ok) stat.correct++;
  save(data);

  session.total++;
  session.right += ok;
  session.streak = ok ? session.streak + 1 : 0;
  $('score').textContent = `${session.right}/${session.total} · streak ${session.streak}`;

  for (const b of $('choices').children) {
    b.disabled = true;
    if (b.dataset.name === q.target.name) b.classList.add('good');
    else if (b.dataset.name === picked.name) b.classList.add('bad');
  }
  const fb = $('feedback');
  fb.className = `feedback ${ok ? 'good' : 'bad'}`;
  fb.textContent = ok ? `✓ ${q.target.name}` : `✗ It was ${q.target.name} — ${q.target.alg}`;
  if (ok) {
    timer = setTimeout(showQuestion, 700);
  } else {
    $('next').hidden = false;
    $('next').focus();
  }
}

function renderStats() {
  const rows = PLL.map((p) => ({ name: p.name, ...data.stats[p.name] }))
    .sort((a, b) => (a.seen ? a.correct / a.seen : 2) - (b.seen ? b.correct / b.seen : 2));
  $('stats').replaceChildren(...rows.map((r) => {
    const tr = document.createElement('tr');
    const cells = r.seen
      ? [r.name, r.seen, `${Math.round((100 * r.correct) / r.seen)}%`, `${(r.ms / r.seen / 1000).toFixed(1)}s`]
      : [r.name, 0, '–', '–'];
    tr.append(...cells.map((c) => Object.assign(document.createElement('td'), { textContent: c })));
    return tr;
  }));
}

$('next').addEventListener('click', showQuestion);
$('menu-btn').addEventListener('click', () => {
  renderStats();
  $('choice-count').value = String(data.choices);
  $('menu').showModal();
});
$('theme-btn').addEventListener('click', () => {
  const dark = data.theme ? data.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  data.theme = dark ? 'light' : 'dark';
  save(data);
  applyTheme();
});
$('choice-count').addEventListener('change', (e) => {
  data.choices = Number(e.target.value);
  save(data);
  showQuestion();
});
$('reset').addEventListener('click', () => {
  if (!confirm('Delete all saved statistics on this device?')) return;
  data.stats = {};
  save(data);
  renderStats();
});

applyTheme();
showQuestion();
