'use strict';
const test = require('node:test');
const assert = require('node:assert');
const Special = require('../src/shared/special');

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

test('13 de mayo es el cumple de mami', () => {
  const sp = Special.specialDay(new Date(2027, 4, 13, 10, 0));
  assert.strictEqual(sp.id, 'birthday');
  assert.strictEqual(sp.banner, '¡Feliz cumple, mami! 🎂');
  assert.strictEqual(sp.greeting, '¡Feliz cumpleaños, mami! 🎂');
  assert.strictEqual(sp.setting, 'birthdayCelebrated');
  assert.strictEqual(sp.year, '2027');
});

test('las fechas viejas ya no son especiales', () => {
  assert.strictEqual(Special.specialDay(new Date(2027, 2, 28)), null);
  assert.strictEqual(Special.specialDay(new Date(2027, 1, 14)), null);
});

test('Día de la Madre: tercer domingo de octubre', () => {
  assert.strictEqual(iso(Special.mothersDay(2026)), '2026-10-18');
  assert.strictEqual(iso(Special.mothersDay(2027)), '2027-10-17');
  assert.strictEqual(iso(Special.mothersDay(2030)), '2030-10-20');
});

test('el Día de la Madre es especial y los domingos de al lado no', () => {
  const sp = Special.specialDay(new Date(2027, 9, 17, 9, 0));
  assert.strictEqual(sp.id, 'mothers');
  assert.strictEqual(sp.banner, '¡Feliz Día de la Madre, mami! 🌷');
  assert.strictEqual(sp.setting, 'mothersDayCelebrated');
  assert.strictEqual(Special.specialDay(new Date(2027, 9, 10)), null);
  assert.strictEqual(Special.specialDay(new Date(2027, 9, 24)), null);
});

test('ningún texto nombra a la novia ni a Mixi', () => {
  const all = JSON.stringify(Special.DAYS) + JSON.stringify(Special.specialDay(new Date(2027, 9, 17)));
  assert.ok(!/mixi/i.test(all));
});
