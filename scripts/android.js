'use strict';
/* npm run android — arma la app de Android firmada:
   1) mobile/www desde la interfaz compartida (scripts/build-mobile.js),
   2) npx cap sync android (copia la web y los plugins al proyecto android/),
   3) Gradle assembleRelease (firmada con la llave de C:/Dev/keys, ver android/app/build.gradle),
   4) copia el APK a dist/AgenditaDulce-<versión>.apk y verifica la firma con apksigner.
   Todo en C:\Dev (Gradle en C:/Dev/.gradle, Java en C:/Dev/jdk21, SDK en C:/Dev/android-sdk).
   Opción: --debug para una versión de prueba sin firmar con la llave final. */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { devEnv, root } = require('./env');
const { gradle } = require('./gradle');

const pkg = require(path.join(root, 'package.json'));
const DEBUG = process.argv.includes('--debug');
const env = devEnv();
const node = (args) => execFileSync(process.execPath, args, { cwd: root, stdio: 'inherit', env });

async function main() {
  if (!env.JAVA_HOME) throw new Error('Falta Java 21 (JAVA_HOME o C:\\Dev\\jdk21).');
  if (!env.ANDROID_HOME) throw new Error('Falta el Android SDK (ANDROID_HOME o C:\\Dev\\android-sdk).');
  fs.writeFileSync(path.join(root, 'android', 'local.properties'), `sdk.dir=${env.ANDROID_HOME.replace(/\\/g, '/')}\n`);
  node([path.join(__dirname, 'build-mobile.js')]);
  node([path.join(root, 'node_modules', '@capacitor', 'cli', 'bin', 'capacitor'), 'sync', 'android']);
  const task = DEBUG ? 'assembleDebug' : 'assembleRelease';
  const code = await gradle([task, '--no-daemon', '--console=plain']);
  if (code) throw new Error(`Gradle terminó con error (${code}).`);
  const type = DEBUG ? 'debug' : 'release';
  const outDir = path.join(root, 'android', 'app', 'build', 'outputs', 'apk', type);
  const apk = fs.readdirSync(outDir).find((f) => f.endsWith('.apk'));
  if (!apk) throw new Error(`No se encontró el APK en ${outDir}`);
  fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
  const dest = path.join(root, 'dist', `AgenditaDulce-${pkg.version}${DEBUG ? '-debug' : ''}.apk`);
  fs.copyFileSync(path.join(outDir, apk), dest);
  // Verificación de la firma.
  const bt = path.join(env.ANDROID_HOME, 'build-tools');
  const ver = fs.readdirSync(bt).sort().pop();
  const apksigner = path.join(bt, ver, 'lib', 'apksigner.jar');
  const out = execFileSync(path.join(env.JAVA_HOME, 'bin', 'java.exe'), ['-jar', apksigner, 'verify', '--verbose', '--print-certs', dest], { env, encoding: 'utf8' });
  console.log(out.split('\n').filter((l) => /Verified|Signer #1 certificate DN|SHA-256 digest|Number of signers/.test(l)).join('\n'));
  console.log(`\nAPK listo: ${dest} (${(fs.statSync(dest).size / 1048576).toFixed(1)} MB)`);
}

main().catch((e) => { console.error(e.message); process.exit(1); });
