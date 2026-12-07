'use strict';
/* Variables de entorno para que todo (cachés de npm, Gradle, emuladores de Firebase, Java,
   Android SDK) quede dentro del proyecto o en C:Dev. Se puede pisar cada una desde
   afuera (si ya está definida, se respeta). */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const cache = path.join(root, '.cache');

function devEnv(extra = {}) {
  const env = Object.assign({}, process.env);
  const def = (k, v) => { if (!env[k]) env[k] = v; };
  def('npm_config_cache', path.join(cache, 'npm'));
  def('ELECTRON_CACHE', path.join(cache, 'electron'));
  def('ELECTRON_BUILDER_CACHE', path.join(cache, 'electron-builder'));
  def('FIREBASE_EMULATORS_PATH', path.join(cache, 'firebase-emulators'));
  def('XDG_CONFIG_HOME', path.join(cache, 'xdg-config'));
  def('XDG_CACHE_HOME', path.join(cache, 'xdg-cache'));
  const dev = (...p) => path.join('C:', path.sep, 'Dev', ...p);
  if (fs.existsSync(dev('jdk21', 'bin', 'java.exe'))) def('JAVA_HOME', dev('jdk21'));
  if (fs.existsSync(dev('android-sdk'))) { def('ANDROID_HOME', dev('android-sdk')); def('ANDROID_SDK_ROOT', env.ANDROID_HOME); }
  if (fs.existsSync(dev())) { def('GRADLE_USER_HOME', dev('.gradle')); def('ANDROID_USER_HOME', dev('.android')); }
  if (env.JAVA_HOME) {
    const key = Object.keys(env).find((k) => k.toLowerCase() === 'path') || 'PATH';
    env[key] = `${path.join(env.JAVA_HOME, 'bin')}${path.delimiter}${env[key] || ''}`;
  }
  return Object.assign(env, extra);
}

module.exports = { devEnv, root };
