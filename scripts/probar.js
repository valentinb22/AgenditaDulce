'use strict';
/* npm run probar — abre la app del celular en una ventana de la PC (ver scripts/probar/main.js). */
const { execFileSync, spawnSync } = require('child_process');
const path = require('path');
const { devEnv, root } = require('./env');

execFileSync(process.execPath, [path.join(__dirname, 'build-mobile.js')], { cwd: root, stdio: 'inherit', env: devEnv() });
const r = spawnSync(require('electron'), [path.join('scripts', 'probar', 'main.js')], { cwd: root, stdio: 'inherit', env: devEnv() });
process.exit(r.status || 0);
