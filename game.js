// Cookie Bakery: the game.
'use strict';

const api = window.bakery || { setMode() {}, notify() {}, hide() {}, quit() { window.close(); } };
const $ = (s) => document.querySelector(s);
const FL = Object.fromEntries(FLAVOURS.map(x => [x.id, x]));
const TP = Object.fromEntries(TOPPINGS.map(x => [x.id, x]));
const DZ = Object.fromEntries(DRIZZLES.map(x => [x.id, x]));
const BY = { flavour: FL, topping: TP, drizzle: DZ };

// ---------- saving ----------
const KEY = { db: 'cookieBakery.db.v1', cur: 'cookieBakery.current.v1', set: 'cookieBakery.settings.v1' };
function load(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } }
let db = load(KEY.db, { bakes: [] });
if (!db || !Array.isArray(db.bakes)) db = { bakes: [] };
let cur = load(KEY.cur, null);            // the bake in progress
let settings = Object.assign({ fast: false, fridgeMin: 25, ovenMin: 25, flavour: 'classic' }, load(KEY.set, {}));
function persist() {
  try {
    localStorage.setItem(KEY.db, JSON.stringify(db));
    localStorage.setItem(KEY.cur, JSON.stringify(cur));
    localStorage.setItem(KEY.set, JSON.stringify(settings));
  } catch (e) { toast('Could not save your bakery.'); }
}

// ---------- helpers ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const unit = () => (cur ? cur.fast : settings.fast) ? 1000 : 60000; // fast mode: a "minute" is a second
function fmtClock(ms) {
  const t = Math.max(0, Math.floor(ms / 1000)); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(s).padStart(2, '0');
}
function fmtDur(min) { min = Math.round(min); const h = Math.floor(min / 60), m = min % 60; return h ? (m ? `${h}h ${m}m` : `${h}h`) : `${m}m`; }
function fmtDate(iso) { try { return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; } }
let toastTimer = null;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 3200); }

// ---------- sounds ----------
let actx = null;
function tone(freq, dur, type = 'sine', vol = 0.15, delay = 0) {
  try {
    actx = actx || new AudioContext();
    const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + delay;
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + 0.05);
  } catch (e) { }
}
const ding = () => { tone(1318, 1.3, 'sine', 0.2); tone(1760, 1.5, 'sine', 0.12, 0.2); };
// kitchen-timer alarm: ding-ding-ding every few seconds until you open the fridge or oven
function bell(delay) { tone(1568, 0.9, 'sine', 0.22, delay); tone(3136, 0.5, 'sine', 0.07, delay); tone(2350, 0.3, 'triangle', 0.04, delay); }
let alarmTimer = null, alarmStart = 0;
function ringOnce() { bell(0); bell(0.32); bell(0.64); }
function startAlarm() {
  stopAlarm(); alarmStart = Date.now(); ringOnce(); if (api.attention) api.attention(true);
  alarmTimer = setInterval(() => { if (Date.now() - alarmStart > 120000) stopAlarm(); else ringOnce(); }, 3000);
}
function stopAlarm() {
  if (alarmTimer) { clearInterval(alarmTimer); alarmTimer = null; }
  if (api.attention) api.attention(false);
  if (api.closeNotify) api.closeNotify();
  const b = document.getElementById('btn-silence'); if (b) b.remove();
}
const pop = () => tone(520 + Math.random() * 120, 0.12, 'triangle', 0.12);
const thunk = () => tone(130, 0.25, 'sine', 0.3);

// ---------- unlocks ----------
const UNLOCK_ORDER = (() => {
  const rest = {
    flavour: FLAVOURS.filter(x => !START.flavours.includes(x.id)).map(x => ['flavour', x.id]),
    topping: TOPPINGS.filter(x => !START.toppings.includes(x.id)).map(x => ['topping', x.id]),
    drizzle: DRIZZLES.filter(x => !START.drizzles.includes(x.id)).map(x => ['drizzle', x.id])
  };
  const pattern = ['topping', 'drizzle', 'topping', 'flavour', 'topping', 'drizzle'];
  const out = []; let i = 0;
  while (rest.flavour.length + rest.topping.length + rest.drizzle.length) {
    const k = pattern[i++ % pattern.length];
    if (rest[k].length) out.push(rest[k].shift());
  }
  return out;
})();
const TOTAL_ITEMS = FLAVOURS.length + TOPPINGS.length + DRIZZLES.length;
const totalFocusMin = () => db.bakes.filter(b => !b.fast).reduce((a, b) => a + (b.focusMin || 0), 0);
const unlockIndex = (kind, id) => UNLOCK_ORDER.findIndex(([k, i]) => k === kind && i === id);
const unlockAt = (kind, id) => (unlockIndex(kind, id) + 1) * UNLOCK_EVERY_MIN;
function isUnlocked() { return true; } // every flavour, topping and drizzle is open
const unlockedExtra = () => Math.min(UNLOCK_ORDER.length, Math.floor(totalFocusMin() / UNLOCK_EVERY_MIN));
const unlockedCount = () => START.flavours.length + START.toppings.length + START.drizzles.length + unlockedExtra();

// ---------- screens ----------
let screenMode = 'kitchen';
function setScreen(m) {
  screenMode = m;
  api.setMode(m === 'kitchen' ? 'kitchen' : 'tall');
  $('#app').className = 'mode-' + m;
  if (m === 'kitchen') renderStage();
  if (m === 'decorate') { tool = null; stroke = null; $('#decor-canvas').classList.remove('tool-on'); $('#cab-tip').textContent = 'Click a jar or bottle to pick it'; buildCabinet(); setTimeout(refreshDecorate, 60); setTimeout(refreshDecorate, 400); }
  if (m === 'showcase') { renderShowcase(); setTimeout(drawShowcaseCanvases, 400); }
}
const stage = () => cur ? cur.stage : 'setup';
const FOCUS = ['fridge', 'oven'];
const FOCUS_ALL = ['fridge', 'fridgeDone', 'oven', 'ovenDone'];

// ---------- kitchen ----------
function renderStage() {
  const s = stage();
  $('#kitchen').classList.toggle('focusing', FOCUS.includes(s));
  const active = { setup: 'pantry', prep: 'bowl', mix: 'bowl', dough: 'fridge', fridge: 'fridge', fridgeDone: 'fridge', shape: 'bowl', tray: 'oven', oven: 'oven', ovenDone: 'oven', failed: 'pantry' }[s];
  ['pantry', 'bowl', 'fridge', 'oven'].forEach(id => $('#st-' + id).classList.toggle('active', id === active));
  $('#fast-badge').classList.toggle('hidden', !(cur ? cur.fast : settings.fast));
  $('#btn-fast').classList.toggle('on', !!settings.fast);
  $('#btn-menu').classList.toggle('locked', FOCUS.includes(s));
  renderPantry(s); renderBowl(s); renderFridge(s); renderOven(s); renderSide(s);
  updateTick();
}

let pickingFlavour = false;
function renderPantry(s) {
  const el = $('#pantry');
  if (s === 'setup' && pickingFlavour) {
    el.innerHTML = `<div class="fl-head"><span>Pick your cookie</span><button class="icon-btn" id="fl-close" title="Close">&times;</button></div>
      <div class="fl-grid">${FLAVOURS.map(f => `<button class="fl-cell ${f.id === settings.flavour ? 'sel' : ''}" data-id="${f.id}" title="${esc(f.name)}"><canvas></canvas><span>${esc(f.name)}</span></button>`).join('')}</div>`;
    el.querySelectorAll('.fl-cell').forEach(b => {
      drawCookieOn(b.querySelector('canvas'), 40, 40, { flavour: b.dataset.id, progress: 1, quality: 'lovely', seed: hashStr(b.dataset.id) });
      b.addEventListener('click', () => { settings.flavour = b.dataset.id; persist(); pickingFlavour = false; pop(); renderPantry('setup'); });
    });
    $('#fl-close').addEventListener('click', () => { pickingFlavour = false; renderPantry('setup'); });
  } else if (s === 'setup') {
    const u = settings.fast ? 'sec' : 'min';
    const f = FL[settings.flavour] || FLAVOURS[0];
    const stepper = (id, v) => `<div class="stepper" id="${id}"><button data-step="-1" title="Less">&minus;</button><span>${v} ${u}</span><button data-step="1" title="More">+</button></div>`;
    el.innerHTML = `<div class="setup">
      <label class="full">What will you work on?<input id="in-task" maxlength="80" placeholder="e.g. Finish my essay intro" value="${esc(settings.lastTask || '')}"></label>
      <label>Cookie<div class="flav-pick" id="flav-pick"><button data-step="-1" title="Previous cookie">&lsaquo;</button>
        <button class="fl-name" id="fl-open" title="See all cookies"><canvas id="fl-mini"></canvas><span>${esc(f.name)}</span></button>
        <button data-step="1" title="Next cookie">&rsaquo;</button></div></label>
      <label>Fridge rest${stepper('st-fridge-min', settings.fridgeMin)}</label>
      <label>Oven${stepper('st-oven-min', settings.ovenMin)}</label>
      <button class="btn primary" id="btn-start">Start baking</button>
      <div class="err full" id="err-task"></div>
    </div>`;
    drawCookieOn($('#fl-mini'), 24, 24, { flavour: f.id, progress: 1, quality: 'lovely', seed: hashStr(f.id) });
    const task = $('#in-task');
    task.addEventListener('input', () => { $('#err-task').textContent = ''; settings.lastTask = task.value; persist(); });
    task.addEventListener('keydown', e => { if (e.key === 'Enter') startBake(); });
    $('#btn-start').addEventListener('click', startBake);
    // cookie: arrows, mouse wheel, or open the full picker
    const stepFlavour = (d) => {
      const i = FLAVOURS.findIndex(x => x.id === settings.flavour);
      settings.flavour = FLAVOURS[(i + d + FLAVOURS.length) % FLAVOURS.length].id; persist(); pop(); renderPantry('setup');
    };
    $('#flav-pick').querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => stepFlavour(+b.dataset.step)));
    $('#flav-pick').addEventListener('wheel', e => { e.preventDefault(); stepFlavour(e.deltaY > 0 ? 1 : -1); }, { passive: false });
    $('#fl-open').addEventListener('click', () => { pickingFlavour = true; renderPantry('setup'); });
    // timers: minus / plus or mouse wheel
    const mins = [5, 10, 15, 20, 25, 30, 40, 45, 50, 60];
    const bindStepper = (id, key, after) => {
      const step = (d) => {
        const i = Math.max(0, mins.indexOf(settings[key]));
        settings[key] = mins[Math.max(0, Math.min(mins.length - 1, i + d))]; persist();
        $('#' + id + ' span').textContent = settings[key] + ' ' + u; after();
      };
      $('#' + id).querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => step(+b.dataset.step)));
      $('#' + id).addEventListener('wheel', e => { e.preventDefault(); step(e.deltaY > 0 ? -1 : 1); }, { passive: false });
    };
    bindStepper('st-fridge-min', 'fridgeMin', () => renderFridge('setup'));
    bindStepper('st-oven-min', 'ovenMin', () => renderOven('setup'));
  } else if (['prep', 'mix', 'dough'].includes(s)) {
    const f = FL[cur.flavour];
    const items = [['flour', 'Flour'], ['butter', 'Butter'], ['sugar', 'Sugar'], ['egg', 'Egg'], ['flavour', f.name.split(' ')[0]]];
    el.innerHTML = `<div class="ings">${items.map(([id, name]) =>
      `<div class="ing ing-${id} ${cur.added.includes(id) ? 'used' : ''}" data-drag="ingredient" data-id="${id}">
         <div class="ing-icon" ${id === 'flavour' ? `style="background:${f.dough}"` : ''}></div><span>${esc(name)}</span></div>`).join('')}</div>`;
  } else if (s === 'failed') {
    const f = FL[cur.flavour];
    el.innerHTML = `<div class="summary"><div class="big">The dough didn't make it</div><div class="hint">${esc(f.name)} · ${esc(cur.task)}</div></div>`;
  } else {
    const f = FL[cur.flavour];
    el.innerHTML = `<div class="summary"><div class="big"><span class="swatch" style="background:${f.dough}"></span>${esc(f.name)}</div>
      <div class="hint">Fridge ${cur.fridgeMin} · Oven ${cur.ovenMin} ${cur.fast ? 'sec' : 'min'}</div></div>`;
  }
}

function renderBowl(s) {
  const el = $('#bowl-area');
  const f = cur ? FL[cur.flavour] : null;
  if (s === 'prep') {
    const layers = cur.added.map(id => `<i class="layer layer-${id}" ${id === 'flavour' ? `style="background:${f.dough}"` : ''}></i>`).join('');
    el.innerHTML = `<div class="bowl" data-drop="bowl"><div class="bowl-fill">${layers}</div></div><div class="hint">Drag ingredients in <b>${cur.added.length}/5</b></div>`;
  } else if (s === 'mix') {
    const pct = Math.min(100, Math.floor(cur.mix / 18));
    el.innerHTML = `<div class="bowl mixing" id="mix-bowl"><div class="bowl-fill mix-fill" style="--mixc:${f.dough};--mixp:${pct / 100}"><div class="swirl" id="swirl"></div></div></div>
      <div class="hint">Hold the mouse and swirl to mix <b id="mix-pct">${pct}%</b></div>`;
    bindMix();
  } else if (s === 'dough') {
    el.innerHTML = `<div class="bowl" data-drag="dough" data-id="bowl"><div class="dough-ball" style="background:${f.dough}"></div></div><div class="hint"><b>Drag the bowl into the fridge</b></div>`;
  } else if (s === 'shape') {
    el.innerHTML = `<div class="board"><div class="dough-ball big" id="roll-dough" style="background:${f.dough};--rolls:${cur.rolls}"></div></div>
      <div class="hint">Click the dough to roll it <b>${cur.rolls}/3</b></div>`;
    $('#roll-dough').addEventListener('click', () => {
      cur.rolls++; pop();
      if (cur.rolls >= 3) cur.stage = 'tray';
      persist(); renderStage();
    });
  } else if (s === 'tray') {
    el.innerHTML = `<div class="tray" data-drag="tray" data-id="tray"><div class="dough-ball flat" style="background:${f.dough}"></div></div><div class="hint"><b>Slide the tray into the oven</b></div>`;
  } else {
    el.innerHTML = `<div class="bowl empty"></div><div class="hint dim">${s === 'setup' ? 'Ready when you are' : ''}</div>`;
  }
}

function bindMix() {
  const b = $('#mix-bowl'); let down = false, last = null;
  b.addEventListener('pointerdown', e => { down = true; last = [e.clientX, e.clientY]; b.setPointerCapture(e.pointerId); });
  b.addEventListener('pointermove', e => {
    if (!down || stage() !== 'mix') return;
    cur.mix += Math.hypot(e.clientX - last[0], e.clientY - last[1]);
    last = [e.clientX, e.clientY];
    const pct = Math.min(100, Math.floor(cur.mix / 18));
    $('#mix-pct').textContent = pct + '%';
    $('#swirl').style.transform = `rotate(${cur.mix * 0.6}deg)`;
    b.querySelector('.mix-fill').style.setProperty('--mixp', pct / 100);
    if (pct >= 100) { down = false; cur.stage = 'dough'; persist(); pop(); renderStage(); }
  });
  const up = () => { if (down) { down = false; persist(); } };
  b.addEventListener('pointerup', up);
  b.addEventListener('pointercancel', up);
}

function timerCard(kind, label) {
  return `<div class="timer-card ${kind}-card" id="${kind}-card"><div class="t-label">${label}</div>
    <div class="t-time" id="${kind}-time"></div><div class="timer-bar"><i id="${kind}-bar"></i></div><div class="t-sub" id="${kind}-sub"></div></div>`;
}
const plannedText = (min) => fmtClock(min * ((cur ? cur.fast : settings.fast) ? 1000 : 60000));

function renderFridge(s) {
  const el = $('#fridge-area');
  const wait = s === 'dough', running = s === 'fridge', ready = s === 'fridgeDone';
  el.innerHTML = `<div class="appliance">
      <div class="fridge ${running ? 'frosty' : ''} ${ready ? 'ready' : ''} ${wait ? 'wait' : ''}" ${wait ? 'data-drop="fridge"' : ''} id="fridge-box">
        <div class="handle"></div>${running ? '<div class="snow">&#10052;</div>' : ''}</div>
      ${timerCard('fridge', 'Fridge timer')}</div>`;
  const mins = cur ? cur.fridgeMin : settings.fridgeMin;
  const sub = { dough: '<b>Drop the bowl here</b>', fridge: 'Focus session 1', fridgeDone: '<b>Ready! Click the fridge</b>' }[s]
    || (['shape', 'tray', 'oven', 'ovenDone'].includes(s) ? 'Dough is chilled' : 'Dough rests here');
  $('#fridge-time').textContent = running || ready ? '' : plannedText(mins);
  $('#fridge-sub').innerHTML = sub;
  if (['shape', 'tray', 'oven', 'ovenDone'].includes(s)) $('#fridge-bar').style.width = '100%';
  if (ready) $('#fridge-box').addEventListener('click', openFridge);
}

function renderOven(s) {
  const el = $('#oven-area');
  const on = s === 'oven' || s === 'ovenDone', wait = s === 'tray';
  el.innerHTML = `<div class="appliance">
      <div class="oven ${on ? 'on' : ''} ${s === 'ovenDone' ? 'done' : ''} ${wait ? 'wait' : ''}" ${wait ? 'data-drop="oven"' : ''} id="oven-box">
        <div class="oven-top"><span class="knob"></span><span class="oven-time">${on ? 'ON' : 'OFF'}</span><span class="knob"></span></div>
        <div class="oven-window"><canvas id="oven-canvas"></canvas></div></div>
      ${timerCard('oven', 'Oven timer')}</div>`;
  const mins = cur ? cur.ovenMin : settings.ovenMin;
  const sub = { tray: '<b>Drop the tray here</b>', oven: 'Focus session 2', ovenDone: '<b>Ding! Click the oven</b>' }[s] || 'Cookie bakes here';
  $('#oven-time').textContent = on ? '' : plannedText(mins);
  $('#oven-sub').innerHTML = sub;
  if (s === 'ovenDone') $('#oven-box').addEventListener('click', openOven);
}

function renderSide(s) {
  const st = $('#status'), ac = $('#side-actions');
  if (FOCUS_ALL.includes(s)) {
    st.innerHTML = `<div class="task">${esc(cur.task)}</div><div class="clock" id="side-clock">--:--</div><div class="sub" id="side-sub"></div>`;
    ac.innerHTML = FOCUS.includes(s) ? `<button class="btn ghost small" id="btn-stop">Stop</button>`
      : (alarmTimer ? `<button class="btn primary small" id="btn-silence">&#128277; Silence alarm</button>` : '');
    if (FOCUS.includes(s)) $('#btn-stop').addEventListener('click', askStop);
    else if (alarmTimer) $('#btn-silence').addEventListener('click', stopAlarm);
  } else if (s === 'failed') {
    st.innerHTML = `<div class="task">Bake failed</div><div class="sub">You stopped before the timer finished.</div>`;
    ac.innerHTML = `<button class="btn primary small" id="btn-again">Bake again</button><button class="btn ghost small" id="btn-new">New bake</button>`;
    $('#btn-again').addEventListener('click', bakeAgain);
    $('#btn-new').addEventListener('click', () => { cur = null; persist(); renderStage(); });
  } else {
    const msg = { setup: 'Plan a task, pick a cookie, and start.', prep: 'Prep the dough.', mix: 'Mix it well.', dough: 'Time to chill the dough.', shape: 'Shape your cookie.', tray: 'Into the oven it goes.' }[s] || '';
    st.innerHTML = `<div class="sub">${msg}</div>${cur ? `<div class="task small">${esc(cur.task)}</div>` : `<div class="task small">${totalFocusMin() ? fmtDur(totalFocusMin()) + ' focused so far' : ''}</div>`}`;
    ac.innerHTML = cur ? `<button class="btn ghost small" id="btn-cancel">Cancel bake</button>` : '';
    if (cur) $('#btn-cancel').addEventListener('click', () => { cur = null; persist(); renderStage(); });
  }
}

function askStop() {
  const ac = $('#side-actions');
  ac.innerHTML = `<div class="sub">Stop now? Your bake will fail.</div>
    <button class="btn primary small" id="btn-keep">Keep going</button><button class="btn ghost small" id="btn-confirm-stop">Stop</button>`;
  $('#btn-keep').addEventListener('click', () => renderSide(stage()));
  $('#btn-confirm-stop').addEventListener('click', () => { cur.stage = 'failed'; persist(); tone(220, 0.5, 'sawtooth', 0.06); renderStage(); });
}

function startBake() {
  const task = $('#in-task').value.trim();
  if (!task) { $('#err-task').textContent = 'Write what you will work on first.'; $('#in-task').focus(); return; }
  settings.lastTask = '';
  cur = {
    id: Date.now(), task, flavour: settings.flavour, fridgeMin: settings.fridgeMin, ovenMin: settings.ovenMin,
    fast: !!settings.fast, stage: 'prep', added: [], mix: 0, rolls: 0,
    seed: (Math.random() * 1e9) | 0, decorations: []
  };
  persist(); pop(); renderStage();
}

function bakeAgain() {
  Object.assign(cur, { stage: 'prep', added: [], mix: 0, rolls: 0, decorations: [], seed: (Math.random() * 1e9) | 0 });
  delete cur.fridgeActual; delete cur.ovenActual; delete cur.sessionStart;
  persist(); renderStage();
}

const capMin = (ms, planned) => Math.min(ms / unit(), planned + 60);
function openFridge() {
  stopAlarm();
  cur.fridgeActual = capMin(Date.now() - cur.sessionStart, cur.fridgeMin);
  cur.stage = 'shape'; cur.rolls = 0;
  persist(); pop(); renderStage();
}
function openOven() {
  stopAlarm();
  cur.ovenActual = capMin(Date.now() - cur.sessionStart, cur.ovenMin);
  const total = cur.fridgeActual + cur.ovenActual, planned = cur.fridgeMin + cur.ovenMin;
  let lvl = total >= 50 ? 2 : total >= 25 ? 1 : 0;
  if (total >= planned * 1.2) lvl = Math.min(2, lvl + 1);
  cur.quality = ['decent', 'lovely', 'perfect'][lvl];
  cur.stage = 'decorate'; cur.decorations = [];
  persist(); pop(); setScreen('decorate');
}

// Runs four times a second: timers, oven picture, finishing sessions
function updateTick() {
  const s = stage();
  if (screenMode !== 'kitchen' || !FOCUS_ALL.includes(s)) return;
  const isF = s.startsWith('fridge');
  const plan = (isF ? cur.fridgeMin : cur.ovenMin) * unit();
  const el = Date.now() - cur.sessionStart, left = plan - el;
  if (FOCUS.includes(s) && left <= 0) {
    cur.stage = isF ? 'fridgeDone' : 'ovenDone';
    persist(); startAlarm();
    api.notify(isF ? 'Your dough is chilled!' : 'Your cookie is ready!', isF ? 'Focus session 1 done. Take a break and shape it.' : 'Focus session 2 done. Time to decorate!', isF ? 'fridge' : 'oven', cur.task);
    renderStage(); return;
  }
  const text = left > 0 ? fmtClock(left) : '+' + fmtClock(-left);
  const set = (id, v) => { const n = document.getElementById(id); if (n) n.textContent = v; };
  set('side-clock', text);
  set('side-sub', left > 0 ? (isF ? 'Fridge rest · focus' : 'Baking · focus') : 'Extra time makes it better');
  const k = isF ? 'fridge' : 'oven';
  set(k + '-time', text);
  const bar = document.getElementById(k + '-bar'); if (bar) bar.style.width = Math.min(100, el / plan * 100) + '%';
  const card = document.getElementById(k + '-card'); if (card) card.classList.toggle('over', left < 0);
  if (left < 0) {
    const sub = document.getElementById(k + '-sub');
    const extra = cur.fast ? Math.round(-left / 1000) + ' sec' : fmtDur(-left / unit());
    if (sub) sub.innerHTML = `<b>Click the ${isF ? 'fridge' : 'oven'}</b> · +${extra} extra`;
  }
  if (!isF) drawOven(Math.min(1, el / plan));
}
setInterval(updateTick, 250);

function drawOven(progress) {
  const c = $('#oven-canvas'); if (!c) return;
  const w = c.clientWidth, h = c.clientHeight; if (!w || !h) return;
  drawCookieOn(c, w, h, { flavour: cur.flavour, progress, quality: 'lovely', seed: cur.seed });
}

// ---------- drag and drop ----------
const ghost = $('#drag-ghost');
let drag = null;
const ACCEPT = { ingredient: 'bowl', dough: 'fridge', tray: 'oven', topping: 'cookie', drizzle: 'cookie' };

function cloneVisual(el) {
  const r = el.getBoundingClientRect();
  const c = el.cloneNode(true);
  c.style.width = r.width + 'px'; c.style.height = r.height + 'px';
  const src = el.querySelectorAll('canvas'), dst = c.querySelectorAll('canvas');
  src.forEach((s, i) => { dst[i].width = s.width; dst[i].height = s.height; dst[i].style.width = s.clientWidth + 'px'; dst[i].style.height = s.clientHeight + 'px'; dst[i].getContext('2d').drawImage(s, 0, 0); });
  c.querySelectorAll('.lock').forEach(n => n.remove());
  return c;
}
function moveGhost(e) { const r = ghost.getBoundingClientRect(); ghost.style.transform = `translate(${e.clientX - r.width / 2}px, ${e.clientY - r.height / 2}px)`; }
function targetAt(e) {
  const el = document.elementFromPoint(e.clientX, e.clientY);
  const t = el && el.closest('[data-drop]');
  return t && t.dataset.drop === ACCEPT[drag.kind] ? t : null;
}
let hl = null;
function setHL(t) { if (hl === t) return; if (hl) hl.classList.remove('drop-hl'); hl = t; if (hl) hl.classList.add('drop-hl'); }

document.addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  const el = e.target.closest('[data-drag]'); if (!el) return;
  if (el.classList.contains('locked')) { toast(el.dataset.lockmsg || 'Locked'); return; }
  if (el.classList.contains('used')) return;
  e.preventDefault();
  drag = { kind: el.dataset.drag, id: el.dataset.id, el, x0: e.clientX, y0: e.clientY };
  ghost.innerHTML = ''; ghost.appendChild(cloneVisual(el)); ghost.style.display = 'block';
  el.style.opacity = '.35';
  moveGhost(e);
});
document.addEventListener('pointermove', e => { if (!drag) return; moveGhost(e); setHL(targetAt(e)); });
document.addEventListener('pointerup', e => {
  if (!drag) return;
  const t = targetAt(e), d = drag;
  ghost.style.display = 'none'; d.el.style.opacity = ''; setHL(null); drag = null;
  const moved = Math.hypot(e.clientX - d.x0, e.clientY - d.y0);
  if ((d.kind === 'topping' || d.kind === 'drizzle') && moved < 6) { selectTool(d.kind, d.id); return; }
  if (t) handleDrop(d, e.clientX, e.clientY);
});

function handleDrop(d, x, y) {
  const s = stage();
  if (d.kind === 'ingredient' && s === 'prep') {
    if (!cur.added.includes(d.id)) {
      cur.added.push(d.id); pop();
      if (cur.added.length === 5) { cur.stage = 'mix'; cur.mix = 0; }
      persist(); renderStage();
    }
  } else if (d.kind === 'dough' && s === 'dough') {
    cur.stage = 'fridge'; cur.sessionStart = Date.now(); persist(); thunk(); renderStage();
  } else if (d.kind === 'tray' && s === 'tray') {
    cur.stage = 'oven'; cur.sessionStart = Date.now(); persist(); thunk(); renderStage();
  } else if ((d.kind === 'topping' || d.kind === 'drizzle') && s === 'decorate') {
    dropOnCookie(d.kind, d.id, x, y);
  }
}

// ---------- decorating ----------
function buildCabinet() {
  const shelves = [[TOPPINGS.slice(0, 25), 'topping'], [TOPPINGS.slice(25), 'topping'], [DRIZZLES.slice(0, 15), 'drizzle'], [DRIZZLES.slice(15), 'drizzle']];
  shelves.forEach(([items, kind], i) => {
    $('#shelf-' + i).innerHTML = items.map(it => {
      return `<div class="jar" data-drag="${kind}" data-id="${it.id}" title="${esc(it.name)}">
        <canvas></canvas><span class="jar-name">${esc(it.name)}</span></div>`;
    }).join('');
  });
}
function drawCabinet() {
  document.querySelectorAll('#cabinet .jar').forEach(j => {
    const kind = j.dataset.drag; drawJar(j.querySelector('canvas'), kind, BY[kind][j.dataset.id]);
  });
}
function refreshDecorate() {
  if (screenMode !== 'decorate' || !cur) return;
  drawCabinet();
  const st = $('#decor-stage');
  const size = Math.max(60, Math.min(st.clientWidth, st.clientHeight) - 4);
  const c = $('#decor-canvas'); c.style.width = size + 'px'; c.style.height = size + 'px';
  renderDecor();
  const note = stage() === 'note';
  $('#note-panel').classList.toggle('hidden', !note);
  $('#decor-info').classList.toggle('hidden', note);
}
function renderDecor() {
  const c = $('#decor-canvas'), size = parseFloat(c.style.width) || 150;
  drawCookieOn(c, size, size, { flavour: cur.flavour, progress: 1, quality: cur.quality, seed: cur.seed, decorations: stroke ? cur.decorations.concat([stroke]) : cur.decorations });
  const f = FL[cur.flavour];
  const t = cur.decorations.filter(d => d.k === 't').length, dz = cur.decorations.filter(d => d.k !== 't').length;
  $('#decor-title').textContent = f.name;
  $('#decor-sub').innerHTML = `<span class="q q-${cur.quality}">${cur.quality}</span>`;
  const focus = (cur.fridgeActual || 0) + (cur.ovenActual || 0);
  $('#decor-info').innerHTML = `
    <div class="row">Task: <b>${esc(cur.task)}</b></div>
    <div class="row">Focus: <b>${fmtDur(focus)}${cur.fast ? ' (fast test)' : ''}</b></div>
    <div class="row">On your cookie: <b>${t} topping${t === 1 ? '' : 's'}, ${dz} drizzle${dz === 1 ? '' : 's'}</b></div>
    <div class="row">Click a jar, then click or drag on the cookie to sprinkle. Click a bottle, then draw your drizzle.</div>`;
}
// Decorating tools: pick a jar or bottle, then click or draw on the cookie.
let tool = null;      // { kind, id }
let stroke = null;    // the drizzle line being drawn
let lastSplash = null;
function selectTool(kind, id) {
  tool = { kind, id };
  document.querySelectorAll('#cabinet .jar').forEach(j => j.classList.toggle('sel', j.dataset.id === id && j.dataset.drag === kind));
  const name = BY[kind][id].name;
  $('#cab-tip').textContent = kind === 'drizzle' ? `${name}: draw on the cookie with your mouse` : `${name}: click or drag on the cookie to sprinkle`;
  $('#decor-canvas').classList.add('tool-on');
  pop();
}
function cookiePoint(x, y) {
  const c = $('#decor-canvas'), r = c.getBoundingClientRect();
  const g = cookieGeo(r.width, r.height, 1);
  return [(x - r.left - g.cx) / g.R, (y - r.top - g.cy) / g.R];
}
function splashCount(item) { const c = item.count || 6; return c >= 5 ? 3 + Math.floor(Math.random() * 3) : Math.min(c, 2); }
function splash(id, nx, ny) {
  const d = Math.hypot(nx, ny);
  if (d > 1.1) return false;
  if (d > 0.82) { nx *= 0.82 / d; ny *= 0.82 / d; }
  cur.decorations.push({ k: 't', id, x: nx, y: ny, n: splashCount(TP[id]), seed: (Math.random() * 1e9) | 0 });
  pop(); return true;
}
function dropOnCookie(kind, id, x, y) {
  selectTool(kind, id);
  if (kind === 'drizzle') { toast('Now draw your drizzle on the cookie'); return; }
  const [nx, ny] = cookiePoint(x, y);
  if (!splash(id, nx, ny)) { toast('Drop it on the cookie'); return; }
  persist(); renderDecor();
}
const dc = $('#decor-canvas');
dc.addEventListener('pointerdown', e => {
  if (stage() !== 'decorate') return;
  if (!tool) { toast('Click a jar or bottle in the cabinet first'); return; }
  dc.setPointerCapture(e.pointerId);
  const [nx, ny] = cookiePoint(e.clientX, e.clientY);
  if (tool.kind === 'drizzle') {
    stroke = { k: 'p', id: tool.id, pts: [[nx, ny]] };
    renderDecor();
  } else {
    if (splash(tool.id, nx, ny)) { lastSplash = [nx, ny]; renderDecor(); }
  }
});
dc.addEventListener('pointermove', e => {
  if (!tool || !(e.buttons & 1) || stage() !== 'decorate') return;
  const [nx, ny] = cookiePoint(e.clientX, e.clientY);
  if (stroke) {
    const last = stroke.pts[stroke.pts.length - 1];
    if (Math.hypot(nx - last[0], ny - last[1]) > 0.025) { stroke.pts.push([+nx.toFixed(3), +ny.toFixed(3)]); renderDecor(); }
  } else if (lastSplash && Math.hypot(nx - lastSplash[0], ny - lastSplash[1]) > 0.35) {
    if (splash(tool.id, nx, ny)) { lastSplash = [nx, ny]; renderDecor(); }
  }
});
const endStroke = () => {
  if (stroke) { cur.decorations.push(stroke); stroke = null; pop(); }
  lastSplash = null; persist(); renderDecor();
};
dc.addEventListener('pointerup', endStroke);
dc.addEventListener('pointercancel', endStroke);
$('#btn-undo').addEventListener('click', () => { if (cur && cur.decorations.length) { cur.decorations.pop(); persist(); renderDecor(); } });
$('#btn-clear').addEventListener('click', () => { if (cur) { cur.decorations = []; persist(); renderDecor(); } });
$('#btn-done').addEventListener('click', () => { cur.stage = 'note'; persist(); refreshDecorate(); $('#in-note').focus(); });
$('#btn-save').addEventListener('click', () => saveBake($('#in-note').value));
$('#btn-skip').addEventListener('click', () => saveBake(''));

function saveBake(text) {
  db.bakes.push({
    id: cur.id, flavour: cur.flavour, task: cur.task, accomplishment: text.trim(), quality: cur.quality,
    fridgeMin: cur.fridgeMin, ovenMin: cur.ovenMin,
    focusMin: Math.round((cur.fridgeActual || 0) + (cur.ovenActual || 0)),
    decorations: cur.decorations, seed: cur.seed, finishedAt: new Date().toISOString(), fast: !!cur.fast
  });
  cur = null; $('#in-note').value = '';
  persist();
  setScreen('kitchen');
  toast('Your cookie is on the shelf!');
}

// ---------- showcase ----------
let selected = null;
function renderShowcase() {
  const total = totalFocusMin(), real = db.bakes.filter(b => !b.fast).length;
  const perfect = db.bakes.filter(b => !b.fast && b.quality === 'perfect').length;
  $('#sc-stats').innerHTML = `<b>${real}</b> cookie${real === 1 ? '' : 's'} baked · <b>${fmtDur(total)}</b> of focus · <b>${perfect}</b> perfect`;
  const list = db.bakes.slice().reverse();
  $('#sc-shelves').innerHTML = list.length ? list.map(b =>
    `<button class="sc-cookie ${b.id === selected ? 'sel' : ''}" data-id="${b.id}" title="${esc(b.task)}"><canvas></canvas><span>${esc(FL[b.flavour]?.name || '')}${b.fast ? ' (test)' : ''}</span></button>`).join('')
    : `<div class="sc-empty">Your shelves are empty. Finish a bake and your first cookie will sit here.</div>`;
  document.querySelectorAll('.sc-cookie').forEach(btn => btn.addEventListener('click', () => { selected = +btn.dataset.id; renderShowcase(); drawShowcaseCanvases(); }));
  renderDetail();
  drawShowcaseCanvases();
}
function drawShowcaseCanvases() {
  document.querySelectorAll('.sc-cookie').forEach(btn => {
    const b = db.bakes.find(x => x.id === +btn.dataset.id); if (!b) return;
    drawCookieOn(btn.querySelector('canvas'), 96, 96, { flavour: b.flavour, progress: 1, quality: b.quality, seed: b.seed, decorations: b.decorations });
  });
  const dc = $('#sc-detail canvas'), b = db.bakes.find(x => x.id === selected);
  if (dc && b) drawCookieOn(dc, 130, 130, { flavour: b.flavour, progress: 1, quality: b.quality, seed: b.seed, decorations: b.decorations });
}
function renderDetail() {
  const el = $('#sc-detail'), b = db.bakes.find(x => x.id === selected);
  if (!b) { el.classList.add('hidden'); return; }
  el.classList.remove('hidden');
  const names = [...new Set(b.decorations.map(d => (d.k === 'd' ? DZ : TP)[d.id]?.name).filter(Boolean))];
  el.innerHTML = `<div class="top"><canvas></canvas><div><h3>${esc(FL[b.flavour]?.name || '')}</h3>
      <span class="q q-${b.quality}">${b.quality}</span><div class="field" style="margin-top:6px">${fmtDate(b.finishedAt)} · ${fmtDur(b.focusMin)} focus${b.fast ? ' · fast test' : ''}</div></div>
      <button class="icon-btn x-btn" id="sc-close" title="Close">&times;</button></div>
    <div class="field">Task<div>${esc(b.task)}</div></div>
    <div class="field">What I did${b.accomplishment ? `<div>${esc(b.accomplishment)}</div>` : `<textarea id="acc-in" maxlength="400" placeholder="What did you get done?"></textarea>`}
      <div class="detail-actions" id="detail-actions">
        ${b.accomplishment ? `<button class="btn ghost small" id="acc-edit">Edit</button>` : `<button class="btn primary small" id="acc-save">Save</button>`}
        <button class="btn ghost small trash" id="acc-trash">&#128465; Throw away</button>
      </div></div>
    <div class="field">Toppings and drizzles<div>${names.length ? esc(names.join(', ')) : 'Plain and proud'}</div></div>`;
  $('#sc-close').addEventListener('click', () => { selected = null; renderShowcase(); });
  $('#acc-trash').addEventListener('click', () => {
    $('#detail-actions').innerHTML = `<span class="confirm-text">Throw this cookie away? It can't be undone.</span>
      <button class="btn ghost small" id="trash-keep">Keep it</button><button class="btn small trash-yes" id="trash-yes">Throw away</button>`;
    $('#trash-keep').addEventListener('click', () => { renderDetail(); drawShowcaseCanvases(); });
    $('#trash-yes').addEventListener('click', () => {
      db.bakes = db.bakes.filter(x => x.id !== b.id); selected = null; persist();
      tone(180, 0.25, 'triangle', 0.15); renderShowcase(); toast('Cookie thrown away.');
    });
  });
  const save = $('#acc-save');
  if (save) save.addEventListener('click', () => { b.accomplishment = $('#acc-in').value.trim(); persist(); renderShowcase(); });
  const edit = $('#acc-edit');
  if (edit) edit.addEventListener('click', () => {
    const v = b.accomplishment; b.accomplishment = ''; renderDetail(); drawShowcaseCanvases(); $('#acc-in').value = v; b.accomplishment = v;
    $('#acc-save').onclick = () => { b.accomplishment = $('#acc-in').value.trim(); persist(); renderShowcase(); };
  });
}
$('#sc-back').addEventListener('click', () => setScreen('kitchen'));
$('#btn-export').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify({ app: 'cookie-bakery', version: 1, savedAt: new Date().toISOString(), bakes: db.bakes }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = `cookie-bakery-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('Backup saved.');
});
$('#file-import').addEventListener('change', async e => {
  const file = e.target.files[0]; e.target.value = ''; if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!data || !Array.isArray(data.bakes)) throw new Error('bad');
    const have = new Set(db.bakes.map(b => b.id)); let added = 0;
    data.bakes.forEach(b => { if (b && b.id && FL[b.flavour] && !have.has(b.id)) { b.decorations = Array.isArray(b.decorations) ? b.decorations : []; db.bakes.push(b); added++; } });
    db.bakes.sort((a, b) => a.id - b.id); persist(); renderShowcase();
    toast(`Restored ${added} cookie${added === 1 ? '' : 's'}.`);
  } catch (err) { toast('That file is not a Cookie Bakery backup.'); }
});

// ---------- window buttons ----------
$('#btn-menu').addEventListener('click', () => {
  if (FOCUS.includes(stage())) { toast('The showcase opens after this focus session.'); return; }
  setScreen('showcase');
});
$('#btn-fast').addEventListener('click', () => {
  if (cur) { toast('Change fast mode before you start a bake.'); return; }
  settings.fast = !settings.fast; persist(); renderStage();
  toast(settings.fast ? 'Fast oven on: minutes become seconds, for testing.' : 'Fast oven off.');
});
$('#btn-hide').addEventListener('click', () => api.hide());
// buttons on the centre popup
if (api.onNotifyAction) api.onNotifyAction(a => {
  if (a === 'silence') { stopAlarm(); return; }
  if (stage() === 'fridgeDone') openFridge();
  else if (stage() === 'ovenDone') openOven();
  else stopAlarm();
});
// theme: cream or dark chocolate
function applyTheme(t) {
  t = t === 'dark' ? 'dark' : 'cream';
  document.body.classList.toggle('theme-dark', t === 'dark');
  settings.theme = t; persist();
  $('#btn-theme').innerHTML = t === 'dark' ? '&#9728;&#65039;' : '&#127769;';
  $('#btn-theme').title = t === 'dark' ? 'Switch to the cream theme' : 'Switch to the dark chocolate theme';
  if (screenMode === 'decorate') refreshDecorate();
}
applyTheme(settings.theme);
if (api.getTheme) api.getTheme().then(t => { if (t) applyTheme(t); });
if (api.onTheme) api.onTheme(applyTheme);
$('#btn-theme').addEventListener('click', () => toggleTheme());
function toggleTheme() {
  const t = settings.theme === 'dark' ? 'cream' : 'dark';
  applyTheme(t); pop();
  if (api.setTheme) api.setTheme(t);
}
// to-do list window
const setTodoBtn = (v) => {
  $('#btn-todo').classList.toggle('on', !!v);
  $('#todo-arrow').innerHTML = v ? '&#9660;' : '&#9650;';
  $('#btn-todo').title = (v ? 'Close' : 'Open') + ' the to-do list (Ctrl+Alt+T)';
};
if (api.onTodoCount) api.onTodoCount(n => { $('#todo-count').textContent = n ? '\u00b7 ' + n : ''; });
// tell the window where the oven card is, so the to-do column lines up with it
function reportOven() {
  if (!api.reportOven || screenMode !== 'kitchen') return;
  const r = $('#st-oven').getBoundingClientRect();
  if (r.width) api.reportOven({ x: r.left, width: window.innerWidth - r.left });
}
setTimeout(reportOven, 300);
if (api.todoState) api.todoState().then(st => setTodoBtn(st && st.visible));
if (api.onTodoVisible) api.onTodoVisible(setTodoBtn);
$('#btn-todo').addEventListener('click', async () => { if (api.todoToggle) setTodoBtn(await api.todoToggle()); });
// a task sent from the to-do list (the cookie button)
if (api.onPickTask) api.onPickTask(text => {
  if (cur) { toast('Finish this bake first, then pick the next task.'); return; }
  settings.lastTask = text; persist();
  if (screenMode !== 'kitchen') setScreen('kitchen'); else renderPantry('setup');
  toast('Task ready: ' + text);
});
$('#btn-monitor').addEventListener('click', async () => {
  if (!api.nextDisplay) return;
  const r = await api.nextDisplay();
  toast(r && r.moved ? 'Moved to the next monitor.' : 'Only one monitor is connected.');
});
$('#btn-quit').addEventListener('click', () => api.quit());
window.addEventListener('resize', () => {
  if (screenMode === 'decorate') refreshDecorate();
  else if (screenMode === 'showcase') drawShowcaseCanvases();
  else { updateTick(); reportOven(); }
});

// ---------- start ----------
if (cur && (cur.stage === 'decorate' || cur.stage === 'note')) setScreen('decorate');
else setScreen('kitchen');
