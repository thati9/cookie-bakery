// Cookie Bakery: the desktop windows.
// 1. The bakery bar along the bottom of the screen:
//      kitchen mode = 20% of the screen height
//      tall mode    = 50% (decorating cabinet and showcase)
// 2. The to-do notepad on the right, standing on top of the bar above the oven.
const { app, BrowserWindow, screen, ipcMain, Notification, globalShortcut } = require('electron');
const path = require('path');
const fs = require('fs');

let win = null;      // bakery bar
let todoWin = null;  // to-do notepad
let mode = 'kitchen';

// Remembered between launches
const prefsFile = () => path.join(app.getPath('userData'), 'window-prefs.json');
let prefs = { displayId: null, todoVisible: false, theme: 'cream' };
let ovenRect = null; // where the oven card sits in the bar, sent by the page
function loadPrefs() { try { Object.assign(prefs, JSON.parse(fs.readFileSync(prefsFile(), 'utf8'))); } catch (e) { } }
function savePrefs() { try { fs.writeFileSync(prefsFile(), JSON.stringify(prefs)); } catch (e) { } }

function currentDisplay() {
  return screen.getAllDisplays().find(d => d.id === prefs.displayId) || screen.getPrimaryDisplay();
}
function nextDisplay() {
  const all = screen.getAllDisplays();
  if (all.length < 2) return false;
  const i = all.findIndex(d => d.id === currentDisplay().id);
  prefs.displayId = all[(i + 1) % all.length].id;
  savePrefs(); applyBounds();
  return true;
}

// The game is designed for a 1920 x 216 bar. On any other screen the whole page is
// zoomed to fit (smaller screens shrink, bigger ones grow), so nothing spills over.
const REF_W = 1920, REF_H = 216;
function zoomFor() {
  const d = currentDisplay(), wa = d.workArea;
  const barH = Math.min(wa.height, Math.round(d.size.height * 0.2));
  return Math.max(0.4, Math.min(3, Math.min(wa.width / REF_W, barH / REF_H)));
}
function applyZoom() {
  const z = zoomFor();
  [win, todoWin].forEach(w => { if (w && !w.isDestroyed()) w.webContents.setZoomFactor(z); });
}

function boundsFor(m) {
  const display = currentDisplay();
  const wa = display.workArea; // screen minus the taskbar
  const frac = m === 'tall' ? 0.5 : 0.2;
  const h = Math.min(wa.height, Math.round(display.size.height * frac));
  return { x: wa.x, y: wa.y + wa.height - h, width: wa.width, height: h };
}
// The to-do column: from the oven card's left edge to the right edge of the screen,
// and from the top of the bakery bar all the way up to the top of the screen.
function todoBounds() {
  const wa = currentDisplay().workArea, bar = boundsFor(mode);
  let x = wa.x + wa.width - 360, w = 360;
  if (ovenRect && ovenRect.width > 120) { x = Math.round(wa.x + ovenRect.x * zoomFor()); w = wa.x + wa.width - x; }
  return { x, y: wa.y, width: w, height: Math.max(60, bar.y - wa.y) };
}

function setBoundsSafe(w, b) {
  if (!w) return;
  w.setResizable(true); w.setBounds(b); w.setResizable(false);
}
let anim = null;
function applyTodo() {
  if (!todoWin || anim) return;
  setBoundsSafe(todoWin, todoBounds());
  if (prefs.todoVisible && win && !win.isMinimized()) todoWin.showInactive(); else todoWin.hide();
}
// Slide the column up out of the oven, or back down into it
function animateTodo(open) {
  if (!todoWin) return;
  clearInterval(anim); anim = null;
  const full = todoBounds(), bottom = full.y + full.height;
  const from = open ? (todoWin.isVisible() ? todoWin.getBounds().height : 2) : todoWin.getBounds().height;
  const to = open ? full.height : 2;
  if (open) { setBoundsSafe(todoWin, { ...full, y: bottom - from, height: from }); todoWin.showInactive(); }
  const start = Date.now(), dur = 240;
  anim = setInterval(() => {
    const t = Math.min(1, (Date.now() - start) / dur), e = 1 - Math.pow(1 - t, 3);
    const h = Math.max(2, Math.round(from + (to - from) * e));
    setBoundsSafe(todoWin, { x: full.x, width: full.width, y: bottom - h, height: h });
    if (t >= 1) { clearInterval(anim); anim = null; if (!open) todoWin.hide(); }
  }, 16);
}
function setTodoVisible(v) {
  prefs.todoVisible = v; savePrefs(); animateTodo(v);
  if (win) win.webContents.send('todo-visible', v);
  return v;
}
function applyBounds() {
  setBoundsSafe(win, boundsFor(mode));
  applyZoom();
  applyTodo();
}

const appIcon = path.join(__dirname, 'build', 'icon.png');
const webPrefs = { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false,
  backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required' };
const themeBg = () => prefs.theme === 'dark' ? '#2b1f18' : '#fff8ec';

function createWindows() {
  win = new BrowserWindow({
    ...boundsFor('kitchen'),
    frame: false, resizable: false, maximizable: false, fullscreenable: false,
    alwaysOnTop: true, backgroundColor: themeBg(), title: 'Cookie Bakery', icon: appIcon,
    webPreferences: webPrefs
  });
  win.setAlwaysOnTop(true, 'floating');
  win.setMenu(null);
  win.loadFile('index.html');
  win.webContents.on('did-finish-load', applyZoom);
  win.webContents.setVisualZoomLevelLimits(1, 1);
  win.webContents.on('before-input-event', (e, input) => { if (input.control && ['+', '-', '=', '0'].includes(input.key)) e.preventDefault(); });
  win.on('minimize', () => { if (todoWin) todoWin.hide(); });
  win.on('restore', applyTodo);
  win.on('closed', () => { win = null; app.quit(); });

  todoWin = new BrowserWindow({
    ...todoBounds(),
    frame: false, resizable: false, maximizable: false, minimizable: false, fullscreenable: false,
    backgroundColor: themeBg(), hasShadow: false,
    alwaysOnTop: true, skipTaskbar: true, show: false, title: 'To-do',
    webPreferences: webPrefs
  });
  todoWin.setAlwaysOnTop(true, 'floating');
  todoWin.setMenu(null);
  todoWin.loadFile('todo.html');
  todoWin.webContents.on('did-finish-load', applyZoom);
  todoWin.webContents.setVisualZoomLevelLimits(1, 1);
  todoWin.once('ready-to-show', applyTodo);
  todoWin.on('closed', () => { todoWin = null; });
}

app.setAppUserModelId('com.cookiebakery.app');

app.whenReady().then(() => {
  loadPrefs();
  createWindows();

  // Ctrl+Alt+B hides or shows the bakery from anywhere
  globalShortcut.register('Control+Alt+B', () => {
    if (!win) return;
    if (win.isVisible() && !win.isMinimized()) win.minimize();
    else { win.restore(); win.show(); win.focus(); applyTodo(); }
  });
  // Ctrl+Alt+M moves the bakery to the next monitor
  globalShortcut.register('Control+Alt+M', () => nextDisplay());
  // Ctrl+Alt+T shows or hides the to-do list
  globalShortcut.register('Control+Alt+T', () => setTodoVisible(!prefs.todoVisible));

  screen.on('display-metrics-changed', applyBounds);
  screen.on('display-added', applyBounds);
  screen.on('display-removed', applyBounds);
});

ipcMain.on('set-mode', (_e, m) => {
  mode = m === 'tall' ? 'tall' : 'kitchen';
  applyBounds();
});
// "Timer done" popup, centred on the bakery's monitor
let notifyWin = null;
function closeNotify() { if (notifyWin && !notifyWin.isDestroyed()) notifyWin.close(); notifyWin = null; }
ipcMain.on('notify', (_e, msg) => {
  closeNotify();
  const wa = currentDisplay().workArea, z = Math.max(0.8, Math.min(2, zoomFor()));
  const w = Math.round(440 * z), h = Math.round(176 * z);
  notifyWin = new BrowserWindow({
    x: Math.round(wa.x + (wa.width - w) / 2), y: Math.round(wa.y + (wa.height - h) / 2), width: w, height: h,
    frame: false, resizable: false, maximizable: false, minimizable: false, fullscreenable: false,
    transparent: true, backgroundColor: '#00000000', hasShadow: false, skipTaskbar: true, alwaysOnTop: true, show: false,
    webPreferences: webPrefs
  });
  notifyWin.setAlwaysOnTop(true, 'screen-saver');
  notifyWin.setMenu(null);
  notifyWin.loadFile('notify.html', { query: {
    kind: msg.kind === 'oven' ? 'oven' : 'fridge', title: String(msg.title || ''), body: String(msg.body || ''),
    task: String(msg.task || '').slice(0, 80), theme: prefs.theme } });
  notifyWin.webContents.on('did-finish-load', () => { if (notifyWin) notifyWin.webContents.setZoomFactor(z); });
  notifyWin.once('ready-to-show', () => { if (notifyWin) notifyWin.showInactive(); });
  notifyWin.on('closed', () => { notifyWin = null; });
});
ipcMain.on('notify-action', (_e, a) => { closeNotify(); if (win) win.webContents.send('notify-action', a === 'open' ? 'open' : 'silence'); });
ipcMain.on('notify-close', closeNotify);
ipcMain.handle('next-display', () => ({ moved: nextDisplay(), count: screen.getAllDisplays().length }));
ipcMain.handle('todo-state', () => ({ visible: prefs.todoVisible }));
ipcMain.handle('todo-toggle', () => setTodoVisible(!prefs.todoVisible));
ipcMain.on('todo-close', () => setTodoVisible(false));
ipcMain.on('oven-rect', (_e, r) => {
  if (r && Number.isFinite(r.x) && Number.isFinite(r.width)) { ovenRect = { x: Math.round(r.x), width: Math.round(r.width) }; applyTodo(); }
});
ipcMain.handle('get-theme', () => prefs.theme);
ipcMain.on('set-theme', (_e, t) => {
  prefs.theme = t === 'dark' ? 'dark' : 'cream'; savePrefs();
  [win, todoWin].forEach(w => { if (w) { w.setBackgroundColor(themeBg()); w.webContents.send('theme', prefs.theme); } });
});
ipcMain.on('alarm-attention', (_e, on) => { if (win) win.flashFrame(!!on); });
ipcMain.on('todo-count', (_e, n) => { if (win) win.webContents.send('todo-count', n); });
ipcMain.on('pick-task', (_e, text) => { if (win) win.webContents.send('pick-task', String(text || '').slice(0, 80)); });
ipcMain.on('hide', () => { if (win) win.minimize(); });
ipcMain.on('quit', () => app.quit());

app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => app.quit());
