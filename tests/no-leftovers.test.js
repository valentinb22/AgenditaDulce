'use strict';
// Nada de la versión anterior (la novia, Mixi, San Valentín, mariposas, TareaFácil) en lo que se
// empaqueta para el celular: la web de mobile/www y los textos de Android.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const BAD = /mixi|san valent|mariposa|butterfl|tareaf[aá]cil/i;
// Firebase empaquetado: código de terceros que no se muestra (y la app no tiene cuenta).
const SKIP = new Set([path.join(root, 'mobile', 'www', 'vendor', 'firebase-sync.js')]);

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(html|js|css|xml|json)$/.test(e.name) && !SKIP.has(p)) out.push(p);
  }
  return out;
}

test('la app del celular no tiene restos de la versión anterior', () => {
  execFileSync(process.execPath, [path.join(root, 'scripts', 'build-mobile.js')], { cwd: root, stdio: 'ignore' });
  const files = [...walk(path.join(root, 'mobile', 'www')), ...walk(path.join(root, 'android', 'app', 'src', 'main', 'res', 'values'))];
  assert.ok(files.length > 10);
  const hits = [];
  for (const f of files) {
    fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      const m = BAD.exec(line);
      if (m) hits.push(`${path.relative(root, f)}:${i + 1} «${m[0]}»`);
    });
  }
  assert.deepStrictEqual(hits, []);
});
