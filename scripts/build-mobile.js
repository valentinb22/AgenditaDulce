'use strict';
/* Arma la app web de Android en mobile/www a partir de la MISMA interfaz de Windows:
   copia src/renderer (-> www/) y src/shared (-> www/shared/), y en index.html agrega los
   módulos del celular (almacén compartido, avisos, plugins nativos y window.api).
   No toca nada de src/: Electron sigue usando sus archivos tal cual.
   Uso: node scripts/build-mobile.js [--emulator] [--emulator-host 10.0.2.2] */
const fs = require('fs');
const path = require('path');
const { buildSync, buildNative } = require('./build-web');

const root = path.join(__dirname, '..');
const www = path.join(root, 'mobile', 'www');
const argv = process.argv.slice(2);
const EMULATOR = argv.includes('--emulator');
const hostIdx = argv.indexOf('--emulator-host');
const EMU_HOST = hostIdx !== -1 ? argv[hostIdx + 1] : '127.0.0.1';

function copyDir(from, to, skip = () => false) {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name);
    const b = path.join(to, e.name);
    if (skip(a, e)) continue;
    if (e.isDirectory()) copyDir(a, b, skip);
    else fs.copyFileSync(a, b);
  }
}

async function main() {
  await buildSync();
  fs.rmSync(www, { recursive: true, force: true });
  copyDir(path.join(root, 'src', 'renderer'), www);
  copyDir(path.join(root, 'src', 'shared'), path.join(www, 'shared'));
  await buildNative(path.join(www, 'native-bridge.js'));

  // Ajustes del entorno (emuladores de Firebase solo en pruebas).
  const env = EMULATOR ? { emulator: true, emulatorHost: EMU_HOST } : {};
  fs.writeFileSync(path.join(www, 'env.js'), `window.TF_ENV = ${JSON.stringify(env)};\n`);

  const file = path.join(www, 'index.html');
  let html = fs.readFileSync(file, 'utf8');
  html = html.replace(/\.\.\/shared\//g, 'shared/');
  const marker = /<!-- mobile:platform[^>]*-->/;
  if (!marker.test(html)) throw new Error('index.html sin el marcador <!-- mobile:platform -->');
  html = html.replace(marker, [
    '<script src="shared/store-core.js"></script>',
    '  <script src="shared/reminders.js"></script>',
    '  <script src="env.js"></script>',
    '  <script src="native-bridge.js"></script>',
    '  <script src="platform-mobile.js"></script>',
  ].join('\n'));
  if (EMULATOR) {
    const emu = `http://${EMU_HOST}:9099 http://${EMU_HOST}:8080`;
    html = html.replace(/(connect-src[^;"]*)/, `$1 ${emu}`);
  }
  html = html.replace('<html lang="es-AR">', '<html lang="es-AR" class="is-mobile">');
  fs.writeFileSync(file, html);
  // Lo que es solo de Windows no viaja al celular.
  fs.rmSync(path.join(www, 'cursors'), { recursive: true, force: true });
  fs.writeFileSync(path.join(www, 'cursor.css'), '/* Sin cursores propios en el celular. */\n');
  console.log(`build:mobile OK -> mobile/www${EMULATOR ? ` (emuladores en ${EMU_HOST})` : ''}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
