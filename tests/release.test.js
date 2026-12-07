'use strict';
// npm run publicar: subir el número de versión (package.json y build.gradle).
const test = require('node:test');
const assert = require('node:assert');
const R = require('../scripts/release-core');

test('bump: parche por defecto, menor y mayor', () => {
  assert.strictEqual(R.bump('1.0.9'), '1.0.10');
  assert.strictEqual(R.bump('1.2.3', 'minor'), '1.3.0');
  assert.strictEqual(R.bump('1.2.3', 'major'), '2.0.0');
  assert.throws(() => R.bump('hola'));
  assert.throws(() => R.bump('1.0.0', 'otra'));
});

test('bumpGradle: versionCode + 1 y versionName nuevo', () => {
  const g = 'defaultConfig {\n        versionCode 1\n        versionName "1.0.0"\n    }';
  assert.strictEqual(R.bumpGradle(g, '1.0.1'), 'defaultConfig {\n        versionCode 2\n        versionName "1.0.1"\n    }');
  assert.throws(() => R.bumpGradle('nada', '1.0.1'));
});

test('isOurRemote: solo el repo valentinb22/AgenditaDulce', () => {
  assert.ok(R.isOurRemote('https://github.com/valentinb22/AgenditaDulce.git'));
  assert.ok(R.isOurRemote('https://github.com/valentinb22/AgenditaDulce'));
  assert.ok(R.isOurRemote('git@github.com:valentinb22/AgenditaDulce.git'));
  assert.ok(!R.isOurRemote('https://github.com/valentinb22/TareaFacil.git'));
  assert.ok(!R.isOurRemote(''));
  assert.ok(!R.isOurRemote(undefined));
});
