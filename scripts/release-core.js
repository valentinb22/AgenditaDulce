'use strict';
/* Reglas de npm run publicar (sin efectos): número de versión nuevo y build.gradle actualizado. */

/** '1.2.3' -> versión siguiente: 'patch' (1.2.4, por defecto), 'minor' (1.3.0) o 'major' (2.0.0). */
function bump(version, kind = 'patch') {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(String(version));
  if (!m) throw new Error(`Versión inválida: ${version}`);
  let [maj, min, pat] = m.slice(1).map(Number);
  if (kind === 'patch') pat += 1;
  else if (kind === 'minor') { min += 1; pat = 0; }
  else if (kind === 'major') { maj += 1; min = 0; pat = 0; }
  else throw new Error(`Tipo de versión inválido: ${kind} (patch, minor o major)`);
  return `${maj}.${min}.${pat}`;
}

/** build.gradle: versionCode + 1 (Android exige que suba) y versionName = la versión nueva. */
function bumpGradle(text, version) {
  const code = /versionCode (\d+)/.exec(text);
  if (!code || !/versionName "[^"]*"/.test(text)) throw new Error('build.gradle sin versionCode/versionName');
  return text
    .replace(/versionCode \d+/, `versionCode ${Number(code[1]) + 1}`)
    .replace(/versionName "[^"]*"/, `versionName "${version}"`);
}

/** ¿La dirección del remoto (git remote get-url origin) es el repo de Agendita Dulce? */
function isOurRemote(url) {
  return /github\.com[/:]valentinb22\/AgenditaDulce(\.git)?\/?$/i.test(String(url || '').trim());
}

module.exports = { bump, bumpGradle, isOurRemote };
