'use strict';
// themes.css: un bloque por tema, todos con los mismos tokens y los colores de Themes.LIST.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const Themes = require('../src/shared/themes');

const dir = path.join(__dirname, '..', 'src', 'renderer');
const css = fs.readFileSync(path.join(dir, 'themes.css'), 'utf8');

/** Bloque `:root[data-theme="id"] { ... }` -> { '--nombre': 'valor' } */
function block(id) {
  const re = new RegExp(`:root\\[data-theme="${id}"\\][^{]*\\{([^}]*)\\}`);
  const m = re.exec(css);
  if (!m) return null;
  const vars = {};
  for (const d of m[1].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) vars[d[1]] = d[2].trim();
  return { vars, body: m[1] };
}

const REQUIRED = ['--bg', '--card', '--ink', '--ink-soft', '--primary', '--on-primary', '--border', '--track',
  '--accent-ink', '--flower', '--leaf', '--today', '--lavender', '--on-lavender', '--done-bg', '--done-border',
  '--mint-ink', '--focus-ring', '--egg-veil', '--egg-love'];

test('hay un bloque por tema', () => {
  for (const t of Themes.LIST) assert.ok(block(t.id), t.id);
});

test('todos los temas definen los mismos tokens, incluidos los obligatorios', () => {
  const base = Object.keys(block('sandia').vars).sort();
  for (const k of REQUIRED) assert.ok(base.includes(k), `falta ${k}`);
  for (const t of Themes.LIST) assert.deepStrictEqual(Object.keys(block(t.id).vars).sort(), base, t.id);
});

test('los colores principales salen de Themes.LIST', () => {
  const map = { '--bg': 'bg', '--card': 'card', '--ink': 'ink', '--primary': 'primary', '--on-primary': 'onPrimary', '--accent-ink': 'accentInk' };
  for (const t of Themes.LIST) {
    const v = block(t.id).vars;
    for (const [cssVar, key] of Object.entries(map)) assert.strictEqual(v[cssVar].toUpperCase(), t.colors[key].toUpperCase(), `${t.id} ${cssVar}`);
  }
});

test('solo "noche" usa color-scheme oscuro', () => {
  for (const t of Themes.LIST) {
    assert.strictEqual(/color-scheme:\s*dark/.test(block(t.id).body), t.id === 'noche', t.id);
  }
});

test('sandía también es el tema sin data-theme', () => {
  assert.match(css, /:root,\s*:root\[data-theme="sandia"\]/);
});

test('nada de color-mix ni prefers-color-scheme en el CSS', () => {
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.css'))) {
    const s = fs.readFileSync(path.join(dir, f), 'utf8');
    assert.ok(!s.includes('color-mix('), `${f} usa color-mix`);
    assert.ok(!s.includes('prefers-color-scheme'), `${f} usa prefers-color-scheme`);
  }
});

test('la tilde de lo hecho se ve en todos los temas (contraste ≥ 4.5:1)', () => {
  for (const t of Themes.LIST) {
    const v = block(t.id).vars;
    assert.ok(v['--check-bg'] && v['--check-ink'], `${t.id}: faltan --check-bg / --check-ink`);
    const c = Themes.contrast(v['--check-ink'], v['--check-bg']);
    assert.ok(c >= 4.5, `${t.id}: tilde ${c.toFixed(2)}:1`);
  }
  const styles = fs.readFileSync(path.join(dir, 'styles.css'), 'utf8');
  for (const line of styles.split('\n').filter((l) => /\.cbox \{/.test(l) && /checked/.test(l))) {
    assert.match(line, /background: var\(--check-bg\)/, line);
    assert.match(line, /color: var\(--check-ink\)/, line);
  }
});
