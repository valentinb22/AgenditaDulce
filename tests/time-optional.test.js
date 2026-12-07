'use strict';
// Hora opcional: una tarea puede no tener hora; va primero en el día y nunca avisa.
const test = require('node:test');
const assert = require('node:assert');
const Occ = require('../src/shared/occ');
const Tasks = require('../src/shared/tasks');
const Reminders = require('../src/shared/reminders');

test('una tarea sin hora queda con time vacío', () => {
  assert.strictEqual(Tasks.normalizeTask({ title: 'x', time: '' }).time, '');
  assert.strictEqual(Tasks.normalizeTask({ title: 'x' }).time, '');
  assert.strictEqual(Tasks.normalizeTask({ title: 'x', time: '25:99' }).time, '');
  assert.strictEqual(Tasks.normalizeTask({ title: 'x', time: '08:30' }).time, '08:30');
});

test('sin hora no hay aviso, aunque venga uno pedido', () => {
  assert.strictEqual(Tasks.normalizeTask({ title: 'x', time: '', reminderMinutes: 15 }).reminderMinutes, null);
  assert.strictEqual(Tasks.normalizeTask({ title: 'x', time: '10:00', reminderMinutes: 15 }).reminderMinutes, 15);
});

test('las tareas sin hora van primero en el día', () => {
  const d = '2027-01-04';
  const mk = (title, time) => Tasks.normalizeTask({ title, time, date: d });
  const list = Occ.tasksOn([mk('b', '10:00'), mk('c', '08:00'), mk('z', ''), mk('a', '')], d);
  assert.deepStrictEqual(list.map((t) => t.title), ['a', 'z', 'c', 'b']);
});

test('los avisos ignoran las tareas sin hora', () => {
  const now = new Date(2027, 0, 4, 7, 0);
  const t = Object.assign(Tasks.normalizeTask({ title: 'x', time: '', date: '2027-01-04' }), { reminderMinutes: 0 });
  assert.deepStrictEqual(Reminders.upcomingReminders([t], now), []);
  assert.deepStrictEqual(Reminders.dueReminders([t], new Date(2027, 0, 4, 0, 0, 30)), []);
});

test('las tareas de ejemplo conservan su hora', () => {
  assert.ok(Tasks.seedTasks('2027-01-04').every((t) => /^\d{2}:\d{2}$/.test(t.time)));
});
