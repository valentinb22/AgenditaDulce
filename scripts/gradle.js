'use strict';
/* Corre Gradle (el wrapper del proyecto android/) con Java directamente, sin cmd.exe
   (cmd no se lleva bien con la "á" de la carpeta). Todo en D: (GRADLE_USER_HOME).
   Uso: node scripts/gradle.js assembleRelease */
const { spawn } = require('child_process');
const path = require('path');
const { devEnv, root } = require('./env');

function gradle(args) {
  const env = devEnv();
  const java = env.JAVA_HOME ? path.join(env.JAVA_HOME, 'bin', 'java.exe') : 'java';
  const dir = path.join(root, 'android');
  const jar = path.join(dir, 'gradle', 'wrapper', 'gradle-wrapper.jar');
  return new Promise((resolve) => {
    const p = spawn(java, ['-Xmx64m', '-Dorg.gradle.appname=gradlew', '-classpath', jar, 'org.gradle.wrapper.GradleWrapperMain', ...args], { cwd: dir, env, stdio: 'inherit' });
    p.on('exit', (code) => resolve(code));
  });
}

module.exports = { gradle };

if (require.main === module) {
  gradle(process.argv.slice(2)).then((code) => process.exit(code || 0));
}
