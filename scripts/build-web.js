'use strict';
/* Empaqueta Firebase (cuenta + sincronización) en un único archivo local, sin CDN:
   src/sync/firebase-sync.src.js -> src/renderer/vendor/firebase-sync.js (IIFE, window.TFSync).
   Uso: npm run build:web (corre solo antes de start, smoke y dist). */
const path = require('path');
const esbuild = require('esbuild');

const root = path.join(__dirname, '..');

async function buildSync() {
  await esbuild.build({
    entryPoints: [path.join(root, 'src', 'sync', 'firebase-sync.src.js')],
    outfile: path.join(root, 'src', 'renderer', 'vendor', 'firebase-sync.js'),
    bundle: true,
    format: 'iife',
    minify: true,
    target: ['chrome110'],
    legalComments: 'eof',
    logLevel: 'warning',
    banner: { js: '/* TareaFácil: Firebase Auth + Firestore empaquetados (generado por scripts/build-web.js, no editar). */' },
  });
}

/** Plugins nativos de Capacitor (solo para la app de Android): window.TFNative. */
async function buildNative(outfile) {
  await esbuild.build({
    entryPoints: [path.join(root, 'src', 'mobile', 'native-bridge.src.js')],
    outfile,
    bundle: true,
    format: 'iife',
    minify: true,
    target: ['chrome110'],
    legalComments: 'eof',
    logLevel: 'warning',
  });
}

module.exports = { buildSync, buildNative };

if (require.main === module) {
  buildSync().then(() => console.log('build:web OK -> src/renderer/vendor/firebase-sync.js')).catch((e) => { console.error(e); process.exit(1); });
}
