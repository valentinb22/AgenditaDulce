'use strict';
const path = require('path');
const fs = require('fs');
const { app, BrowserWindow, ipcMain, nativeTheme, Notification, session, shell } = require('electron');
const { Store, resolveDataDir, isInstalledCopy } = require('./store');
const { Scheduler } = require('./scheduler');
const { registerDataIpc } = require('./ipc');
const { AppTray } = require('./tray');
const demo = require('./demo');
const Special = require('../shared/special');

app.setAppUserModelId('com.tareafacil.app');

// Caché/perfil de Chromium junto al programa (no en C:\Users\...\AppData) cuando
// la carpeta del programa se puede escribir, p. ej. D:\Apps\TareaFácil.
// Si se instaló con el instalador se queda en AppData (la carpeta del programa se
// reemplaza al actualizar).
if (app.isPackaged && !isInstalledCopy()) {
  const baseDir = process.env.PORTABLE_EXECUTABLE_DIR || path.dirname(process.execPath);
  const profileDir = path.join(baseDir, 'perfil');
  try {
    fs.mkdirSync(profileDir, { recursive: true });
    fs.accessSync(profileDir, fs.constants.W_OK);
    app.setPath('userData', profileDir);
    app.setPath('sessionData', profileDir);
    app.setPath('crashDumps', path.join(profileDir, 'crashes'));
  } catch { /* carpeta protegida (Program Files): se usa AppData */ }
}

const ROOT = path.join(__dirname, '..', '..');
const ASSETS = path.join(ROOT, 'assets');
const ICON_PNG = path.join(ASSETS, 'icon.png');
const TRAY_PNG = path.join(ASSETS, 'tray.png');

// ---- Modos especiales (solo desarrollo): --smoke y --screenshot <dir> ----
const argv = process.argv.slice(1);
const SMOKE = argv.includes('--smoke');
const shotIdx = argv.indexOf('--screenshot');
const SHOT_DIR = !app.isPackaged && shotIdx !== -1 ? path.resolve(ROOT, argv[shotIdx + 1] || 'shots') : null;
// --perf: mide la CPU con los loops de ambiente andando (solo desarrollo).
const PERF = !app.isPackaged && argv.includes('--perf');
const TEST_MODE = SMOKE || !!SHOT_DIR || PERF;
const START_HIDDEN = argv.includes('--hidden');
// --fake-date YYYY-MM-DD[THH:MM]: hace de cuenta que hoy es ese día (para probar las sorpresas
// de días especiales y las 11:11). Solo en desarrollo: la app empaquetada lo ignora.
const fakeIdx = argv.indexOf('--fake-date');
const FAKE_DATE = !app.isPackaged && fakeIdx !== -1 && Special.parseFake(argv[fakeIdx + 1]) ? argv[fakeIdx + 1] : null;
const fakeOffset = FAKE_DATE ? Special.parseFake(FAKE_DATE).getTime() - Date.now() : 0;
/** "Ahora" para las sorpresas (real, salvo --fake-date en desarrollo). */
const eggNow = () => new Date(Date.now() + fakeOffset);
// FIREBASE_EMULATOR=1 (solo desarrollo): la cuenta y la sincronización usan los emuladores
// locales de Firebase (Auth :9099, Firestore :8080) en vez de la nube.
const EMULATOR = !app.isPackaged && /^(1|true|yes)$/i.test(process.env.FIREBASE_EMULATOR || '');

if (!TEST_MODE && !app.requestSingleInstanceLock()) {
  app.quit();
  process.exit(0);
}

let win = null;
let tray = null;
let store = null;
let scheduler = null;
let rendererReady = false;
let pendingOpen = null;
let quitting = false;

const BG = { light: '#FDF2F8', dark: '#1C1024' };

function exePathForLogin() {
  return process.env.PORTABLE_EXECUTABLE_FILE || process.execPath;
}
function getLogin() {
  try {
    return app.getLoginItemSettings({ path: exePathForLogin(), args: ['--hidden'] }).openAtLogin;
  } catch { return false; }
}
function setLogin(on) {
  app.setLoginItemSettings({ openAtLogin: !!on, path: exePathForLogin(), args: ['--hidden'] });
  playSound(on ? 'toggleOn' : 'toggleOff');
  if (tray) tray.refresh();
}

function applyTheme() {
  nativeTheme.themeSource = store.data.settings.theme || 'system';
  if (win && !win.isDestroyed()) win.setBackgroundColor(nativeTheme.shouldUseDarkColors ? BG.dark : BG.light);
}

/** change: { origin: 'local' | 'remote', ids } — la sincronización sube solo lo local. */
function sendState(change) {
  if (win && !win.isDestroyed() && rendererReady) win.webContents.send('state', Object.assign({}, store.publicState(), { change: change || null }));
}

/** Pide al renderer que toque un sonido (respeta el botón de sonidos allá). */
/** Devuelve false si la interfaz todavía no puede tocarlo (p. ej. sigue cargando). */
function playSound(name) {
  if (win && !win.isDestroyed() && rendererReady) { win.webContents.send('play-sound', name); return true; }
  return false;
}

/** quiet: sin el "holi" (abrir una tarea ya suena con el barrido del panel). */
function showWindow(quiet = false) {
  if (!win || win.isDestroyed()) createWindow();
  const wasHidden = !win.isVisible() || win.isMinimized();
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
  if (wasHidden && quiet !== true) playSound('wake');
}

function toggleWindow() {
  if (win && win.isVisible() && win.isFocused()) win.hide();
  else showWindow();
}

function openTask(id, date) {
  // Un solo sonido: el barrido del panel al abrirse (sin "tin" ni "holi" encima).
  showWindow(true);
  const payload = { id, date };
  if (rendererReady) win.webContents.send('open-task', payload);
  else pendingOpen = payload;
}

function createWindow() {
  win = new BrowserWindow({
    width: 1200,
    height: 780,
    minWidth: 960,
    minHeight: 640,
    title: 'TareaFácil',
    icon: ICON_PNG,
    autoHideMenuBar: true,
    show: false,
    backgroundColor: nativeTheme.shouldUseDarkColors ? BG.dark : BG.light,
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      devTools: !app.isPackaged,
      backgroundThrottling: !TEST_MODE,
    },
  });
  win.setMenu(null);
  rendererReady = false;

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e) => e.preventDefault());

  win.once('ready-to-show', () => {
    if (!START_HIDDEN || TEST_MODE) win.show();
  });

  win.on('close', (e) => {
    if (quitting || TEST_MODE) return;
    e.preventDefault();
    win.hide();
    if (!store.data.settings.trayHintShown) {
      store.setSettings({ trayHintShown: true });
      if (Notification.isSupported()) {
        new Notification({
          title: 'Sigo aquí abajo en la bandeja',
          body: 'TareaFácil sigue andando para avisarte. Para cerrarla del todo, elegir «Salir» en el ícono de la bandeja.',
          icon: ICON_PNG,
        }).show();
      }
    }
  });
  win.on('closed', () => { win = null; rendererReady = false; });

  // En modo prueba el renderer no genera mariposas al azar (nada depende de timers aleatorios).
  const query = {};
  if (TEST_MODE) query.test = '1';
  if (FAKE_DATE) query.fakeDate = FAKE_DATE;
  if (EMULATOR) query.emulator = '1';
  // Las pruebas automáticas (--smoke, --screenshot, --perf) nunca tocan la red: sin cuenta ni nube.
  else if (TEST_MODE) query.local = '1';
  win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'), Object.keys(query).length ? { query } : undefined);
  return win;
}

// ---- IPC ----
function registerIpc() {
  registerDataIpc(ipcMain, () => store);
  ipcMain.handle('renderer:ready', () => {
    rendererReady = true;
    if (pendingOpen) {
      const p = pendingOpen;
      pendingOpen = null;
      setTimeout(() => win && win.webContents.send('open-task', p), 50);
    }
    return true;
  });
}

// ---- Modos de prueba ----
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function attachConsoleCapture(errors) {
  win.webContents.on('console-message', (...args) => {
    // Electron ≥ 35 pasa un objeto de detalles; versiones anteriores, argumentos sueltos.
    const d = args[0] && args[0].message !== undefined ? args[0] : { level: args[1], message: args[2], lineNumber: args[3], sourceId: args[4] };
    const lvl = typeof d.level === 'number' ? ['debug', 'info', 'warning', 'error'][d.level] : d.level;
    const line = `[renderer:${lvl}] ${d.message} (${d.sourceId || ''}:${d.lineNumber || ''})`;
    if (lvl === 'error' || lvl === 'warning') errors.push(line);
    console.log(line);
  });
  win.webContents.on('preload-error', (_e, p, err) => errors.push(`[preload] ${p}: ${err && err.message}`));
  win.webContents.on('render-process-gone', (_e, d) => errors.push(`[gone] ${d.reason}`));
}

// Clics de mouse reales (sendInputEvent), no element.click(): así se detecta si algo
// invisible tapa los botones. Revisa además 3 puntos de cada botón con elementFromPoint.
async function smokeRealClicks(errors) {
  const wc = win.webContents;
  const js = (code) => wc.executeJavaScript(code);
  const center = (sel) => js(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();
    return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; })()`);
  const click = async (x, y) => {
    wc.sendInputEvent({ type: 'mouseMove', x, y });
    wc.sendInputEvent({ type: 'mouseDown', x, y, button: 'left', clickCount: 1 });
    wc.sendInputEvent({ type: 'mouseUp', x, y, button: 'left', clickCount: 1 });
    await wait(450);
  };
  const hitTest = async (label) => {
    const bad = await js(`(() => {
      const out = [];
      document.querySelectorAll('#topbar button, .day-add, [data-open], [data-done]').forEach((b) => {
        const r = b.getBoundingClientRect();
        if (!r.width || r.bottom > innerHeight || r.right > innerWidth) return;
        // Fuera de la parte visible de su columna (hay que hacer scroll): no cuenta como tapado.
        const list = b.closest('.day-list');
        if (list) { const lr = list.getBoundingClientRect(); if (r.top < lr.top || r.bottom > lr.bottom) return; }
        for (const fx of [0.15, 0.5, 0.85]) {
          const el = document.elementFromPoint(r.left + r.width * fx, r.top + r.height / 2);
          if (!el || !b.contains(el)) { out.push((b.id || b.className) + '@' + fx + ' tapado por ' + (el ? (el.id || el.className || el.tagName) : 'nada')); break; }
        }
      });
      return out; })()`);
    if (bad.length) errors.push(`[smoke] ${label}: botones tapados: ${bad.join('; ')}`);
    else console.log(`SMOKE hit-test ${label} OK`);
  };

  // ¿Sonó lo esperado con el clic real? (el sistema central de sonidos)
  const heard = async (name, label) => {
    const h = await js(`Sounds.history.slice(-8)`);
    if (!h.includes(name)) errors.push(`[smoke] ${label}: no sonó "${name}" (últimos: ${h.join(',')})`);
    else console.log(`SMOKE sonido ${label} → ${name} OK`);
  };

  await hitTest('inicio');
  // Siguiente con el mouse: el rango de fechas tiene que cambiar.
  const before = await js(`document.getElementById('range').textContent`);
  let p = await center('#next');
  await click(p.x, p.y);
  const after = await js(`document.getElementById('range').textContent`);
  if (before === after) errors.push('[smoke] clic real en "Siguiente" no cambió la semana');
  else console.log('SMOKE click Siguiente OK');
  await heard('page', 'Siguiente');
  p = await center('#today'); await click(p.x, p.y);
  // Nueva tarea con el mouse: abre el panel; Escape lo cierra.
  p = await center('#new'); await click(p.x, p.y);
  const opened = await js(`document.getElementById('drawer').classList.contains('open')`);
  if (!opened) errors.push('[smoke] clic real en "Nueva tarea" no abrió el panel');
  else console.log('SMOKE click Nueva tarea OK');
  await heard('drawerOpen', 'abrir panel');
  // Escribir en el título: tic suave.
  wc.sendInputEvent({ type: 'char', keyCode: 'a' });
  await wait(80);
  await heard('type', 'escribir');
  // Guardar vacío (borrando lo escrito): "uh-oh".
  await js(`(() => { document.getElementById('f-title').value = ''; window.__tf.submit(); return true; })()`);
  await wait(100);
  await heard('error', 'guardar sin título');
  wc.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' });
  wc.sendInputEvent({ type: 'keyUp', keyCode: 'Escape' });
  await wait(600);
  await heard('drawerClose', 'Esc');
  await hitTest('después de cerrar el panel');
  // Agregar del domingo (última columna) con el mouse, en su mitad derecha.
  const r = await js(`(() => { const b = [...document.querySelectorAll('.day-add')].pop().getBoundingClientRect();
    return { x: Math.round(b.left + b.width * 0.85), y: Math.round(b.top + b.height / 2) }; })()`);
  await click(r.x, r.y);
  const sunday = await js(`document.getElementById('drawer').classList.contains('open')`);
  if (!sunday) errors.push('[smoke] clic real en "Agregar" del domingo no abrió el panel');
  else console.log('SMOKE click Agregar domingo OK');
  wc.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' });
  wc.sendInputEvent({ type: 'keyUp', keyCode: 'Escape' });
  await wait(600);
  // Tema con el mouse.
  const t0 = store.data.settings.theme;
  p = await center('#theme'); await click(p.x, p.y);
  if (store.data.settings.theme === t0) errors.push('[smoke] clic real en el botón de tema no cambió el tema');
  else console.log('SMOKE click tema OK');
  await heard('theme', 'tema');
  // Sonidos con el mouse (silenciar y volver a activar).
  p = await center('#sound'); await click(p.x, p.y);
  const s1 = store.data.settings.soundsOn;
  await click(p.x, p.y);
  if (s1 !== false || store.data.settings.soundsOn !== true) errors.push('[smoke] botón de sonidos no alterna');
  else console.log('SMOKE click sonidos OK');
  // Todos los sonidos (y los que pide el mapa central) se pueden tocar sin errores.
  const snd = await js(`window.__tf.testSounds()`);
  if (snd.bad.length) errors.push(`[smoke] sonidos con error: ${snd.bad.join('; ')}`);
  else console.log(`SMOKE sonidos OK (${snd.count})`);
  // Sonidos que manda el proceso principal (bandeja): llegan sin errores.
  for (const n of ['wake', 'open', 'toggleOn', 'toggleOff']) playSound(n);
  await wait(200);

  // Mariposas volando: no pueden tapar ni un botón. Una estacionada encima de
  // "Nueva tarea", otra sobre la primera tarjeta y una cruzando la ventana.
  const spawned = await js(`(() => [
    window.__tf.spawnButterfly({ at: '#new', keep: true }),
    window.__tf.spawnButterfly({ at: '[data-open]', keep: true }),
    window.__tf.spawnButterfly({}),
  ])()`);
  if (!spawned[0] || !spawned[1]) errors.push('[smoke] no se pudo generar la mariposa de prueba');
  const flyerCount = await js(`document.querySelectorAll('.flyer').length`);
  console.log(`SMOKE mariposas en pantalla: ${flyerCount}`);
  await hitTest('con mariposas volando');
  p = await center('#new'); await click(p.x, p.y);
  const underFly = await js(`document.getElementById('drawer').classList.contains('open')`);
  if (!underFly) errors.push('[smoke] clic real en "Nueva tarea" con una mariposa encima no abrió el panel');
  else console.log('SMOKE click debajo de mariposa OK');
  wc.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' });
  wc.sendInputEvent({ type: 'keyUp', keyCode: 'Escape' });
  await wait(600);
  // Festejo del día: tampoco tapa nada.
  await js(`window.__tf.celebrateDay(); true`);
  await wait(500);
  await hitTest('durante el festejo');
  await js(`window.__tf.clearFx(); true`);
  await smokeEggs(errors, { js, center, click, hitTest, heard });
}

// ---- Sorpresas (eggs.js) ----
async function smokeEggs(errors, { js, center, hitTest, heard }) {
  const wc = win.webContents;
  const state = () => js(`window.__tf.eggState()`);
  const key = async (k) => {
    wc.sendInputEvent({ type: 'keyDown', keyCode: k });
    wc.sendInputEvent({ type: 'char', keyCode: k });
    wc.sendInputEvent({ type: 'keyUp', keyCode: k });
    await wait(90);
  };
  const fail = (msg) => errors.push(`[smoke] sorpresas: ${msg}`);
  const ok = (msg) => console.log(`SMOKE sorpresa ${msg} OK`);
  await js(`window.__tf.endEggs(); document.activeElement && document.activeElement.blur(); true`);

  // 1) Siete clics REALES en el logo → corazón de mariposas.
  const lp = await center('#logo');
  for (let i = 0; i < 7; i++) {
    wc.sendInputEvent({ type: 'mouseMove', x: lp.x, y: lp.y });
    wc.sendInputEvent({ type: 'mouseDown', x: lp.x, y: lp.y, button: 'left', clickCount: 1 });
    wc.sendInputEvent({ type: 'mouseUp', x: lp.x, y: lp.y, button: 'left', clickCount: 1 });
    await wait(i === 5 ? 120 : 300);
    if (i === 5) await heard('logoTink', 'clic 6 del logo');
  }
  await wait(300);
  let st = await state();
  if (!st.heart || st.heartFlies < 30) fail(`7 clics en el logo no armaron el corazón (${JSON.stringify(st)})`);
  else ok(`corazón (${st.heartFlies} mariposas)`);
  await heard('heartMelody', 'corazón');
  await wait(3800); // todas posadas
  const geo = await js(`(() => {
    const r = [...document.querySelectorAll('.egg-bf')].map((e) => e.getBoundingClientRect());
    const x0 = Math.min(...r.map((b) => b.left)), x1 = Math.max(...r.map((b) => b.right));
    const y0 = Math.min(...r.map((b) => b.top)), y1 = Math.max(...r.map((b) => b.bottom));
    const t = document.querySelector('.egg-love > span').getBoundingClientRect();
    return { dx: (x0 + x1) / 2 - innerWidth / 2, dy: (y0 + y1) / 2 - innerHeight / 2, inView: x0 >= 0 && y0 >= 0 && x1 <= innerWidth && y1 <= innerHeight,
      textIn: t.left > x0 && t.right < x1 && t.top > y0 && t.bottom < y1, text: document.querySelector('.egg-love').textContent }; })()`);
  if (Math.abs(geo.dx) > 12 || Math.abs(geo.dy) > 16 || !geo.inView || !geo.textIn || geo.text !== 'Te amo, mami 💕') fail(`corazón descentrado o texto afuera: ${JSON.stringify(geo)}`);
  else ok(`corazón centrado (dx ${geo.dx.toFixed(1)}, dy ${geo.dy.toFixed(1)})`);
  await hitTest('con el corazón de mariposas');
  // Otro clic al logo mientras corre: no lo vuelve a disparar.
  if (!(await js(`window.__tf.eggHeart() === false`))) fail('el corazón se pudo volver a disparar mientras corría');
  await wait(5200); // se van volando y se borra
  st = await state();
  if (st.heart || st.layerKids) fail(`el corazón no se borró al terminar (${JSON.stringify(st)})`);
  else ok('corazón se borra al terminar');
  // Esc lo termina antes.
  await js(`window.__tf.eggHeart(); true`);
  await wait(1200);
  wc.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' });
  wc.sendInputEvent({ type: 'keyUp', keyCode: 'Escape' });
  await wait(2700);
  st = await state();
  if (st.heart || st.layerKids) fail('Esc no terminó el corazón');
  else ok('Esc termina el corazón');
  // Con el panel abierto, el Esc que termina el corazón no cierra además el panel.
  await js(`window.__tf.newTask(); true`);
  await wait(400);
  await js(`document.activeElement && document.activeElement.blur(); window.__tf.eggHeart(); true`);
  await wait(900);
  wc.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' });
  wc.sendInputEvent({ type: 'keyUp', keyCode: 'Escape' });
  await wait(150);
  const keptOpen = await js(`document.getElementById('drawer').classList.contains('open')`);
  if (!keptOpen) fail('el Esc del corazón cerró también el panel');
  else ok('Esc del corazón no cierra el panel');
  await wait(2600);
  await js(`window.__tf.closeDrawer(); window.__tf.endEggs(); true`);
  await wait(300);

  // 2) Teclas reales m-i-x-i en el cuerpo de la página → mensaje y lluvia de corazones.
  await js(`document.activeElement && document.activeElement.blur(); true`);
  for (const k of ['m', 'i', 'x', 'i']) await key(k);
  await wait(250);
  st = await state();
  const drawerOpen = await js(`document.getElementById('drawer').classList.contains('open')`);
  if (!st.say.includes('Tu Mixi te ama muchísimo 💕')) fail(`"mixi" no mostró el mensaje (${JSON.stringify(st)})`);
  else ok('mixi');
  if (drawerOpen) fail('"mixi" disparó otro atajo (se abrió el panel)');
  await heard('mixi', 'mixi');
  const drops = await js(`document.querySelectorAll('.egg-drop').length`);
  if (drops < 20) fail(`"mixi" sin lluvia de corazones (${drops})`);
  await hitTest('con la lluvia de "mixi"');
  await wait(4600);
  st = await state();
  if (st.say || st.layerKids) fail(`"mixi" dejó cosas (${JSON.stringify(st)})`);
  // Escribiendo "mixi" en un campo de texto NO se dispara.
  await js(`window.__tf.newTask(); true`);
  await wait(400);
  for (const k of ['m', 'i', 'x', 'i']) await key(k);
  await wait(250);
  st = await state();
  const typed = await js(`document.getElementById('f-title') && document.getElementById('f-title').value`);
  if (st.say) fail('"mixi" se disparó escribiendo en un campo de texto');
  else ok(`mixi ignorado al escribir (campo: "${typed}")`);
  await js(`window.__tf.closeDrawer(); true`);
  await wait(300);

  // 3) Días especiales (con fecha de mentira, por gancho).
  const Sp = require('../shared/special');
  if (Sp.specialDay(new Date(2027, 2, 28)).tray !== 'TareaFácil — ¡Feliz cumple, mami! 🎂') fail('globito de la bandeja del cumple');
  if (Sp.specialDay(new Date(2027, 2, 27)) !== null) fail('día común marcado como especial');
  try { tray.refresh(); } catch (e) { fail(`bandeja: ${e.message}`); }
  let id = await js(`window.__tf.setFakeDate('2027-03-28')`);
  await wait(400);
  st = await state();
  if (id !== 'birthday' || !st.banner.includes('¡Feliz cumple, mami! 🎂')) fail(`cumple sin cinta (${JSON.stringify(st)})`);
  else ok('cumple: cinta');
  if (store.data.settings.eggs.birthdayCelebrated !== '2027' || !st.say.includes('Feliz cumpleaños')) fail(`cumple sin festejo (${JSON.stringify(st)})`);
  else ok('cumple: festejo y guardado del año');
  await heard('birthday', 'cumple');
  await hitTest('durante el festejo del cumple');
  await js(`window.__tf.eggBalloon({}); true`);
  await hitTest('con globos');
  await js(`window.__tf.endEggs(); window.__tf.setFakeDate(null); window.__tf.setFakeDate('2027-03-28'); true`);
  await wait(400);
  st = await state();
  if (st.say) fail('el festejo del cumple se repitió el mismo año');
  else ok('cumple: una vez por año');
  id = await js(`window.__tf.setFakeDate('2027-02-14')`);
  await wait(400);
  st = await state();
  const skyHearts = await js(`document.querySelectorAll('.sky-heart').length`);
  if (id !== 'valentine' || !st.banner.includes('¡Feliz San Valentín, Mixi! 💘') || skyHearts < 6) fail(`San Valentín sin cinta/corazones (${JSON.stringify(st)}, ${skyHearts})`);
  else ok('San Valentín: cinta y corazones');
  if (store.data.settings.eggs.valentineCelebrated !== '2027') fail('San Valentín sin festejo');
  else ok('San Valentín: festejo');
  await hitTest('durante San Valentín');
  await js(`window.__tf.endEggs(); window.__tf.setFakeDate(null); true`);
  st = await state();
  const hasBanner = await js(`!!document.getElementById('egg-banner') || document.getElementById('app').classList.contains('has-banner')`);
  if (st.special || hasBanner) fail('al volver a un día común quedó la decoración');
  else ok('día común sin decoración');

  // 4) 11:11 (reloj de mentira) + 5) mariposa dormida con el teclado, a la vez.
  await js(`window.__tf.setFakeDate('2027-05-02T11:11'); true`);
  const wishKey = await js(`window.__tf.eggClock()`);
  await wait(150);
  const again = await js(`window.__tf.eggClock()`); // mismo minuto: no se repite
  st = await state();
  if (!st.wish || wishKey !== '2027-05-02-11') fail(`11:11 no apareció (${wishKey}, ${JSON.stringify(st)})`);
  else ok('11:11');
  if (again !== wishKey || (await js(`document.querySelectorAll('.egg-wish').length`)) !== 1) fail('11:11 se repitió en el mismo minuto');
  await js(`window.__tf.setFakeDate(null); true`);
  const sl = await js(`(() => { const b = document.querySelector('[data-sleepy]'); if (!b) return null; b.focus();
    const r = b.getBoundingClientRect(); return { w: r.width, h: r.height, label: b.getAttribute('aria-label'), tag: b.tagName }; })()`);
  if (!sl || sl.tag !== 'BUTTON' || sl.label !== 'Despertar a la mariposa' || sl.w < 44 || sl.h < 44) fail(`mariposa dormida no es un botón accesible (${JSON.stringify(sl)})`);
  wc.sendInputEvent({ type: 'keyDown', keyCode: 'Enter' });
  wc.sendInputEvent({ type: 'char', keyCode: '\r' });
  wc.sendInputEvent({ type: 'keyUp', keyCode: 'Enter' });
  await wait(250);
  await heard('yawn', 'mariposa dormida');
  await wait(1300);
  st = await state();
  const flyAway = await js(`document.querySelectorAll('.egg-sleepy-fly').length`);
  if (st.away.length !== 1 || !flyAway) fail(`la mariposa dormida no salió a volar (${JSON.stringify(st)})`);
  else ok('mariposa dormida se despierta (Enter)');
  await js(`window.__tf.wakeSleepy(); true`); // mientras está afuera: nada
  await hitTest('con la mariposa del deseo y la dormida volando');
  await wait(2000);
  await heard('twinkle', '11:11 (al posarse)');
  await wait(8000);
  st = await state();
  const flies = await js(`document.querySelectorAll('.egg-sleepy-fly, .egg-wish').length`);
  if (st.away.length || flies || st.layerKids) fail(`la mariposa dormida no volvió o quedaron restos (${JSON.stringify(st)}, ${flies})`);
  else ok('mariposa dormida vuelve y la del deseo se fue');
  const left = await js(`document.querySelectorAll('#fx-egg *, .egg-balloon, .egg-rise').length`);
  if (left) fail(`quedaron ${left} elementos de sorpresas en el DOM`);
  await hitTest('después de las sorpresas');

  // Con "reducir movimiento": solo mensaje + sonido, sin partículas ni mariposas.
  try {
    wc.debugger.attach('1.3');
    await wc.debugger.sendCommand('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await js(`window.__tf.endEggs(); window.__tf.eggHeart(); true`);
    await wait(300);
    st = await state();
    if (!st.say.includes('Te amo, mami 💕') || st.heartFlies) fail(`corazón con movimiento reducido (${JSON.stringify(st)})`);
    await heard('heartMelody', 'corazón (movimiento reducido)');
    await js(`window.__tf.endEggs(); window.__tf.eggMixi(); true`);
    await wait(300);
    st = await state();
    const rdrops = await js(`document.querySelectorAll('.egg-drop').length`);
    if (!st.say.includes('Tu Mixi') || rdrops) fail(`mixi con movimiento reducido (${rdrops} corazones)`);
    await js(`window.__tf.endEggs(); window.__tf.wakeSleepy(); window.__tf.eggWish(); true`);
    await wait(300);
    const toastTxt = await js(`document.getElementById('toast').textContent`);
    st = await state();
    if (!/Buen día, mariposa|Pedí un deseo/.test(toastTxt) || st.away.length || st.wish) fail(`mariposa/11:11 con movimiento reducido (toast "${toastTxt}")`);
    else ok('movimiento reducido: solo mensajes y sonido');
    await wc.debugger.sendCommand('Emulation.setEmulatedMedia', { features: [] });
    wc.debugger.detach();
    await js(`window.__tf.endEggs(); true`);
  } catch (e) { fail(`emulación de movimiento reducido: ${e.message}`); }
}

async function runSmoke() {
  const errors = [];
  attachConsoleCapture(errors);
  win.webContents.once('did-finish-load', async () => {
    console.log('SMOKE OK did-finish-load');
    await wait(1500);
    try {
      const info = await win.webContents.executeJavaScript(
        `({cols: document.querySelectorAll('.day').length, cards: document.querySelectorAll('.task').length, font: document.fonts.check('600 16px Fredoka') && document.fonts.check('400 16px Nunito')})`
      );
      console.log('SMOKE DOM', JSON.stringify(info));
      // Primera vez: las tres tareas de ejemplo, hoy, en orden, aviso a la hora, sin repetir.
      const { SEED } = require('./store');
      const today = require('../shared/occ').toISO(new Date());
      const seeded = store.data.tasks.slice(0, 3);
      const seedOk = seeded.length === 3 && SEED.every((s, i) => seeded[i].title === s.title && seeded[i].time === s.time
        && seeded[i].color === s.color && seeded[i].date === today && seeded[i].reminderMinutes === 0 && !seeded[i].repeatWeekly
        && seeded[i].checklist.map((c) => c.text).join('|') === s.steps.join('|'));
      if (!seedOk) errors.push('[smoke] tareas de ejemplo de la primera vez incorrectas');
      else console.log('SMOKE tareas de ejemplo OK');
      await win.webContents.executeJavaScript(`window.__tf.openFirst(); true`);
      await wait(400);
      await win.webContents.executeJavaScript(`window.__tf.closeDrawer(); window.__tf.newTask(); true`);
      await wait(400);
      await win.webContents.executeJavaScript(`window.__tf.closeDrawer(); true`);
      // Tema: el botón recorre automático → claro → oscuro → automático.
      const themes = [];
      for (let i = 0; i < 3; i++) {
        await win.webContents.executeJavaScript(`document.getElementById('theme').click(); true`);
        await wait(250);
        themes.push(store.data.settings.theme);
      }
      console.log('SMOKE theme cycle', themes.join(' → '));
      if (themes.join() !== 'light,dark,system') errors.push(`[smoke] ciclo de tema inesperado: ${themes}`);
      // Tarea sin repetir: destildar un paso en modo editar la reabre.
      const t = store.saveTask({ date: '2030-01-07', time: '10:00', title: 'Prueba', checklist: [{ text: 'Paso', done: true }], done: true });
      await win.webContents.executeJavaScript(`(async () => {
        window.__tf.openTask(${JSON.stringify(t.id)}, '2030-01-07');
        window.__tf.editSeed();
        const c = document.querySelector('[data-edit-check]'); c.checked = false;
        window.__tf.submit(); return true; })()`);
      await wait(600);
      if (store.getTask(t.id).done) errors.push('[smoke] destildar un paso en modo editar no reabrió la tarea');
      else console.log('SMOKE edit-untick reopens OK');
      store.deleteTask(t.id);
      scheduler.tick();
      await smokeRealClicks(errors);
    } catch (e) { errors.push(`[smoke] ${e.message}`); }
    await wait(2000);
    console.log(errors.length ? `SMOKE ERRORS ${errors.length}\n${errors.join('\n')}` : 'SMOKE OK no errors');
    quitting = true;
    app.exit(errors.length ? 1 : 0);
  });
}

async function runScreenshots() {
  const errors = [];
  attachConsoleCapture(errors);
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  const js = (code) => win.webContents.executeJavaScript(code);
  win.setAlwaysOnTop(true);
  win.focus();
  const snap = async (name) => {
    await wait(500);
    win.webContents.invalidate();
    await wait(300);
    const img = await win.webContents.capturePage();
    fs.writeFileSync(path.join(SHOT_DIR, name), img.toPNG());
    console.log('SHOT', name, img.getSize());
  };
  win.webContents.once('did-finish-load', async () => {
    try {
      await wait(1200);
      await js(`window.__tf.setTheme('light'); true`);
      await snap('week-light.png');
      await js(`window.__tf.openSeed(); true`);
      await snap('drawer-light.png');
      await js(`window.__tf.editSeed(); true`);
      await snap('edit-light.png');
      await js(`window.__tf.closeDrawer(); window.__tf.setTheme('dark'); true`);
      await snap('week-dark.png');
      await js(`window.__tf.openSeed(); true`);
      await snap('drawer-dark.png');
      await js(`window.__tf.editSeed(); true`);
      await snap('edit-dark.png');
      await js(`window.__tf.closeDrawer(); window.__tf.setTheme('light'); true`);
      win.setContentSize(960, 640);
      await snap('week-960.png');
      await js(`(() => { const l = document.querySelector('.day.is-today .day-list'); if (l) l.scrollTop = l.scrollHeight; return true; })()`);
      await snap('week-960-today-end.png');
      await js(`window.__tf.openSeed(); true`);
      await snap('drawer-960.png');
      // Estados extra: formulario vacío, errores, final del formulario, día cargado, foco.
      await js(`window.__tf.closeDrawer(); true`);
      win.setContentSize(1184, 741);
      await js(`window.__tf.newTask(); true`);
      await snap('new-light.png');
      await js(`window.__tf.submit(); true`);
      await snap('errors-light.png');
      await js(`window.__tf.closeDrawer(); window.__tf.setTheme('dark'); true`);
      await js(`window.__tf.openSeed(); true`);
      await js(`window.__tf.editSeed(); true`);
      await js(`window.__tf.scrollDrawer(); true`);
      await snap('edit-bottom-dark.png');
      await js(`window.__tf.closeDrawer(); window.__tf.setTheme('light'); true`);
      demo.fillBusy(store);
      await snap('week-busy-light.png');
      await js(`window.__tf.setTheme('dark'); true`);
      await js(`window.__tf.focus('.day:nth-child(4) .task-check'); true`);
      await snap('week-busy-dark-focus.png');
      await js(`window.__tf.setTheme('light'); true`);
      win.setContentSize(960, 640);
      await js(`window.__tf.focus('.day:nth-child(4) .day-add'); true`);
      await snap('week-busy-960.png');
      // A mitad de animación: mariposas volando + festejo, para revisar capas.
      win.setContentSize(1184, 741);
      await js(`(() => { document.activeElement.blur();
        window.__tf.spawnButterfly({ freeze: true, keep: true, x: 330, y: 300, color: 'f-pink' });
        window.__tf.spawnButterfly({ freeze: true, keep: true, x: 820, y: 470, color: 'f-mint' });
        return true; })()`);
      await snap('fx-butterflies.png');
      await js(`window.__tf.clearFx(); window.__tf.celebrateDay(); window.__tf.cardDone('.day:nth-child(4) .task'); true`);
      await wait(750);
      const img = await win.webContents.capturePage();
      fs.writeFileSync(path.join(SHOT_DIR, 'fx-celebration.png'), img.toPNG());
      console.log('SHOT fx-celebration.png', img.getSize());
      await js(`window.__tf.clearFx(); window.__tf.openSeed(); true`);
      await wait(350);
      const img2 = await win.webContents.capturePage();
      fs.writeFileSync(path.join(SHOT_DIR, 'fx-drawer-landing.png'), img2.toPNG());
      console.log('SHOT fx-drawer-landing.png', img2.getSize());
      await shotEggs(js, snap);
    } catch (e) { errors.push(`[shots] ${e.message}`); }
    console.log(errors.length ? `SHOTS ERRORS\n${errors.join('\n')}` : 'SHOTS OK');
    quitting = true;
    app.exit(errors.length ? 1 : 0);
  });
}

// Capturas de las sorpresas, cada una en su mejor momento.
async function shotEggs(js, snap) {
  const shot = async (name) => {
    win.webContents.invalidate();
    await wait(120);
    const img = await win.webContents.capturePage();
    fs.writeFileSync(path.join(SHOT_DIR, name), img.toPNG());
    console.log('SHOT', name, img.getSize());
  };
  const reset = `window.__tf.closeDrawer(); window.__tf.clearFx(); window.__tf.endEggs(); document.activeElement && document.activeElement.blur(); true`;
  await js(reset);
  await js(`window.__tf.setTheme('light'); true`);
  win.setContentSize(1184, 741);
  await wait(600);
  await js(`window.__tf.eggHeart(); true`);
  await wait(4300);
  await shot('egg-heart.png');
  await js(reset);
  win.setContentSize(960, 640);
  await wait(600);
  await js(`window.__tf.eggHeart(); true`);
  await wait(4300);
  await shot('egg-heart-960.png');
  await js(reset);
  win.setContentSize(1184, 741);
  await js(`window.__tf.setTheme('dark'); true`);
  await wait(600);
  await js(`window.__tf.eggHeart(); true`);
  await wait(4300);
  await shot('egg-heart-dark.png');
  await js(reset);
  await js(`window.__tf.setTheme('light'); true`);
  await wait(500);
  await js(`window.__tf.eggMixi(); true`);
  await wait(1300);
  await shot('egg-mixi.png');
  await js(reset);
  await wait(300);
  await js(`window.__tf.setFakeDate('2027-03-28'); true`); // festeja solo (primera vez del año)
  await wait(1500);
  await js(`window.__tf.eggBalloon({ freeze: true, x: 140, y: 520, color: 'b-pink' });
    window.__tf.eggBalloon({ freeze: true, x: 1060, y: 430, color: 'b-gold' });
    window.__tf.spawnButterfly({ freeze: true, keep: true, x: 470, y: 600, color: 'f-gold' }); true`);
  await shot('egg-birthday.png');
  await js(`${reset.replace(' true', '')} window.__tf.setFakeDate('2027-02-14'); true`);
  await wait(1500);
  await js(`window.__tf.spawnButterfly({ freeze: true, keep: true, x: 300, y: 560, color: 'f-red' }); true`);
  await shot('egg-valentine.png');
  await js(`${reset.replace(' true', '')} window.__tf.setFakeDate(null); true`);
  await wait(500);
  await js(`window.__tf.eggWish(); true`);
  await wait(4300);
  await shot('egg-1111.png');
  await js(reset);
  await wait(300);
  await js(`window.__tf.wakeSleepy(); true`);
  await wait(1350);
  await shot('egg-sleepy-wake.png');
  await js(reset);
}

// ---- Medición de CPU (--perf, solo desarrollo) ----
// Ventana visible, sin reposo, 2 mariposas cruzando siempre: lo que ve alguien usando la app.
// PERF_RULES (env) = reglas CSS extra separadas por "|" para apagar un loop y comparar.
async function runPerf() {
  const js = (code) => win.webContents.executeJavaScript(code);
  const secs = Number(process.env.PERF_SECS || 15);
  win.webContents.once('did-finish-load', async () => {
    await wait(2500);
    const rules = (process.env.PERF_RULES || '').split('|').filter(Boolean);
    if (rules.length) await js(`(() => { const s = document.styleSheets[document.styleSheets.length - 1]; ${JSON.stringify(rules)}.forEach((r) => s.insertRule(r, s.cssRules.length)); return true; })()`);
    const keep = setInterval(() => {
      js(`(() => { window.Fx.setIdle(false); if (window.Fx.flyers < 2 && !${process.env.PERF_NOFLY ? 'true' : 'false'}) window.__tf.spawnButterfly({}); return true; })()`).catch(() => {});
    }, 500);
    await wait(2000);
    const sample = () => {
      const out = {};
      // percentCPUUsage viene repartido entre todos los núcleos: se pasa a "% de un núcleo".
      const cores = require('os').cpus().length;
      for (const m of app.getAppMetrics()) out[m.type] = (out[m.type] || 0) + m.cpu.percentCPUUsage * cores;
      return out;
    };
    sample(); // reinicia el contador
    const acc = {};
    for (let i = 0; i < secs; i++) {
      await wait(1000);
      const s = sample();
      for (const [k, v] of Object.entries(s)) acc[k] = (acc[k] || 0) + v;
    }
    clearInterval(keep);
    let total = 0;
    const parts = Object.entries(acc).map(([k, v]) => { total += v / secs; return `${k}=${(v / secs).toFixed(1)}%`; });
    const special = await js(`window.Eggs ? window.Eggs.special : null`).catch(() => null);
    console.log(`PERF ${process.env.PERF_LABEL || ''} total=${total.toFixed(1)}% ${parts.join(' ')}${FAKE_DATE ? ` fake=${FAKE_DATE} special=${special}` : ''}`);
    quitting = true;
    app.exit(0);
  });
}

// ---- Acceso en el menú Inicio ----
// Windows solo muestra las notificaciones si existe un acceso directo con el mismo
// AppUserModelId. El instalador NSIS lo crea; si la app se copió a mano (o es la
// versión portable) lo creamos nosotros apuntando al .exe actual.
function ensureStartMenuShortcut() {
  if (process.platform !== 'win32' || !app.isPackaged || TEST_MODE) return;
  try {
    const exe = process.env.PORTABLE_EXECUTABLE_FILE || process.execPath;
    const lnk = path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'TareaFácil.lnk');
    let current = null;
    try { current = shell.readShortcutLink(lnk); } catch { /* no existe */ }
    if (current && current.target === exe && current.appUserModelId === 'com.tareafacil.app') return;
    shell.writeShortcutLink(lnk, current ? 'replace' : 'create', {
      target: exe,
      cwd: path.dirname(exe),
      description: 'Planificador semanal',
      icon: exe,
      iconIndex: 0,
      appUserModelId: 'com.tareafacil.app',
    });
  } catch (e) {
    console.warn('[TareaFácil] no se pudo crear el acceso del menú Inicio:', e.message);
  }
}

// ---- Arranque ----
app.on('second-instance', () => showWindow());
app.on('before-quit', () => { quitting = true; });
app.on('window-all-closed', () => { if (TEST_MODE) app.quit(); /* si no, sigue en la bandeja */ });

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((_wc, _perm, cb) => cb(false));
  if (EMULATOR) require('./dev-csp').allowEmulators(session.defaultSession);
  ensureStartMenuShortcut();

  let dataDir;
  if (SHOT_DIR) dataDir = path.join(SHOT_DIR, '_data');
  else if (PERF) dataDir = path.join(ROOT, '.cache', 'perf-data');
  else if (SMOKE) dataDir =app.isPackaged ? path.join(path.dirname(process.execPath), 'smoke-data') : path.join(ROOT, '.cache', 'smoke-data');
  if (dataDir) fs.rmSync(dataDir, { recursive: true, force: true });
  store = new Store(resolveDataDir(app, dataDir));
  if (SHOT_DIR) demo.fill(store);
  console.log('[TareaFácil] datos en', store.file);

  registerIpc();
  applyTheme();
  createWindow();

  tray = new AppTray({
    iconPath: TRAY_PNG,
    store,
    actions: {
      toggleWindow,
      showWindow,
      openTask,
      getLogin,
      setLogin,
      setPaused: (v) => { store.setSettings({ notificationsPaused: v }); playSound(v ? 'toggleOff' : 'toggleOn'); },
      playSound,
      specialDay: () => Special.specialDay(eggNow()),
      quit: () => { quitting = true; app.quit(); },
    },
  });

  store.onChange((_data, meta) => {
    applyTheme();
    tray.refresh();
    sendState(meta);
  });

  scheduler = new Scheduler({
    store,
    iconPath: ICON_PNG,
    onClick: openTask,
    onSound: (name) => playSound(name),
  });
  if (!SHOT_DIR) scheduler.start();

  if (SMOKE) runSmoke();
  if (SHOT_DIR) runScreenshots();
  if (PERF) runPerf();
});

app.on('will-quit', () => {
  if (scheduler) scheduler.stop();
  if (tray) tray.destroy();
});
