/* Agendita Dulce — interfaz (JS sin frameworks). */
(function () {
  'use strict';
  const { icons, melonSlice, flower, petal, leaf, bee, stickerFor, sleepy, heartSticker, sparkle, HEART_D, logoFor } = window.Icons;
  const Occ = window.Occ;
  const Tasks = window.Tasks;
  const api = window.api;
  const Fx = window.Fx;
  const TaskIcons = window.TaskIcons;
  /** El dibujo de una tarea: su ícono elegido o, en tareas de antes, el sticker de su color. */
  const taskArt = (task) => TaskIcons.iconSvg(task.icon) || stickerFor(task.color);

  // ---------- Utilidades ----------
  const $ = (sel, root = document) => root.querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  /** Escapa y agrega guiones opcionales (&shy;) en palabras largas, cortando por sílabas
      (regla simple del castellano), para que en columnas angostas no se corten a la mitad
      de cualquier letra ("Agradecerl-e"). Solo para mostrar; el texto guardado no cambia. */
  const VOW = /[aeiouáéíóúü]/i;
  const INSEP = /^(bl|br|cl|cr|dr|fl|fr|gl|gr|kl|kr|pl|pr|tr|ch|ll|rr|tl)$/i;
  function hyphenWord(w) {
    if (w.length < 9) return esc(w);
    const cuts = [];
    let i = 0;
    while (i < w.length) {
      if (!VOW.test(w[i])) { i++; continue; }
      let j = i + 1;
      while (j < w.length && !VOW.test(w[j]) && /\p{L}/u.test(w[j])) j++;
      const n = j - i - 1; // consonantes entre dos vocales
      if (j < w.length && VOW.test(w[j]) && n >= 1) {
        let at = i + 1;
        if (n === 2) at = INSEP.test(w.slice(i + 1, i + 3)) ? i + 1 : i + 2;
        else if (n === 3) at = INSEP.test(w.slice(i + 2, i + 4)) ? i + 2 : i + 3;
        else if (n >= 4) at = i + 3;
        if (at >= 3 && w.length - at >= 3) cuts.push(at);
      }
      i = j;
    }
    let out = '';
    let prev = 0;
    for (const c of cuts) { out += `${esc(w.slice(prev, c))}&shy;`; prev = c; }
    return out + esc(w.slice(prev));
  }
  /** Guiones solo donde hacen falta: una palabra que sola no entra en el ancho del título.
      Si entra, pasa entera a la línea siguiente (así no aparece "lo-mito" sin necesidad). */
  const measureCtx = document.createElement('canvas').getContext('2d');
  function fitTitles(root = elBoard) {
    root.querySelectorAll('.t-title[data-title]').forEach((el) => {
      const avail = el.clientWidth;
      if (!avail) return;
      measureCtx.font = getComputedStyle(el).font;
      const html = el.dataset.title.split(/(\s+)/).map((w) => (
        /\s/.test(w) || w.length < 9 || measureCtx.measureText(w).width <= avail ? esc(w) : hyphenWord(w)
      )).join('');
      if (el.dataset.fit !== html) { el.dataset.fit = html; el.innerHTML = html; }
    });
  }
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const uid = () => {
    const a = new Uint8Array(6);
    crypto.getRandomValues(a);
    return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
  };

  const LOCALE = 'es-AR';
  const fmtTime = new Intl.DateTimeFormat(LOCALE, { hour: 'numeric', minute: '2-digit', hour12: true });
  const fmtWeekday = new Intl.DateTimeFormat(LOCALE, { weekday: 'long' });
  const fmtDayMonth = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long' });
  const fmtMonth = new Intl.DateTimeFormat(LOCALE, { month: 'long' });
  const fmtLong = new Intl.DateTimeFormat(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' });

  const timeLabel = (hhmm) => {
    if (!hhmm) return 'Sin hora';
    const [h, m] = hhmm.split(':').map(Number);
    return fmtTime.format(new Date(2000, 0, 1, h, m));
  };
  const weekdayName = (d) => cap(fmtWeekday.format(d));

  function rangeLabel(mon) {
    const sun = Occ.addDays(mon, 6);
    const thisYear = new Date().getFullYear();
    const yr = (d) => (d.getFullYear() !== thisYear ? ` de ${d.getFullYear()}` : '');
    if (mon.getMonth() === sun.getMonth()) return `${mon.getDate()} – ${sun.getDate()} de ${fmtMonth.format(sun)}${yr(sun)}`;
    if (mon.getFullYear() === sun.getFullYear()) return `${fmtDayMonth.format(mon)} – ${fmtDayMonth.format(sun)}${yr(sun)}`;
    return `${fmtDayMonth.format(mon)}${yr(mon)} – ${fmtDayMonth.format(sun)}${yr(sun)}`;
  }

  const COLORS = [
    ['rosa', 'Rosa'], ['lavanda', 'Lavanda'], ['menta', 'Menta'],
    ['manteca', 'Manteca'], ['cielo', 'Cielo'], ['durazno', 'Durazno'],
  ];
  const REMINDERS = [
    ['', 'Sin aviso'], ['0', 'A la hora'], ['5', '5 minutos antes'], ['10', '10 minutos antes'],
    ['15', '15 minutos antes'], ['30', '30 minutos antes'], ['60', '1 hora antes'],
  ];
  const reminderText = (m) => (m === 0 ? 'Aviso a la hora' : m === 60 ? 'Aviso 1 hora antes' : `Aviso ${m} min antes`);

  // ---------- Estado ----------
  let state = { tasks: [], settings: {} };
  let weekStart = Occ.mondayOf(new Date());
  let todayISO = Occ.toISO(new Date());
  // Celular (pantalla angosta): se ve un día a la vez, el elegido en la tira de días.
  let selectedISO = todayISO;
  const compactMq = window.matchMedia('(max-width: 899px)');
  const compact = () => compactMq.matches;
  /** Manija de la hoja que sube desde abajo (solo se ve en el celular). */
  const GRIP = '<div class="sheet-grip" aria-hidden="true"><span></span></div>';
  /** Vibración cortita al tildar o completar (Android), si los sonidos están activados. */
  const haptic = (kind = 'light') => {
    if (typeof api.haptic === 'function' && state.settings.soundsOn !== false) api.haptic(kind);
  };
  const drawer = { open: false, mode: null, taskId: null, date: null, trigger: null, triggerKey: null, draft: null };

  const elBoard = $('#board');
  const elDrawer = $('#drawer');
  const elScrim = $('#scrim');
  const elApp = $('#app');

  // ---------- Tema ----------
  // 10 temas (src/shared/themes.js). Se eligen en la hoja de Ajustes (tuerquita).
  function applyTheme() {
    const t = window.Themes.get(state.settings.theme);
    document.documentElement.setAttribute('data-theme', t.id);
    // El dibujito de arriba a la izquierda es el del tema (solo se cambia si es otro).
    const logo = $('#logo');
    const cur = logo.querySelector('[data-logo]');
    if (!cur || cur.dataset.logo !== t.id) logo.innerHTML = logoFor(t.id);
    if (drawer.open && drawer.mode === 'settings') {
      elDrawer.querySelectorAll('.theme-opt').forEach((o) => o.setAttribute('aria-pressed', String(o.dataset.themeId === t.id)));
    }
  }

  function themesListHtml() {
    const cur = window.Themes.get(state.settings.theme).id;
    return window.Themes.LIST.map((t) => `<li><button type="button" class="theme-opt" data-theme-id="${t.id}" aria-pressed="${t.id === cur}">
          <span class="theme-swatch sw-${t.id}" aria-hidden="true"><i></i><i></i><i></i></span>
          <span class="theme-text"><strong>${esc(t.name)}</strong><span>${esc(t.desc)}</span></span>
          <span class="theme-check" aria-hidden="true">${icons.check}</span>
        </button></li>`).join('');
  }

  // ---------- Ajustes (tuerquita) ----------
  // Tema, Sonidos, Secretitos (las sorpresas descubiertas) y Actualizaciones (GitHub Releases).
  /** Secretitos: nombre, cómo se descubre y su dibujito. Solo se muestran una vez descubiertos. */
  const SECRET_INFO = {
    corazon: { name: 'Corazón de flores', how: 'Tocá 7 veces seguidas el dibujito de arriba.', art: () => heartSticker() },
    mami: { name: 'Mami', how: 'Mantené apretado el dibujito de arriba.', art: () => petal() },
    cumple: { name: 'Cumpleaños', how: 'Llega solito el 13 de mayo.', art: () => sparkle() },
    madre: { name: 'Día de la Madre', how: 'Llega solito el tercer domingo de octubre.', art: () => flower() },
    deseo: { name: '11:11', how: 'Mirá la agendita a las 11:11.', art: () => bee() },
    sandia: { name: 'Sandía dormida', how: 'Tocá la sandía de un día sin tareas.', art: () => melonSlice() },
  };

  function secretsHtml() {
    const found = Array.isArray(state.settings.found) ? state.settings.found : [];
    const items = Tasks.SECRETS.map((id) => {
      if (!found.includes(id)) {
        // Sin descubrir: texto de relleno borroso (el de verdad no está en la página).
        return `<li class="secret is-locked" data-secret="${id}">
            <span class="secret-art" aria-hidden="true">${sparkle()}</span>
            <span class="secret-text" aria-hidden="true"><strong>Secretito escondido</strong><span>Seguí usando la agendita</span></span>
            <span class="sr-only">Secretito sin descubrir</span>
          </li>`;
      }
      const it = SECRET_INFO[id];
      return `<li class="secret" data-secret="${id}">
          <span class="secret-art" aria-hidden="true">${it.art()}</span>
          <span class="secret-text"><strong>${esc(it.name)}</strong><span>${esc(it.how)}</span></span>
        </li>`;
    }).join('');
    return `<p class="secret-count" id="secret-count">Descubriste ${found.filter((x) => Tasks.SECRETS.includes(x)).length} de ${Tasks.SECRETS.length}</p>
      <ul class="secret-list">${items}</ul>`;
  }

  /** Estado del botón de actualizaciones (vive mientras la app está abierta). */
  const upd = { state: 'idle', info: null, pct: 0 };
  let appVersion = '';
  const UPD_TEXT = {
    idle: '', checking: '', latest: 'Ya tenés la última versión 🍉', offline: 'No hay conexión', error: 'No se pudo comprobar',
    perm: '', downloading: 'Bajando la actualización…', installing: '', failed: 'No se pudo bajar la actualización',
  };

  function updHtml() {
    const st = upd.state;
    const busy = st === 'checking' || st === 'downloading';
    const retry = st === 'offline' || st === 'error' || st === 'failed';
    const label = st === 'checking' ? 'Buscando…' : retry ? 'Reintentar' : 'Comprobar actualizaciones';
    const isNew = upd.info && (st === 'perm' || st === 'downloading' || st === 'installing');
    const text = isNew && st !== 'downloading' ? `Hay una versión nueva (${upd.info.version})` : UPD_TEXT[st];
    return `<button type="button" class="btn btn-primary btn-block" id="upd-check" ${busy ? 'disabled' : ''}>${icons.repeat}<span>${label}</span></button>
      <p class="upd-status" id="upd-status" role="status">${esc(text)}</p>
      <div class="bar upd-bar" ${st === 'downloading' ? '' : 'hidden'} aria-hidden="true"><i></i></div>
      ${st === 'perm' ? `<div class="upd-perm"><p>Para instalar la actualización, permití «Instalar apps» para Agendita Dulce.</p>
        <button type="button" class="btn btn-secondary btn-block" id="upd-allow">Permitir</button></div>` : ''}
      <p class="hint upd-version" id="upd-version">${appVersion ? `Versión ${esc(appVersion)}` : ''}</p>`;
  }

  function renderUpd() {
    const box = drawer.open && drawer.mode === 'settings' ? $('#upd-box', elDrawer) : null;
    if (!box) return;
    const hadFocus = document.activeElement && box.contains(document.activeElement) ? document.activeElement.id : null;
    box.innerHTML = updHtml();
    const bar = $('.upd-bar i', box);
    if (bar) bar.style.transform = `scaleX(${upd.pct})`;
    if (hadFocus && $(`#${hadFocus}`, box)) $(`#${hadFocus}`, box).focus();
  }

  function settingsHtml() {
    const soundOn = state.settings.soundsOn !== false;
    return `<div class="d-head">
        <span class="d-deco" aria-hidden="true">${flower()}</span>
        <h2 id="drawer-title">Ajustes</h2>
        <button type="button" class="btn-icon" data-act="close" aria-label="Cerrar panel" title="Cerrar (Esc)">${icons.x}</button>
      </div>
      <div class="d-body">
        <section class="set-section" aria-labelledby="set-theme"><h3 id="set-theme">Tema</h3>
          <ul class="theme-list" aria-labelledby="set-theme">${themesListHtml()}</ul></section>
        <section class="set-section" aria-labelledby="set-sounds"><h3 id="set-sounds">Sonidos</h3>
          <label class="switch-row" for="set-sound"><span>Sonidos y vibración<small>Cajita musical al tocar y al completar</small></span>
            <input class="switch" id="set-sound" type="checkbox" role="switch" ${soundOn ? 'checked' : ''}></label></section>
        <section class="set-section" aria-labelledby="set-secrets"><h3 id="set-secrets">Secretitos</h3>
          <div id="secret-box">${secretsHtml()}</div></section>
        <section class="set-section" aria-labelledby="set-updates"><h3 id="set-updates">Actualizaciones</h3>
          <div id="upd-box">${updHtml()}</div></section>
      </div>`;
  }

  function openSettings(trigger) {
    openSheet('settings', settingsHtml(), trigger, '.theme-opt[aria-pressed="true"]');
    renderUpd();
  }

  /** Comprobar -> (permiso) -> bajar -> instalador de Android. */
  async function runUpdate() {
    if (upd.state === 'checking' || upd.state === 'downloading') return;
    // Si ya sabemos que hay una nueva (por ejemplo, volvió del permiso), seguimos desde ahí.
    if (!(upd.info && (upd.state === 'perm' || upd.state === 'failed' || upd.state === 'installing'))) {
      upd.state = 'checking'; upd.info = null; renderUpd();
      let r;
      try { r = await api.checkUpdate(); } catch { r = { state: 'error' }; }
      if (r.state !== 'new') { upd.state = r.state === 'latest' ? 'latest' : r.state === 'offline' ? 'offline' : 'error'; renderUpd(); return; }
      upd.info = r;
    }
    if (!(await api.canInstall())) { upd.state = 'perm'; renderUpd(); return; }
    upd.state = 'downloading'; upd.pct = 0; renderUpd();
    let path;
    try {
      path = await api.downloadUpdate(upd.info, (done, total) => {
        upd.pct = total > 0 ? Math.min(1, done / total) : 0;
        const bar = drawer.open ? $('.upd-bar i', elDrawer) : null;
        if (bar) bar.style.transform = `scaleX(${upd.pct})`;
      });
    } catch {
      upd.state = 'failed'; renderUpd(); return;
    }
    upd.state = 'installing'; renderUpd();
    try { await api.installUpdate(path); } catch { upd.state = 'failed'; renderUpd(); }
  }

  /** Al volver a la app (por ejemplo, del ajuste "Instalar apps"), si faltaba el permiso, se reintenta. */
  async function updResume() {
    if (upd.state !== 'perm') return;
    if (await api.canInstall()) runUpdate();
    else renderUpd();
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') updResume(); });

  function applyNotifToggle() {
    const paused = !!state.settings.notificationsPaused;
    const b = $('#notif');
    b.setAttribute('aria-pressed', String(paused));
    b.setAttribute('aria-label', 'Pausar notificaciones');
    b.title = paused ? 'Notificaciones pausadas. Clic para reanudarlas' : 'Pausar notificaciones';
    b.innerHTML = paused ? icons.bellOff : icons.bell;
    b.dataset.sfx = paused ? 'toggleOn' : 'toggleOff'; // sonido de lo que va a pasar al hacer clic
  }

  function applySoundToggle() {
    const on = state.settings.soundsOn !== false;
    Sounds.setEnabled(on);
    const sw = drawer.open && drawer.mode === 'settings' ? $('#set-sound', elDrawer) : null;
    if (sw) sw.checked = on;
  }
  const sfx = (name) => Sounds.play(name);

  // ---------- Toast ----------
  let toastTimer = null;
  function toast(msg) {
    const t = $('#toast');
    t.innerHTML = `${icons.heart}<span>${esc(msg)}</span>`;
    t.classList.add('show');
    Fx.replay(t, 'bump', 1900);
    sfx('toast');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
  }

  // ---------- Corazones ----------
  const burst = (el) => Fx.hearts(el);
  function pop(el) {
    if (!el || reducedMotion()) return;
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
  }

  // ---------- Tablero ----------
  const findTask = (id) => state.tasks.find((t) => t.id === id);

  /** ¿Están hechas todas las tareas de hoy? (y hay al menos una) */
  function todayAllDone() {
    const list = Occ.tasksOn(state.tasks, todayISO);
    return list.length > 0 && list.every((t) => Occ.occState(t, todayISO).done);
  }
  /** Festejo grande cuando la última tarea de hoy queda hecha. */
  function maybeCelebrate(before, iso) {
    if (iso !== todayISO || before || !todayAllDone()) return false;
    sfx('celebrate');
    Fx.dayParty();
    toast('¡Día completo! Hiciste todo lo de hoy');
    return true;
  }
  const cardEl = (key) => {
    const b = elBoard.querySelector(`[data-key="${CSS.escape(key)}"]`);
    return b ? b.closest('.task') : null;
  };
  const prevBars = new Map(); // progreso anterior de cada tarjeta, para animar la barra

  function taskCard(task, iso) {
    const st = Occ.occState(task, iso);
    const p = Occ.progress(task, iso);
    const key = `${task.id}|${iso}`;
    const time = timeLabel(task.time);
    const bell = task.reminderMinutes !== null && task.reminderMinutes !== undefined;
    const label = `${task.title}, ${time}${p.total ? `, ${p.done} de ${p.total} pasos` : ''}${bell ? ', con aviso' : ''}${task.repeatWeekly ? ', se repite cada semana' : ''}${st.done ? ', hecha' : ''}`;
    const pct = p.total ? Math.round((p.done / p.total) * 100) : 0;
    const meta = [];
    if (p.total) meta.push(`<span class="num">${p.done}/${p.total}</span>`);
    return `<li class="task c-${task.color}${st.done ? ' is-done' : ''}">
      <span class="stk-wrap" aria-hidden="true">${taskArt(task)}</span>
      <button type="button" class="task-open" data-open="${key}" data-key="open:${key}" aria-label="${esc(label)}">
        <span class="t-row1" aria-hidden="true"><span class="t-time">${esc(time)}</span>${st.done ? `<span class="done-heart">${icons.heart}</span>` : ''}</span>
        <span class="t-title" aria-hidden="true" data-title="${esc(task.title)}">${esc(task.title)}</span>
        ${p.total ? `<span class="bar t-bar" aria-hidden="true"><i data-w="${pct}"></i></span>` : ''}
        <span class="t-meta" aria-hidden="true">${meta.join('')}${bell ? icons.bell : ''}${task.repeatWeekly ? icons.repeat : ''}</span>
      </button>
      <button type="button" class="task-check" role="checkbox" aria-checked="${st.done}" data-done="${key}" data-key="done:${key}" aria-label="Hecha: ${esc(task.title)}" title="${st.done ? 'Marcar como pendiente' : 'Marcar como hecha'}">
        <span class="cbox">${icons.check}</span>
      </button>
    </li>`;
  }

  function renderBoard({ enter = false } = {}) {
    const active = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.key : null;
    todayISO = Occ.toISO(new Date());
    $('#range').textContent = rangeLabel(weekStart);
    const wkEnd = Occ.toISO(Occ.addDays(weekStart, 6));
    if (selectedISO < Occ.toISO(weekStart) || selectedISO > wkEnd) {
      selectedISO = todayISO >= Occ.toISO(weekStart) && todayISO <= wkEnd ? todayISO : Occ.toISO(weekStart);
    }
    let html = '';
    for (let i = 0; i < 7; i++) {
      const d = Occ.addDays(weekStart, i);
      const iso = Occ.toISO(d);
      const isToday = iso === todayISO;
      const list = Occ.tasksOn(state.tasks, iso);
      const name = weekdayName(d);
      const full = fmtLong.format(d);
      html += `<section class="day${isToday ? ' is-today' : ''}" aria-labelledby="dh-${iso}">
        <div class="day-head">
          <h2 id="dh-${iso}"><span>${name}</span><span class="dh-date" aria-hidden="true"> ${esc(fmtDayMonth.format(d))}</span><span class="sr-only"> ${d.getDate()}${isToday ? ', hoy' : ''}</span></h2>
          <span class="dnum" aria-hidden="true">${d.getDate()}</span>
        </div>
        ${list.length
          ? `<ul class="day-list">${list.map((t) => taskCard(t, iso)).join('')}</ul>`
          : `<div class="day-list"><div class="empty"><button type="button" class="sleepy-btn" data-sleepy="${iso}" data-sfx="none" aria-label="Despertar a la sandía">${sleepy}</button><span>Nada por hoy</span></div></div>`}
        <button type="button" class="day-add" data-add="${iso}" data-key="add:${iso}" aria-label="Agregar tarea el ${esc(full)}">${icons.plus}<span aria-hidden="true">Agregar</span></button>
      </section>`;
    }
    elBoard.innerHTML = html;
    renderStrip();
    if (compact()) showDay(selectedISO, false);
    fitTitles();
    const seen = new Map();
    elBoard.querySelectorAll('.task').forEach((li) => {
      const key = li.querySelector('[data-open]').dataset.key;
      const i = li.querySelector('.bar > i[data-w]');
      if (!i) return;
      const p = Number(i.dataset.w) / 100;
      Fx.bar(i, p, enter ? null : prevBars.get(key));
      seen.set(key, p);
    });
    prevBars.clear();
    seen.forEach((v, k) => prevBars.set(k, v));
    if (enter) Fx.replay(elBoard, 'enter', 700);
    if (window.Eggs) window.Eggs.afterRender(elBoard); // sandías dormidas que salieron a volar
    if (active) {
      const again = elBoard.querySelector(`[data-key="${CSS.escape(active)}"]`);
      if (again) again.focus();
    }
  }

  // ---------- Celular: tira de días y deslizar entre días ----------
  const SHORT_DAYS = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];
  function renderStrip() {
    const strip = $('#daystrip');
    if (!strip) return;
    let html = '';
    for (let i = 0; i < 7; i++) {
      const d = Occ.addDays(weekStart, i);
      const iso = Occ.toISO(d);
      const list = Occ.tasksOn(state.tasks, iso);
      const allDone = list.length > 0 && list.every((t) => Occ.occState(t, iso).done);
      const dotCls = !list.length ? ' is-none' : allDone ? ' is-done' : '';
      const count = list.length ? `, ${list.length} ${list.length === 1 ? 'tarea' : 'tareas'}${allDone ? ', todo hecho' : ''}` : ', sin tareas';
      const label = `${cap(fmtLong.format(d))}${iso === todayISO ? ', hoy' : ''}${count}`;
      html += `<button type="button" class="ds-day${iso === todayISO ? ' is-today' : ''}" data-day="${iso}" data-sfx="none" aria-pressed="${iso === selectedISO}" aria-label="${esc(label)}"${iso === todayISO ? ' aria-current="date"' : ''}>`
        + `<span class="ds-wd" aria-hidden="true">${SHORT_DAYS[i]}</span><span class="ds-num" aria-hidden="true">${d.getDate()}</span><span class="ds-dot${dotCls}" aria-hidden="true"></span></button>`;
    }
    strip.innerHTML = html;
  }
  function markStrip() {
    document.querySelectorAll('#daystrip [data-day]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.day === selectedISO)));
  }
  const dayIndex = (iso) => Math.round((Occ.fromISO(iso) - weekStart) / 864e5);
  let programmatic = -1e9;
  /** Lleva el tablero (en el celular) al día pedido. */
  function showDay(iso, smooth = true) {
    const idx = dayIndex(iso);
    if (idx < 0 || idx > 6) return;
    selectedISO = iso;
    markStrip();
    const left = idx * elBoard.clientWidth;
    programmatic = performance.now();
    if (smooth && !reducedMotion()) elBoard.scrollTo({ left, behavior: 'smooth' });
    else elBoard.scrollLeft = left;
  }
  let scrollTimer = 0;
  let weekSwipeAt = -1e9; // cuándo se cambió de semana deslizando
  elBoard.addEventListener('scroll', () => {
    if (!compact()) return;
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      const w = elBoard.clientWidth || 1;
      const idx = Math.max(0, Math.min(6, Math.round(elBoard.scrollLeft / w)));
      const iso = Occ.toISO(Occ.addDays(weekStart, idx));
      // Recién cambiada la semana con el dedo: el tablero nuevo puede moverse solo un instante
      // (impulso, imán); manda el día elegido, no donde quedó el desplazamiento.
      if (performance.now() - weekSwipeAt < 1000) { if (iso !== selectedISO) showDay(selectedISO, false); return; }
      if (iso === selectedISO) return;
      selectedISO = iso;
      markStrip();
      $('#new').classList.remove('is-mini'); // otro día: el botón vuelve a decir "Nueva tarea"
      // Deslizado con el dedo: la nota del día (lunes grave → domingo agudo), como los chips.
      if (performance.now() - programmatic > 700) Sounds.play('select', { i: idx });
    }, 90);
  }, { passive: true });
  // Botón flotante: al bajar por la lista del día se achica a un círculo "+" (deja ver las
  // tarjetas de abajo); al subir o volver arriba, muestra de nuevo "Nueva tarea".
  const elNew = $('#new');
  let listTop = 0;
  const setMini = (on) => elNew.classList.toggle('is-mini', !!on);
  elBoard.addEventListener('scroll', (e) => {
    const list = e.target;
    if (!compact() || !list.classList || !list.classList.contains('day-list')) return;
    const y = list.scrollTop;
    if (y < 24) setMini(false);
    else if (y > listTop + 6) setMini(true);
    else if (y < listTop - 6) setMini(false);
    listTop = y;
  }, { capture: true, passive: true });
  $('#daystrip').addEventListener('click', (e) => {
    const b = e.target.closest('[data-day]');
    if (!b) return;
    Sounds.play('select', { i: dayIndex(b.dataset.day) });
    showDay(b.dataset.day);
  });
  /** Cambia de semana en el celular: conserva el día de la semana elegido (o el pedido). */
  function goWeek(delta, pickIdx) {
    const cur = dayIndex(selectedISO);
    weekStart = Occ.addDays(weekStart, delta * 7);
    selectedISO = Occ.toISO(Occ.addDays(weekStart, pickIdx === undefined ? Math.max(0, Math.min(6, cur)) : pickIdx));
    renderBoard({ enter: true });
  }
  // Deslizar más allá del lunes o del domingo cambia de semana.
  let touch = null;
  elBoard.addEventListener('touchstart', (e) => {
    if (!compact() || e.touches.length !== 1) { touch = null; return; }
    const t = e.touches[0];
    touch = { x: t.clientX, y: t.clientY, lx: t.clientX, ly: t.clientY, left: elBoard.scrollLeft };
  }, { passive: true });
  // Último punto visto: si el navegador corta el gesto (touchcancel al empezar a desplazar), igual
  // se sabe cuánto se deslizó.
  elBoard.addEventListener('touchmove', (e) => {
    if (!touch || !e.touches.length) return;
    touch.lx = e.touches[0].clientX;
    touch.ly = e.touches[0].clientY;
  }, { passive: true });
  const endSwipe = (e) => {
    if (!touch || !compact()) return;
    const t = e.changedTouches && e.changedTouches[0];
    const ex = t && e.type === 'touchend' ? t.clientX : touch.lx;
    const ey = t && e.type === 'touchend' ? t.clientY : touch.ly;
    const dx = ex - touch.x;
    const dy = ey - touch.y;
    const maxLeft = elBoard.scrollWidth - elBoard.clientWidth;
    const start = touch;
    touch = null;
    if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    let delta = 0;
    if (dx > 0 && start.left <= 4) delta = -1;
    else if (dx < 0 && start.left >= maxLeft - 4) delta = 1;
    if (!delta) return;
    sfx('page');
    // Se frena el impulso del dedo un momento: si no, el tablero nuevo seguía deslizándose y
    // caía en el martes (o en el sábado) en vez del lunes (o del domingo).
    weekSwipeAt = performance.now();
    elBoard.style.overflowX = 'hidden';
    goWeek(delta, delta > 0 ? 0 : 6);
    setTimeout(() => { elBoard.style.overflowX = ''; showDay(selectedISO, false); }, 450);
  };
  elBoard.addEventListener('touchend', endSwipe, { passive: true });
  elBoard.addEventListener('touchcancel', endSwipe, { passive: true });
  compactMq.addEventListener('change', () => renderBoard());
  window.addEventListener('resize', () => { if (compact()) showDay(selectedISO, false); });

  // ---------- Celular: arrastrar la hoja hacia abajo la cierra ----------
  let drag = null;
  elDrawer.addEventListener('pointerdown', (e) => {
    if (!compact() || !drawer.open || e.button > 0) return;
    if (!e.target.closest('.sheet-grip, .d-head') || e.target.closest('button, input, a')) return;
    drag = { y: e.clientY, dy: 0, t: performance.now(), id: e.pointerId };
    elDrawer.setPointerCapture(e.pointerId);
    elDrawer.classList.add('dragging');
  });
  elDrawer.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag.dy = Math.max(0, e.clientY - drag.y);
    elDrawer.style.transform = `translateY(${drag.dy}px)`;
  });
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { dy, t } = drag;
    drag = null;
    elDrawer.classList.remove('dragging');
    elDrawer.style.transform = '';
    const fast = dy > 40 && dy / Math.max(1, performance.now() - t) > 0.6;
    if (dy > 120 || fast) closeDrawer();
  };
  elDrawer.addEventListener('pointerup', endDrag);
  elDrawer.addEventListener('pointercancel', endDrag);

  elBoard.addEventListener('click', async (e) => {
    const doneBtn = e.target.closest('[data-done]');
    if (doneBtn) {
      const [id, iso] = doneBtn.dataset.done.split('|');
      const task = findTask(id);
      if (!task) return;
      const next = !Occ.occState(task, iso).done;
      const before = todayAllDone();
      sfx(next ? 'done' : 'uncheck');
      haptic(next ? 'medium' : 'light');
      if (next) { Fx.cardDone(doneBtn.closest('.task')); pop(doneBtn.querySelector('.cbox')); }
      setState(await api.setDone(id, iso, next));
      if (next) Fx.replay(cardEl(`done:${id}|${iso}`), 'just-done', 520);
      if (!(next && maybeCelebrate(before, iso))) toast(next ? '¡Listo! Tarea hecha' : 'Tarea pendiente otra vez');
      return;
    }
    const openBtn = e.target.closest('[data-open]');
    if (openBtn) {
      const [id, iso] = openBtn.dataset.open.split('|');
      openView(id, iso, openBtn);
      return;
    }
    const addBtn = e.target.closest('[data-add]');
    if (addBtn) openEdit(null, addBtn.dataset.add, addBtn);
  });

  // ---------- Panel lateral (drawer) ----------
  function setInert(on) {
    elApp.inert = on;
  }

  function showDrawer() {
    if (drawer.open) return;
    drawer.open = true;
    elScrim.hidden = false;
    elDrawer.hidden = false;
    setInert(true);
    void elDrawer.offsetWidth;
    elScrim.classList.add('open');
    elDrawer.classList.add('open');
    sfx('drawerOpen');
    Fx.replay(elDrawer, 'landing', 1100);
  }

  /** quiet: sin el "swoosh" de cierre (guardar y eliminar tocan su propio sonido). */
  function closeDrawer(quiet = false) {
    if (!drawer.open) return;
    drawer.open = false;
    if (quiet !== true) sfx('drawerClose');
    elScrim.classList.remove('open');
    elDrawer.classList.remove('open');
    setInert(false);
    const finish = () => {
      if (drawer.open) return;
      elScrim.hidden = true;
      elDrawer.hidden = true;
      elDrawer.innerHTML = '';
    };
    if (reducedMotion()) finish();
    else setTimeout(finish, 230);
    // Devolver el foco al elemento que abrió el panel.
    let target = drawer.trigger && drawer.trigger.isConnected ? drawer.trigger : null;
    if (!target && drawer.triggerKey) target = document.querySelector(`[data-key="${CSS.escape(drawer.triggerKey)}"]`);
    if (!target) target = $('#new');
    target.focus();
    drawer.mode = null;
  }

  function focusables() {
    return Array.from(elDrawer.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'))
      .filter((el) => !el.disabled && !el.hidden && el.offsetParent !== null);
  }

  elScrim.addEventListener('click', () => closeDrawer());
  document.addEventListener('keydown', (e) => {
    if (!drawer.open) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      const confirmBox = elDrawer.querySelector('.confirm');
      if (confirmBox) { hideConfirm(); return; }
      closeDrawer();
      return;
    }
    if (e.key === 'Tab') {
      const f = focusables();
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || !elDrawer.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || !elDrawer.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
    }
  });

  function rememberTrigger(trigger) {
    if (drawer.open) return; // ya hay un disparador original
    drawer.trigger = trigger || document.activeElement;
    drawer.triggerKey = drawer.trigger && drawer.trigger.dataset ? drawer.trigger.dataset.key || null : null;
  }

  // ----- Modo ver -----
  function openView(id, iso, trigger) {
    const task = findTask(id);
    if (!task) { toast('Esa tarea ya no existe'); return; }
    rememberTrigger(trigger);
    drawer.mode = 'view';
    drawer.taskId = id;
    drawer.date = iso;
    renderView(true);
    showDrawer();
    const h = $('#drawer-title');
    if (h) { h.tabIndex = -1; h.focus(); }
  }

  function renderView(fresh) {
    const task = findTask(drawer.taskId);
    if (!task) { closeDrawer(); return; }
    const iso = drawer.date;
    const st = Occ.occState(task, iso);
    const p = Occ.progress(task, iso);
    const d = Occ.fromISO(iso);
    const colorName = (COLORS.find((c) => c[0] === task.color) || COLORS[0])[1];

    if (!fresh && elDrawer.querySelector('.view-body')) {
      // Actualización en el lugar: no se pierde el foco.
      elDrawer.querySelectorAll('.checklist input[data-item]').forEach((inp) => { inp.checked = !!st.checks[inp.dataset.item]; });
      const c = elDrawer.querySelector('.steps-count');
      if (c) c.textContent = `${p.done} de ${p.total}`;
      const bar = elDrawer.querySelector('.steps-bar > i');
      if (bar) Fx.bar(bar, p.total ? p.done / p.total : 0, Number(bar.style.getPropertyValue('--p')) || 0);
      const doneBtn = elDrawer.querySelector('[data-act="toggle-done"]');
      if (doneBtn) doneBtn.innerHTML = st.done ? `${icons.heartLine}Marcar como pendiente` : `${icons.check}Marcar como hecha`;
      const pill = elDrawer.querySelector('.pill-state');
      if (pill) {
        pill.classList.toggle('is-done', st.done);
        pill.innerHTML = st.done ? `${icons.heart}Hecha` : `${icons.circle}Pendiente`;
      }
      return;
    }

    const steps = task.checklist.length
      ? `<div class="steps-head"><h3 id="steps-h">Pasos</h3><span class="steps-count">${p.done} de ${p.total}</span></div>
         <div class="bar steps-bar" aria-hidden="true"><i></i></div>
         <ul class="checklist" aria-labelledby="steps-h">
           ${task.checklist.map((it) => `<li><label class="check-row">
              <input type="checkbox" data-item="${it.id}" data-sfx="none" ${st.checks[it.id] ? 'checked' : ''}>
              <span class="cbox" aria-hidden="true">${icons.check}</span>
              <span class="check-text">${esc(it.text)}</span></label></li>`).join('')}
         </ul>`
      : '<p class="hint">Esta tarea no tiene pasos. Se agregan desde «Editar».</p>';

    elDrawer.innerHTML = `${GRIP}
      <div class="d-head c-${task.color}">
        <span class="d-art" aria-hidden="true">${flower()}</span>
        <h2 id="drawer-title">${esc(task.title)}</h2>
        <button type="button" class="btn-icon" data-act="close" aria-label="Cerrar panel" title="Cerrar (Esc)">${icons.x}</button>
      </div>
      <div class="d-body view-body">
        <div class="pills">
          <span class="pill">${icons.clock}<span>${esc(cap(fmtLong.format(d)))} · <span class="num">${esc(timeLabel(task.time))}</span></span></span>
          <span class="pill pill-state${st.done ? ' is-done' : ''}">${st.done ? `${icons.heart}Hecha` : `${icons.circle}Pendiente`}</span>
          ${task.reminderMinutes !== null && task.reminderMinutes !== undefined ? `<span class="pill">${icons.bell}${reminderText(task.reminderMinutes)}</span>` : `<span class="pill">${icons.bellOff}Sin aviso</span>`}
          ${task.repeatWeekly ? `<span class="pill">${icons.repeat}Todas las semanas</span>` : ''}
          <span class="pill pill-color c-${task.color}"><span class="dot" aria-hidden="true"></span>${colorName}</span>
        </div>
        ${task.note ? `<p class="note">${esc(task.note)}</p>` : ''}
        ${steps}
      </div>
      <div class="d-foot">
        <button type="button" class="btn btn-secondary" data-act="toggle-done">${st.done ? `${icons.heartLine}Marcar como pendiente` : `${icons.check}Marcar como hecha`}</button>
        <span class="spacer"></span>
        <button type="button" class="btn btn-primary" data-act="edit">${icons.pencil}Editar</button>
      </div>`;
    const bar = elDrawer.querySelector('.steps-bar > i');
    if (bar) Fx.bar(bar, p.total ? p.done / p.total : 0);
  }

  // ----- Modo editar / crear -----
  function openEdit(id, iso, trigger) {
    rememberTrigger(trigger);
    const task = id ? findTask(id) : null;
    const ctxDate = iso || (task ? task.date : todayISO);
    const st = task ? Occ.occState(task, ctxDate) : { checks: {} };
    drawer.mode = 'edit';
    drawer.taskId = task ? task.id : null;
    drawer.date = ctxDate;
    drawer.draft = task
      ? {
          ...task,
          checklist: task.checklist.map((i) => ({ id: i.id, text: i.text, done: !!st.checks[i.id] })),
        }
      : { id: null, date: ctxDate, time: '', title: '', note: '', color: 'rosa', icon: TaskIcons.randomIconId(), checklist: [], reminderMinutes: 15, repeatWeekly: false, done: false };
    renderEdit();
    showDrawer();
    const first = $('#f-title');
    if (first) first.focus();
  }

  function weekChips(dateISO) {
    const mon = Occ.mondayOf(Occ.fromISO(dateISO || todayISO));
    const short = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];
    return short.map((s, i) => {
      const d = Occ.addDays(mon, i);
      const iso = Occ.toISO(d);
      return `<button type="button" class="chip" data-chip="${iso}" aria-pressed="${iso === dateISO}" aria-label="${esc(cap(fmtLong.format(d)))}" title="${esc(cap(fmtLong.format(d)))}">${s}</button>`;
    }).join('');
  }

  function editItemHTML(it) {
    return `<li class="edit-item" data-id="${it.id}">
      <label class="check-row" title="Hecho">
        <input type="checkbox" data-edit-check ${it.done ? 'checked' : ''} aria-label="Paso hecho: ${esc(it.text)}">
        <span class="cbox" aria-hidden="true">${icons.check}</span>
      </label>
      <input class="input" type="text" data-edit-text value="${esc(it.text)}" maxlength="200" aria-label="Texto del paso">
      <button type="button" class="btn-icon" data-del-item aria-label="Borrar paso: ${esc(it.text)}" title="Borrar paso">${icons.trash}</button>
    </li>`;
  }

  function renderEdit() {
    const t = drawer.draft;
    const isNew = !drawer.taskId;
    const errIco = `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5M12 16.2v.1"/></svg>`;
    elDrawer.innerHTML = `
      <form id="task-form" novalidate>${GRIP}
        <div class="d-head c-${t.color}">
          <span class="d-art" aria-hidden="true">${flower()}</span>
          <h2 id="drawer-title">${isNew ? 'Nueva tarea' : 'Editar tarea'}</h2>
          <button type="button" class="btn-icon" data-act="close" aria-label="Cerrar panel" title="Cerrar (Esc)">${icons.x}</button>
        </div>
        <div class="d-body">
          <div class="field">
            <label for="f-title">Título</label>
            <input class="input" id="f-title" type="text" maxlength="120" value="${esc(t.title)}" placeholder="Ej.: Lavar ropa" aria-describedby="e-title" autocomplete="off">
            <p class="err" id="e-title" hidden>${errIco}<span>Falta el título de la tarea.</span></p>
          </div>
          <div class="row2">
            <div class="field">
              <label for="f-date">Día</label>
              <input class="input" id="f-date" type="date" value="${esc(t.date)}" required aria-describedby="e-date">
              <p class="err" id="e-date" hidden>${errIco}<span>Falta el día.</span></p>
            </div>
            <div class="field">
              <label for="f-time">Hora <span class="hint">(opcional)</span></label>
              <input class="input num" id="f-time" type="time" value="${esc(t.time)}">
            </div>
          </div>
          <div class="field">
            <span class="label" id="chips-l">Día rápido</span>
            <div class="chips" role="group" aria-labelledby="chips-l" id="chips">${weekChips(t.date)}</div>
          </div>
          <div class="field">
            <label for="f-note">Nota <span class="hint">(opcional)</span></label>
            <textarea class="input" id="f-note" rows="3" maxlength="2000" placeholder="Algo para recordar">${esc(t.note)}</textarea>
          </div>
          <div class="field">
            <span class="label" id="icon-l">Ícono</span>
            <div class="icon-pick">
              <span class="icon-now" id="icon-now" aria-hidden="true">${taskArt(t)}</span>
              <span class="icon-name" id="icon-name">${esc(iconLabel(t))}</span>
              <button type="button" class="btn btn-secondary" data-act="icon-random" aria-label="Elegir otro ícono al azar">Al azar</button>
              <button type="button" class="btn btn-secondary" data-act="icon-toggle" aria-expanded="false" aria-controls="icon-grid">Elegir</button>
            </div>
            <div class="icon-grid-wrap" id="icon-grid" role="radiogroup" aria-labelledby="icon-l" hidden></div>
          </div>
          <fieldset>
            <legend>Color</legend>
            <div class="swatches">
              ${COLORS.map(([v, n]) => `<label class="swatch c-${v}"><input type="radio" name="color" value="${v}" ${t.color === v ? 'checked' : ''}><span class="dot" aria-hidden="true">${icons.check}</span>${n}</label>`).join('')}
            </div>
          </fieldset>
          <div class="field">
            <label for="f-rem">Aviso</label>
            <select class="input" id="f-rem" aria-describedby="h-rem" ${t.time ? '' : 'disabled'}>
              ${REMINDERS.map(([v, n]) => `<option value="${v}" ${String(t.time ? t.reminderMinutes ?? '' : '') === v ? 'selected' : ''}>${n}</option>`).join('')}
            </select>
            <p class="hint" id="h-rem" ${t.time ? 'hidden' : ''}>Poné una hora para recibir aviso</p>
          </div>
          <label class="switch-row" for="f-rep">
            <span>Repetir cada semana<small>Aparece todos los ${esc(weekdayName(Occ.fromISO(t.date || todayISO)).toLowerCase())}</small></span>
            <input class="switch" id="f-rep" type="checkbox" role="switch" ${t.repeatWeekly ? 'checked' : ''}>
          </label>
          <fieldset>
            <legend>Pasos</legend>
            <ul class="edit-list" id="edit-list">${t.checklist.map(editItemHTML).join('')}</ul>
            <div class="add-row">
              <input class="input" id="f-new-step" type="text" maxlength="200" placeholder="${compact() ? 'Nuevo paso' : 'Nuevo paso (Enter para agregar)'}" aria-label="Nuevo paso" autocomplete="off" enterkeyhint="done">
              <button type="button" class="btn btn-secondary" data-act="add-step">${icons.plus}Agregar</button>
            </div>
          </fieldset>
        </div>
        <div class="d-foot" id="foot">${footHTML(isNew)}</div>
      </form>`;
  }

  const iconLabel = (t) => TaskIcons.iconName(t.icon) || 'El de su color';

  /** Los 100 íconos, por categoría; se dibujan recién la primera vez que se abre la lista. */
  function iconGridHTML(current) {
    return TaskIcons.CATEGORIES.map((c) => `<p class="icon-cat" aria-hidden="true">${c.name}</p>
      <div class="icon-grid">${TaskIcons.TASK_ICONS.filter((i) => i.cat === c.id).map((i) =>
        `<label class="icon-opt" title="${esc(i.name)}"><input type="radio" name="icon" value="${i.id}" aria-label="${esc(i.name)}" ${i.id === current ? 'checked' : ''}>${i.svg}</label>`).join('')}</div>`).join('');
  }

  function showIcon() {
    const t = drawer.draft;
    $('#icon-now').innerHTML = taskArt(t);
    $('#icon-name').textContent = iconLabel(t);
    Fx.replay($('#icon-now'), 'icon-pop', 400);
    const r = elDrawer.querySelector(`#icon-grid input[value="${t.icon}"]`);
    if (r) r.checked = true;
  }

  function toggleIconGrid(open) {
    const grid = $('#icon-grid');
    const btn = $('[data-act="icon-toggle"]', elDrawer);
    if (open && !grid.firstChild) grid.innerHTML = iconGridHTML(drawer.draft.icon);
    grid.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? 'Listo' : 'Elegir';
    if (open) {
      const cur = grid.querySelector('input:checked') || grid.querySelector('input');
      cur.closest('.icon-opt').scrollIntoView({ block: 'nearest' });
    }
  }

  function footHTML(isNew) {
    return `${isNew ? '' : `<button type="button" class="btn btn-danger" data-act="ask-delete">${icons.trash}Eliminar</button>`}
      <span class="spacer"></span>
      <button type="button" class="btn btn-secondary" data-act="cancel">Cancelar</button>
      <button type="submit" class="btn btn-primary">${icons.heartLine}Guardar</button>`;
  }

  function showConfirm() {
    const t = drawer.draft;
    $('#foot').innerHTML = `<div class="confirm" role="alertdialog" aria-labelledby="cf-q" aria-describedby="cf-d">
      <p id="cf-q">¿Eliminar «${esc(t.title || 'esta tarea')}»?<small id="cf-d">${t.repeatWeekly ? 'Se borra de todas las semanas. ' : ''}No se puede deshacer.</small></p>
      <div class="btns">
        <button type="button" class="btn btn-secondary" data-act="cancel-delete">No, volver</button>
        <button type="button" class="btn btn-danger-solid" data-act="delete">${icons.trash}Sí, eliminar</button>
      </div></div>`;
    sfx('ask');
    $('[data-act="cancel-delete"]', elDrawer).focus();
  }
  function hideConfirm() {
    $('#foot').innerHTML = footHTML(false);
    sfx('back');
    $('[data-act="ask-delete"]', elDrawer).focus();
  }

  /** Lee el formulario hacia drawer.draft. */
  function readForm() {
    const t = drawer.draft;
    t.title = $('#f-title').value.trim();
    t.date = $('#f-date').value;
    t.time = $('#f-time').value;
    t.note = $('#f-note').value;
    const c = elDrawer.querySelector('input[name="color"]:checked');
    t.color = c ? c.value : 'rosa';
    const r = $('#f-rem').value;
    t.reminderMinutes = !t.time || r === '' ? null : Number(r); // sin hora, sin aviso
    t.repeatWeekly = $('#f-rep').checked;
    t.checklist = Array.from(elDrawer.querySelectorAll('#edit-list .edit-item')).map((li) => ({
      id: li.dataset.id,
      text: $('[data-edit-text]', li).value.trim(),
      done: $('[data-edit-check]', li).checked,
    })).filter((i) => i.text);
    return t;
  }

  function setError(field, msg) {
    const input = $(`#f-${field}`);
    const err = $(`#e-${field}`);
    if (!input || !err) return;
    if (msg) { input.setAttribute('aria-invalid', 'true'); err.hidden = false; }
    else { input.removeAttribute('aria-invalid'); err.hidden = true; }
  }

  function addStep() {
    const inp = $('#f-new-step');
    const text = inp.value.trim();
    if (!text) { sfx('back'); Fx.replay(inp, 'shake', 400); inp.focus(); return; }
    const it = { id: uid(), text, done: false };
    $('#edit-list').insertAdjacentHTML('beforeend', editItemHTML(it));
    sfx('stepAdd');
    Fx.replay($('#edit-list').lastElementChild, 'item-new', 400);
    inp.value = '';
    inp.focus();
  }

  async function save() {
    const t = readForm();
    const errs = { title: !t.title, date: !t.date };
    setError('title', errs.title);
    setError('date', errs.date);
    const firstBad = ['title', 'date'].find((k) => errs[k]);
    if (firstBad) {
      sfx('error');
      ['title', 'date'].filter((k) => errs[k]).forEach((k) => Fx.replay($(`#f-${k}`), 'shake', 400));
      $(`#f-${firstBad}`).focus();
      return;
    }

    const isNew = !drawer.taskId;
    const prev = isNew ? null : findTask(drawer.taskId);
    const payload = {
      id: drawer.taskId || undefined,
      date: t.date, time: t.time, title: t.title, note: t.note, color: t.color, icon: t.icon || '',
      reminderMinutes: t.reminderMinutes, repeatWeekly: t.repeatWeekly,
      // En tareas repetidas el estado vive en cada ocurrencia, no en el paso.
      checklist: t.checklist.map((i) => ({ id: i.id, text: i.text, done: t.repeatWeekly ? false : i.done })),
    };
    if (!t.repeatWeekly) {
      // Misma regla que al tildar en modo ver: destildar un paso reabre la tarea;
      // tildar el último paso pendiente la completa; sin cambios, se conserva el estado.
      const before = prev ? Occ.occState(prev, drawer.date) : { done: false, checks: {} };
      const all = payload.checklist.length > 0 && payload.checklist.every((i) => i.done);
      const unticked = payload.checklist.some((i) => before.checks[i.id] && !i.done);
      const ticked = payload.checklist.some((i) => i.done && !before.checks[i.id]);
      let done = before.done;
      if (unticked) done = false;
      if (all && ticked) done = true;
      payload.done = done;
    }
    let res = await api.saveTask(payload);
    // En tareas repetidas, los tildes del formulario corresponden a la ocurrencia abierta.
    if (t.repeatWeekly && Occ.occursOn(res.task, drawer.date)) {
      const st = Occ.occState(res.task, drawer.date);
      for (const i of t.checklist) {
        if (!!st.checks[i.id] !== !!i.done) res = { state: await api.setCheck(res.task.id, drawer.date, i.id, i.done), task: res.task };
      }
    }
    setState(res.state || res);
    // Mostrar la semana donde quedó la tarea.
    const viewDate = Occ.occursOn(res.task, drawer.date) ? drawer.date : res.task.date;
    weekStart = Occ.mondayOf(Occ.fromISO(viewDate));
    selectedISO = viewDate;
    renderBoard();
    drawer.triggerKey = `open:${res.task.id}|${viewDate}`;
    drawer.trigger = null;
    closeDrawer(true);
    sfx('save');
    if (isNew) Fx.replay(cardEl(`open:${res.task.id}|${viewDate}`), 'card-new', 600);
    toast(isNew ? 'Tarea creada' : 'Cambios guardados');
  }

  async function removeTask() {
    const id = drawer.taskId;
    setState(await api.deleteTask(id));
    drawer.trigger = null;
    drawer.triggerKey = null;
    closeDrawer(true);
    sfx('delete');
    toast('Tarea eliminada');
  }

  elDrawer.addEventListener('submit', (e) => { e.preventDefault(); save(); });

  elDrawer.addEventListener('click', async (e) => {
    const themeOpt = e.target.closest('.theme-opt');
    if (themeOpt) {
      setState(await api.setSettings({ theme: themeOpt.dataset.themeId }));
      return;
    }
    if (e.target.closest('#upd-check')) { runUpdate(); return; }
    if (e.target.closest('#upd-allow')) { api.openInstallSettings(); return; }
    const chip = e.target.closest('[data-chip]');
    if (chip) {
      $('#f-date').value = chip.dataset.chip;
      syncChips();
      setError('date', false);
      return;
    }
    const delItem = e.target.closest('[data-del-item]');
    if (delItem) {
      const li = delItem.closest('.edit-item');
      const next = li.nextElementSibling || li.previousElementSibling;
      li.remove();
      (next ? $('[data-edit-text]', next) : $('#f-new-step')).focus();
      return;
    }
    const act = e.target.closest('[data-act]');
    if (!act) return;
    switch (act.dataset.act) {
      case 'close':
      case 'cancel':
        closeDrawer();
        break;
      case 'edit':
        openEdit(drawer.taskId, drawer.date);
        break;
      case 'toggle-done': {
        const task = findTask(drawer.taskId);
        const next = !Occ.occState(task, drawer.date).done;
        const before = todayAllDone();
        sfx(next ? 'done' : 'uncheck');
        haptic(next ? 'medium' : 'light');
        if (next) Fx.cardDone(act);
        setState(await api.setDone(drawer.taskId, drawer.date, next));
        if (!(next && maybeCelebrate(before, drawer.date))) toast(next ? '¡Listo! Tarea hecha' : 'Tarea pendiente otra vez');
        break;
      }
      case 'add-step':
        addStep();
        break;
      case 'icon-toggle': {
        const open = $('#icon-grid').hidden;
        sfx(open ? 'open' : 'back');
        toggleIconGrid(open);
        break;
      }
      case 'icon-random': {
        const t = drawer.draft;
        let id = t.icon;
        while (id === t.icon) id = TaskIcons.randomIconId();
        t.icon = id;
        sfx('select');
        showIcon();
        break;
      }
      case 'ask-delete':
        readForm();
        showConfirm();
        break;
      case 'cancel-delete':
        hideConfirm();
        break;
      case 'delete':
        removeTask();
        break;
      default:
    }
  });

  elDrawer.addEventListener('change', async (e) => {
    const inp = e.target;
    if (inp.name === 'icon') {
      drawer.draft.icon = inp.value; // el sonido (select) lo pone sound-map.js
      showIcon();
      toggleIconGrid(false);
      $('[data-act="icon-toggle"]', elDrawer).focus();
      return;
    }
    if (inp.id === 'set-sound') {
      setState(await api.setSettings({ soundsOn: inp.checked }));
      return;
    }
    if (inp.matches('.checklist input[data-item]') && drawer.mode === 'view') {
      if (inp.checked) { burst(inp.nextElementSibling); pop(inp.nextElementSibling); }
      haptic('light');
      const before = Occ.occState(findTask(drawer.taskId), drawer.date).done;
      const dayBefore = todayAllDone();
      setState(await api.setCheck(drawer.taskId, drawer.date, inp.dataset.item, inp.checked));
      const after = Occ.occState(findTask(drawer.taskId), drawer.date).done;
      if (!before && after) {
        sfx('done');
        Fx.cardDone(inp.nextElementSibling);
        if (!maybeCelebrate(dayBefore, drawer.date)) toast('¡Todos los pasos listos! Tarea hecha');
      } else sfx(inp.checked ? 'check' : 'uncheck');
      return;
    }
    if (inp.matches('[data-edit-check]')) {
      // El sonido (check/uncheck) lo pone sound-map.js.
      if (inp.checked) { burst(inp.nextElementSibling); pop(inp.nextElementSibling); }
      return;
    }
    if (inp.id === 'f-date') { syncChips(); setError('date', !inp.value); updateRepeatHint(); return; }
    if (inp.name === 'color') {
      const head = $('.d-head', elDrawer);
      head.className = `d-head c-${inp.value}`;
    }
  });

  /** Sin hora no hay aviso: el selector queda en "Sin aviso" y deshabilitado, con una pista. */
  function syncReminderField() {
    const has = !!$('#f-time').value;
    const sel = $('#f-rem');
    if (has && sel.disabled) sel.value = '15';
    if (!has) sel.value = '';
    sel.disabled = !has;
    $('#h-rem').hidden = has;
  }

  elDrawer.addEventListener('input', (e) => {
    if (e.target.id === 'f-title' && e.target.value.trim()) setError('title', false);
    if (e.target.id === 'f-time') syncReminderField();
  });

  elDrawer.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.id === 'f-new-step') { e.preventDefault(); addStep(); return; }
    if (e.key === 'Enter' && e.target.matches('[data-edit-text]')) { e.preventDefault(); $('#f-new-step').focus(); }
  });

  function syncChips() {
    const v = $('#f-date').value;
    $('#chips').innerHTML = weekChips(v || todayISO);
    updateRepeatHint();
  }
  function updateRepeatHint() {
    const v = $('#f-date').value || todayISO;
    const small = $('.switch-row small', elDrawer);
    if (small) small.textContent = `Aparece todos los ${weekdayName(Occ.fromISO(v)).toLowerCase()}`;
  }

  // ---------- Estado global ----------
  function setState(s) {
    if (!s || !Array.isArray(s.tasks)) return;
    state = s;
    applyTheme();
    applyNotifToggle();
    applySoundToggle();
    renderBoard();
    if (drawer.open && drawer.mode === 'view') renderView(false);
    if (drawer.open && drawer.mode === 'settings') { const b = $('#secret-box', elDrawer); if (b) b.innerHTML = secretsHtml(); }
  }

  // ---------- Encabezado ----------
  function decorate() {
    document.querySelectorAll('[data-icon]').forEach((el) => { el.innerHTML = icons[el.dataset.icon] || ''; });
    if (!$('#logo [data-logo]')) $('#logo').innerHTML = logoFor(window.Themes.DEFAULT);
    $('#drifter').innerHTML = bee('drift');
    $('#deco-a').innerHTML = sparkle();
    $('#deco-b').innerHTML = heartSticker();
    Fx.decorateSky($('.sky'), sparkle, heartSticker);
  }

  // Los sonidos de estos botones los pone sound-map.js (un solo lugar para todo).
  $('#prev').addEventListener('click', () => { if (compact()) { goWeek(-1); return; } weekStart = Occ.addDays(weekStart, -7); renderBoard({ enter: true }); });
  $('#next').addEventListener('click', () => { if (compact()) { goWeek(1); return; } weekStart = Occ.addDays(weekStart, 7); renderBoard({ enter: true }); });
  $('#today').addEventListener('click', () => {
    const mon = Occ.mondayOf(new Date());
    const moved = Occ.toISO(mon) !== Occ.toISO(weekStart);
    weekStart = mon;
    if (compact() && !moved) { showDay(todayISO); return; }
    selectedISO = todayISO;
    renderBoard({ enter: moved });
  });
  $('#new').addEventListener('click', (e) => {
    if (compact()) { openEdit(null, selectedISO, e.currentTarget); return; }
    const inWeek = todayISO >= Occ.toISO(weekStart) && todayISO <= Occ.toISO(Occ.addDays(weekStart, 6));
    openEdit(null, inWeek ? todayISO : Occ.toISO(weekStart), e.currentTarget);
  });
  $('#settings').addEventListener('click', (e) => openSettings(e.currentTarget));
  if (typeof api.appVersion === 'function') api.appVersion().then((v) => { appVersion = v || ''; renderUpd(); }).catch(() => {});
  api.onPlaySound((name) => sfx(name));
  $('#notif').addEventListener('click', async () => {
    const paused = !state.settings.notificationsPaused;
    setState(await api.setSettings({ notificationsPaused: paused }));
    toast(paused ? 'Notificaciones pausadas' : 'Notificaciones activadas');
  });

  // Atajos: flechas con Alt para cambiar de semana, N para nueva tarea.
  document.addEventListener('keydown', (e) => {
    if (drawer.open) return;
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (typing) return;
    if (e.altKey && e.key === 'ArrowLeft') { $('#prev').click(); e.preventDefault(); }
    else if (e.altKey && e.key === 'ArrowRight') { $('#next').click(); e.preventDefault(); }
    else if (!e.ctrlKey && !e.altKey && !e.metaKey && (e.key === 'n' || e.key === 'N')) { e.preventDefault(); $('#new').click(); }
  });

  // Cambio de día (medianoche) y "próxima" tarea.
  setInterval(() => {
    const now = Occ.toISO(new Date());
    if (now !== todayISO) {
      const wasCurrent = Occ.toISO(Occ.mondayOf(Occ.fromISO(todayISO))) === Occ.toISO(weekStart);
      if (selectedISO === todayISO) selectedISO = now;
      todayISO = now;
      if (wasCurrent) weekStart = Occ.mondayOf(new Date());
      renderBoard();
    }
  }, 60 * 1000);

  // Abrir una tarea desde una notificación o la bandeja.
  api.onOpenTask(({ id, date }) => {
    if (!findTask(id)) return;
    weekStart = Occ.mondayOf(Occ.fromISO(date));
    selectedISO = date;
    renderBoard();
    if (drawer.open) { drawer.open = false; elDrawer.classList.remove('open'); }
    openView(id, date, document.querySelector(`[data-key="${CSS.escape(`open:${id}|${date}`)}"]`));
  });
  api.onState((s) => setState(s));

  // Lo que necesitan las sorpresas (eggs.js).
  /** Hoja propia (cuenta, permisos): el mismo panel/hoja que las tareas, con foco atrapado y Esc. */
  function openSheet(mode, html, trigger, focusSel) {
    rememberTrigger(trigger);
    drawer.mode = mode;
    drawer.taskId = null;
    elDrawer.innerHTML = GRIP + html;
    showDrawer();
    const f = focusSel ? $(focusSel, elDrawer) : $('#drawer-title');
    if (f) { if (f.id === 'drawer-title') f.tabIndex = -1; f.focus(); }
  }
  /** Botón "atrás" de Android: primero la sorpresa, la confirmación, la hoja; si no, false (sale). */
  function back() {
    if (window.Eggs && window.Eggs.dismiss && window.Eggs.dismiss()) return true;
    if (!drawer.open) return false;
    if (elDrawer.querySelector('.confirm')) { hideConfirm(); return true; }
    closeDrawer();
    return true;
  }

  window.TF = {
    toast,
    settings: () => state.settings,
    setSettings: (patch) => api.setSettings(patch).then(setState),
    openSheet,
    closeSheet: () => closeDrawer(),
    sheetMode: () => (drawer.open ? drawer.mode : null),
    back,
    compact,
  };

  // Ganchos para pruebas automáticas (capturas / smoke). eggs.js (que carga antes) ya puso los suyos.
  window.__tf = Object.assign(window.__tf || {}, {
    openFirst: () => { const b = document.querySelector('[data-open]'); if (b) b.click(); },
    tasks: () => state.tasks,
    updResume: () => updResume(),
    openSeed: () => {
      const seed = state.tasks.find((t) => t.title === 'Llamar a mi hijo 💕') || state.tasks[0];
      if (!seed) return;
      const iso = Occ.occursOn(seed, todayISO) ? todayISO : seed.date;
      openView(seed.id, iso, document.querySelector(`[data-key="${CSS.escape(`open:${seed.id}|${iso}`)}"]`));
    },
    editSeed: () => { if (drawer.mode === 'view') openEdit(drawer.taskId, drawer.date); },
    openTask: (id, iso) => openView(id, iso, null),
    showDay: (iso) => showDay(iso, false),
    selectedDay: () => selectedISO,
    goWeek: (d) => goWeek(d),
    back: () => back(),
    newTask: () => $('#new').click(),
    closeDrawer: () => {
      closeDrawer();
      elScrim.hidden = true; elDrawer.hidden = true; elDrawer.innerHTML = '';
    },
    setTheme: (t) => api.setSettings({ theme: t }).then(setState),
    submit: () => { const f = $('#task-form'); if (f) f.requestSubmit(); },
    scrollDrawer: () => { const b = $('.d-body', elDrawer); if (b) b.scrollTop = b.scrollHeight; },
    focus: (sel) => { const el = document.querySelector(sel); if (el) el.focus(); },
    spawnDrifter: (opts) => !!Fx.spawnDrifter(opts || {}),
    clearFx: () => { Fx.clearSky(); document.querySelectorAll('.flyer').forEach((f) => f.remove()); },
    celebrateDay: () => { Fx.dayParty(); toast('¡Día completo! Hiciste todo lo de hoy'); },
    cardDone: (sel) => Fx.cardDone(document.querySelector(sel || '.task')),
    /** Toca cada sonido una vez (sin mute ni espaciado) y devuelve los que fallan. */
    testSounds: () => {
      const bad = [];
      const names = new Set([...Sounds.names, ...window.SoundMap.names]);
      names.forEach((n) => {
        try { if (!Sounds.names.includes(n)) throw new Error('no existe'); Sounds.play(n, { force: true, strict: true, i: 3 }); }
        catch (err) { bad.push(`${n}: ${err.message}`); }
      });
      return { count: names.size, bad };
    },
  });

  // Los guiones dependen del ancho de columna y de la fuente: se recalculan al cambiar.
  let fitFrame = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(fitFrame);
    fitFrame = requestAnimationFrame(() => fitTitles());
  });
  if (document.fonts) document.fonts.ready.then(() => fitTitles());

  // ---------- Inicio ----------
  async function init() {
    decorate();
    setState(await api.getState());
    renderBoard({ enter: true });
    Fx.start();
    if (window.Eggs) window.Eggs.start();
    await api.ready();
  }
  init().catch((err) => console.error('Error al iniciar', err));
})();
