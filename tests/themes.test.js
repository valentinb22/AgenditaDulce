'use strict';
const test = require('node:test');
const assert = require('node:assert');
const Themes = require('../src/shared/themes');

const IDS = ['sandia', 'menta', 'durazno', 'lavanda', 'cielo', 'limonada', 'rosas', 'huerta', 'coral', 'noche'];
const KEYS = ['bg', 'card', 'ink', 'soft', 'primary', 'onPrimary', 'today', 'onToday', 'accentInk', 'border', 'track', 'doneBg', 'doneBorder', 'doneInk', 'flower', 'leaf'];

test('diez temas en orden', () => {
  assert.deepStrictEqual(Themes.LIST.map((t) => t.id), IDS);
  assert.strictEqual(Themes.DEFAULT, 'sandia');
});

test('cada tema tiene todos sus colores', () => {
  for (const t of Themes.LIST) {
    assert.ok(t.name && t.desc, t.id);
    for (const k of KEYS) assert.match(t.colors[k], /^#[0-9A-F]{6}$/i, `${t.id}.${k}`);
  }
});

test('solo "noche" es oscuro', () => {
  assert.deepStrictEqual(Themes.LIST.filter((t) => t.dark).map((t) => t.id), ['noche']);
});

test('get cae en sandía si el tema no existe', () => {
  assert.strictEqual(Themes.get('cielo').id, 'cielo');
  assert.strictEqual(Themes.get('dark').id, 'sandia');
  assert.strictEqual(Themes.get(undefined).id, 'sandia');
});

test('contraste WCAG', () => {
  assert.strictEqual(Math.round(Themes.contrast('#000000', '#FFFFFF')), 21);
  assert.strictEqual(Themes.contrast('#777777', '#777777'), 1);
});

test('todo el texto se lee bien (≥ 4,5:1) en los diez temas', () => {
  const pairs = [['ink', 'bg'], ['ink', 'card'], ['soft', 'card'], ['onPrimary', 'primary'], ['onToday', 'today'], ['accentInk', 'bg'], ['doneInk', 'doneBg']];
  for (const t of Themes.LIST) {
    for (const [a, b] of pairs) {
      const c = Themes.contrast(t.colors[a], t.colors[b]);
      assert.ok(c >= 4.5, `${t.id}: ${a} sobre ${b} = ${c.toFixed(2)}`);
    }
  }
});
