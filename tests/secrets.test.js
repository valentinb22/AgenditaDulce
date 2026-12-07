'use strict';
// Secretitos: qué sorpresas ya descubrió mami. La lista solo crece.
const test = require('node:test');
const assert = require('node:assert');
const Tasks = require('../src/shared/tasks');

test('los 6 secretitos, en orden', () => {
  assert.deepStrictEqual(Tasks.SECRETS, ['corazon', 'mami', 'cumple', 'madre', 'deseo', 'sandia']);
});

test('al principio no hay ninguno descubierto', () => {
  assert.deepStrictEqual(Tasks.defaultSettings().found, []);
});

test('se descartan los desconocidos y los repetidos', () => {
  assert.deepStrictEqual(Tasks.cleanSettings({ found: ['mami', 'x', 'mami', 3] }).found, ['mami']);
  assert.deepStrictEqual(Tasks.cleanSettings({ found: 'mami' }).found, []);
  assert.deepStrictEqual(Tasks.cleanSettings({}).found, []);
});

test('descubrir uno se suma a los que ya había', () => {
  const s = Tasks.cleanSettings({ found: ['mami'] });
  Tasks.applySettings(s, { found: ['deseo', 'basura'] });
  assert.deepStrictEqual(s.found, ['mami', 'deseo']);
});

test('nada borra un secretito descubierto', () => {
  const s = Tasks.cleanSettings({ found: ['mami', 'corazon'] });
  Tasks.applySettings(s, { found: [] });
  Tasks.applySettings(s, { found: null });
  assert.deepStrictEqual(s.found, ['mami', 'corazon']);
});
