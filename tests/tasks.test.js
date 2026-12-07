'use strict';
const test = require('node:test');
const assert = require('node:assert');
const Tasks = require('../src/shared/tasks');

test('tareas de ejemplo para mami', () => {
  const s = Tasks.seedTasks('2027-01-04');
  assert.deepStrictEqual(s.map((t) => t.title), ['Regar las plantas 🌱', 'Llamar a mi hijo 💕', 'Comprar una sandía 🍉']);
  assert.deepStrictEqual(s.map((t) => t.time), ['10:00', '15:00', '18:30']);
  assert.deepStrictEqual(s.map((t) => t.color), ['menta', 'rosa', 'durazno']);
  assert.deepStrictEqual(s.map((t) => t.checklist.map((c) => c.text)), [
    ['Regar las de adentro', 'Regar las del balcón', 'Sacar las hojitas secas', 'Darles un poquito de amor'],
    ['Prepararme un mate', 'Llamarlo', 'Contarle cómo estoy', 'Mandarle un beso grande'],
    ['Ir a la verdulería', 'Elegir la más pesada', 'Ponerla en la heladera', 'Comerla fresquita'],
  ]);
  for (const t of s) {
    assert.strictEqual(t.reminderMinutes, 0);
    assert.ok(Tasks.isPristineSeed(t));
  }
});

test('tema por defecto: sandía', () => {
  assert.strictEqual(Tasks.defaultSettings().theme, 'sandia');
});

test('applySettings acepta los temas nuevos y rechaza los viejos', () => {
  const s = Tasks.defaultSettings();
  Tasks.applySettings(s, { theme: 'noche' });
  assert.strictEqual(s.theme, 'noche');
  for (const bad of ['dark', 'light', 'system', 'xyz']) {
    Tasks.applySettings(s, { theme: bad });
    assert.strictEqual(s.theme, 'noche');
  }
});

test('cleanSettings corrige un tema guardado viejo y conserva lo demás', () => {
  const s = Tasks.cleanSettings({ theme: 'dark', soundsOn: false });
  assert.strictEqual(s.theme, 'sandia');
  assert.strictEqual(s.soundsOn, false);
  assert.deepStrictEqual(Tasks.cleanSettings(undefined), Tasks.defaultSettings());
});

test('sorpresas: se guarda el Día de la Madre', () => {
  assert.deepStrictEqual(Tasks.EGG_KEYS, ['birthdayCelebrated', 'mothersDayCelebrated']);
  const s = Tasks.defaultSettings();
  Tasks.applySettings(s, { eggs: { mothersDayCelebrated: '2027' } });
  assert.strictEqual(s.eggs.mothersDayCelebrated, '2027');
  assert.strictEqual(Tasks.mergeEggs({ mothersDayCelebrated: '2026' }, { mothersDayCelebrated: '2027' }).mothersDayCelebrated, '2027');
});
