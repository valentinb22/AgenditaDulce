# Ajustes, Secretitos, actualizaciones, logo por tema y hora opcional — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a settings gear (themes, sound, Secretitos, update check with self-download and install), a logo per theme, and optional task time to Agendita Dulce.

**Architecture:**
- Pure rules go in `src/shared`, with node:test: optional time, found secrets, version comparison and release parsing, version bumping.
- The UI goes in `src/renderer/app.js` (settings sheet, replacing the theme sheet), and `icons.js` gets the 10 logos.
- A new native Capacitor plugin, `Updater` (Java), downloads the APK and opens the system installer. The web side reaches it through `window.TFNative.Updater`, which the phone mock fakes.
- `scripts/publicar.js` releases to GitHub with `gh`.

**Tech Stack:** vanilla JS (UMD shared modules), Capacitor 7, Java (Android plugin), Electron (tests only), node:test.

**Spec:** `docs/superpowers/specs/2026-12-06-ajustes-y-actualizaciones-design.md`

## Global Constraints
- Phone only; Windows (`src/main`) untouched.
- Copy, Spanish es-AR, exact:
  - Settings sheet:
    - title "Ajustes";
    - sections "Tema", "Sonidos", "Secretitos", "Actualizaciones".
  - Secretitos:
    - counter "Descubriste N de 6".
  - Actualizaciones:
    - button "Comprobar actualizaciones" and busy label "Buscando…";
    - "Ya tenés la última versión 🍉";
    - "Hay una versión nueva (X.Y.Z)";
    - "Bajando la actualización…";
    - "No hay conexión";
    - "No se pudo comprobar";
    - "Reintentar";
    - "Versión X.Y.Z".
  - Task without a time:
    - card and detail show "Sin hora";
    - reminder hint "Poné una hora para recibir aviso".
  - Install permission line: "Para instalar la actualización, permití «Instalar apps» para Agendita Dulce."
- Repo `valentinb22/AgenditaDulce`. Tag format `vX.Y.Z`; asset `AgenditaDulce-X.Y.Z.apk`. Release lookup at `https://api.github.com/repos/valentinb22/AgenditaDulce/releases/latest`.
- CSP `connect-src` adds `https://api.github.com`. No inline styles (CSP `style-src 'self'`).
- Text ≥ 13 px, taps ≥ 48 px, contrast ≥ 4.5:1 in all 10 themes (mobile-shots `audit()`).
- Secret ids: `corazon`, `mami`, `cumple`, `madre`, `deseo`, `sandia`. Locked secrets render no real text.
- Signing key never committed. Pushing to GitHub, installing `gh` and creating the repo need the user's explicit OK.

## Review Focus
1. **No internet, or GitHub returns 403/404 or a release without the APK asset.** The user should see "No se pudo comprobar" / "No hay conexión" with "Reintentar", never a stuck spinner. Tests in Task 3 (`parseRelease`) and Task 4 (mock fetch states).
2. **Clearing the time of an existing task that had a reminder.** The task should be saved with `reminderMinutes: null` and the native notification cancelled. Tests in Task 1.
3. **Stored `settings.found` with garbage or duplicates.** The garbage should be dropped and the list should merge as a union. Tests in Task 2.
4. **The user denies "Instalar apps" and comes back.** The app should show the permission line again with the button, and should not crash or loop. Mock check in Task 4.
5. **Logo surprises after a theme change.** 7 taps and long-press should still fire. Check in Task 5.

---

### Task 1: Hora opcional

**Files:**
- Modify:
  - `src/shared/tasks.js` (`normalizeTask`: `time` valid `HH:MM` or `''`; `''` forces `reminderMinutes: null`);
  - `src/shared/occ.js` (`tasksOn` sort: `''` first, then by minutes, then by title);
  - `src/shared/reminders.js` (`hasReminder` false when `!task.time`);
  - `src/renderer/app.js` (form time not required; reminder select disabled with hint while empty; card/detail "Sin hora"; `validate` no time error);
  - `src/renderer/styles.css` (hint style if needed).
- Test: `tests/time-optional.test.js`.

**Interfaces:**
- Produces: tasks may have `time === ''`. `Reminders.upcomingReminders` and `dueReminders` skip them.

- [ ] Step 1: Write failing tests:
  - `normalizeTask({title:'x', time:''}).time === ''`;
  - `normalizeTask({title:'x', time:'', reminderMinutes:15}).reminderMinutes === null`;
  - `normalizeTask({time:'25:99'}).time === ''`;
  - `Occ.tasksOn` orders `['', '08:00', '10:00']` with the no-time task first;
  - `upcomingReminders` ignores a no-time task with `reminderMinutes: 0`;
  - seed tasks keep their times.
- [ ] Step 2: `npm test` shows them failing.
- [ ] Step 3: Implement the shared changes, then the UI changes.
- [ ] Step 4: `npm test` passes.
- [ ] Step 5: Commit "Hora opcional en las tareas".

### Task 2: Secretitos (found secrets)

**Files:**
- Modify:
  - `src/shared/tasks.js`:
    - `SECRETS = ['corazon','mami','cumple','madre','deseo','sandia']`;
    - `defaultSettings().found = []`;
    - `cleanSettings` keeps only known ids, unique;
    - `applySettings` / patch: `found` is union-merged, never removes;
    - `mergeSettings` unions.
  - `src/renderer/eggs.js`: call `markFound(id)` when each surprise actually plays. That means:
    - heartEgg → `corazon`;
    - mamiEgg → `mami`;
    - the birthday ribbon day → `cumple`;
    - the Mother's Day ribbon day → `madre`;
    - wish → `deseo`;
    - sleepy wake → `sandia`.
    - `markFound` = `TF().setSettings({ found: [id] })` once per session per id.
- Test: `tests/secrets.test.js`.

**Interfaces:**
- Produces: `settings.found: string[]` and `Tasks.SECRETS`.

- [ ] Step 1: Write failing tests:
  - `cleanSettings({found:['mami','x','mami']}).found` deep-equals `['mami']`;
  - patching `{found:['deseo']}` onto `{found:['mami']}` gives both;
  - patching `{found:[]}` removes nothing;
  - `defaultSettings().found` is `[]`.
- [ ] Step 2: Run the tests and see them fail.
- [ ] Step 3: Implement.
- [ ] Step 4: Run the tests and see them pass.
- [ ] Step 5: Commit "Secretitos: se guardan las sorpresas descubiertas".

### Task 3: Updater (rules + native plugin)

**Files:**
- Create:
  - `src/shared/update.js` (UMD `window.Update`):
    - `compareVersions(a, b) -> -1|0|1`;
    - `isNewer(remote, local) -> boolean`;
    - `parseRelease(json) -> { version, url, size } | null`, which finds the asset named `AgenditaDulce-<version>.apk` from `tag_name` `vX.Y.Z`;
    - `RELEASES_URL`.
  - `android/app/src/main/java/com/agenditadulce/app/UpdaterPlugin.java`.
- Modify:
  - `MainActivity.java` (register);
  - `AndroidManifest.xml` (`REQUEST_INSTALL_PACKAGES`);
  - `src/mobile/native-bridge.src.js` (`Updater: native ? registerPlugin('Updater') : null`);
  - `src/renderer/platform-mobile.js` (`api.appVersion()`, `api.checkUpdate()`, `api.downloadUpdate(info, onProgress)`, `api.canInstall()`, `api.openInstallSettings()`, `api.installUpdate(path)`);
  - `src/renderer/index.html` (load `../shared/update.js`; CSP);
  - `scripts/sync-test/mobile-mock-preload.js`:
    - `App.getInfo` returns the package.json version through `--tf-version`;
    - `Updater` mock driven by `--tf-update=none|new|offline|error|denied`;
    - the mock `fetch` for the releases URL.
- Test: `tests/update.test.js`.

**Interfaces:**
- Produces:
  - `UpdaterPlugin` methods:
    - `download({url, name}) -> {path}`, emitting `progress` `{done, total}`;
    - `canInstall() -> {value}`;
    - `openInstallSettings()`;
    - `install({path})`.
  - `api.checkUpdate()` resolves one of:
    - `{state:'latest', version}`;
    - `{state:'new', version, url, size}`;
    - `{state:'offline'}`;
    - `{state:'error'}`.

- [ ] Step 1: Write failing tests:
  - `compareVersions('1.0.10','1.0.9') === 1`;
  - `isNewer('v1.1.0','1.0.0')`;
  - `!isNewer('1.0.0','1.0.0')`;
  - `!isNewer('basura','1.0.0')`;
  - `parseRelease` of a sample GitHub JSON returns the APK `browser_download_url`;
  - `parseRelease` returns `null` with no matching asset, and `null` for a draft or prerelease.
- [ ] Step 2: Run the tests and see them fail.
- [ ] Step 3: Implement `update.js`, then the Java plugin:
  - `HttpURLConnection` that follows redirects across hosts manually, HTTPS only;
  - writes `getCacheDir()/updates/<name>`;
  - `install` uses `FileProvider.getUriForFile(ctx, pkg + ".fileprovider", file)` with `ACTION_VIEW` and `application/vnd.android.package-archive`, plus `FLAG_GRANT_READ_URI_PERMISSION | FLAG_ACTIVITY_NEW_TASK`;
  - `canInstall` uses `getPackageManager().canRequestPackageInstalls()`;
  - `openInstallSettings` uses `ACTION_MANAGE_UNKNOWN_APP_SOURCES` with `package:` uri.

  After that, add the bridge, the platform api and the mock.
- [ ] Step 4: Run `npm test` and see it pass; run `npm run android -- --debug` and see it compile.
- [ ] Step 5: Commit "Actualizaciones desde GitHub Releases".

### Task 4: Hoja de Ajustes (⚙️)

**Files:**
- Modify:
  - `src/renderer/index.html`: the toggles become `#notif` + `#settings`; remove `#sound` and `#theme`.
  - `src/renderer/icons.js`: add a `gear` icon.
  - `src/renderer/app.js`:
    - `openSettings()` uses `openSheet('settings', settingsHtml(), trigger)`;
    - the sections are Tema (existing `.theme-opt` list), Sonidos (`#set-sound` switch), Secretitos (`.secret` items; locked ones `.secret.is-locked` with fake text), and Actualizaciones (`#upd-check`, status `#upd-status` `role=status`, progress `.bar` while downloading);
    - re-render the Secretitos section when settings change while open.
  - `src/renderer/styles.css`: section heads, switch, secret blur (`filter: blur(5px)` on the placeholder plus `aria-hidden`), and states.
  - `src/renderer/sound-map.js`: `#settings` opens with the open sound; `#set-sound` plays toggleOn/Off.
  - `scripts/mobile-shots/main.js`: replace the palette and speaker checks with gear checks:
    - the sheet opens with 10 themes;
    - tapping Durazno applies it;
    - the switch mutes;
    - Secretitos shows "Descubriste 0 de 6" with 6 locked items, then "1 de 6" after the heart egg, with the corazón item readable;
    - update states for `none`, `new` (progress then `install` called), `offline`, `error` and `denied` (permission line plus button opens settings);
    - audit and a screenshot of the sheet in sandia and noche.

**Interfaces:**
- Consumes: Task 2 `settings.found`, `Tasks.SECRETS`; Task 3 `api.checkUpdate` etc.

- [ ] Step 1: Write the mobile-shots checks above. Run `npm run shots:mobile` and see the new checks FAIL.
- [ ] Step 2: Implement.
- [ ] Step 3: Run `npm run shots:mobile`, expecting MOBILE OK. Run `npm test`, expecting it to pass.
- [ ] Step 4: Commit "Hoja de Ajustes con temas, sonidos, Secretitos y actualizaciones".

### Task 5: Logo según el tema

**Files:**
- Modify:
  - `src/renderer/icons.js`: `logoFor(themeId) -> svg string`, with 10 drawings per the spec table (unknown id → sandia); export it.
  - `src/renderer/app.js`: `applyTheme()` sets `#logo` to `logoFor(theme)` and keeps its classes and listeners.
  - `scripts/mobile-shots/main.js`: in the 10-theme loop, check that `#logo svg` has `data-logo="<id>"`; after switching to limonada, 7 taps still show the heart egg.
- Test: `tests/logos.test.js` (requires icons.js in Node: every `Themes.IDS` gives a distinct non-empty SVG with `data-logo` equal to the id; unknown gives sandia).

- [ ] Step 1: Write the failing test, run it and see it fail.
- [ ] Step 2: Implement the drawings and the hook.
- [ ] Step 3: Run `npm test` and `npm run shots:mobile` and see both pass. Preview the logos of all 10 themes as screenshots and look at them.
- [ ] Step 4: Commit "Logo según el tema".

### Task 6: Publicar versiones

**Files:**
- Create:
  - `scripts/release-core.js`: `bump(version, kind='patch')`, `bumpGradle(text, newVersion) -> text` (versionCode + 1, versionName).
  - `scripts/publicar.js`. It runs these steps in order:
    1. Check that the tree is clean.
    2. Check that `gh` exists and is authenticated.
    3. Bump the version in `package.json` and `build.gradle`.
    4. Run `npm run android`.
    5. Commit "Versión X.Y.Z".
    6. Tag `vX.Y.Z`.
    7. Run `git push --follow-tags`.
    8. Run `gh release create vX.Y.Z dist/AgenditaDulce-X.Y.Z.apk --title "Agendita Dulce X.Y.Z" --notes <commit subjects since the previous tag>`.
- Modify: `package.json` (`"publicar": "node scripts/publicar.js"`); `README.md` (a "Publicar una actualización" section).
- Test: `tests/release.test.js`, with `bump('1.0.9') === '1.0.10'`, `bump('1.2.3','minor') === '1.3.0'`, and `bumpGradle` turning `versionCode 1 / versionName "1.0.0"` into `2 / "1.0.1"`.

- [ ] Step 1: Write the failing tests, run them and see them fail.
- [ ] Step 2: Implement.
- [ ] Step 3: Run the tests and see them pass.
- [ ] Step 4: Commit "npm run publicar".

### Task 7: APK y primera publicación (stop points)

- [ ] Step 1: Run `npm test` and `npm run shots:mobile` (MOBILE OK), then `npm run android` and check the signed APK.
- [ ] Step 2: **Ask the user** before the steps that need them:
  - installing GitHub CLI (`gh`);
  - their own `gh auth login`;
  - creating the public repo `valentinb22/AgenditaDulce` and pushing `main`.

  Without an OK, stop and report.
- [ ] Step 3: With the OK, push and run `npm run publicar` → release `v1.0.1` with the APK.
- [ ] Step 4: Tell the user to install this APK by hand on her phone once. From then on, "Comprobar actualizaciones" handles it.
