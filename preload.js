// Safe bridge between the game pages and the desktop windows.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('bakery', {
  setMode: (m) => ipcRenderer.send('set-mode', m),
  notify: (title, body, kind, task) => ipcRenderer.send('notify', { title, body, kind, task }),
  notifyAction: (a) => ipcRenderer.send('notify-action', a),
  closeNotify: () => ipcRenderer.send('notify-close'),
  onNotifyAction: (cb) => ipcRenderer.on('notify-action', (_e, a) => cb(a)),
  nextDisplay: () => ipcRenderer.invoke('next-display'),
  hide: () => ipcRenderer.send('hide'),
  quit: () => ipcRenderer.send('quit'),
  // to-do list
  todoState: () => ipcRenderer.invoke('todo-state'),
  todoToggle: () => ipcRenderer.invoke('todo-toggle'),
  todoClose: () => ipcRenderer.send('todo-close'),
  todoCount: (n) => ipcRenderer.send('todo-count', n),
  onTodoCount: (cb) => ipcRenderer.on('todo-count', (_e, n) => cb(n)),
  reportOven: (r) => ipcRenderer.send('oven-rect', r),
  getTheme: () => ipcRenderer.invoke('get-theme'),
  setTheme: (t) => ipcRenderer.send('set-theme', t),
  onTheme: (cb) => ipcRenderer.on('theme', (_e, t) => cb(t)),
  attention: (on) => ipcRenderer.send('alarm-attention', on),
  pickTask: (text) => ipcRenderer.send('pick-task', text),
  onPickTask: (cb) => ipcRenderer.on('pick-task', (_e, text) => cb(text)),
  onTodoVisible: (cb) => ipcRenderer.on('todo-visible', (_e, v) => cb(v))
});
