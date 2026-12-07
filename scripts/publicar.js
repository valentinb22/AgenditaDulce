'use strict';
/* npm run publicar [-- minor|major] — publica una actualización de Agendita Dulce:
   1) revisa que no haya cambios sin guardar y que GitHub CLI (gh) esté instalado y con sesión,
   2) sube la versión (package.json + android/app/build.gradle: versionName y versionCode + 1),
   3) arma el APK firmado (npm run android),
   4) commit "Versión X.Y.Z", tag vX.Y.Z y push,
   5) crea la release vX.Y.Z en github.com/valentinb22/AgenditaDulce con el APK adjunto.
   Después, en el celular: Ajustes → "Comprobar actualizaciones". */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { devEnv, root } = require('./env');
const { bump, bumpGradle, isOurRemote } = require('./release-core');

const REPO = 'valentinb22/AgenditaDulce';

const env = devEnv();
const kind = process.argv[2] || 'patch';
const run = (cmd, args, opts = {}) => execFileSync(cmd, args, Object.assign({ cwd: root, env, encoding: 'utf8' }, opts));
const git = (...args) => run('git', args).trim();
// gh con el entorno normal: devEnv() mueve XDG_CONFIG_HOME al proyecto y gh no encontraría su sesión.
const runGh = (gh, args, opts = {}) => run(gh, args, Object.assign({ env: process.env }, opts));

function findGh() {
  const candidates = ['gh', path.join(process.env.ProgramFiles || 'C:\\Program Files', 'GitHub CLI', 'gh.exe')];
  for (const c of candidates) {
    try { runGh(c, ['--version']); return c; } catch { /* siguiente */ }
  }
  throw new Error('Falta GitHub CLI (gh). Instalalo desde https://cli.github.com y corré "gh auth login".');
}

function main() {
  if (git('status', '--porcelain')) throw new Error('Hay cambios sin guardar (git status). Guardalos con un commit antes de publicar.');
  const gh = findGh();
  try { runGh(gh, ['auth', 'status'], { stdio: 'pipe' }); } catch { throw new Error('GitHub CLI no tiene sesión. Corré "gh auth login".'); }
  let remote = '';
  try { remote = git('remote', 'get-url', 'origin'); } catch { /* sin remoto */ }
  if (!isOurRemote(remote)) throw new Error(`El remoto "origin" tiene que ser github.com/${REPO} (ahora: ${remote || 'ninguno'}).`);

  const pkgFile = path.join(root, 'package.json');
  const gradleFile = path.join(root, 'android', 'app', 'build.gradle');
  const pkg = JSON.parse(fs.readFileSync(pkgFile, 'utf8'));
  const version = bump(pkg.version, kind);
  const tag = `v${version}`;
  // Antes de tocar nada: el tag no tiene que existir ni acá ni en GitHub.
  if (git('tag', '--list', tag)) throw new Error(`El tag ${tag} ya existe en esta PC (git tag -d ${tag} si sobra).`);
  if (git('ls-remote', '--tags', 'origin', `refs/tags/${tag}`)) throw new Error(`El tag ${tag} ya existe en GitHub.`);
  console.log(`Publicando ${pkg.version} -> ${version}`);

  // Notas: los commits desde la versión anterior (o todos, si es la primera).
  let prev = '';
  try { prev = git('describe', '--tags', '--abbrev=0'); } catch { /* primera release */ }
  const log = git('log', '--pretty=format:- %s', ...(prev ? [`${prev}..HEAD`] : []));
  const notes = log || '- Mejoras';

  pkg.version = version;
  fs.writeFileSync(pkgFile, `${JSON.stringify(pkg, null, 2)}\n`);
  fs.writeFileSync(gradleFile, bumpGradle(fs.readFileSync(gradleFile, 'utf8'), version));

  const apk = path.join(root, 'dist', `AgenditaDulce-${version}.apk`);
  try {
    run(process.execPath, [path.join(__dirname, 'android.js')], { stdio: 'inherit' });
    if (!fs.existsSync(apk)) throw new Error(`No se encontró ${apk}`);
  } catch (e) {
    git('checkout', '--', 'package.json', 'android/app/build.gradle'); // vuelve a la versión anterior
    throw new Error(`No se pudo armar el APK (no se publicó nada): ${e.message}`);
  }

  git('add', 'package.json', 'android/app/build.gradle');
  git('commit', '-m', `Versión ${version}`);
  git('tag', '-a', tag, '-m', `Agendita Dulce ${version}`);
  // Si algo falla desde acá, el commit y el tag ya están: se dice cómo terminar a mano.
  const push = ['push', '--follow-tags', 'origin', 'HEAD'];
  const release = ['release', 'create', tag, apk, '--repo', REPO, '--title', `Agendita Dulce ${version}`, '--notes', notes];
  const howTo = (from) => [
    from <= 1 ? `  git ${push.join(' ')}` : null,
    `  gh release create ${tag} "${apk}" --repo ${REPO} --title "Agendita Dulce ${version}" --notes "..."`,
  ].filter(Boolean).join('\n');
  try { run('git', push, { stdio: 'inherit' }); } catch { throw new Error(`No se pudo subir a GitHub. Para terminar la ${version}:\n${howTo(1)}`); }
  try { runGh(gh, release, { stdio: 'inherit' }); } catch { throw new Error(`El código se subió pero no se creó la release. Para terminar la ${version}:\n${howTo(2)}`); }
  console.log(`\nListo: release ${tag} publicada. En el celular: Ajustes → "Comprobar actualizaciones".`);
}

try { main(); } catch (e) { console.error(e.message); process.exit(1); }
