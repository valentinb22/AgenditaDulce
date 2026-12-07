'use strict';
// Actualizaciones: comparar versiones y leer la última release de GitHub.
const test = require('node:test');
const assert = require('node:assert');
const Update = require('../src/shared/update');

const release = (over = {}) => Object.assign({
  tag_name: 'v1.1.0', draft: false, prerelease: false,
  assets: [
    { name: 'notas.txt', browser_download_url: 'https://github.com/x/notas.txt', size: 10 },
    { name: 'AgenditaDulce-1.1.0.apk', browser_download_url: 'https://github.com/valentinb22/AgenditaDulce/releases/download/v1.1.0/AgenditaDulce-1.1.0.apk', size: 3600000 },
  ],
}, over);

test('compara versiones número por número', () => {
  assert.strictEqual(Update.compareVersions('1.0.10', '1.0.9'), 1);
  assert.strictEqual(Update.compareVersions('1.0.0', '1.0.0'), 0);
  assert.strictEqual(Update.compareVersions('0.9.9', '1.0.0'), -1);
  assert.strictEqual(Update.compareVersions('v2.0.0', '1.9.9'), 1);
});

test('isNewer: solo si la remota es más nueva y válida', () => {
  assert.ok(Update.isNewer('v1.1.0', '1.0.0'));
  assert.ok(!Update.isNewer('1.0.0', '1.0.0'));
  assert.ok(!Update.isNewer('1.0.0', '1.0.1'));
  assert.ok(!Update.isNewer('basura', '1.0.0'));
  assert.ok(!Update.isNewer(undefined, '1.0.0'));
});

test('parseRelease encuentra el APK de esa versión', () => {
  assert.deepStrictEqual(Update.parseRelease(release()), {
    version: '1.1.0', size: 3600000,
    url: 'https://github.com/valentinb22/AgenditaDulce/releases/download/v1.1.0/AgenditaDulce-1.1.0.apk',
  });
});

test('parseRelease: sin APK, borrador, prerelease o basura -> null', () => {
  assert.strictEqual(Update.parseRelease(release({ assets: [] })), null);
  assert.strictEqual(Update.parseRelease(release({ assets: [{ name: 'AgenditaDulce-1.0.0.apk', browser_download_url: 'https://github.com/a.apk' }] })), null);
  assert.strictEqual(Update.parseRelease(release({ draft: true })), null);
  assert.strictEqual(Update.parseRelease(release({ prerelease: true })), null);
  assert.strictEqual(Update.parseRelease(release({ tag_name: 'hola' })), null);
  assert.strictEqual(Update.parseRelease(release({ assets: [{ name: 'AgenditaDulce-1.1.0.apk', browser_download_url: 'http://inseguro/a.apk' }] })), null);
  assert.strictEqual(Update.parseRelease(null), null);
  assert.strictEqual(Update.parseRelease({ message: 'Not Found' }), null);
});

test('la dirección de la última release', () => {
  assert.strictEqual(Update.RELEASES_URL, 'https://api.github.com/repos/valentinb22/AgenditaDulce/releases/latest');
});
