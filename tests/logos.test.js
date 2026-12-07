'use strict';
// El dibujito de arriba a la izquierda cambia con el tema: uno distinto para cada uno.
const test = require('node:test');
const assert = require('node:assert');
const Themes = require('../src/shared/themes');
const Icons = require('../src/renderer/icons');

test('cada tema tiene su propio logo', () => {
  const seen = new Set();
  for (const id of Themes.IDS) {
    const svg = Icons.logoFor(id);
    assert.match(svg, /^<svg[^>]*class="art logo-art"/, id);
    assert.ok(svg.includes(`data-logo="${id}"`), `${id}: data-logo`);
    assert.ok(!/style=/.test(svg), `${id}: sin estilos en línea (CSP)`);
    seen.add(svg);
  }
  assert.strictEqual(seen.size, Themes.IDS.length);
});

test('un tema desconocido usa la sandía', () => {
  assert.ok(Icons.logoFor('nada').includes('data-logo="sandia"'));
  assert.ok(Icons.logoFor(undefined).includes('data-logo="sandia"'));
});
