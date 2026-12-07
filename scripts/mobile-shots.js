'use strict';
/* npm run shots:mobile — capturas y pruebas de la app de Android (shots/mobile-*.png):
   1) arma la web del celular (mobile/www),
   2) corre scripts/mobile-shots/main.js en Electron con pantalla de celular y plugins de mentira.
   Termina con "MOBILE OK". Sin cuenta ni emuladores: Agendita Dulce no usa la nube. */
const { execFileSync, spawnSync } = require('child_process');
const path = require('path');
const { devEnv, root } = require('./env');

execFileSync(process.execPath, [path.join(__dirname, 'build-mobile.js')], { cwd: root, stdio: 'inherit', env: devEnv() });
const r = spawnSync(require('electron'), [path.join('scripts', 'mobile-shots', 'main.js')], { cwd: root, stdio: 'inherit', env: devEnv() });
process.exit(r.status || 0);
