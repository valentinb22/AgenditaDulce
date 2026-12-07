# Agendita Dulce — ajustes, Secretitos, actualizaciones, logo por tema y hora opcional

Approved by the user on 2026-12-06 ("aprobado"). Phone only (Android). Windows/Electron stays out of
scope, as in the first spec.

## Why
"Mami" uses the app on her phone. Her son wants three things:
- one simple place for settings;
- a way to get new versions without him sending APKs by hand;
- fewer obstacles when she writes a task down quickly (she shouldn't have to pick a time).

The "Secretitos" list turns the hidden surprises into a small collection she can complete. The
logo that changes with the theme makes each theme feel like her own.

## Goals
1. **Settings sheet (⚙️).**
   - A gear button in the header opens a bottom sheet with four sections, in this order:
     **Tema**, **Sonidos**, **Secretitos**, **Actualizaciones**.
   - The gear replaces the palette (`#theme`) and speaker (`#sound`) header buttons. The bell
     (`#notif`) stays.
2. **Tema.** The same 10-theme list as today's theme sheet. It applies instantly and plays the
   same sound.
3. **Sonidos.** One on/off switch (`role="switch"`) bound to `settings.soundsOn`. It also mutes
   haptics, as the speaker button does today.
4. **Secretitos.**
   - A list of the 6 surprises: Corazón de flores, Mami, Cumpleaños, Día de la Madre, 11:11 and
     Sandía dormida.
   - Above the list: "Descubriste N de 6".
   - A surprise not yet found shows a **blurred placeholder**, not the real text. The real name
     and how to trigger it are not in the DOM until found, so nothing can be read by
     un-blurring.
   - Once found, it shows its name, how to trigger it, and a small drawing.
   - Found state persists in `settings.found` (a list of ids), is never lost, and merges as a
     union.
   - A surprise counts as found the first time it actually plays. Birthday and Mother's Day count
     on their day.
5. **Actualizaciones.**
   - A "Comprobar actualizaciones" button, with "Versión X.Y.Z" under it.
   - It checks GitHub Releases of `valentinb22/AgenditaDulce` (public repo, latest release,
     tag `vX.Y.Z`, asset `AgenditaDulce-X.Y.Z.apk`).
   - Possible states:
     - checking (busy label);
     - "Ya tenés la última versión 🍉";
     - "Hay una versión nueva (X.Y.Z)", which starts the download with a progress bar, then opens
       Android's installer;
     - "No hay conexión" / "No se pudo comprobar" (each with a retry).
   - **First time:** Android must allow "instalar apps de esta fuente". The app explains it in one
     line and opens that setting, then continues when she comes back.
   - Android always asks one final "Actualizar" tap, which cannot be avoided for sideloaded apps.
   - Tasks survive the update: same app id, same signing key.
6. **Logo per theme.** The top-left logo (`#logo`) shows one drawing per theme:

   | Theme | Drawing |
   |---|---|
   | sandia | watermelon slice |
   | menta | mint sprig |
   | durazno | peach |
   | lavanda | lavender sprig |
   | cielo | cloud with sun |
   | limonada | glass of lemonade |
   | rosas | rose |
   | huerta | pot with sprout |
   | coral | coral flower |
   | noche | moon with a watermelon slice |

   - It changes the moment the theme changes.
   - Logo surprises keep working with any drawing: 7 taps, long-press and the hop animation.
7. **Optional time.**
   - The task form's time field may be empty; no "Falta la hora." error.
   - A task without a time:
     - has `time: ''`;
     - sorts **first** in its day (before timed tasks; ties by title);
     - shows "Sin hora" where the time goes on the card and in the detail;
     - **never** has a reminder.
   - While the time is empty, the reminder select shows "Sin aviso" disabled, with a hint
     "Poné una hora para recibir aviso". Choosing a time re-enables it with the default (15 min
     before).
8. **Publishing.**
   - `npm run publicar` (PowerShell: `npm.cmd run publicar`) does the whole release:
     1. bumps the version (`package.json` version and `android/app/build.gradle`
        `versionName` / `versionCode` + 1);
     2. builds the signed APK;
     3. commits and tags `vX.Y.Z`;
     4. pushes;
     5. creates the GitHub release with the APK attached, using `gh`.
   - Patch bump by default; `-- minor` / `-- major` optional.

## Non-goals
- Silent installs (Android forbids them for sideloaded apps).
- Updating the web part without an APK ("live updates").
- Changing the Android launcher icon.
- Windows.

## Anti-goals
- Any surprise's text readable before it is found.
- An update that loses tasks, or installs something not signed with her key (Android itself
  rejects a different key; the app must not try to work around that).
- Tasks without time producing a reminder at a made-up hour.
- Any text below 4.5:1 or any tap below 48 px in any theme.

## Constraints
- CSP: add `https://api.github.com` to `connect-src`. Only the release lookup goes through
  `fetch`; the APK download is native.
- **Native plugin `Updater`** (Java, in `com.agenditadulce.app`, registered like
  `SystemBarsPlugin`):
  - `download({url, name})` downloads over HTTPS to the app cache (`cache/updates/`),
    following redirects, with `progress` events, and returns `{path}`.
  - `canInstall()` reports whether installing from this app is allowed.
  - `openInstallSettings()` opens that permission screen.
  - `install({path})` opens the system installer through the existing FileProvider.
  - Manifest gets `REQUEST_INSTALL_PACKAGES`; `file_paths.xml` already has `cache-path`.
- **Installed version:** comes from `App.getInfo().version` on the phone. The phone mock in tests
  returns the `package.json` version.
- Version comparison is a pure, tested function in `src/shared/update.js`: numeric `X.Y.Z`,
  leading `v` allowed, and garbage means "not newer".
- `gh` (GitHub CLI) is not installed on this PC. Installing it is a download and needs the user's
  OK; signing in is the user's own action.
- Pushing the code to the public repo publishes it, so it needs the user's explicit OK.
- The signing key in `C:\Dev\keys` is never committed or uploaded.

## Approaches considered
- **Updates:**
  - **GitHub Releases + native download + system installer (chosen by the user):** free, no
    server, covers every kind of change.
  - Google Drive / own hosting: no stable API for "latest version".
  - Live web updates (Capgo-style): silent for web-only changes, but needs a server and still
    needs APKs for native changes.
- **Logo per theme:**
  - The user clarified it means the in-app logo, not the launcher icon. This avoids Android's
    activity-alias quirks entirely.

## Left to the builder
- Exact SVG drawings and the placeholder look for locked secrets (blur on neutral fake text).
- Section headings' style inside the sheet.
- How the release notes are worded (default: the commit subjects since the last tag).
