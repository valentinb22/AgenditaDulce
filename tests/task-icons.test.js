'use strict';
// Cada tarea lleva un ícono elegido entre 100 (frutas, flores, plantas, animalitos y cositas).
const test = require('node:test');
const assert = require('node:assert');
const Tasks = require('../src/shared/tasks');
const TI = require('../src/renderer/task-icons');

test('la tarea guarda su ícono', () => {
  assert.strictEqual(Tasks.normalizeTask({ title: 'a', icon: 'frutilla' }).icon, 'frutilla');
});

test('sin ícono, o con uno raro, queda vacío (usa el sticker de su color)', () => {
  assert.strictEqual(Tasks.normalizeTask({ title: 'a' }).icon, '');
  assert.strictEqual(Tasks.normalizeTask({ title: 'a', icon: '<svg onload=x>' }).icon, '');
  assert.strictEqual(Tasks.normalizeTask({ title: 'a', icon: 42 }).icon, '');
  assert.strictEqual(Tasks.normalizeTask({ title: 'a', icon: 'x'.repeat(40) }).icon, '');
});

test('hay 100 íconos distintos, 20 por categoría', () => {
  assert.strictEqual(TI.TASK_ICONS.length, 100);
  assert.strictEqual(new Set(TI.TASK_ICONS.map((i) => i.id)).size, 100);
  assert.strictEqual(new Set(TI.TASK_ICONS.map((i) => i.svg)).size, 100);
  assert.deepStrictEqual(TI.CATEGORIES.map((c) => c.id), ['frutas', 'flores', 'plantas', 'animalitos', 'cositas']);
  for (const c of TI.CATEGORIES) {
    assert.strictEqual(TI.TASK_ICONS.filter((i) => i.cat === c.id).length, 20, c.id);
  }
});

test('cada ícono es un dibujo seguro con nombre', () => {
  for (const i of TI.TASK_ICONS) {
    assert.match(i.id, /^[a-z0-9-]{1,32}$/, i.id);
    assert.ok(i.name && i.name.length <= 24, `${i.id}: nombre`);
    assert.match(i.svg, /^<svg class="art ticon" viewBox="0 0 48 48"/, i.id);
    assert.ok(!/style=|\sid=|<script|on\w+=/i.test(i.svg), `${i.id}: sin estilos, ids ni scripts`);
    assert.ok(!/NaN|undefined/.test(i.svg), `${i.id}: números válidos`);
    assert.ok(i.svg.includes(`data-ticon="${i.id}"`), `${i.id}: data-ticon`);
    assert.strictEqual(TI.iconSvg(i.id), i.svg);
  }
});

test('un ícono desconocido no tiene dibujo', () => {
  assert.strictEqual(TI.iconSvg('nada'), null);
  assert.strictEqual(TI.iconSvg(''), null);
});

test('el ícono al azar es siempre uno de los 100', () => {
  assert.strictEqual(TI.randomIconId(() => 0), TI.TASK_ICONS[0].id);
  assert.strictEqual(TI.randomIconId(() => 0.9999), TI.TASK_ICONS[99].id);
  for (let k = 0; k < 50; k++) assert.ok(TI.iconSvg(TI.randomIconId()));
});
