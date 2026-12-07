'use strict';
// Identidad de Agendita Dulce: nombre, identificador de Android, sin cuenta y datos propios.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

test('package.json se llama agenditadulce', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.strictEqual(pkg.name, 'agenditadulce');
  assert.strictEqual(pkg.build.productName, 'Agendita Dulce');
});

test('capacitor.config.json usa el identificador nuevo', () => {
  const cap = JSON.parse(read('capacitor.config.json'));
  assert.strictEqual(cap.appId, 'com.agenditadulce.app');
  assert.strictEqual(cap.appName, 'Agendita Dulce');
});

test('strings.xml de Android', () => {
  const s = read('android/app/src/main/res/values/strings.xml');
  assert.ok(s.includes('<string name="app_name">Agendita Dulce</string>'));
  assert.ok(s.includes('com.agenditadulce.app'));
});

test('build.gradle usa com.agenditadulce.app y nada de tareafacil', () => {
  const g = read('android/app/build.gradle');
  assert.ok(g.includes('applicationId "com.agenditadulce.app"'));
  assert.ok(!/tareafacil/i.test(g));
});

test('el paquete Java se movió', () => {
  assert.ok(fs.existsSync(path.join(root, 'android/app/src/main/java/com/agenditadulce/app/MainActivity.java')));
  assert.ok(!fs.existsSync(path.join(root, 'android/app/src/main/java/com/tareafacil')));
});

test('sin cuenta: la configuración de Firebase vale null', () => {
  assert.strictEqual(require('../src/shared/firebase-config'), null);
});

test('los datos se guardan con la clave agenditadulce', () => {
  assert.ok(read('src/renderer/platform-mobile.js').includes("const KEY = 'agenditadulce'"));
});
