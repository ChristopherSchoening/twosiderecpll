import { PLL, questionState, arrows, group, members } from './pll.js';
import { stickers, scheme, COLOURS } from './cube.js';
import { renderCube, renderTopView } from './render.js';
import { newQuestion, question, recordAnswer } from './quiz.js';
import { load, save } from './store.js';
import { tree, view, explain } from './tree.js';
import { renderGuide } from './guide.js';
import { renderExplorer } from './explorer.js';
import { algNode } from './alg.js';
import { setupTips } from './tip.js';
import { STAGES, newCases, stageCases, newLooks, deck, draw, settle, restore, cleared } from './game.js';

const $ = (id) => document.getElementById(id);
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const data = load();
data.game = restore(data.game);
const session = { right: 0, total: 0, streak: 0 };
// The answers for `cases`, as the buttons name them.
const answers = (cases) => [...new Set(cases.map((p) => group(p.name, data.merge)))].join(', ');
let q = null;
let answered = false;
let shownAt = 0;
let ticker = 0;

function applyTheme() {
  document.documentElement.style.colorScheme = data.theme ?? '';
}

// The optional clock under the cube (setting "Show timer", Practice and Game): counts up while
// a question is open and stops at the answer, showing how long it took. The answer time is
// tracked for the stats either way.
function showClock(ms) {
  $('clock').textContent = `${(ms / 1000).toFixed(1)} s`;
}
function startClock() {
  clearInterval(ticker);
  shownAt = performance.now();
  $('clock').hidden = !data.timer || data.mode === 'tree';
  if ($('clock').hidden) return;
  showClock(0);
  ticker = setInterval(() => showClock(performance.now() - shownAt), 100);
}

// A new case: in Game mode the next one of the stage (or the stage's intro, before it starts),
// otherwise one of the quizzed cases.
function showQuestion() {
  if (data.mode === 'game') {
    if (!data.game.left) return showIntro();
    const look = draw(data.game.left, q?.target.name);
    q = question({ target: look.case, angle: look.angle, choices: data.choices, cases: stageCases(data.game.stage), top: data.top, merge: data.merge });
    q.look = look.id;
  } else {
    const cases = PLL.filter((p) => data.cases.includes(p.name));
    q = newQuestion({ choices: data.choices, last: q?.target.name, cases, stats: data.stats, top: data.top, merge: data.merge });
  }
  q.state = questionState(q.target, q.auf, q.yaw, q.top);
  q.view = view(q.state, q.top);
  drawCube();
  present();
}

// The mode switch, and what goes with a mode: the session score (Practice) or the stage (Game).
function showMode() {
  for (const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', b.dataset.mode === data.mode);
  $('score').hidden = data.mode !== 'quiz';
  $('game').hidden = data.mode !== 'game';
  if (data.mode === 'game') showStage();
}

// Game mode: the stage picker, where the stages after the last one unlocked are locked (the
// stage picked stays picked), and how far into the stage `g` (a game, game.js:restore) the
// player is: the answers right, against those plus the questions left (a miss adds one).
function renderStages() {
  const pick = $('stage-pick');
  const { value } = pick;
  pick.replaceChildren(...STAGES.map((_, k) => {
    const locked = k > data.game.unlocked;
    return Object.assign(new Option(`Stage ${k + 1}: ${answers(newCases(k))}${locked ? ' 🔒' : ''}`, k), { disabled: locked });
  }));
  pick.value = value;
}
function showStage(g = data.game) {
  $('stage-pick').value = g.stage;
  $('progress').hidden = $('togo').hidden = !g.left;
  if (!g.left) return;
  $('progress').value = g.done / (g.done + g.left.length);
  $('togo').textContent = g.left.length ? `${g.left.length} to go` : 'Stage cleared!';
}

// Game mode, before a stage starts: the cases it brings in, and its new rules as the guide's
// cards.
function showIntro() {
  q = null;
  clearInterval(ticker);
  showMode();
  $('board').hidden = true;
  $('intro').hidden = false;
  const k = data.game.stage;
  const looks = newLooks(k);
  const others = [...new Set(looks.map((l) => l.case))].filter((p) => !newCases(k).includes(p));
  $('intro-new').replaceChildren(
    Object.assign(document.createElement('b'), { textContent: 'New: ' }),
    answers(newCases(k)),
    others.length ? `, and ${answers(others)} from new angles.` : '.',
  );
  renderGuide($('intro-cards'), new Set(looks.map((l) => l.rule)));
}

// Starts the current case afresh in the current mode.
function present() {
  answered = false;
  $('intro').hidden = true;
  $('board').hidden = false;
  $('next').hidden = true;
  $('next').textContent = 'Next';
  $('skip').hidden = data.mode === 'tree';
  $('path').replaceChildren();
  $('explain').replaceChildren();
  $('topview').hidden = true;
  $('map').hidden = data.mode !== 'tree';
  for (const li of document.querySelectorAll('#map .on')) li.classList.remove('on');
  showMode();
  $('choices').classList.toggle('tree', data.mode === 'tree');
  startClock();
  if (data.mode === 'tree') {
    q.wrong = 0;
    showNode(tree(data.merge, data.patterns));
    return;
  }
  $('choices').replaceChildren(...q.options.map((name) => {
    const b = button(name, () => answer(name));
    b.dataset.name = name;
    return b;
  }));
  setFeedback('Which PLL is this?');
}

function drawCube() {
  renderCube($('cube'), stickers(q.state), data.gray);
}

function button(label, onClick) {
  const b = document.createElement('button');
  b.textContent = label;
  b.addEventListener('click', onClick);
  return b;
}

// The answer, naming the exact case when the answer stands for a case and its mirror, and its
// algorithm (as nodes, for setFeedback).
function solution() {
  const name = q.answer === q.target.name ? q.answer : `${q.answer} (${q.target.name})`;
  return [`${name} — `, algNode(q.target.alg)];
}

// `content`: a text, or a list of texts and nodes.
function setFeedback(content, kind = '') {
  $('feedback').replaceChildren(...[content].flat());
  $('feedback').className = `feedback ${kind}`;
}

// Decision tree mode: the player walks the tree; a wrong branch is marked and stays closed.
function showNode(node) {
  if (typeof node === 'string') {
    const turns = q.wrong ? ` (${q.wrong} wrong turn${q.wrong > 1 ? 's' : ''})` : '';
    setFeedback(['✓ ', ...solution(), turns], q.wrong ? '' : 'good');
    $('choices').replaceChildren();
    showTopView(q.target);
    $('next').hidden = false;
    $('next').focus();
    return;
  }
  setFeedback(node.q);
  $('choices').replaceChildren(...node.options.map((o) => {
    const b = button(o.label, () => {
      if (!o.when(q.view)) {
        q.wrong++;
        b.disabled = true;
        b.classList.add('bad');
        return;
      }
      const li = document.createElement('li');
      li.textContent = `${node.q} → ${o.label}`;
      $('path').append(li);
      mapItems.get(o).classList.add('on');
      showNode(o.next);
    });
    return b;
  }));
}

// The whole tree as nested <details>, for browsing and learning it. Options walked in the
// current round get the "on" class.
const mapItems = new Map();
function renderMap(node) {
  const frag = document.createDocumentFragment();
  const q = document.createElement('p');
  q.textContent = node.q;
  const ul = document.createElement('ul');
  for (const o of node.options) {
    const li = document.createElement('li');
    mapItems.set(o, li);
    if (typeof o.next === 'string') {
      const label = document.createElement('span');
      label.textContent = o.label;
      const name = document.createElement('b');
      name.textContent = o.next;
      const cases = members(o.next, data.merge);
      name.dataset.tip = cases.map((p) => (cases.length > 1 ? `${p.name}: ${p.alg}` : p.alg)).join('\n');
      name.tipNodes = () => cases.flatMap((p, i) => [i ? '\n' : '', cases.length > 1 ? `${p.name}: ` : '', algNode(p.alg)]);
      name.tabIndex = 0;
      name.setAttribute('aria-describedby', 'tip');
      li.append(label, ' → ', name);
    } else {
      const d = document.createElement('details');
      const s = document.createElement('summary');
      s.textContent = o.label;
      d.append(s, renderMap(o.next));
      li.append(d);
    }
    ul.append(li);
  }
  frag.append(q, ul);
  return frag;
}

// Closes the open question: stops the clock, showing how long the answer took, and returns
// that time.
function closeQuestion() {
  answered = true;
  clearInterval(ticker);
  const ms = performance.now() - shownAt;
  showClock(ms);
  return ms;
}

// Closes the open Practice question and records the answer (`picked`, or null for none) in the
// stats and the session score. Returns whether it was right.
function record(picked) {
  const ok = recordAnswer(data.stats, q, picked, closeQuestion());
  save(data);

  session.total++;
  session.right += ok;
  session.streak = ok ? session.streak + 1 : 0;
  $('score').textContent = `${session.right}/${session.total} · streak ${session.streak}`;
  return ok;
}

// Closes the open Game question and settles its look in the stage's deck; the stats and the
// session score stay as they are. Clearing the deck clears the stage: the next one is unlocked
// and up (after the last, the first again), to start with Next. Returns whether the answer was
// right.
function play(picked) {
  closeQuestion();
  const ok = picked === q.answer;
  const g = data.game;
  settle(g.left, q.look, ok, picked);
  g.done += ok;
  if (!g.left.length) {
    data.game = cleared(g);
    renderStages();
    $('next').textContent = data.game.stage ? `On to stage ${data.game.stage + 1}` : 'All stages cleared! Play again';
  }
  save(data);
  showStage(g);
  return ok;
}

// `picked` is the chosen answer, or null for a skip (counts as wrong).
function answer(picked) {
  if (answered) return;
  const ok = data.mode === 'game' ? play(picked) : record(picked);

  for (const b of $('choices').children) {
    b.disabled = true;
    if (b.dataset.name === q.answer) b.classList.add('good');
    else if (b.dataset.name === picked) b.classList.add('bad');
  }
  setFeedback([`${ok ? '✓' : picked ? '✗ It was' : 'Skipped — it was'} `, ...solution()], ok ? 'good' : 'bad');
  showTopView(q.target);
  $('explain').replaceChildren(
    explanation(`Why it's ${q.answer}:`, q.answer),
    ...(ok || !picked ? [] : [explanation(`Why not ${picked}:`, picked)]),
  );
  $('skip').hidden = true;
  $('next').hidden = false;
  $('next').focus();
}

// The case as a top-down diagram, oriented for its alg: arrows show where each piece goes.
function showTopView(p) {
  renderTopView($('topview'), arrows(p), q.top);
  $('topview').setAttribute('aria-label', `${p.name} from above: arrows show where the alg moves each piece`);
  $('topview').hidden = false;
}

// The decision tree's steps towards `name` on one line, in the guide's shorthand: the steps
// before a ✗ hold for this cube, the ✗ one rules `name` out (with what the cube shows
// instead), and greyed steps are the rest of that case's path, not reached by this cube.
function explanation(title, name) {
  const p = document.createElement('p');
  p.append(Object.assign(document.createElement('b'), { textContent: title }));
  explain(q.view, name, data.merge, data.patterns).forEach((s, i) => {
    const step = document.createElement('span');
    step.className = { true: 'ok', false: 'no', null: 'later' }[s.holds];
    step.textContent = s.here ? `✗ ${s.option.short} (here: ${s.here.short})` : s.option.short;
    p.append(i ? ' › ' : ' ', step);
  });
  return p;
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
$('skip').addEventListener('click', () => answer(null));
$('menu-btn').addEventListener('click', () => {
  renderStats();
  $('choice-count').value = String(data.choices);
  $('top-colour').value = data.top;
  $('show-timer').checked = data.timer;
  $('gray-f2l').checked = data.gray;
  $('merge-mirrors').checked = data.merge;
  $('pattern-tree').checked = data.patterns;
  $('unlock').disabled = data.game.unlocked === STAGES.length - 1;
  clearInterval(ticker); // time spent in the menu isn't answer time (see the close handler)
  setCases(data.cases);
  $('menu').showModal();
});
$('guide-btn').addEventListener('click', () => {
  if (!$('guide-body').childElementCount) renderGuide($('guide-body'));
  clearInterval(ticker); // like the menu (see the close handler)
  $('guide').showModal();
});
$('algs-btn').addEventListener('click', () => {
  if (!$('algs-body').childElementCount) renderExplorer($('algs-legend'), $('algs-body'));
  clearInterval(ticker); // like the menu (see the close handler)
  $('algs').showModal();
});
// A click on the backdrop lands on the dialog element itself; one inside its padding does too,
// so only a click outside the dialog's box counts.
for (const d of document.querySelectorAll('dialog')) {
  d.addEventListener('click', (e) => {
    if (e.target !== d) return;
    const r = d.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
  });
}
$('theme-btn').addEventListener('click', () => {
  const dark = data.theme ? data.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  data.theme = dark ? 'light' : 'dark';
  save(data);
  applyTheme();
});
// Learn (the decision tree) works on the case on screen, to help identify it; using it on an
// open Practice or Game question counts as a wrong answer. Practice and Game start a new one
// (the current one may have been walked in the tree). With no case on screen (a stage's
// intro), Learn starts with a new one too.
for (const b of document.querySelectorAll('[data-mode]')) {
  b.addEventListener('click', () => {
    if (b.dataset.mode === 'tree' && q && !answered) {
      if (data.mode === 'quiz') record(null);
      if (data.mode === 'game') play(null);
    }
    data.mode = b.dataset.mode;
    save(data);
    if (data.mode === 'tree' && q) present();
    else showQuestion();
  });
}
// Game mode: Start begins the stage on screen; picking a stage (only unlocked ones can be)
// goes to its intro.
$('start').addEventListener('click', () => {
  Object.assign(data.game, { left: deck(data.game.stage), done: 0 });
  save(data);
  showQuestion();
});
$('stage-pick').addEventListener('change', (e) => {
  Object.assign(data.game, { stage: Number(e.target.value), left: null, done: 0 });
  save(data);
  showQuestion();
});
// The stages unlock one by one as they are cleared; this unlocks the rest at once, after a
// confirmation, as they can't be locked again.
$('unlock').addEventListener('click', () => {
  if (!confirm("Unlock all stages? They can't be locked again.")) return;
  data.game.unlocked = STAGES.length - 1;
  save(data);
  renderStages();
  $('unlock').disabled = true;
});
// Back to a new game: stage 1, nothing cleared, the later stages locked again, after a
// confirmation, as it can't be undone.
$('reset-game').addEventListener('click', () => {
  if (!confirm("Reset the game progress? All stages are locked again except the first, and the progress in the stage is lost.")) return;
  data.game = restore();
  save(data);
  renderStages();
  showStage();
  $('unlock').disabled = false;
  if (data.mode === 'game') showQuestion();
});
$('choice-count').addEventListener('change', (e) => {
  data.choices = Number(e.target.value);
  save(data);
  showQuestion();
});
$('show-timer').addEventListener('change', (e) => {
  data.timer = e.target.checked;
  save(data);
  showQuestion();
});
$('gray-f2l').addEventListener('change', (e) => {
  data.gray = e.target.checked;
  save(data);
  if (q) drawCube();
});
// The tree only changes the steps, not the answers, so the stats stay.
$('pattern-tree').addEventListener('change', (e) => {
  data.patterns = e.target.checked;
  save(data);
  renderTree();
  showQuestion();
});
// Merging changes what counts as an answer, so the stats and the quizzed cases start afresh.
$('merge-mirrors').addEventListener('change', (e) => {
  if (!confirm('Changing this resets your statistics and case selection. Continue?')) {
    e.target.checked = data.merge;
    return;
  }
  data.merge = e.target.checked;
  data.stats = {};
  data.cases = PLL.map((p) => p.name);
  save(data);
  renderTree();
  renderStages();
  setCases(data.cases);
  renderStats();
  showQuestion();
});
// Closing the menu, the guide or the explorer on an unanswered Practice or Game question starts
// a new one, so the time restarts and the guide can't be used to look the case up.
for (const id of ['menu', 'guide', 'algs']) {
  $(id).addEventListener('close', () => {
    if (q && !answered && data.mode !== 'tree') showQuestion();
  });
}
$('top-colour').replaceChildren(...[...COLOURS, 'random'].map((c) => Object.assign(document.createElement('option'), {
  value: c,
  textContent: c === 'random' ? 'Random' : `${cap(c)} (${scheme(c).D} bottom)`,
})));
$('top-colour').addEventListener('change', (e) => {
  data.top = e.target.value;
  save(data);
  showQuestion();
});
// Quizzed cases: the checkboxes are saved whenever they give at least 2 answers (with "Merge
// mirrors", a case and its mirror are one); below that the hint shows and the saved
// selection stays in use (and is restored on the next open).
const caseBoxes = PLL.map((p) => {
  const box = Object.assign(document.createElement('input'), { type: 'checkbox', value: p.name });
  const label = document.createElement('label');
  label.append(box, p.name);
  $('case-list').append(label);
  return box;
});
function setCases(names) {
  for (const box of caseBoxes) box.checked = names.includes(box.value);
  casesChanged();
}
function casesChanged() {
  const names = caseBoxes.filter((b) => b.checked).map((b) => b.value);
  const enough = new Set(names.map((n) => group(n, data.merge))).size >= 2;
  $('cases-hint').hidden = enough;
  if (!enough || names.join() === data.cases.join()) return;
  data.cases = names;
  save(data);
  if (data.mode !== 'game') showQuestion(); // the game asks its own cases
}
$('case-list').addEventListener('change', casesChanged);
$('cases-all').addEventListener('click', () => setCases(PLL.map((p) => p.name)));
$('cases-none').addEventListener('click', () => setCases([]));
$('reset').addEventListener('click', () => {
  if (!confirm('Delete all saved statistics on this device?')) return;
  data.stats = {};
  save(data);
  renderStats();
});

function renderTree() {
  mapItems.clear();
  $('map-root').replaceChildren(renderMap(tree(data.merge, data.patterns)));
  $('expand-all').textContent = 'Expand all';
}
renderTree();
setupTips($('map-root'), $('tip'));
$('expand-all').addEventListener('click', () => {
  const all = document.querySelectorAll('#map-root details');
  const open = [...all].some((d) => !d.open);
  for (const d of all) d.open = open;
  $('expand-all').textContent = open ? 'Collapse all' : 'Expand all';
});

renderStages();
applyTheme();
showQuestion();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
