// Cookie Bakery: to-do notepad. Swipe or scribble across a task to cross it out.
'use strict';
const api = window.bakery || {};
const $ = (s) => document.querySelector(s);
const KEY = 'cookieBakery.todos.v1';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let todos = (() => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; } catch (e) { return []; } })();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(todos)); } catch (e) { } };

let actx = null;
function scratch() { // a soft pencil scribble sound
  try {
    actx = actx || new AudioContext();
    const len = actx.sampleRate * 0.18, buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2) * 0.35;
    const src = actx.createBufferSource(), f = actx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 3200; src.buffer = buf; src.connect(f).connect(actx.destination); src.start();
  } catch (e) { }
}
let flashT = null;
function flash(msg) { const f = $('#flash'); f.textContent = msg; f.classList.add('show'); clearTimeout(flashT); flashT = setTimeout(() => f.classList.remove('show'), 1800); }

const cheer = () => flash(['Nice work!', 'Done!', 'One less thing!', 'You did it!'][Math.floor(Math.random() * 4)]);
// a hand-drawn-looking line for tasks crossed out with the circle
function autoStroke() {
  const pts = []; for (let i = 0; i <= 8; i++) pts.push([0.04 + i * 0.115, 0.5 + (Math.random() - 0.5) * 0.12]);
  return pts;
}
const pts2str = (pts) => pts.map(([x, y]) => `${(x * 100).toFixed(1)},${(y * 100).toFixed(1)}`).join(' ');
let justId = null;
function render() {
  const left = todos.filter(t => !t.done).length;
  $('#count').textContent = todos.length ? `${left} left${todos.length - left ? ', ' + (todos.length - left) + ' crossed' : ''}` : '';
  $('#list').innerHTML = todos.length ? todos.map(t => `
    <li class="${t.done ? 'done' : ''} ${t.id === justId ? 'just' : ''}" data-id="${t.id}">
      <button class="dot" title="${t.done ? 'Bring it back' : 'Mark as done'}"></button>
      <span class="text">${esc(t.text)}</span>
      <svg class="ink" viewBox="0 0 100 100" preserveAspectRatio="none">${t.done && t.stroke ? `<polyline points="${pts2str(t.stroke)}"/>` : ''}</svg>
      <span class="acts">${t.done ? '' : '<button class="use" title="Bake a cookie for this task">&#127850;</button>'}<button class="del" title="Delete">&times;</button></span>
    </li>`).join('')
    : `<li class="empty-li" style="display:none"></li><div class="empty">Nothing here yet.<br>Add your tasks above, then cross them out as you finish them.</div>`;
  justId = null;
  if (api.todoCount) api.todoCount(left);
}

function addTodo() {
  const input = $('#new'), text = input.value.trim();
  if (!text) { input.focus(); return; }
  todos.push({ id: Date.now(), text, done: false, stroke: null });
  input.value = ''; save(); render();
  const ul = $('#list'); ul.scrollTop = ul.scrollHeight;
}
$('#add').addEventListener('click', addTodo);
$('#new').addEventListener('keydown', e => { if (e.key === 'Enter') addTodo(); });

// ---- crossing out: draw across a task ----
let g = null;
const list = $('#list');
list.addEventListener('pointerdown', e => {
  if (e.button !== 0 || e.target.closest('button')) return;
  const li = e.target.closest('li[data-id]'); if (!li) return;
  const t = todos.find(x => x.id === +li.dataset.id); if (!t || t.done) return;
  const r = li.getBoundingClientRect();
  const svg = li.querySelector('svg.ink');
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
  line.setAttribute('class', 'live'); svg.appendChild(line);
  g = { li, r, t, line, pts: [[(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]] };
  li.setPointerCapture(e.pointerId);
});
list.addEventListener('pointermove', e => {
  if (!g) return;
  const p = [(e.clientX - g.r.left) / g.r.width, (e.clientY - g.r.top) / g.r.height];
  const last = g.pts[g.pts.length - 1];
  if (Math.hypot((p[0] - last[0]) * g.r.width, (p[1] - last[1]) * g.r.height) < 3) return;
  g.pts.push(p);
  g.line.setAttribute('points', pts2str(g.pts));
});
const endCross = () => {
  if (!g) return;
  const xs = g.pts.map(p => p[0]);
  const span = Math.max(...xs) - Math.min(...xs);
  if (span >= 0.4) {
    g.t.done = true; g.t.doneAt = Date.now();
    g.t.stroke = g.pts.map(([x, y]) => [Math.max(-0.02, Math.min(1.02, x)), Math.max(0, Math.min(1, y))]);
    justId = g.t.id; save(); scratch(); cheer();
  }
  g = null; render();
};
list.addEventListener('pointerup', endCross);
list.addEventListener('pointercancel', endCross);

list.addEventListener('dblclick', e => {
  const li = e.target.closest('li[data-id]'); if (!li) return;
  const t = todos.find(x => x.id === +li.dataset.id);
  if (t && t.done) { t.done = false; t.stroke = null; save(); render(); }
});
list.addEventListener('click', e => {
  const li = e.target.closest('li[data-id]'); if (!li) return;
  const id = +li.dataset.id;
  if (e.target.closest('.dot')) {
    const t = todos.find(x => x.id === id); if (!t) return;
    if (t.done) { t.done = false; t.stroke = null; }
    else { t.done = true; t.doneAt = Date.now(); t.stroke = autoStroke(); justId = id; scratch(); cheer(); }
    save(); render();
  } else if (e.target.closest('.del')) { todos = todos.filter(x => x.id !== id); save(); render(); }
  else if (e.target.closest('.use')) {
    const t = todos.find(x => x.id === id);
    if (t && api.pickTask) { api.pickTask(t.text); flash('Sent to the bakery'); }
  }
});
$('#clear').addEventListener('click', () => { todos = todos.filter(t => !t.done); save(); render(); });

// ---- slide the column back down into the oven ----
$('#close').addEventListener('click', () => { if (api.todoClose) api.todoClose(); });

// theme follows the bakery
const applyTheme = (th) => document.body.classList.toggle('theme-dark', th === 'dark');
if (api.getTheme) api.getTheme().then(applyTheme);
if (api.onTheme) api.onTheme(applyTheme);

// keep in sync if the list changes in another window
window.addEventListener('storage', e => { if (e.key === KEY) { try { todos = JSON.parse(e.newValue) || []; render(); } catch (err) { } } });
render();
