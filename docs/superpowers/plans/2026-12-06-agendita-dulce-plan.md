# Agendita Dulce — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Crear "Agendita Dulce", copia de TareaFácil para la mamá del usuario (solo Android): 10 temas pastel, motivos de sandía/flores en vez de mariposas, sorpresas para "mami", sin cuenta.

**Architecture:** Proyecto nuevo copiado de `C:\app para mi mama\TareaFacil` (HTML/CSS/JS sin frameworks + Capacitor 7). La interfaz vive en `src/renderer`, las reglas compartidas en `src/shared` (UMD: `module.exports` en Node, `window.X` en el navegador). `scripts/build-mobile.js` arma `mobile/www`; `scripts/mobile-shots/main.js` prueba la app del celular en Electron con plugins de mentira. Se agrega `node --test` para la lógica pura.

**Tech Stack:** JS vanilla, CSS variables, SVG a mano, Capacitor 7 (Android), Electron 45 (solo para pruebas), esbuild, `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-06-agendita-dulce-design.md` (en el proyecto nuevo; hoy en `C:\app para mi mama\docs\2026-12-06-agendita-dulce-design.md`). Boceto aprobado de los temas: `docs/temas-boceto.html`.

## Global Constraints

- Nombre visible: `Agendita Dulce`. Identificador Android: `com.agenditadulce.app`. Clave de Preferences: `agenditadulce`.
- Todo texto de la interfaz en español (es-AR). Sorpresas con "mami".
- Cumpleaños: `05-13`. Día de la Madre: tercer domingo de octubre.
- Ninguna referencia visible a el nombre de la novia, `Mixi`/`mixi`, `San Valentín`, mariposas, `TareaFácil` en lo que se empaqueta para Android (`mobile/www`, recursos Android).
- Temas: ids `sandia, menta, durazno, lavanda, cielo, limonada, rosas, huerta, coral, noche`; por defecto `sandia`; valores de color del spec/boceto; solo `noche` es oscuro.
- Contraste ≥ 4,5:1 en texto; letra ≥ 13 px; toques ≥ 48 px (lo verifica `audit()` de mobile-shots).
- Sin `color-mix()` ni CSS moderno nuevo: colores fijos.
- Sin cuenta: `src/shared/firebase-config.js` exporta `null`.
- El código de Windows (`src/main`, `preload.js`) no se toca salvo que un cambio compartido lo exija para no romper `npm run build:mobile`.
- Descargar JDK/Android SDK solo con permiso explícito del usuario.

## Review Focus

1. **Ajuste viejo de tema** (`theme: 'light' | 'dark' | 'system'` o basura guardada) → la app abre en `sandia` sin errores. Test en Task 2.
2. **Día de la Madre en años distintos** (2026-10-18, 2027-10-17, 2030-10-20; el 2027-10-10 y 2027-10-24 no lo son) → solo ese domingo es especial. Test en Task 2.
3. **Tema "noche" y la barra de estado de Android** → barras oscuras con el `bg` del tema; en los claros, barras claras con su `bg`. Check en Task 7.
4. **Día "hoy" en domingo** → deslizar entre semanas funciona (hoy fallan 2 checks cuando hoy es domingo). Check en Task 7.
5. **Restos de la versión anterior** (un texto "Mixi", un ícono de mariposa en una hoja poco usada como el permiso de alarmas) → ninguno en `mobile/www`. Test en Task 7.

---

### Task 1: Proyecto nuevo con identidad propia

**Files:**
- Create: `C:\app para mi mama\AgenditaDulce\` (copia de `TareaFacil` sin `.git`, `node_modules`, `shots`, `.superpowers`, `mobile/www`, `data`, `.cache`, `dist`)
- Create: `docs/superpowers/specs/2026-12-06-agendita-dulce-design.md`, `docs/superpowers/plans/2026-12-06-agendita-dulce-plan.md` (movidos desde `C:\app para mi mama\docs\`), `docs/temas-boceto.html` (desde `TareaFacil\.superpowers\brainstorm\353-1796595625\content\temas.html`)
- Modify: `package.json` (`name: "agenditadulce"`, `description`, `build.appId`, `build.productName: "Agendita Dulce"`, `artifactName`s; script `"test": "node --test tests/"`), `capacitor.config.json` (`appId`, `appName`), `android/app/build.gradle` (`namespace`, `applicationId`, keystore por defecto `C:/Dev/keys/keystore.properties`, variable `AGENDITA_KEYSTORE_PROPS`), `android/app/src/main/res/values/strings.xml`, `android/app/src/main/java/com/tareafacil/app/*` → `android/app/src/main/java/com/agenditadulce/app/*` (cambiar `package`), `AndroidManifest.xml` si nombra el paquete, `src/shared/firebase-config.js` (exportar `null`), `src/renderer/platform-mobile.js:17` (`KEY = 'agenditadulce'`), `src/renderer/index.html` (`<title>` y `<h1>`: Agendita Dulce), `scripts/env.js` y `scripts/android.js` (`D:\Dev` → `C:\Dev`; nombre del APK `AgenditaDulce-<ver>.apk`), `.gitignore` (+ `.superpowers/`)
- Test: `tests/identity.test.js`

**Interfaces:**
- Produces: `npm test` corre `node --test tests/`; carpeta `tests/` con tests CommonJS que hacen `require('../src/shared/...')`.

- [ ] **Step 1:** Copiar la carpeta (robocopy/cp con exclusiones), `git init`, mover los docs como se indica.
- [ ] **Step 2: Test que falla** — `tests/identity.test.js`:
  - `package.json`.name === `'agenditadulce'`, `.build.productName === 'Agendita Dulce'`
  - `capacitor.config.json` `appId === 'com.agenditadulce.app'`, `appName === 'Agendita Dulce'`
  - `strings.xml` contiene `<string name="app_name">Agendita Dulce</string>` y `com.agenditadulce.app`
  - `build.gradle` contiene `applicationId "com.agenditadulce.app"` y no contiene `tareafacil`
  - existe `android/app/src/main/java/com/agenditadulce/app/MainActivity.java` y no existe la carpeta `com/tareafacil`
  - `require('../src/shared/firebase-config')` === `null`
  - `platform-mobile.js` contiene `const KEY = 'agenditadulce'`
- [ ] **Step 3:** `npm install` y luego `npm test` → FAIL.
- [ ] **Step 4:** Hacer los cambios de la lista Files.
- [ ] **Step 5:** `npm test` → PASS; `node scripts/build-mobile.js` → `build:mobile OK`.
- [ ] **Step 6:** Commit "Agendita Dulce: proyecto nuevo a partir de TareaFácil" (primero un commit "Copia de TareaFácil abe8af3" con la copia sin cambios, después este).

### Task 2: Reglas compartidas (días especiales, ejemplos, temas)

**Files:**
- Create: `src/shared/themes.js` (UMD → `window.Themes`)
- Modify: `src/shared/special.js`, `src/shared/tasks.js`, `src/shared/store-core.js:28`, `scripts/build-mobile.js` (si `index.html` de mobile necesita el script de `shared/themes.js` además del reemplazo `../shared/` → `shared/`), `src/renderer/index.html` (cargar `../shared/themes.js` antes de `app.js`, igual que los otros shared), `src/renderer/app.js:1068` (buscar el ejemplo por id `seed-…-2` o por el título nuevo «Llamar a mi hijo 💕»)
- Test: `tests/special.test.js`, `tests/tasks.test.js`, `tests/themes.test.js`

**Interfaces:**
- Produces:
  - `Themes.LIST: Array<{ id, name, desc, dark: boolean, colors: { bg, card, ink, soft, primary, onPrimary, today, onToday, accentInk, border, track, doneBg, doneBorder, doneInk, flower, leaf } }>` — los 10 en el orden del spec, valores del boceto (`flower` = `fl`, `leaf` = `lf`).
  - `Themes.DEFAULT = 'sandia'`; `Themes.get(id) -> theme` (cae en el default si no existe); `Themes.contrast(hexA, hexB) -> number` (WCAG).
  - `Special.specialDay(d)` devuelve `{ id: 'birthday' | 'mothers', banner, greeting, setting, year }` o `null`; `Special.mothersDay(year) -> Date`.
  - `Tasks.EGG_KEYS = ['birthdayCelebrated', 'mothersDayCelebrated']`; `Tasks.THEMES = Themes ids`; `Tasks.defaultSettings().theme === 'sandia'`; `Tasks.cleanSettings(raw) -> settings`.

- [ ] **Step 1: Tests que fallan**
  - `special.test.js`: `specialDay(new Date(2027,4,13)).id === 'birthday'` y `.banner === '¡Feliz cumple, mami! 🎂'`, `.greeting === '¡Feliz cumpleaños, mami! 🎂'`; `specialDay(new Date(2027,2,28)) === null`; `specialDay(new Date(2027,1,14)) === null`; `mothersDay(2026)` → 2026-10-18, `2027` → 2027-10-17, `2030` → 2030-10-20; `specialDay(new Date(2027,9,17)).id === 'mothers'`, `.banner === '¡Feliz Día de la Madre, mami! 🌷'`, `.setting === 'mothersDayCelebrated'`; `specialDay(new Date(2027,9,10))` y `(2027,9,24)` → `null`; ningún valor de `DAYS` contiene `la novia` ni `Mixi`.
  - `tasks.test.js`: `seedTasks('2027-01-04')` → 3 tareas con títulos `['Regar las plantas 🌱','Llamar a mi hijo 💕','Comprar una sandía 🍉']`, horas `['10:00','15:00','18:30']`, colores `['menta','rosa','durazno']`, 4 pasos cada una (textos exactos del spec), `reminderMinutes === 0`; `isPristineSeed` true para cada una; `defaultSettings().theme === 'sandia'`; `applySettings(s,{theme:'noche'})` → `'noche'`; `applySettings` con `'dark'`, `'light'`, `'system'`, `'xyz'` deja el tema anterior; `cleanSettings({ theme: 'dark', soundsOn: false }).theme === 'sandia'` y `.soundsOn === false`; `cleanSettings(undefined)` deep-equals `defaultSettings()`; `applySettings(s,{eggs:{mothersDayCelebrated:'2027'}})` lo guarda; `mergeEggs` conserva `mothersDayCelebrated`.
  - `themes.test.js`: 10 temas, ids exactos y en orden; cada uno tiene las 16 claves de `colors` como `#RRGGBB`; solo `noche` tiene `dark: true`; para cada tema `contrast(ink,bg)`, `contrast(ink,card)`, `contrast(soft,card)`, `contrast(onPrimary,primary)`, `contrast(onToday,today)`, `contrast(accentInk,bg)`, `contrast(doneInk,doneBg)` ≥ 4.5.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3: Implementar.**
  - `themes.js`: datos del spec. Donde un par no llegue a 4,5, oscurecer (o aclarar en `noche`) el color de fondo de botón/acento lo mínimo, mismo tono; anotar el cambio en un comentario.
  - `special.js`: `DAYS` fijos queda solo con `'05-13'`; `specialDay` además compara con `mothersDay(d.getFullYear())`. Algoritmo: `first = 1 + (7 - new Date(y, 9, 1).getDay()) % 7; return new Date(y, 9, first + 14)`. Quitar el campo `tray`.
  - `tasks.js`: `SEED` nuevo; `THEMES` desde `Themes` (en Node `require('./themes')`, en navegador `root.Themes`, igual que `Occ`); en `applySettings` un tema inválido no cambia nada; nueva `Tasks.cleanSettings(raw) -> settings` = `Object.assign(defaultSettings(), raw || {})` con `theme` inválido → `'sandia'`; `src/shared/store-core.js:28` pasa a usarla.
- [ ] **Step 4:** `npm test` → PASS; `node scripts/build-mobile.js` → OK (verificar que `mobile/www/shared/themes.js` existe).
- [ ] **Step 5:** Commit "Días especiales de mami, tareas de ejemplo y lista de temas".

### Task 3: Los 10 temas en CSS

**Files:**
- Create: `src/renderer/themes.css` (un bloque `:root[data-theme="<id>"]` por tema con **todos** los tokens de `styles.css:3-58` + los de `eggs.css` y `fx.css` que dependan del tema)
- Modify: `src/renderer/styles.css` (`:root` queda con los valores de `sandia`; borrar los bloques `prefers-color-scheme` y `[data-theme="dark"]`; reemplazar los `color-mix()`), `src/renderer/eggs.css` y `src/renderer/fx.css` (igual), `src/renderer/index.html` (enlazar `themes.css` después de `styles.css`)
- Test: `tests/themes-css.test.js`

**Interfaces:**
- Consumes: `Themes.LIST` (Task 2).
- Produces: con `document.documentElement.dataset.theme = id` la app se pinta con ese tema. Tokens nuevos: `--accent-ink`, `--track`, `--flower`, `--leaf` (además de los existentes; `--bar-bg` = `track`, `--today`/`--on-lavender` = `today`/`onToday`, `--done-*` del tema).

- [ ] **Step 1: Test que falla** — `themes-css.test.js`: lee `themes.css`; para cada id de `Themes.LIST` existe `:root[data-theme="<id>"]`; cada bloque define todos los nombres de variable que define el `:root` de `styles.css` (parsear `--nombre:`); el valor de `--bg`, `--card`, `--ink`, `--primary`, `--on-primary` coincide (sin mayúsculas/minúsculas) con `Themes.get(id).colors`; `color-scheme: dark` solo en `noche`; ningún archivo `src/renderer/*.css` contiene `color-mix(` ni `prefers-color-scheme`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Escribir `themes.css` (se puede generar con un script `scripts/make-themes-css.js` desde `Themes.LIST`; los tokens derivados —hover, field-border, scrim, toast, sombras, danger, egg-veil, egg-love— se calculan en el script como hex/rgba fijos). Editar `styles.css`, `eggs.css`, `fx.css`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit "Diez temas pastel en CSS".

### Task 4: Elegir el tema desde la app

**Files:**
- Modify: `src/renderer/app.js:115-131` (`THEMES`/`applyTheme`) y `:981-985` (click de `#theme`), `src/renderer/icons.js` (ícono `palette`), `src/renderer/styles.css` (estilos de la hoja de temas), `src/renderer/platform-mobile.js:56-70` (barras del sistema)

**Interfaces:**
- Consumes: `Themes.LIST`, `Themes.get` (Task 2); tokens de Task 3.
- Produces: `#theme` abre la hoja de temas (`drawer.mode = 'themes'`, reutiliza la hoja existente con su manija/atrás/Esc); cada opción es `button.theme-opt[data-theme-id]` con `aria-pressed`, nombre, y una mini muestra (bg, card, primary, today). `window.__tf.setTheme(id)` sigue existiendo. `applyTheme()` pone `data-theme` siempre (nunca lo quita).
- `platform-mobile.js`: `SystemBars.set({ color: Themes.get(theme).colors.bg, dark: Themes.get(theme).dark })`; ya no escucha `prefers-color-scheme`.

- [ ] **Step 1:** Implementar. Tocar una opción aplica el tema al instante (`api.setSettings({theme})`), suena como los chips, y la hoja queda abierta con la opción marcada. `#theme` tiene `aria-label="Elegir tema"`.
- [ ] **Step 2:** `npm run build:mobile`, abrir `mobile/www/index.html` vía mobile-shots (Task 7 agrega los checks); prueba manual rápida: `npx electron scripts/mobile-shots/main.js` no debe tirar errores de página.
- [ ] **Step 3:** Commit "Hoja para elegir el tema".

### Task 5: De mariposas a sandías, flores y abejitas

**Files:**
- Modify: `src/renderer/icons.js` (borrar `butterfly`, `sleepy`; agregar los de abajo), `src/renderer/app.js` (logo `:958`, `#drifter` `:959`, `d-bfly` `:575`, `:649`, vacío `:245`), `src/renderer/fx.js` (todo lo de mariposas), `src/renderer/fx.css`, `src/renderer/styles.css` (cinta → sticker), `src/renderer/account.js` y `src/renderer/platform-mobile.js:146-152` (`d-bfly` → florcita; texto «para TareaFácil» → «para Agendita Dulce»)

**Interfaces:**
- Produces (en `window.Icons`):
  - `melonSlice(cls = '') -> string` SVG (medialuna: cáscara `#5DAE63`, franja `#EAF8DC`, pulpa `#F4677F`, semillas `#3B2A2A`; colores fijos en todos los temas)
  - `flower(cls = '') -> string` SVG (5 pétalos `var(--flower)`, centro `#FFD66B`)
  - `leaf(cls = '') -> string` SVG (`var(--leaf)`)
  - `bee(cls = '') -> string` SVG (cuerpo amarillo/negro, alas que aletean vía clase `.bee-wing`)
  - `sleepyMelon` string: sandía entera con carita dormida y capas de "z" (misma técnica de capas que el `sleepy` actual)
  - `stickerFor(color) -> string`: `rosa|durazno → melonSlice`, `lavanda|cielo|manteca → flower` con `style="--flower:<color de la etiqueta>"`, `menta → leaf`
  - `Fx.spawnDrifter(opts)` reemplaza `Fx.spawnButterfly` (pétalo, hojita o, 1 de cada 5, abejita); `__tf.spawnButterfly` → `__tf.spawnDrifter`.
- Card: `.tape` se reemplaza por `<span class="sticker">${stickerFor(task.color)}</span>`.

- [ ] **Step 1:** Implementar íconos y reemplazos según la tabla "Motivos" del spec (completar tarea: corazones + mini sandía que salta; "¡Día completo!": florcitas, corazones y tajaditas; hoja abierta: florcita que se abre).
- [ ] **Step 2:** Verificar: `grep -rniE "butterfl|bfly|mariposa" src/renderer` → solo puede quedar en `eggs.js`/`eggs.css` (Task 6 lo limpia). `npm run build:mobile` OK.
- [ ] **Step 3:** Commit "Sandías, flores y abejitas en lugar de mariposas".

### Task 6: Sorpresas para mami

**Files:**
- Modify: `src/renderer/eggs.js`, `src/renderer/eggs.css`, `src/renderer/sounds.js` (`mixi` → `mami`), `src/renderer/sound-map.js` si nombra `mixi`

**Interfaces:**
- Consumes: `Icons.melonSlice/flower/bee/sleepyMelon` (Task 5), `Special` (Task 2).
- Produces: `window.__tf.eggMami()` (antes `eggMixi`); `eggState().say` con el texto mostrado; clases raíz `egg-birthday` / `egg-mothers`; `.egg-piece` para cada pieza del corazón (antes `.egg-bf`).

- [ ] **Step 1:** Implementar:
  - Corazón (7 toques): ~36 piezas alternando tajadita/florcita, texto `Te amo, mami 💕`.
  - Toque largo 1,5 s / teclado `mami`: `Tu hijo te ama muchísimo, mami 💕`.
  - `DAY_LOOK.birthday`: globos + florcitas y tajaditas que suben, sonido `birthday`. `DAY_LOOK.mothers` (reemplaza `valentine`): flores que caen, sonido `heartMelody`, corazones extra en el encabezado.
  - 11:11: abejita dorada que llega y se posa sobre una florcita, `Pedí un deseo ✨`.
  - Sandía dormida: al tocar, las "z" explotan, rueda un poquito y a los ~9 s vuelve a dormir; con movimiento reducido, toast `¡Buen día, sandía! 🍉`.
  - Comentario de cabecera de `eggs.js` reescrito para mami.
- [ ] **Step 2:** `grep -rniE "mixi|valent|butterfl|bfly|mariposa" src/renderer src/shared` → sin resultados.
- [ ] **Step 3:** Commit "Sorpresas para mami".

### Task 7: Pruebas del celular

**Files:**
- Modify: `scripts/mobile-shots.js` (sin emuladores: solo `build-mobile.js` y luego Electron con `scripts/mobile-shots/main.js`), `scripts/mobile-shots/main.js` (borrar `account()`; `demoData()` con tareas de mami; checks nuevos; arreglar los de domingo `:200-216`)
- Test: `tests/no-leftovers.test.js`

**Interfaces:**
- Consumes: todo lo anterior.

- [ ] **Step 1: Test que falla** — `no-leftovers.test.js`: corre `node scripts/build-mobile.js` (execFileSync) y recorre `mobile/www/**/*.{html,js,css}` y `android/app/src/main/res/values/*.xml`: ninguno contiene (sin distinguir mayúsculas) `mixi`, `san valent`, `mariposa`, `butterfl`, `tareafácil`, `tareafacil` — excepto `mobile/www/vendor/firebase-sync.js` (código de Firebase empaquetado que no se muestra).
- [ ] **Step 2:** `npm test` → debería pasar si Tasks 1-6 están bien; si falla, corregir el resto que nombre.
- [ ] **Step 3:** En `main.js`:
  - Por cada uno de los 10 temas (a 390×844): `__tf.setTheme(id)`, captura `mobile-theme-<id>-390.png`, `audit()`, check `getComputedStyle(documentElement).getPropertyValue('--bg')` = `Themes.get(id).colors.bg`, check última barra en `__mock.bars` = `{ color: bg, dark }` del tema.
  - Hoja de temas: tocar `#theme` abre la hoja con 10 `.theme-opt`; tocar `durazno` deja `data-theme="durazno"`; atrás cierra la hoja. Captura `mobile-theme-sheet-390.png`.
  - Sorpresas: corazón (`.egg-piece` ≥ 30, texto `Te amo, mami` entra en pantalla), toque largo (`say` incluye `Tu hijo te ama muchísimo, mami`), cumple con `setFakeDate('2027-05-13')` (banner `¡Feliz cumple, mami!`), Día de la Madre con `setFakeDate('2027-10-17')` (banner `¡Feliz Día de la Madre, mami!`), `setFakeDate('2027-10-10')` sin banner, 11:11, sandía dormida (tocar → despierta). Capturas de cada una.
  - Arreglar los checks de deslizar entre semanas cuando hoy es domingo/lunes (la causa está en cómo el test elige el día de partida o en `selectedDay` tras cambiar de semana; diagnosticar antes de cambiar — si el bug es de la app, arreglar la app).
- [ ] **Step 4:** `npm run shots:mobile` → termina en `MOBILE OK`. Mirar las capturas de los 10 temas y las sorpresas.
- [ ] **Step 5:** Commit "Pruebas del celular para Agendita Dulce".

### Task 8: Íconos de Android, documentación y APK

**Files:**
- Modify: `scripts/make-android-assets.js` (dibujo del ícono y del splash: tajada de sandía sobre `#FFF1F3`; adaptativo con fondo `#FFF1F3`; monocromo = silueta de la tajada; el ícono de notificación sigue siendo el corazón), `capacitor.config.json` (`backgroundColor` y splash `#FFF1F3`, `iconColor` `#E2536D`), `README.md`, `PRODUCT.md`, `DESIGN.md` (reescritos para Agendita Dulce: qué hace, temas, sorpresas, cómo armar el APK con `C:\Dev`)
- Create (fuera del repo): `C:\Dev\keys\agenditadulce-release.jks`, `C:\Dev\keys\keystore.properties`, `C:\Dev\keys\keystore-info.txt`

- [ ] **Step 1:** Regenerar recursos: `npm run icons:android`; mirar `android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png` y `drawable-xxxhdpi/splash_icon.png`.
- [ ] **Step 2:** Reescribir los tres documentos.
- [ ] **Step 3:** `npm test` y `npm run shots:mobile` → PASS / `MOBILE OK`. Commit "Íconos de sandía y documentación".
- [ ] **Step 4: Pedir permiso al usuario** para bajar JDK 21 (Temurin, ~200 MB) y Android command-line tools + `platforms;android-35` + `build-tools;35.0.0` + `platform-tools` (~1 GB) a `C:\Dev\jdk21` y `C:\Dev\android-sdk`. Aceptar las licencias del SDK requiere confirmación del usuario. Sin permiso: parar aquí y reportarlo.
- [ ] **Step 5:** Crear la llave con `keytool -genkeypair -v -keystore C:\Dev\keys\agenditadulce-release.jks -alias agenditadulce -keyalg RSA -keysize 2048 -validity 10000`, contraseña al azar generada localmente, guardada solo en `keystore.properties`/`keystore-info.txt` (no se muestra en el chat). Decirle al usuario que guarde una copia de `C:\Dev\keys`.
- [ ] **Step 6:** `npm run android` → `dist\AgenditaDulce-1.0.0.apk` y verificación de firma OK.
- [ ] **Step 7:** Commit (sin la llave ni el APK; ambos ignorados).
