// Cookie Bakery: the "your timer is done" popup in the middle of the screen.
'use strict';
const q = new URLSearchParams(location.search);
const kind = q.get('kind') === 'oven' ? 'oven' : 'fridge';
document.body.classList.toggle('theme-dark', q.get('theme') === 'dark');
document.getElementById('icon').innerHTML = kind === 'oven' ? '&#127850;' : '&#10052;&#65039;';
document.getElementById('title').textContent = q.get('title') || '';
document.getElementById('body').textContent = q.get('body') || '';
document.getElementById('task').textContent = q.get('task') ? 'Task: ' + q.get('task') : '';
document.getElementById('open').textContent = kind === 'oven' ? 'Take it out' : 'Open the fridge';
const send = (a) => { if (window.bakery && window.bakery.notifyAction) window.bakery.notifyAction(a); };
document.getElementById('open').addEventListener('click', () => send('open'));
document.getElementById('silence').addEventListener('click', () => send('silence'));
