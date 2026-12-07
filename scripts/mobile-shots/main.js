'use strict';
/* Capturas de la app de Android (mobile/www) dentro de Chromium, con pantalla de celular
   (390×844 y 360×740, densidad 2, toque en vez de mouse) y plugins de mentira. Además
   prueba con toques reales (CDP): deslizar entre días y semanas, mantener apretado el logo
   ("mami") y arrastrar la hoja hacia abajo. Guarda shots/mobile-*.png. Se corre con
   npm run shots:mobile. */
const path = require('path');
const fs = require('fs');
const { app, BrowserWindow, session } = require('electron');

const root = path.join(__dirname, '..', '..');
const Occ = require(path.join(root, 'src', 'shared', 'occ'));
const Tasks = require(path.join(root, 'src', 'shared', 'tasks'));
const Themes = require(path.join(root, 'src', 'shared', 'themes'));

const OUT = path.join(root, 'shots');
const work = path.join(root, '.cache', 'mobile-shots');
fs.rmSync(work, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
app.setPath('userData', path.join(work, 'profile'));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];
const ok = (m) => console.log(`MOBILE ${m} OK`);
const fail = (m) => { errors.push(m); console.log(`MOBILE FAIL ${m}`); };
const check = (c, m) => (c ? ok(m) : fail(m));

/** Datos de ejemplo: los tres de hoy (uno con 2/4 pasos y otro hecho) + algunos más en la semana. */
function demoData() {
  const today = Occ.toISO(new Date());
  const mon = Occ.mondayOf(new Date());
  const d = (n) => Occ.toISO(Occ.addDays(mon, n));
  const tasks = Tasks.seedTasks(today);
  tasks[0].checklist[0].done = true;
  tasks[0].checklist[1].done = true;
  tasks[1].checklist.forEach((c) => { c.done = true; });
  tasks[1].done = true;
  const more = [
    { date: d(0), time: '09:30', title: 'Turno con la dermatóloga', color: 'cielo', reminderMinutes: 30, checklist: [{ text: 'Llevar la orden' }, { text: 'Credencial de la obra social' }] },
    { date: today, time: '19:00', title: 'Clase de yoga', color: 'lavanda', repeatWeekly: true, reminderMinutes: 15, note: 'Llevar la colchoneta.' },
    { date: today, time: '20:00', title: 'Llamar a la tía Rosa para contarle del viaje', color: 'cielo', reminderMinutes: 10, checklist: [{ text: 'Buscar las fotos' }, { text: 'Llamarla' }] },
    { date: today, time: '21:00', title: 'Tomar el remedio de la noche', color: 'manteca', reminderMinutes: 0 },
    { date: today, time: '22:00', title: 'Regar el potus del living', color: 'menta', reminderMinutes: 0 },
    { date: d(4), time: '11:00', title: 'Comprar flores para el balcón', color: 'manteca', reminderMinutes: 10 },
  ].map((t) => Tasks.normalizeTask(Object.assign({ id: Tasks.uid() }, t)));
  // El día vacío para la sandía dormida: uno de esta semana sin tareas.
  return JSON.stringify({ version: 2, tasks: [...tasks, ...more], tombstones: {}, notified: {}, settings: Object.assign(Tasks.defaultSettings(), { theme: 'sandia' }) });
}

let n = 0;
async function makeWin(w, h, { exact = 'granted', query = {} } = {}) {
  n += 1;
  const ses = session.fromPartition(`mobile-${n}`);
  const win = new BrowserWindow({
    width: w, height: h, show: true, x: 40, y: 20, useContentSize: true, autoHideMenuBar: true,
    webPreferences: {
      session: ses, preload: path.join(root, 'scripts', 'sync-test', 'mobile-mock-preload.js'),
      contextIsolation: false, sandbox: false, backgroundThrottling: false, offscreen: false,
      additionalArguments: [`--tf-prefs=${encodeURIComponent(demoData())}`, `--tf-exact=${exact}`],
    },
  });
  win.webContents.on('console-message', (...args) => {
    const d = args[0] && args[0].message !== undefined ? args[0] : { level: args[1], message: args[2] };
    const lvl = typeof d.level === 'number' ? ['debug', 'info', 'warning', 'error'][d.level] : d.level;
    if (lvl === 'error' || lvl === 'warning') { console.log(`[page:${lvl}] ${d.message}`); if (lvl === 'error') errors.push(d.message); }
  });
  const dbg = win.webContents.debugger;
  const trace = (m) => { if (process.env.TF_TRACE) console.log(`[trace] ${m}`); };
  // La emulación de celular va después de cargar (antes, la navegación queda colgada).
  trace('cargando');
  await win.loadFile(path.join(root, 'mobile', 'www', 'index.html'), { query: Object.assign({ test: '1' }, query) });
  trace('cargado');
  dbg.attach('1.3');
  await dbg.sendCommand('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true });
  await dbg.sendCommand('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await dbg.sendCommand('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'none' }, { name: 'pointer', value: 'coarse' }] }).catch(() => {});
  trace('emulando');
  await win.webContents.executeJavaScript('window.dispatchEvent(new Event("resize")); true');
  await wait(1400);
  const js = (code) => win.webContents.executeJavaScript(code);
  const snap = async (name) => {
    await wait(450);
    const img = await win.webContents.capturePage();
    fs.writeFileSync(path.join(OUT, name), img.toPNG());
    console.log('SHOT', name, img.getSize());
  };
  const touch = async (type, points) => dbg.sendCommand('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y]) => ({ x, y })) });
  const swipe = async (x0, y0, x1, y1, steps = 10, ms = 220) => {
    await touch('touchStart', [[x0, y0]]);
    for (let i = 1; i <= steps; i++) { await touch('touchMove', [[x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps]]); await wait(ms / steps); }
    await touch('touchEnd', []);
  };
  const tap = async (x, y) => { await touch('touchStart', [[x, y]]); await wait(60); await touch('touchEnd', []); await wait(250); };
  const center = (sel) => js(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)]; })()`);
  return { win, js, snap, touch, swipe, tap, center, dbg };
}

/** Revisión automática de la pantalla: nada se sale de ancho, botones ≥ 48 px, texto ≥ 13 px. */
async function audit(js, label) {
  const r = await js(`(() => {
    const out = { overflow: [], small: [], tinyText: [] };
    const W = innerWidth;
    if (document.documentElement.scrollWidth > W + 1) out.overflow.push('documento ' + document.documentElement.scrollWidth);
    document.querySelectorAll('#topbar *, .drawer.open *, .day-list *, #new').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || el.closest('.sky, .deco, [aria-hidden="true"]')) return;
      if (el.closest('.board') && !el.closest('.day-list')) return;
      // Fila que se desliza de costado (días rápidos a 360 px): lo de afuera se ve deslizando.
      const sc = el.closest('.chips');
      if (sc && sc.scrollWidth > sc.clientWidth + 1) return;
      const inBoard = el.closest('.day');
      const offX = inBoard ? false : (r.right > W + 1 || r.left < -1);
      if (offX) out.overflow.push((el.id || el.className || el.tagName) + ' ' + Math.round(r.left) + '..' + Math.round(r.right));
      if (el.matches('button, [role="button"], input:not([type="checkbox"]):not([type="radio"]), select, .swatch, .check-row') && !el.closest('.sr-only')) {
        if (r.width < 47.5 || r.height < 47.5) {
          // Cuenta el área tocable real: un label envuelve su input; las tarjetas son grandes.
          if (!(el.matches('.task-open'))) out.small.push((el.id || el.dataset.act || el.dataset.acct || el.className || el.tagName) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
        }
      }
      if (el.childNodes.length && [...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) {
        const fs = parseFloat(cs.fontSize);
        if (fs < 13) out.tinyText.push((el.className || el.tagName) + ' ' + fs + 'px');
      }
    });
    return out; })()`);
  const bad = [...r.overflow.map((x) => `se sale: ${x}`), ...r.small.map((x) => `chico: ${x}`), ...r.tinyText.map((x) => `letra chica: ${x}`)];
  if (bad.length) fail(`${label}: ${bad.slice(0, 12).join('; ')}`);
  else ok(`${label}: sin desbordes, toques ≥ 48 px, letra ≥ 13 px`);
}

async function phone(w, h, tag) {
  const P = await makeWin(w, h);
  const { js, snap } = P;
  const today = Occ.toISO(new Date());
  check(await js(`window.__tf.selectedDay() === '${today}'`), `${tag}: abre en el día de hoy`);
  check(await js(`document.querySelector('.ds-day[aria-pressed="true"]').dataset.day === '${today}' && document.querySelector('.ds-day.is-today') !== null`), `${tag}: tira de días con hoy marcado`);
  await audit(js, `${tag} día`);
  await snap(`mobile-day-light-${tag}.png`);
  // Encabezado: sin cuenta (Agendita Dulce no tiene), el botón de la cuenta no aparece.
  const hdr = await js(`(() => { const a = document.getElementById('account').getBoundingClientRect(); const s = document.querySelector('.sky').getBoundingClientRect();
    return { aw: a.width, ah: a.height, ar: a.right, sr: s.right, sw: s.width, al: a.left, hidden: document.getElementById('account').hidden }; })()`);
  check(hdr.hidden, `${tag}: sin botón de cuenta`);
  // Lista abajo de todo: la última tarjeta (con su circulito) queda entera arriba del botón flotante,
  // que al bajar se achica a un círculo "+".
  const dayN = (new Date().getDay() + 6) % 7 + 1;
  await js(`(() => { const l = document.querySelector('.day:nth-child(${dayN}) .day-list'); l.scrollTop = 99999; return true; })()`);
  await wait(600);
  const fabGeo = await js(`(() => { const f = document.getElementById('new').getBoundingClientRect(); const cs = document.querySelectorAll('.day:nth-child(${dayN}) .task'); const last = cs[cs.length - 1];
    const c = last.querySelector('[data-done]').getBoundingClientRect(); const card = last.getBoundingClientRect();
    return { fabTop: f.top, fabW: f.width, mini: document.getElementById('new').classList.contains('is-mini'), checkBottom: c.bottom, cardBottom: card.bottom }; })()`);
  check(fabGeo.cardBottom <= fabGeo.fabTop - 8, `${tag}: la última tarjeta sube entera por encima del botón flotante (${Math.round(fabGeo.cardBottom)} < ${Math.round(fabGeo.fabTop)})`);
  check(fabGeo.mini && fabGeo.fabW <= 60, `${tag}: al bajar, el botón flotante se achica a un círculo (${Math.round(fabGeo.fabW)} px)`);
  await snap(`mobile-day-bottom-${tag}.png`);
  await js(`(() => { document.querySelector('.day:nth-child(${dayN}) .day-list').scrollTop = 0; return true; })()`);
  await wait(500);
  check(!(await js(`document.getElementById('new').classList.contains('is-mini')`)), `${tag}: arriba de todo vuelve a decir «Nueva tarea»`);

  // Hoja: ver y editar.
  await js(`window.__tf.openSeed(); true`);
  await wait(500);
  await audit(js, `${tag} hoja ver`);
  await snap(`mobile-sheet-view-${tag}.png`);
  await js(`window.__tf.editSeed(); true`);
  await wait(400);
  await audit(js, `${tag} hoja editar`);
  await snap(`mobile-sheet-edit-${tag}.png`);
  await js(`window.__tf.scrollDrawer(); true`);
  await snap(`mobile-sheet-edit-bottom-${tag}.png`);
  await js(`document.querySelector('[data-act="ask-delete"]').click(); true`);
  await wait(300);
  await audit(js, `${tag} confirmar borrar`);
  await snap(`mobile-confirm-${tag}.png`);
  // Botón atrás: primero la confirmación, después la hoja.
  await js(`window.__mock.fire('App', 'backButton', {}); true`);
  await wait(200);
  check(await js(`!document.querySelector('.confirm') && document.getElementById('drawer').classList.contains('open')`), `${tag}: atrás cierra primero la confirmación`);
  await js(`window.__mock.fire('App', 'backButton', {}); true`);
  await wait(400);
  check(await js(`!document.getElementById('drawer').classList.contains('open')`), `${tag}: atrás cierra la hoja`);

  // Nueva tarea con el botón flotante (toque real) en el día elegido.
  const fab = await P.center('#new');
  await P.tap(fab[0], fab[1]);
  await wait(400);
  check(await js(`document.getElementById('f-date') && document.getElementById('f-date').value === window.__tf.selectedDay()`), `${tag}: el botón flotante crea en el día elegido`);
  await snap(`mobile-new-${tag}.png`);
  // Arrastrar la hoja hacia abajo la cierra.
  const grip = await P.center('.drawer .sheet-grip');
  await P.swipe(grip[0], grip[1] + 2, grip[0], grip[1] + 260, 12, 300);
  await wait(500);
  check(await js(`!document.getElementById('drawer').classList.contains('open')`), `${tag}: arrastrar la manija hacia abajo cierra la hoja`);

  // Hora opcional: una tarea nueva sin hora se guarda, va primera en el día y no tiene aviso.
  await P.tap(fab[0], fab[1]);
  await wait(400);
  check(await js(`document.getElementById('f-time').value === '' && document.getElementById('f-rem').disabled && document.getElementById('f-rem').value === '' && !document.getElementById('h-rem').hidden`),
    `${tag}: tarea nueva sin hora, con el aviso apagado y la pista «Poné una hora…»`);
  await js(`(() => { const t = document.getElementById('f-time'); t.value = '09:30'; t.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
  check(await js(`!document.getElementById('f-rem').disabled && document.getElementById('f-rem').value === '15' && document.getElementById('h-rem').hidden`), `${tag}: al poner hora vuelve el aviso (15 min antes)`);
  await js(`(() => { const t = document.getElementById('f-time'); t.value = ''; t.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
  check(await js(`document.getElementById('f-rem').disabled && document.getElementById('f-rem').value === ''`), `${tag}: al borrar la hora se apaga el aviso`);
  await audit(js, `${tag} nueva sin hora`);
  await js(`(() => { document.getElementById('f-title').value = 'Tejer un ratito ${tag}'; document.querySelector('#drawer form').requestSubmit(); return true; })()`);
  await wait(700);
  const noTime = await js(`(() => { const d = window.__tf.selectedDay(); const t = window.__tf.tasks().find((x) => x.title === 'Tejer un ratito ${tag}');
    const first = document.querySelector('section[aria-labelledby="dh-' + d + '"] .task .t-title');
    return { saved: !!t, time: t && t.time, rem: t && t.reminderMinutes, first: first && first.dataset.title,
      label: first && first.closest('.task').querySelector('.t-time').textContent }; })()`);
  check(noTime.saved && noTime.time === '' && noTime.rem === null, `${tag}: se guarda sin hora y sin aviso (${JSON.stringify(noTime)})`);
  check(noTime.first === `Tejer un ratito ${tag}` && noTime.label === 'Sin hora', `${tag}: va primera en el día y dice «Sin hora»`);
  await snap(`mobile-sin-hora-${tag}.png`);

  // Ícono: sin elegir, la tarea guarda el que vino al azar y la tarjeta lo muestra.
  const rnd = await js(`(() => { const t = window.__tf.tasks().find((x) => x.title === 'Tejer un ratito ${tag}');
    const card = [...document.querySelectorAll('.task')].find((c) => c.querySelector('.t-title').dataset.title === t.title);
    return { icon: t.icon, ok: !!window.TaskIcons.iconSvg(t.icon), shown: !!card.querySelector('.stk-wrap svg[data-ticon="' + t.icon + '"]') }; })()`);
  check(rnd.ok && rnd.shown, `${tag}: sin elegir ícono se guarda uno al azar y se ve en la tarjeta (${rnd.icon})`);
  // Elegir uno: «Elegir» abre los 100 por categoría; tocar el gatito lo elige y cierra la lista.
  await P.tap(fab[0], fab[1]);
  await wait(400);
  const pre = await js(`(() => ({ svg: !!document.querySelector('#icon-now svg.ticon'), name: document.getElementById('icon-name').textContent,
    hidden: document.getElementById('icon-grid').hidden }))()`);
  check(pre.svg && pre.name && pre.name !== 'El de su color' && pre.hidden, `${tag}: tarea nueva con un ícono ya elegido (${pre.name})`);
  await js(`document.querySelector('[data-act="icon-toggle"]').scrollIntoView({ block: 'center' }); true`);
  await wait(300);
  const elegir = await P.center('[data-act="icon-toggle"]');
  await P.tap(elegir[0], elegir[1]);
  await wait(400);
  const grid = await js(`(() => ({ open: !document.getElementById('icon-grid').hidden, n: document.querySelectorAll('#icon-grid input[name="icon"]').length,
    cats: [...document.querySelectorAll('#icon-grid .icon-cat')].map((p) => p.textContent).join(','), checked: (document.querySelector('#icon-grid input:checked') || {}).value }))()`);
  check(grid.open && grid.n === 100 && grid.cats === 'Frutas,Flores,Plantas,Animalitos,Cositas', `${tag}: «Elegir» muestra los 100 íconos por categoría (${grid.n}: ${grid.cats})`);
  check(!!grid.checked, `${tag}: en la lista está marcado el ícono que vino elegido`);
  await audit(js, `${tag} elegir ícono`);
  await snap(`mobile-iconos-${tag}.png`);
  await js(`document.querySelector('#icon-grid input[value="gatito"]').closest('.icon-opt').scrollIntoView({ block: 'center' }); true`);
  await wait(300);
  const gato = await P.center('.icon-opt:has(input[value="gatito"])');
  await P.tap(gato[0], gato[1]);
  await wait(400);
  check(await js(`document.getElementById('icon-grid').hidden && document.getElementById('icon-name').textContent === 'Gatito'`), `${tag}: tocar el gatito lo elige y cierra la lista`);
  await js(`(() => { document.getElementById('f-title').value = 'Darle de comer al gato ${tag}'; document.querySelector('#drawer form').requestSubmit(); return true; })()`);
  await wait(700);
  const cat = await js(`(() => { const t = window.__tf.tasks().find((x) => x.title === 'Darle de comer al gato ${tag}');
    const card = [...document.querySelectorAll('.task')].find((c) => c.querySelector('.t-title').dataset.title === t.title);
    return { icon: t.icon, shown: !!card && !!card.querySelector('.stk-wrap svg[data-ticon="gatito"]') }; })()`);
  check(cat.icon === 'gatito' && cat.shown, `${tag}: la tarea guarda el gatito y la tarjeta lo muestra (${JSON.stringify(cat)})`);
  await snap(`mobile-icono-gatito-${tag}.png`);

  // Deslizar con el dedo: al día siguiente. Se parte del miércoles de esta semana (si hoy es
  // domingo, deslizar desde hoy ya cambiaría de semana y el resto de la prueba no tendría sentido).
  const wed = Occ.toISO(Occ.addDays(Occ.mondayOf(new Date()), 2));
  await js(`window.__tf.showDay('${wed}'); true`);
  await wait(700);
  const idx0 = await js(`window.__tf.selectedDay()`);
  const yMid = Math.round(h * 0.6);
  await P.swipe(Math.round(w * 0.85), yMid, Math.round(w * 0.12), yMid);
  await wait(900);
  const idx1 = await js(`window.__tf.selectedDay()`);
  check(idx0 === wed && idx1 === Occ.toISO(Occ.addDays(Occ.fromISO(wed), 1)), `${tag}: deslizar a la izquierda pasa al día siguiente (${idx0} → ${idx1})`);
  // Al domingo y un deslizamiento más: semana siguiente (lunes).
  const sunday = Occ.toISO(Occ.addDays(Occ.mondayOf(new Date()), 6));
  // (espera a que termine el "imán" del deslizamiento anterior antes de saltar al domingo)
  for (let i = 0; i < 10; i++) {
    await js(`window.__tf.showDay('${sunday}'); true`);
    await wait(400);
    if (await js(`(() => { const b = document.getElementById('board'); return b.scrollLeft >= b.scrollWidth - b.clientWidth - 2; })()`)) break;
  }
  const rangeBefore = await js(`document.getElementById('range').textContent`);
  await wait(300); // (que se asiente el "imán" del deslizamiento antes de volver a deslizar)
  await P.swipe(Math.round(w * 0.85), yMid, Math.round(w * 0.1), yMid, 10, 200);
  await wait(900);
  const nextMon = Occ.toISO(Occ.addDays(Occ.mondayOf(new Date()), 7));
  check(await js(`window.__tf.selectedDay()`) === nextMon && await js(`document.getElementById('range').textContent`) !== rangeBefore, `${tag}: deslizar desde el domingo pasa al lunes de la semana siguiente`);
  // Vuelta: deslizar a la derecha desde el lunes -> domingo de la semana anterior.
  await P.swipe(Math.round(w * 0.12), yMid, Math.round(w * 0.9), yMid, 10, 200);
  await wait(900);
  check(await js(`window.__tf.selectedDay()`) === sunday, `${tag}: deslizar desde el lunes vuelve al domingo anterior`);
  // Tocar un día de la tira.
  const todayBtn = await P.center(`.ds-day[data-day="${today}"]`);
  await P.tap(todayBtn[0], todayBtn[1]);
  await wait(800);
  check(await js(`window.__tf.selectedDay()`) === today, `${tag}: tocar un día de la tira lo muestra`);

  // Día vacío: sandía dormida (y se despierta con un toque).
  const empty = await js(`(() => { const s = [...document.querySelectorAll('.day')].find((d) => d.querySelector('[data-sleepy]')); return s ? s.querySelector('[data-sleepy]').dataset.sleepy : null; })()`);
  if (empty) {
    await js(`window.__tf.showDay('${empty}'); true`);
    await audit(js, `${tag} día vacío`);
    await snap(`mobile-empty-${tag}.png`);
    const woke = await js(`window.__tf.wakeSleepy()`);
    await wait(1500);
    check(woke && (await js(`window.__tf.eggState()`)).away.includes(empty), `${tag}: la sandía dormida se despierta con un toque`);
    await snap(`mobile-empty-awake-${tag}.png`);
    await js(`window.__tf.endEggs(); true`);
    await js(`window.__tf.showDay('${today}'); true`);
  } else fail(`${tag}: no hay día vacío para la sandía dormida`);

  // Tildar hecha con un toque: vibración cortita.
  const chk = await P.center(`.day:nth-child(${(new Date().getDay() + 6) % 7 + 1}) [data-done]`);
  await P.tap(chk[0], chk[1]);
  await wait(500);
  check((await js(`window.__mock.haptics.length`)) > 0, `${tag}: vibración al completar`);

  // Los diez temas: colores, barras del sistema y revisión de cada pantalla.
  for (const t of Themes.LIST) {
    await js(`window.__tf.setTheme('${t.id}'); true`);
    await wait(350);
    const bg = await js(`getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().toUpperCase()`);
    check(bg === t.colors.bg.toUpperCase(), `${tag}: tema ${t.id} pinta el fondo ${t.colors.bg} (${bg})`);
    check(await js(`document.querySelector('#logo [data-logo]').dataset.logo === '${t.id}'`), `${tag}: tema ${t.id} tiene su propio dibujito arriba`);
    const bar = await js(`window.__mock.bars[window.__mock.bars.length - 1]`);
    check(bar && bar.color === t.colors.bg && bar.dark === t.dark, `${tag}: tema ${t.id}: barras del sistema ${JSON.stringify(bar)}`);
    await audit(js, `${tag} tema ${t.id}`);
    await snap(`mobile-theme-${t.id}-${tag}.png`);
  }
  await js(`window.__tf.openSeed(); true`);
  await wait(500);
  await snap(`mobile-sheet-view-noche-${tag}.png`);
  await js(`window.__tf.closeDrawer(); window.__tf.setTheme('sandia'); true`);
  await wait(400);

  // Hoja de Ajustes (tuerquita): temas, sonidos, Secretitos y actualizaciones.
  check(await js(`!document.getElementById('theme') && !document.getElementById('sound') && !!document.querySelector('#settings svg') && !!document.getElementById('notif')`),
    `${tag}: el encabezado tiene la tuerquita y la campanita (sin paleta ni parlante)`);
  const gear = await P.center('#settings');
  await P.tap(gear[0], gear[1]);
  await wait(500);
  check(await js(`window.TF.sheetMode() === 'settings' && document.getElementById('drawer-title').textContent === 'Ajustes' && document.querySelectorAll('.theme-opt').length === 10`), `${tag}: la tuerquita abre «Ajustes» con los 10 temas`);
  check(await js(`[...document.querySelectorAll('.set-section > h3')].map((h) => h.textContent).join('|') === 'Tema|Sonidos|Secretitos|Actualizaciones'`), `${tag}: secciones Tema, Sonidos, Secretitos y Actualizaciones`);
  await audit(js, `${tag} ajustes`);
  await snap(`mobile-settings-${tag}.png`);
  await js(`document.querySelector('.theme-opt[data-theme-id="durazno"]').scrollIntoView(); true`);
  await wait(300);
  const dz = await P.center('.theme-opt[data-theme-id="durazno"]');
  await P.tap(dz[0], dz[1]);
  await wait(500);
  check(await js(`document.documentElement.dataset.theme === 'durazno' && document.querySelector('.theme-opt[data-theme-id="durazno"]').getAttribute('aria-pressed') === 'true' && window.TF.sheetMode() === 'settings'`), `${tag}: tocar «Durazno» aplica el tema sin cerrar Ajustes`);
  await js(`window.__tf.setTheme('sandia'); true`);
  await wait(300);
  // Sonidos: el interruptor silencia y vuelve a activar.
  await js(`document.getElementById('set-sound').scrollIntoView({ block: 'center' }); true`);
  await wait(300);
  const sw = await P.center('#set-sound');
  await P.tap(sw[0], sw[1]);
  await wait(400);
  check(await js(`window.TF.settings().soundsOn === false && document.getElementById('set-sound').checked === false`), `${tag}: el interruptor silencia los sonidos`);
  await P.tap(sw[0], sw[1]);
  await wait(400);
  check(await js(`window.TF.settings().soundsOn === true && document.getElementById('set-sound').checked === true`), `${tag}: y los vuelve a activar`);
  // Secretitos: lo descubierto se lee; lo demás está borroso y sin el texto verdadero.
  const sec = await js(`(() => { const found = window.TF.settings().found || []; const items = [...document.querySelectorAll('.secret')];
    const locked = items.filter((i) => i.classList.contains('is-locked'));
    const leak = locked.some((i) => /corazón|mami|cumple|madre|11:11|dormida/i.test(i.textContent));
    return { n: found.length, items: items.length, locked: locked.length, leak, count: document.getElementById('secret-count').textContent,
      readable: items.filter((i) => !i.classList.contains('is-locked')).map((i) => i.dataset.secret).sort().join(','), found: found.slice().sort().join(',') }; })()`);
  check(sec.items === 6 && sec.locked === 6 - sec.n && !sec.leak && sec.count === `Descubriste ${sec.n} de 6` && sec.readable === sec.found,
    `${tag}: Secretitos: ${sec.count}, ${sec.locked} borrosos sin texto real, se leen los descubiertos (${sec.readable})`);
  await js(`document.querySelector('.secret-list').scrollIntoView(); true`);
  await wait(300);
  await audit(js, `${tag} secretitos`);
  await snap(`mobile-secretitos-${tag}.png`);
  // Actualizaciones: versión, y los estados con la release de mentira.
  check(await js(`document.getElementById('upd-version').textContent === 'Versión ' + window.__mock.version`), `${tag}: muestra la versión instalada`);
  const upd = async (mode, extra = '') => {
    await js(`window.__mock.update.mode = '${mode}'; ${extra} document.getElementById('upd-check').scrollIntoView({ block: 'center' }); true`);
    await wait(250);
    const b = await P.center('#upd-check');
    await P.tap(b[0], b[1]);
  };
  await upd('none');
  await wait(150);
  check(await js(`document.getElementById('upd-check').textContent.includes('Buscando…') && document.getElementById('upd-check').disabled`), `${tag}: mientras busca dice «Buscando…»`);
  await wait(900);
  check(await js(`document.getElementById('upd-status').textContent === 'Ya tenés la última versión 🍉'`), `${tag}: sin novedades dice «Ya tenés la última versión 🍉»`);
  await upd('offline');
  await wait(1000);
  check(await js(`document.getElementById('upd-status').textContent === 'No hay conexión' && document.getElementById('upd-check').textContent.includes('Reintentar')`), `${tag}: sin internet dice «No hay conexión» y ofrece «Reintentar»`);
  await upd('hang');
  await wait(2300);
  check(await js(`document.getElementById('upd-status').textContent === 'No hay conexión' && !document.getElementById('upd-check').disabled`), `${tag}: si GitHub no contesta, corta y dice «No hay conexión» (no queda buscando)`);
  await upd('error');
  await wait(1000);
  check(await js(`document.getElementById('upd-status').textContent === 'No se pudo comprobar' && document.getElementById('upd-check').textContent.includes('Reintentar')`), `${tag}: si GitHub falla dice «No se pudo comprobar»`);
  // Hay versión nueva pero Android todavía no deja instalar: se explica y se abre el ajuste.
  await upd('new', `window.__mock.update.canInstall = false;`);
  await wait(1000);
  check(await js(`document.getElementById('upd-status').textContent === 'Hay una versión nueva (9.9.9)' && !!document.getElementById('upd-allow') && document.querySelector('.upd-perm').textContent.includes('Para instalar la actualización, permití «Instalar apps» para Agendita Dulce.')`),
    `${tag}: versión nueva sin permiso: lo explica y muestra el botón`);
  await audit(js, `${tag} actualización permiso`);
  await js(`document.getElementById('upd-allow').scrollIntoView({ block: 'center' }); true`);
  await wait(300);
  const al = await P.center('#upd-allow');
  await P.tap(al[0], al[1]);
  await wait(300);
  check(await js(`window.__mock.update.openedSettings === 1`), `${tag}: «Permitir» abre el ajuste de Android`);
  // Vuelve sin haberlo permitido: sigue el mismo aviso, sin colgarse.
  await js(`window.__tf.updResume(); true`);
  await wait(400);
  check(await js(`!!document.getElementById('upd-allow') && window.__mock.update.downloads.length === 0`), `${tag}: si vuelve sin permitirlo, el aviso sigue`);
  // Lo permite y vuelve: baja con barra de progreso y abre el instalador.
  await js(`window.__mock.update.canInstall = true; window.__tf.updResume(); true`);
  await wait(450);
  check(await js(`document.getElementById('upd-status').textContent === 'Bajando la actualización…' && !document.querySelector('.upd-bar').hidden`), `${tag}: baja la actualización con barra de progreso`);
  await snap(`mobile-update-${tag}.png`);
  await wait(1200);
  check(await js(`window.__mock.update.downloads.length === 1 && window.__mock.update.downloads[0].name === 'AgenditaDulce-9.9.9.apk' && window.__mock.update.installed[0] === '/data/cache/updates/AgenditaDulce-9.9.9.apk'`),
    `${tag}: al terminar abre el instalador con el APK nuevo`);
  await js(`window.__mock.update.mode = 'none'; window.__mock.update.downloads = []; window.__mock.update.installed = []; window.__mock.update.openedSettings = 0; true`);
  await js(`window.__mock.fire('App', 'backButton', {}); true`);
  await wait(400);
  check(await js(`!document.getElementById('drawer').classList.contains('open')`), `${tag}: atrás cierra Ajustes`);

  // Las sorpresas del logo andan con cualquier dibujito: se prueban con el de limonada.
  await js(`window.__tf.setTheme('limonada'); true`);
  await wait(400);
  check(await js(`document.querySelector('#logo [data-logo]').dataset.logo === 'limonada'`), `${tag}: con Limonada, el dibujito es el vaso de limonada`);
    // Sorpresas: corazón de tajaditas y florcitas (7 toques en el logo).
  const logo = await P.center('#logo');
  for (let i = 0; i < 7; i++) { await P.tap(logo[0], logo[1]); }
  await wait(4200);
  const heart = await js(`window.__tf.eggState()`);
  check(await js(`document.querySelector('.egg-love').textContent.includes('Te amo, mami')`), `${tag}: el corazón dice «Te amo, mami»`);
  check(heart.heart && heart.heartFlies >= 30, `${tag}: 7 toques en el logo arman el corazón`);
  const geo = await js(`(() => { const r = [...document.querySelectorAll('.egg-piece')].map((e) => e.getBoundingClientRect());
    const t = document.querySelector('.egg-love > span').getBoundingClientRect();
    return { x0: Math.min(...r.map((b) => b.left)), x1: Math.max(...r.map((b) => b.right)), tw: t.width, tl: t.left, tr: t.right }; })()`);
  check(geo.x0 >= 0 && geo.x1 <= w && geo.tl > geo.x0 && geo.tr < geo.x1, `${tag}: el corazón y «Te amo, mami» entran en la pantalla`);
  await snap(`mobile-heart-${tag}.png`);
  await js(`window.__tf.endEggs(); true`);
  await wait(300);
  // "mami": mantener apretado el logo 1,5 s (toque real).
  await P.touch('touchStart', [logo]);
  await wait(1700);
  await P.touch('touchEnd', []);
  await wait(900);
  const mami = await js(`window.__tf.eggState()`);
  check(mami.say.includes('Tu hijo te ama muchísimo, mami'), `${tag}: mantener apretado el logo dispara «mami»`);
  check(!mami.heart, `${tag}: el toque largo no cuenta como toque del logo`);
  await snap(`mobile-mami-${tag}.png`);
  await js(`window.__tf.endEggs(); true`);

  // Cumple de mami.
  await js(`window.__tf.setFakeDate('2027-05-13'); true`);
  await wait(1600);
  check((await js(`window.__tf.eggState()`)).banner.includes('¡Feliz cumple, mami!'), `${tag}: el 13/05 sale «¡Feliz cumple, mami!»`);
  await js(`window.__tf.eggBalloon({ freeze: true, x: ${Math.round(w * 0.12)}, y: ${Math.round(h * 0.62)}, color: 'b-pink' }); window.__tf.eggBalloon({ freeze: true, x: ${Math.round(w * 0.75)}, y: ${Math.round(h * 0.5)}, color: 'b-gold' }); true`);
  await audit(js, `${tag} cumple`);
  await snap(`mobile-birthday-${tag}.png`);
  await js(`window.__tf.endEggs(); true`);
  // Día de la Madre (tercer domingo de octubre) y un domingo que no lo es.
  await js(`window.__tf.setFakeDate('2027-10-17'); true`);
  await wait(1600);
  check((await js(`window.__tf.eggState()`)).banner.includes('¡Feliz Día de la Madre, mami!'), `${tag}: el 17/10/2027 es el Día de la Madre`);
  await audit(js, `${tag} Día de la Madre`);
  await snap(`mobile-mothers-${tag}.png`);
  await js(`window.__tf.endEggs(); window.__tf.setFakeDate('2027-10-10'); true`);
  await wait(600);
  check((await js(`window.__tf.eggState()`)).banner === '', `${tag}: el 10/10/2027 no es especial`);
  await js(`window.__tf.setFakeDate(null); true`);
  await wait(300);
  // Abejita del deseo (11:11).
  await js(`window.__tf.eggWish(); true`);
  await wait(4200);
  await snap(`mobile-1111-${tag}.png`);
  await js(`window.__tf.endEggs(); true`);
  // Secretitos: cada sorpresa que se vio quedó anotada (sandía dormida, corazón, mami, cumple,
  // Día de la Madre y 11:11).
  await wait(300);
  const found = await js(`(window.TF.settings().found || []).slice().sort().join(',')`);
  check(found === 'corazon,cumple,deseo,madre,mami,sandia', `${tag}: las 6 sorpresas quedaron descubiertas (${found})`);
  await js(`document.getElementById('settings').click(); true`);
  await wait(500);
  check(await js(`document.getElementById('secret-count').textContent === 'Descubriste 6 de 6' && !document.querySelector('.secret.is-locked')`), `${tag}: Secretitos: «Descubriste 6 de 6», todos se leen`);
  await js(`document.querySelector('.secret-list').scrollIntoView(); true`);
  await wait(300);
  await snap(`mobile-secretitos-todos-${tag}.png`);
  await js(`window.__tf.closeDrawer(); true`);
  P.win.hide(); // (destruirla rompe la carga de la ventana siguiente en Electron)
}

/** Permiso de alarmas exactas (Android 12+): se explica y «Abrir ajustes» abre el ajuste. */
async function permissions(w, h, tag) {
  const P = await makeWin(w, h, { exact: 'denied' });
  const { js, snap } = P;
  await wait(800);
  check(await js(`window.TF.sheetMode() === 'exact'`), `${tag}: explica el permiso de alarmas exactas`);
  await audit(js, `${tag} alarmas exactas`);
  await snap(`mobile-exact-${tag}.png`);
  await js(`document.querySelector('[data-exact="open"]').click(); true`);
  await wait(400);
  check(await js(`window.__mock.openedExact === true`), `${tag}: «Abrir ajustes» abre el ajuste de Android`);
  P.win.hide();
}

app.whenReady().then(async () => {
  try {
    await phone(390, 844, '390');
    await phone(360, 740, '360');
    await permissions(390, 844, '390');
  } catch (e) { errors.push(e.stack || e.message); }
  console.log(errors.length ? `MOBILE ERRORS ${errors.length}\n${errors.join('\n')}` : 'MOBILE OK');
  app.exit(errors.length ? 1 : 0);
});
